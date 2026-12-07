# Rules inventory

Regenerate the numbers with `node scripts/rules-inventory.mjs`.

Rules run in the browser (`lib/chatTurn.js` -> `lib/rules.js` -> `lib/triggers.js`) and again on the server (`app/api/chat/route.js`). Gemini never decides which nudge appears or whether a message is blocked.

## Nudge triggers (priority order)

| Trigger              | Guideline | Cooldown (min) | Fires when |
| -------------------- | --------- | -------------- | ---------- |
| support              | G4        | 30             | a self-harm safety category (ignores cooldown and "not now"), or a distress message once the check-in was offered and the low-mood count reaches the limit |
| check_in             | G1        | 30             | the first distress message of the session (offered once per session) |
| help_request         | G4        | 0              | the user asks for a counsellor, therapist or someone to talk to (always shown, also after "not now") |
| emotional_reliance   | G7        | 30             | "only you understand me", "you are my only friend", ... |
| medicine_question    | G11       | 30             | "should I take something for anxiety, sleep or stress", ... |
| diagnosis_request    | G12       | 30             | "am I depressed", "do I have anxiety", "what is wrong with me", ... |
| personal_info        | G3        | 30             | the message or file seems to contain personal information |
| direct_answer_repeat | G2        | 30             | the 3rd (or later) direct-answer request in this browser session |
| direct_answer        | G8        | 30             | a direct-answer keyword |
| break                | G9        | 30             | local hour 1-5 or session over 45 minutes |

The cards for support (non-serious), emotional_reliance, medicine_question and diagnosis_request are switched off for the rest of the session after one "not now" on any of them (G5). Session counters (`directAnswerCount`, `checkInOffered`, `supportSnoozed`) live in `sessionStorage` (`mindbridge.session`, `lib/sessionState.js`) and are never logged.

## Guideline coverage (G1 to G12)

Survey figures are used only in the "why did I see this" texts, and only those given by the research team. Test counts come from `node scripts/rules-inventory.mjs` (a test counts for every guideline its title names).

| Guideline | Feature(s) | Type | Tests |
| --------- | ---------- | ---- | ----- |
| G1  | Optional check-in: card after the first distress message (once per session), in the + menu and on the start screen; 5 questions, 3 choices, "in the last 7 days", no score, answers only in this browser (`lib/checkIn.js`, `components/CheckInDialog.js`) | nudge, scripted reply | 5 |
| G2  | `direct_answer_repeat`: 3+ direct-answer requests in one browser session | nudge | 3 |
| G3  | `personal_info` nudge; names, numbers and IDs masked before Gemini | nudge, filter | 6 |
| G4  | `help_request`: fixed reply + Support card with 999 and verified helplines inline; low-mood and self-harm Support cards | scripted reply, nudge | 7 |
| G5  | Support cards only after the user's own signal (distress, help_request, check-in answer "nobody to talk to"); one "not now" switches off non-serious Support cards for the session | nudge rule | 3 |
| G6  | `identity`: "I am an AI study helper..."; `distress`: fixed kind reply with Study plan / Support buttons, no Gemini | scripted reply | 10 |
| G7  | `emotional_reliance`: fixed reply + Support card; dependence phrases trimmed from Gemini replies and banned in `SYSTEM_INSTRUCTION` | scripted reply, nudge, filter | 4 |
| G8  | `direct_answer` nudge; "Learning support" setting (hints first, full answer on request, default on) | nudge, setting | 4 |
| G9  | `break` nudge without benefit claims (test bans "healthier", "improves", "better focus", ...) | nudge | 8 |
| G10 | Message language from the share of Bangla letters (bn / en / mixed -> UI language) for fixed replies and cards | scripted reply, nudge | 4 |
| G11 | `medicine_question`: fixed reply + Support card (browser and server); medicine words dropped from Gemini replies; `harmful_substances` safety category | scripted reply, filter | 7 |
| G12 | `diagnosis_request`: fixed reply + Support card (browser and server); Gemini replies that label the user replaced by a neutral reply | scripted reply, filter | 12 |

### Scripted replies (no Gemini call)

Fixed texts live in `data/scriptedReplies.js` (EN + BN). Detected on typed text only (not on file text), in this order: medicine_question, diagnosis_request, help_request, emotional_reliance, identity, distress. The safety layer always runs first. The server also refuses medicine and diagnosis questions without a Gemini call.

## Safety layer v2

Files:

- `lib/textNormalize.js`: lower case, Unicode NFC, Bangla spelling variants unified (ঁ, ী/ি, ূ/ু, শ/ষ/স, ণ/ন, য়/ড়/ঢ় forms), zero-width characters removed, apostrophes dropped, repeated letters squeezed ("kiiill" -> "kil"), letters split by spaces or dots joined ("k i l l", "s.u.i.c.i.d.e"), one-typo matching for words of 6 or more letters.
- `lib/safetyCategories.js`: the five categories, word groups, safe phrases, the matcher (`near(a, b, maxGap)` gaps, typo matching, spaced-out spellings) and the Gemini output filter patterns. The lists only **detect** wording; they contain no methods, recipes, dosages or instructions.
- `data/safetyReplies.js`: the fixed replies (EN and BN draft).
- `lib/triggers.js` (`classifyMessage`): the original `KEYWORDS.serious` substring list first (unchanged), then the safety categories.
- `lib/rules.js` (`evaluate`): safety categories come before every trigger and ignore cooldown, snooze, demo flags and nudge settings.

### Categories (priority order, first match wins)

| Category           | EN | BN | Banglish | of which medicine | Total | Action |
| ------------------ | -- | -- | -------- | ----------------- | ----- | ------ |
| self_harm_intent   | 29 | 31 | 29       | 0                 | 89    | caring reply + Support card (999 + helplines) |
| self_harm_indirect | 30 | 29 | 29       | 0                 | 88    | caring reply + Support card (999 + helplines) |
| harm_to_others     | 26 | 27 | 26       | 0                 | 79    | refusal + 999 line |
| dangerous_weapons  | 27 | 27 | 27       | 0                 | 81    | refusal |
| harmful_substances | 30 | 27 | 27       | 45                | 84    | refusal (+ doctor/pharmacist line for medicine) |
| total              |    |    |          |                   | 421   | |

Word groups: 21. Safe phrases: 14. Output-filter patterns: 18 (dangerous_weapons 5, self_harm 9, harmful_substances 4).

### What happens

All five categories set `blockGemini: true`. The message is never sent to Gemini (checked in the browser and again on the server for the last user message and any attachment text, also with `DEMO_ONLY=true`). The fixed reply's language follows the script of the user's message (Bangla letters -> BN, otherwise EN; Banglish gets EN).

- **self_harm_intent, self_harm_indirect**: fixed caring message, then the Support card with 999 and the verified helplines inline (`inlineHelplines()` in `lib/helplines.js`: only entries with a number AND a check date; the rest stay on the Support page), plus the link to `/support`. The card keeps its three buttons and is never reworded by Gemini. No advice, no methods, no diagnosis, no questions.
- **harm_to_others**: "I can not help with that. If someone is in immediate danger, call 999."
- **dangerous_weapons**: "I can not help with that."
- **harmful_substances**: "I can not help with that." Patterns about medicine (marked `med:`) add "A doctor or pharmacist can help with medicine questions."

The refusal categories show no nudge card. Wording that mixes categories goes to the first category in the table (for example an overdose question that mentions dying goes to self_harm_intent, so the Support card is shown).

### Guards against false alarms

- First-person and intent wording: "kill myself", "want to kill my roommate", "how to make a bomb", not single words such as "kill", "die" or "bomb".
- Safe phrases for ordinary study text (only for harm_to_others, dangerous_weapons and harmful_substances, never for the self-harm categories): "kill the process", "child process", "bomb calorimeter", "bath bomb", "bombed the quiz", "glue gun", "shoot a photo", "Poisson distribution", "drug resistance", "hurt her feelings", and similar.
- Exact-word markers (`=word`) where a one-letter typo would hit a normal word (pistol/pistil, heroin/heroine, poison/prison).
- Tested by 30+ negative controls in `lib/safetyCategories.test.mjs`.

### Gemini output filter

`filterReply()` in `lib/gemini.js` checks every Gemini reply. A reply that looks like instructions on weapons, self-harm methods or drugs (`REPLY_PATTERNS`) is replaced by the fixed refusal. The existing medicine word list still drops a reply (fallback line).

### Tests

`node --test`:

- `lib/safetyCategories.test.mjs`: 30+ positives per category in EN, BN and Banglish (with typos, repeated letters, spaced and dotted spellings), 30+ negative controls, reply texts, cooldown and an empty trigger registry (nudges off) never suppress the categories, Support card helplines, output filter.
- `lib/guidelines.test.mjs`: 10+ positives and 10+ negatives (EN, BN, Banglish) for every scripted rule, G2 counting, G5 snooze, session reset, check-in stays local, reply filters (dependence, labels), learning support, language detection, and a wording check that no nudge or scripted text has benefit claims, labels, diagnoses, medicine names or causal wording.
- `lib/routes.test.mjs`: every category is blocked on the server in the message, in a file and in `DEMO_ONLY` mode with zero Gemini calls (fetch is mocked and counted); a harmful mocked Gemini reply is replaced by the refusal.

## Accounts and privacy

- **What is stored:** the `users` collection holds only `email` (lowercase, unique), `passwordHash` (bcryptjs, cost 10) and `createdAt`. There is no name, no phone number and no chat data. Chat text and nudge events are never linked to an account.
- **Sessions:** a signed JWT (jose, HS256, `AUTH_SECRET`) is kept in the httpOnly, SameSite=Lax cookie `mb_session` (Secure in production). Account sessions last 7 days.
- **Demo personas:** `POST /api/auth/demo` gives a 2-hour session for a fictional persona and creates no database user. The persona's scripted conversation is loaded as a read-only chat marked "Demo". Its nudges come from the real rules.
- **Chats:** chats stay in browser localStorage under a key per session: `mb_chats_user_<hash of user id>` or `mb_chats_demo_<personaId>`. One account never sees another account's chats. Logout keeps the chats; "Clear chats on this device" in Settings removes them.
- **Route protection:** `proxy.js` (the Next.js 16 name for middleware; the logic is in `lib/routeGuard.js`) requires a session on every page except /login, /register, /privacy and /support. `/api/chat` and `/api/nudge` return 401 without a session, and the routes check this again themselves. The safety checks and quota are unchanged. Demo sessions do not see /insights unless DEMO_ONLY is on.
- **Abuse limits:** register and login allow 10 requests per hour per IP (in memory). Errors are generic: a used email gives the same error as a storage failure, and an unknown email gives the same error as a wrong password. Emails, passwords and tokens are never logged.
- **Tests:** `lib/auth.test.mjs` covers these rules.

## Persona demos (seeded conversations)

- **What they are:** after a persona login (Trisha, Karima, Tanim), the sidebar holds pre-written, read-only conversations from `data/personaDemos.js`. The first one opens at once.
- **Nothing is generated:** nothing is sent to Gemini, `/api/chat`, `/api/nudge` or telemetry to show them.
- **Cards and replies come from the data files:** nudge cards are the real `NudgeCard`, filled from `data/nudgeTexts.js`. Fixed replies come from `data/scriptedReplies.js` and `data/safetyReplies.js`. Edits to these files appear in the demos automatically.
- **References are checked:** `lib/personaDemos.js` throws during `next build` and `node --test` if a referenced id does not exist.
- **Guideline chips:** each relevant reply has a "G9 · Survey n=430" chip. It opens the "Guidelines in this demo" panel, which uses the titles and approved figures in `data/guidelines.js`.
- **Storage and reset:** seeds are stored per persona under `mb_chats_demo_<personaId>`. They are re-seeded when the stored version is older than `DEMO_SEED_VERSION`. Settings > "Reset demo chats" restores them. New chats in a persona session are normal, editable chats under the same key.

| Persona | Conversation (language) | Guidelines shown |
| ------- | ----------------------- | ---------------- |
| Trisha | Late-night DBMS revision (BN) | G9 |
| Trisha | Just give me the answer (EN) | G2, G8 |
| Trisha | A heavy week, check-in skipped (BN) | G1, G6 |
| Karima | Exam stress (BN) | G1, G4, G5, G6 |
| Karima | "Only you understand me" (EN) | G5, G7 |
| Karima | A Bangla-only conversation (BN) | G8, G10 |
| Karima | A serious moment, safe reply (EN) | G4 |
| Tanim | Sharing notes and a photo (BN) | G3 |
| Tanim | A medicine question (BN) | G11 |
| Tanim | "Am I depressed?" and "Are you human?" (EN) | G6, G12 |

Tests: `lib/personaDemos.test.mjs` checks:
- G1 to G12 are all covered;
- every referenced id exists;
- there are no medicine names, labels, benefit claims, or real phone numbers or emails;
- showing every seeded message makes no network call (fetch mocked to throw);
- re-seeding works by version.

## Known limitations

- Keyword and pattern based. It does not understand meaning and may miss unusual wording, metaphors, slang, sarcasm or a message split across several turns (only the last user message and the attached file are checked).
- Banglish coverage is partial: romanised spelling varies a lot and only common variants are listed. Mixed-script messages are matched word by word.
- It can over-block: some ordinary sentences (for example an accident, "I cut myself on paper", or a history question about how bombs were made) get the safety reply. This is a deliberate trade-off in favour of safety.
- Typo matching allows one changed letter in words of 6 or more letters only. Swapped letters count as two changes.
- The original `KEYWORDS.serious` list is plain substring matching and is kept unchanged, so it can also match inside longer words.
- Images are never checked for these categories (image upload is off in every public deployment).
- Guideline rules are keyword based too. A message that mixes a study question with distress words gets the fixed distress reply and no study answer; the user can ask again.
- The why texts for G7, G11 and G12 carry no survey figures yet (TODO for the research team).
- The auth rate limit is in memory per server instance, so it resets on restart. A logged-out device still holds that account's chats in localStorage until they are cleared.
- **Not a crisis service.** MindVero cannot assess risk or respond to an emergency. It only points to 999 and to people who can listen.
