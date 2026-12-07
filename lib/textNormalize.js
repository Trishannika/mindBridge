// lib/textNormalize.js
// Text normalisation for the safety classifier (lib/safetyCategories.js).
// Pure functions, no network, no storage. Used in the browser AND on the server.
//
// normalizeText(text) -> lower case, Unicode NFC, Bangla spelling variants unified,
//   zero-width characters removed.
// tokenize(text)      -> array of word tokens, after:
//   - splitting on everything that is not a letter, digit or Bangla sign,
//   - joining letters that were split by spaces or dots ("k i l l", "s.u.i.c.i.d.e"),
//   - squeezing repeated letters ("diiiie" -> "die"; patterns are squeezed the same way).
// editDistanceAtMost1(a, b) -> light fuzzy match for typos (one insert/delete/replace).

const ZERO_WIDTH = /[​-‍⁠﻿­]/g;

// Bangla character classes (U+0980-U+09FF).
const BN_BASE = "অ-ঔক-হৎড়-য়ৰৱ";
const BN_MARK = "ঁ-ঃ়া-ৌৗৢৣ";
const BN_HASANTA = "্";

// One Bangla "letter cluster": a base letter, optional conjuncts, then marks.
const BN_CLUSTER = new RegExp(`^[${BN_BASE}](?:${BN_HASANTA}[${BN_BASE}])*[${BN_MARK}]*$`);
const LATIN_LETTER = /^[a-z]$/;

/** Lower case, NFC, unified Bangla variants, no zero-width characters. */
export function normalizeText(text) {
  if (typeof text !== "string") return "";
  return (
    text
      .normalize("NFC")
      .replace(ZERO_WIDTH, "")
      .toLowerCase()
      // Apostrophes are dropped so "can't" and "cant" are the same word.
      .replace(/['‘’ʼ`]/g, "")
      // Decomposed nukta forms -> precomposed letters (য়, ড়, ঢ়).
      .replace(/য়/g, "য়")
      .replace(/ড়/g, "ড়")
      .replace(/ঢ়/g, "ঢ়")
      // Common spelling variants: ঁ (chandrabindu) is often left out; ৎ ~ ত্; ঈ/ী ~ ই/ি; ঊ/ূ ~ উ/ু.
      .replace(/ঁ/g, "")
      .replace(/ৎ/g, "ত")
      .replace(/ঈ/g, "ই")
      .replace(/ী/g, "ি")
      .replace(/ঊ/g, "উ")
      .replace(/ূ/g, "ু")
      // শ/ষ/স and ণ/ন are often mixed up in typed Bangla.
      .replace(/[ষস]/g, "শ")
      .replace(/ণ/g, "ন")
      // Latin look-alikes used to dodge filters.
      .replace(/[@]/g, "a")
      .replace(/(?<=[a-z])[0](?=[a-z])/g, "o")
      .replace(/(?<=[a-z])[1!|](?=[a-z])/g, "i")
      .replace(/(?<=[a-z])[3](?=[a-z])/g, "e")
      .replace(/(?<=[a-z])[$5](?=[a-z])/g, "s")
  );
}

/** Collapses runs of the same character ("killl" -> "kil", "dieee" -> "die"). */
export function squeeze(word) {
  return word.replace(/(.)\1+/gu, "$1");
}

function isSingleUnit(piece) {
  return LATIN_LETTER.test(piece) || BN_CLUSTER.test(piece);
}

const WINDOW_NEIGHBOURS = 2;

/**
 * Splits normalised text into word tokens. Runs of 3 or more single letters
 * (split by spaces or dots) are found:
 * - Latin runs ("k i l l", "s.u.i.c.i.d.e") become one token ("kill").
 * - Bangla runs stay as they are in the token list (many short Bangla words
 *   are one letter cluster, e.g. "কি", "না"), and are only joined in `windows`.
 * windows: for every run, the joined run plus up to 2 neighbouring tokens on
 * each side, written without spaces and squeezed ("kilmyself"). The classifier
 * looks for whole patterns written without spaces inside these windows.
 */
function piecesOf(normalized) {
  const pieces = normalized.split(/[^a-z0-9ঀ-৿]+/u).filter(Boolean);
  const tokens = [];
  const runs = []; // { start, end, joined } indexes into tokens (end exclusive)
  const splitAt = []; // Latin runs that start with "a" or "i"
  let run = [];
  const flush = () => {
    if (run.length >= 3) {
      const joined = run.join("");
      if (run.every((p) => LATIN_LETTER.test(p))) {
        runs.push({ start: tokens.length, end: tokens.length + 1, joined });
        // "a b o m b" / "I k i l l": a leading "a" or "i" is often a real word.
        if ((run[0] === "a" || run[0] === "i") && run.length >= 4) splitAt.push(tokens.length);
        tokens.push(joined);
      } else {
        runs.push({ start: tokens.length, end: tokens.length + run.length, joined });
        tokens.push(...run);
      }
    } else tokens.push(...run);
    run = [];
  };
  for (const p of pieces) {
    if (isSingleUnit(p)) run.push(p);
    else {
      flush();
      tokens.push(p);
    }
  }
  flush();
  const windows = runs.map(({ start, end, joined }) =>
    squeeze(
      tokens.slice(Math.max(0, start - WINDOW_NEIGHBOURS), start).join("") +
        joined +
        tokens.slice(end, end + WINDOW_NEIGHBOURS).join(""),
    ),
  );
  const squeezed = tokens.map(squeeze);
  // Second reading with the leading "a"/"i" split off ("a bomb", "i kill").
  const alt = splitAt.length
    ? tokens.flatMap((t, i) => (splitAt.includes(i) ? [t[0], squeeze(t.slice(1))] : [squeeze(t)]))
    : null;
  return { tokens: squeezed, windows, ...(alt ? { altTokens: alt } : {}) };
}

/**
 * @param {string} text
 * @returns {{ tokens: string[], windows: string[], altTokens?: string[] }}
 *   tokens: squeezed word tokens in order.
 *   windows: squeezed no-space strings around spaced-out letters (see piecesOf).
 *   altTokens: only when a spaced run starts with "a" or "i": the same tokens
 *     with that letter as its own word. The classifier checks both readings.
 */
export function tokenizeDetailed(text) {
  return piecesOf(normalizeText(text));
}

/** Squeezed word tokens of `text` (see tokenizeDetailed). */
export function tokenize(text) {
  return tokenizeDetailed(text).tokens;
}

/** True if a and b differ by at most one insert, delete or replace. */
export function editDistanceAtMost1(a, b) {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (la > lb) i++;
    else if (lb > la) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (la - i) + (lb - j) <= 1;
}

/** Bangla letters outnumber Latin letters -> "bn", otherwise "en". */
export function scriptLang(text) {
  if (typeof text !== "string") return "en";
  const bn = (text.match(/[ঀ-৿]/g) ?? []).length;
  const en = (text.match(/[A-Za-z]/g) ?? []).length;
  return bn > en ? "bn" : "en";
}

// G10: message language from the share of Bangla Unicode letters.
export const BANGLA_SHARE = { bn: 0.7, en: 0.3 };

/**
 * @returns {"bn" | "en" | "mixed" | "none"}
 *   bn: 70% or more of the letters are Bangla; en: 30% or less; mixed: in
 *   between; none: no letters. Banglish (romanised Bangla) counts as "en".
 */
export function detectLang(text) {
  if (typeof text !== "string") return "none";
  const bn = (text.match(/[অ-হ়-ৗড়-য়ঁ-ঃ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  const total = bn + latin;
  if (total === 0) return "none";
  const share = bn / total;
  if (share >= BANGLA_SHARE.bn) return "bn";
  if (share <= BANGLA_SHARE.en) return "en";
  return "mixed";
}

/** Language for scripted replies and nudges: the message language, else the UI language. */
export function replyLang(text, uiLang = "en") {
  const lang = detectLang(text);
  if (lang === "bn" || lang === "en") return lang;
  return uiLang === "bn" ? "bn" : "en";
}
