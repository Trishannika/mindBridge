// lib/welcome.js
// Welcome / About page (/welcome): shown after EVERY login and demo login.
// "Skip" and "Start chatting" continue to the page the user was going to
// (?next=, same-site paths only, default "/"). The page stays reachable from
// "About MindVero" in the sidebar.

/** Only same-site app paths; never back to the auth pages or /welcome itself. */
export function safeNext(next) {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (/^\/(login|register|welcome)(\/|\?|#|$)/.test(next)) return "/";
  return next;
}

/** Where to go right after signing in: always the Welcome page first. */
export function afterLoginPath(path = "/") {
  const next = safeNext(path);
  return next === "/" ? "/welcome" : `/welcome?next=${encodeURIComponent(next)}`;
}

/** "#g9" -> "g9" when it is one of the twelve guideline anchors, else null. */
export function guidelineAnchor(hash) {
  const m = /^#?(g(?:[1-9]|1[0-2]))$/i.exec(String(hash ?? "").trim());
  return m ? m[1].toLowerCase() : null;
}
