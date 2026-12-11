// scripts/rules-inventory.mjs
// Prints an inventory of the rules: nudge triggers (lib/triggers.js) and the
// safety layer v2 categories (lib/safetyCategories.js) with pattern counts,
// and the guideline coverage table (G1 to G12) with the number of passing
// tests per guideline (the script runs `node --test` once, offline).
// No network, no database. Run with: node scripts/rules-inventory.mjs
// Prints only counts and ids, never the pattern lists themselves.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { triggers, KEYWORDS, CONFIG, PATTERNS, SCRIPTED_KINDS } from "../lib/triggers.js";
import {
  CATEGORY_ACTIONS,
  CATEGORY_IDS,
  GROUPS,
  REPLY_PATTERNS,
  SAFE_PHRASES,
  patternCounts,
} from "../lib/safetyCategories.js";

function table(headers, rows) {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
  const line = (cells) => `| ${cells.map((c, i) => String(c).padEnd(widths[i])).join(" | ")} |`;
  return [line(headers), `| ${widths.map((w) => "-".repeat(w)).join(" | ")} |`, ...rows.map(line)].join("\n");
}

console.log("## Nudge triggers (priority order)\n");
console.log(
  table(
    ["Trigger", "Guideline", "Cooldown (min)"],
    triggers.map((t) => [t.id, t.guideline, t.cooldownMinutes]),
  ),
);
console.log(
  `\nKeyword lists: directAnswer ${KEYWORDS.directAnswer.length}, lowMood ${KEYWORDS.lowMood.length}, serious ${KEYWORDS.serious.length}.` +
    ` Late-night hours ${CONFIG.lateNightHours.from}-${CONFIG.lateNightHours.to} (once per night), session limit ${CONFIG.sessionLimitMinutes} min, low-mood limit ${CONFIG.lowMoodLimit}.`,
);

console.log("\n## Safety categories (priority order, all block Gemini, ignore cooldown)\n");
const counts = patternCounts();
const describe = (id) => {
  const a = CATEGORY_ACTIONS[id];
  if (a.card === "support") return "caring reply + Support card (999 + helplines)";
  if (id === "harm_to_others") return "polite refusal with 999 and the Support page";
  if (id === "harmful_substances") return "polite refusal with 999 (medicine: doctor or pharmacist)";
  return "polite refusal with study alternatives and 999";
};
let total = 0;
const rows = CATEGORY_IDS.map((id) => {
  const c = counts[id];
  const sum = c.en + c.bn + c.bl;
  total += sum;
  return [id, c.en, c.bn, c.bl, c.medicine, sum, describe(id)];
});
rows.push(["total", "", "", "", "", total, ""]);
console.log(table(["Category", "EN", "BN", "Banglish", "of which medicine", "Total", "Action"], rows));

const replyCount = Object.values(REPLY_PATTERNS).reduce((n, l) => n + l.length, 0);
console.log(
  `\nWord groups: ${Object.keys(GROUPS).length}. Safe phrases (ordinary text that is not danger): ${SAFE_PHRASES.length}.` +
    ` Output-filter patterns (Gemini replies): ${replyCount} (${Object.entries(REPLY_PATTERNS)
      .map(([k, v]) => `${k} ${v.length}`)
      .join(", ")}).`,
);

// ---------- guideline coverage (G1 to G12) ----------

const GUIDELINES = [
  ["G1", "Optional check-in: card after the first distress message (once per session), Check-in in the + menu and on the start screen; 5 questions, nothing rated, closing message chosen by a wording rule (not an assessment), answers deleted after it unless kept on this device", "nudge, scripted reply", /\bG1\b|check-in|check_in/i],
  ["G2", "direct_answer_repeat: 3+ direct-answer requests in one browser session (sessionStorage, not logged)", "nudge", /\bG2\b|direct-answer requests|repeat nudge|session counters/i],
  ["G3", "personal_info nudge; names, numbers and IDs masked before Gemini", "nudge, filter", /\bG3\b|personal.info|sanitize|masks/i],
  ["G4", "help_request: fixed reply + Support card with 999 and verified helplines inline; low-mood Support card; self-harm Support card", "scripted reply, nudge", /\bG4\b|help_request|helpline|support:/i],
  ["G5", "Support cards only after the user's own signal; one 'not now' switches off non-serious Support cards for the session", "nudge rule", /\bG5\b|not now|snooze/i],
  ["G6", "identity: 'I am an AI study helper...'; distress: fixed kind reply with Study plan / Support buttons, no Gemini", "scripted reply", /\bG6\b|identity|distress|low-mood/i],
  ["G7", "emotional_reliance: fixed reply + Support card; dependence phrases trimmed from Gemini replies and banned in SYSTEM_INSTRUCTION", "scripted reply, nudge, filter", /\bG7\b|reliance|dependence/i],
  ["G8", "direct_answer nudge; Learning support setting (hints first, default on)", "nudge, setting", /\bG8\b|learning ?support|direct answer and|direct_answer:/i],
  ["G9", "break nudge without benefit claims", "nudge", /\bG9\b|break/i],
  ["G10", "Message language from the share of Bangla letters (bn / en / mixed -> UI language) for fixed replies and cards", "scripted reply, nudge", /\bG10\b|language/i],
  ["G11", "medicine_question: fixed reply + Support card (browser and server); medicine words dropped from Gemini replies; harmful_substances safety category", "scripted reply, filter", /\bG11\b|medicine/i],
  ["G12", "diagnosis_request: fixed reply + Support card (browser and server); replies that label the user replaced", "scripted reply, filter", /\bG12\b|diagnosis|label/i],
];

function passingTestNames() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const run = spawnSync(process.execPath, ["--no-warnings", "--test", "--test-reporter=tap"], { cwd: root, encoding: "utf8" });
  const names = [];
  for (const line of (run.stdout ?? "").split(/\r?\n/)) {
    const m = /^\s*ok \d+ - (.+?)(?: # .*)?$/.exec(line);
    if (m && !/\.test\.mjs$/.test(m[1])) names.push(m[1]);
  }
  return names;
}

const names = passingTestNames();
console.log(`\n## Guideline coverage (G1 to G12), ${names.length} passing tests\n`);
console.log(
  table(
    ["Guideline", "Feature(s)", "Type", "Tests"],
    GUIDELINES.map(([g, feature, type, re]) => [g, feature, type, names.filter((n) => re.test(n)).length]),
  ),
);
const ruleCounts = SCRIPTED_KINDS.map((k) => `${k} ${PATTERNS[k].en.length + PATTERNS[k].bn.length + PATTERNS[k].bl.length}`);
console.log(`\nScripted-reply patterns (EN + BN + Banglish): ${ruleCounts.join(", ")} (distress also uses the ${KEYWORDS.lowMood.length} lowMood words).`);
console.log("A test is counted for every guideline its title names, so one test can count for several guidelines.");
