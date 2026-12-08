// components/Logo.js
// Original MindVero mark (a person's head above a bridge arch on a rounded
// teal tile), the two-tone wordmark and the tagline lockup.
//
// Written with createElement (no JSX) so node --test can render it
// (lib/brand.test.mjs). No hooks: the caller passes `lang`.
//
// Colours come from the design tokens: the tile is --accent and the drawing
// --accent-contrast, "Mind" uses the text colour and "Vero" the accent (a
// deeper teal in the light theme, so it passes AA). The wordmark is set in
// Sora (--font-wordmark, loaded in app/layout.js) and nothing else is.
// app/icon.svg (favicon) is the same drawing without text.
//
// <Logo />                       mark only (avatars, small marks)
// <Logo variant="compact" />     mark + wordmark + tagline line 1 as a small
//                                caption (sidebar, top bar, phone auth pages);
//                                the caption hides below 360px wide
// <Logo variant="full" />        mark + wordmark + both tagline lines
//                                (hero cards, auth panel, welcome hero, footers)
//
// Props: size (mark px), variant, lang ("en" | "bn"), wordmarkSize
// ("sm" 20px | "md" 28px | "lg" 44-52px), align ("start" | "center"), as
// (element for the wordmark, e.g. "h1"), srSuffix (screen-reader-only text
// after the wordmark, e.g. " Companion"), id (on the wordmark), className, title (accessible name
// of the mark; otherwise the mark is decorative).

import { createElement as h } from "react";
import { taglineFor } from "../data/brandText.js";

// "Mind" 300 is too thin at 20px, so the small size uses 400.
const WORDMARK = {
  sm: { text: "text-[20px]", mind: "font-normal" },
  md: { text: "text-[28px]", mind: "font-light" },
  lg: { text: "text-[44px] sm:text-[52px]", mind: "font-light" },
};

// Tagline sizes for each wordmark size.
const LINE1 = { sm: "text-[12px] leading-4", md: "text-[15px] leading-snug", lg: "text-[17px] leading-snug" };
const LINE2 = { sm: "text-[11px]", md: "text-[11px]", lg: "text-[12px]" };

/** "Mind" + "Vero": two-tone wordmark in Sora, tight tracking. */
export function Wordmark({ size = "sm", as = "span", className = "", srSuffix = "", id }) {
  const w = WORDMARK[size] ?? WORDMARK.sm;
  return h(
    as,
    {
      className: `wordmark block whitespace-nowrap font-wordmark leading-none tracking-[-0.02em] ${w.text} ${className}`,
      "data-wordmark": size,
      id,
    },
    h("span", { className: `${w.mind} text-fg` }, "Mind"),
    h("span", { className: "font-bold text-accent" }, "Vero"),
    srSuffix ? h("span", { className: "sr-only" }, srSuffix) : null,
  );
}

/** The mark: rounded teal tile with the head-and-bridge drawing. */
function Mark({ size, className = "", title }) {
  return h(
    "svg",
    {
      viewBox: "0 0 32 32",
      width: size,
      height: size,
      className: `shrink-0 ${className}`,
      role: title ? "img" : undefined,
      "aria-hidden": title ? undefined : "true",
      focusable: "false",
    },
    title ? h("title", null, title) : null,
    h("rect", { width: 32, height: 32, rx: 9, style: { fill: "var(--accent)" } }),
    h(
      "g",
      { style: { stroke: "var(--accent-contrast)" }, fill: "none", strokeLinecap: "round" },
      h("circle", { cx: 16, cy: 10.5, r: 3, stroke: "none", style: { fill: "var(--accent-contrast)" } }),
      h("path", { d: "M6 22C6 15.5 26 15.5 26 22", strokeWidth: 2.4 }),
      h("path", { d: "M5 23.5H27", strokeWidth: 2.4 }),
      h("path", { d: "M11 18.3V23.5M16 17.3V23.5M21 18.3V23.5", strokeWidth: 1.6, opacity: 0.75 }),
    ),
  );
}

/** Line 2: small caps style, with short decorative dashes where space allows. */
function TrustLine({ text, size, lang, align }) {
  const dash = h("span", {
    "aria-hidden": "true",
    className: "hidden h-px w-5 shrink-0 bg-line-strong min-[400px]:block",
  });
  // Letter-spacing breaks Bangla glyph clusters, so only Latin text is spaced.
  const tracking = lang === "bn" ? "" : "uppercase tracking-[0.12em]";
  // Bangla glyphs read smaller, and are not uppercased: one size up.
  const fontSize = lang === "bn" ? "text-[13px]" : (LINE2[size] ?? LINE2.sm);
  return h(
    "span",
    {
      className: `tagline-2 flex items-center gap-2 font-medium text-muted ${fontSize} ${
        align === "center" ? "justify-center" : ""
      }`,
      "data-tagline": "2",
    },
    align === "center" ? dash : null,
    h("span", { className: tracking }, text),
    dash,
  );
}

export default function Logo({
  size = 28,
  variant,
  lang = "en",
  wordmarkSize = "sm",
  align = "start",
  as = "span",
  srSuffix = "",
  id,
  className = "",
  title,
}) {
  if (variant !== "full" && variant !== "compact") return h(Mark, { size, className, title });

  const { line1, line2 } = taglineFor(lang);
  const wordmark = h(Wordmark, { size: wordmarkSize, as, srSuffix, id });

  if (variant === "compact") {
    // Mark left, wordmark with a small caption under it; centred on the mark.
    return h(
      "span",
      { className: `logo-compact inline-flex min-w-0 items-center gap-2.5 ${className}`, "data-variant": "compact" },
      h(Mark, { size, title }),
      h(
        "span",
        { className: "flex shrink-0 flex-col gap-1" },
        wordmark,
        h(
          "span",
          {
            className: `tagline-1 whitespace-nowrap text-muted max-[359px]:hidden ${LINE1.sm}`,
            lang,
            "data-tagline": "1",
          },
          line1,
        ),
      ),
    );
  }

  // Full: mark above the wordmark, then both tagline lines.
  const center = align === "center";
  return h(
    "span",
    {
      className: `logo-full flex flex-col ${center ? "items-center text-center" : "items-start text-left"} ${className}`,
      "data-variant": "full",
    },
    h(Mark, { size, title }),
    h("span", { className: wordmarkSize === "lg" ? "mt-4" : "mt-3" }, wordmark),
    h(
      "span",
      { className: `tagline-1 mt-2 text-fg/85 ${LINE1[wordmarkSize] ?? LINE1.sm}`, lang, "data-tagline": "1" },
      line1,
    ),
    h("span", { className: "mt-1.5", lang }, h(TrustLine, { text: line2, size: wordmarkSize, lang, align })),
  );
}
