// lib/personaDemos.js
// Turns data/personaDemos.js into read-only chats for a persona session, and
// gives the components a pure "view" of a seeded message (text, notice,
// guideline chips). Browser-safe, no network: showing a seeded conversation
// never calls /api/chat, /api/nudge or telemetry.
//
// Every referenced trigger id, scripted reply id, notice id and guideline id
// is checked when this module loads, so `next build` and `node --test` fail
// with a clear error if one does not exist.

import { DEMO_SEED_VERSION, personaDemos } from "../data/personaDemos.js";
import { nudgeTexts } from "../data/nudgeTexts.js";
import { checkIn, replyActions, scriptedReplies } from "../data/scriptedReplies.js";
import { safetyReplies } from "../data/safetyReplies.js";
import { variantText } from "./fixedReplies.js";
import { guidelines, SURVEY_TAG } from "../data/guidelines.js";
import { UI } from "../components/uiText.js";

export { DEMO_SEED_VERSION };

const NOTICES = {
  image_privacy: (lang) => ({ title: UI[lang].imageConfirmTitle, text: UI[lang].imageConfirmText }),
};

/**
 * Fixed reply text by id: a key of scriptedReplies, "safety.<key>" of
 * safetyReplies, or "checkin.<key>" of the check-in closing messages
 * (checkIn.endings, G1).
 */
function scriptedSource(id) {
  if (typeof id !== "string") return null;
  if (id.startsWith("safety.")) return safetyReplies[id.slice(7)] ?? null;
  if (id.startsWith("checkin.")) return Object.hasOwn(checkIn.endings, id.slice(8)) ? checkIn.endings[id.slice(8)] : null;
  return Object.hasOwn(scriptedReplies, id) ? scriptedReplies[id] : null;
}

const tagsOf = (m) => (Array.isArray(m.tag) ? m.tag : m.tag ? [m.tag] : []);

/** Throws if any referenced id does not exist. Runs on import. */
export function validatePersonaDemos(demos = personaDemos) {
  const problems = [];
  for (const [personaId, conversations] of Object.entries(demos)) {
    const ids = new Set();
    for (const c of conversations) {
      const where = `${personaId}/${c.id}`;
      if (ids.has(c.id)) problems.push(`${where}: duplicate conversation id`);
      ids.add(c.id);
      if (c.lang !== "bn" && c.lang !== "en") problems.push(`${where}: lang must be "bn" or "en"`);
      if (!c.title?.en || !c.title?.bn) problems.push(`${where}: title needs en and bn`);
      c.messages.forEach((m, i) => {
        const at = `${where}#${i}`;
        if (m.role !== "user" && m.role !== "bot") problems.push(`${at}: role must be user or bot`);
        if (m.role === "user" && typeof m.text !== "string") problems.push(`${at}: user message needs text`);
        if (m.role === "bot" && typeof m.text !== "string" && !m.scripted) problems.push(`${at}: bot message needs text or scripted`);
        if (m.nudge && !nudgeTexts[m.nudge.triggerId]) problems.push(`${at}: unknown nudge triggerId "${m.nudge.triggerId}"`);
        if (m.scripted && !scriptedSource(m.scripted)) problems.push(`${at}: unknown scripted reply id "${m.scripted}"`);
        if (m.notice && !NOTICES[m.notice]) problems.push(`${at}: unknown notice id "${m.notice}"`);
        for (const a of m.replyActions ?? []) if (!replyActions[a]) problems.push(`${at}: unknown reply button "${a}"`);
        for (const g of tagsOf(m)) if (!guidelines[g]) problems.push(`${at}: unknown guideline "${g}"`);
        if (m.role === "user" && (m.nudge || m.scripted || m.notice || m.replyActions)) problems.push(`${at}: only bot messages carry nudges or scripted replies`);
      });
    }
  }
  if (problems.length > 0) throw new Error(`data/personaDemos.js has invalid references:\n- ${problems.join("\n- ")}`);
  return true;
}

validatePersonaDemos();

export const seedChatId = (personaId, conversationId) => `seed-${personaId}-${conversationId}`;

/**
 * The persona's seeded conversations as read-only chats ("Demo"). Messages
 * keep their references (scripted / notice / tags); texts are read from the
 * data files when shown, so edits there appear automatically.
 */
export function buildSeedChats(personaId, now = Date.now()) {
  const conversations = personaDemos[personaId] ?? [];
  return conversations.map((c, ci) => {
    const chatId = seedChatId(personaId, c.id);
    const start = now - (ci + 1) * 3_600_000; // first conversation newest
    return {
      id: chatId,
      title: c.title[c.lang],
      titles: c.title,
      updatedAt: now - ci * 1000,
      demo: true,
      seed: true,
      readOnly: true,
      messages: c.messages.map((m, i) => {
        const base = { id: `${chatId}-${i}`, role: m.role, at: start + i * 60_000, seed: true };
        if (m.role === "user") return { ...base, text: m.text };
        const fallback = m.scripted ? scriptedSource(m.scripted)[c.lang] : m.text;
        return {
          ...base,
          text: fallback ?? "",
          replyLang: c.lang,
          ...(m.text && m.scripted ? { lead: m.text } : {}),
          ...(m.scripted ? { scripted: m.scripted } : {}),
          ...(m.notice ? { notice: m.notice } : {}),
          ...(m.replyActions ? { replyActions: [...m.replyActions] } : {}),
          tags: tagsOf(m),
          nudge: m.nudge
            ? {
                id: m.nudge.triggerId,
                choice: null,
                pending: false,
                lang: c.lang,
                ...(m.nudge.crisis ? { crisis: true } : {}),
                ...(m.nudge.lines ? { lines: true } : {}),
              }
            : null,
        };
      }),
    };
  });
}

/** Keeps the user's own chats and replaces the seeded ones with fresh seeds. */
export function mergeSeeds(chats, personaId, now = Date.now()) {
  const own = (Array.isArray(chats) ? chats : []).filter((c) => !c.seed);
  return [...buildSeedChats(personaId, now), ...own];
}

/** Seeds are (re)loaded when missing or older than DEMO_SEED_VERSION. */
export function needsReseed(storedChats, storedVersion) {
  return !Array.isArray(storedChats) || !(Number(storedVersion) >= DEMO_SEED_VERSION);
}

export const seedVersionKey = (chatsKey) => `${chatsKey}_seedVersion`;

/** "G9 · Survey n=430" chips for a seeded message. */
export function chipsFor(tags, lang = "en") {
  const l = lang === "bn" ? "bn" : "en";
  return (tags ?? []).filter((g) => guidelines[g]).map((g) => ({ id: g, label: `${g} · ${SURVEY_TAG[l]}` }));
}

/**
 * What a seeded bot message shows, from the CURRENT data files. Pure: no
 * network, no storage. Used by components/Message.js and the tests.
 * @returns {{ text: string, notice: { title: string, text: string } | null,
 *   nudge: { id: string, lang: string, crisis: boolean, lines: boolean, entry: object } | null,
 *   buttons: string[], chips: { id: string, label: string }[] }}
 */
export function seedMessageView(message, uiLang = "en") {
  const lang = message.replyLang === "bn" || message.replyLang === "en" ? message.replyLang : uiLang === "bn" ? "bn" : "en";
  const source = scriptedSource(message.scripted);
  // Seeded demos always show the first wording variant (stable screenshots).
  const body = source ? variantText(source, lang, 0) : message.text ?? "";
  const text = message.lead ? `${message.lead}\n\n${body}` : body;
  const notice = message.notice && NOTICES[message.notice] ? NOTICES[message.notice](lang) : null;
  const nudge =
    message.nudge && nudgeTexts[message.nudge.id]
      ? {
          id: message.nudge.id,
          lang: message.nudge.lang ?? lang,
          crisis: message.nudge.crisis === true,
          lines: message.nudge.lines === true,
          entry: nudgeTexts[message.nudge.id],
        }
      : null;
  const buttons = (message.replyActions ?? []).filter((a) => replyActions[a]);
  return { text, notice, nudge, buttons, chips: chipsFor(message.tags, uiLang) };
}

/**
 * Guidelines a persona demonstrates and which conversations show each.
 * @returns {{ id: string, conversations: { id: string, chatId: string, title: { en: string, bn: string } }[] }[]}
 */
export function personaCoverage(personaId) {
  const map = new Map();
  for (const c of personaDemos[personaId] ?? []) {
    for (const m of c.messages) {
      for (const g of tagsOf(m)) {
        if (!map.has(g)) map.set(g, []);
        const list = map.get(g);
        if (!list.some((x) => x.id === c.id)) list.push({ id: c.id, chatId: seedChatId(personaId, c.id), title: c.title });
      }
    }
  }
  const order = Object.keys(guidelines);
  return [...map.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([id, conversations]) => ({ id, conversations }));
}

/** First seeded chat id of a persona (opened after a persona login). */
export function firstSeedChatId(personaId) {
  const first = personaDemos[personaId]?.[0];
  return first ? seedChatId(personaId, first.id) : null;
}
