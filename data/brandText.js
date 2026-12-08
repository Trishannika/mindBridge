// data/brandText.js
// The MindVero tagline: the ONE place for these strings (EN and BN).
// Shown by components/Logo.js:
//   variant="full"    -> wordmark, line 1 and line 2
//   variant="compact" -> wordmark and line 1 only
// BN lines are drafts for the project owner to review.

export const brandText = Object.freeze({
  name: "MindVero",
  // Line 1, normal case.
  tagline: Object.freeze({
    en: "Stay true to your mind",
    bn: "নিজের মনের প্রতি সত্য থাকুন",
  }),
  // Line 2, shown in small caps style (uppercase, letter-spaced, muted).
  trust: Object.freeze({
    en: "A sense of trust",
    bn: "বিশ্বাসের অনুভূতি",
  }),
  // Browser tab title of the app (the favicon stays without text).
  pageTitle: "MindVero · Stay true to your mind",
});

/** Tagline lines in one language ("bn" or "en"; anything else -> "en"). */
export function taglineFor(lang) {
  const l = lang === "bn" ? "bn" : "en";
  return { line1: brandText.tagline[l], line2: brandText.trust[l] };
}
