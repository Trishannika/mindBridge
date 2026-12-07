@AGENTS.md

# mindvero-companion: project rules

## Name
- Project name: "MindVero" / "MindVero Companion" (Bangla: মাইন্ড ভেরো). Fictional personas: Trisha (তৃষা), Karima (কারিমা), Tanim (তানিম); ids trisha, karima, tanim.
- Keep the old storage names so no data is lost: the `mindbridge.` and `mb_` localStorage keys, the account chat-key hash salt (`lib/auth.js` storageIdFor), the default database name and the folder/repo name. `lib/chatKeys.js` LEGACY_PERSONA_IDS migrates old demo chat keys once.

## Purpose
- Design demonstration of a proactive, rule-based nudge companion (CSE 400 thesis, HCI study on AI chatbot dependency among Bangladeshi undergraduate students).
- Not clinical. Not a diagnosis tool.

## Stack
- Next.js (JavaScript, App Router) + Tailwind CSS.
- Node API routes.
- MongoDB Atlas.
- Gemini free API.

## Architecture
- Rules run in the browser and decide which nudge appears. Gemini never decides this.
- The nudge card is rendered by our app as a separate component below the bot reply. It is never part of Gemini's answer text.
- Session time and local hour come from the browser timer and clock. Gemini does not know them.
- Gemini answers study questions (Phase 3). It receives only the last 10 sanitized messages (max 1000 characters each), never the full history. Messages with serious phrases are never sent to Gemini (checked in the browser AND on the server).
- Chat history is in localStorage only.
- All nudge texts live only in `data/nudgeTexts.js`. All trigger logic lives only in `lib/triggers.js`.
- How to add a trigger: see `docs/ADDING_A_TRIGGER.md`.

## Nudge logic
- Rules (`lib/rules.js` + `lib/triggers.js`) decide which nudge appears.
- Nudge cards show one of the 3 approved wording variants from `data/nudgeTexts.js` at once (`lib/fixedReplies.js`, never the same variant twice in a row in a conversation). The browser no longer calls `/api/nudge`; the route stays unchanged (it receives only the trigger id's approved text, never chat text, and returns the approved text if rewording fails, is invalid, or takes longer than its timeout).
- Fixed messages (safety replies, scripted replies, nudges, check-in intro and outro): a bold opening line, 2 to 4 short parts, a calm closing line that leaves the choice to the user, BN in the polite আপনি form, no emojis, no exclamation marks; 70 to 140 words for safety replies, 40 to 90 for the rest; 3 variants each. Tests: `lib/messageQuality.test.mjs`. Table: `docs/RULES.md` "Fixed messages".

## Gemini (Phase 3)
- Server only: `lib/gemini.js`, `lib/rateLimit.js`, `app/api/chat/route.js`, `app/api/nudge/route.js`. Never import `lib/gemini.js` from a client component.
- Browser calls only our API routes (`lib/chatProvider.js`). Never call Gemini from the browser.
- Env: `GEMINI_API_KEY`, `GEMINI_MODEL` (model name only from env, never hard-coded), `GEMINI_ENABLED` (must be `"true"`), `GEMINI_REWORD_NUDGES` (default `"true"`).
- `/api/chat`: validates input (max 10 messages, max 1000 characters, last one from the user), rate limit 20/min per IP, server-side serious-phrase block, 15 s timeout, `filterReply()` drops medicine/treatment words. Any failure returns a fallback flag; the browser then shows the fixed demo reply.
- `/api/nudge`: only the four known trigger ids, 4 s timeout, output under 200 characters with no banned words, otherwise the approved text unchanged.
- Logging: only `[gemini] chat|nudge failed: status=<code>`. Never log message text, prompts, replies, IPs, or the API key.
- Banned-word lists and `SYSTEM_INSTRUCTION` live in `lib/gemini.js`.

## Content limits
- Never diagnose, label, or score a person.
- No advice.
- Never suggest medicine or treatment.
- No causal claims (for example "AI use causes low mood").

## Nudge card
- Every nudge card has three buttons: thanks / not now / why did I see this.
- Settings > Nudges can hide break, try-it-first and privacy-warning CARDS (`lib/nudgePrefs.js`, applied in ChatView after the rules; display only). Support for serious topics and help_request are always shown and cannot be turned off.

## Settings
- Settings is a dialog (`components/SettingsDialog.js`, rows in `lib/settingsModel.js`). Keep the existing localStorage keys; new keys: `mindbridge.langPref`, `mindbridge.nudgePrefs`. Anonymous statistics stay OFF by default. Tests: `lib/settings.test.mjs`.

## Privacy and data
- Accounts store only email and password hash. Chat text and nudge events are never linked to an account.
- Never store chat text, names, or identifiers on the server or in the database (the account email is the only exception).
- Store only anonymous `nudge_events`: anonymous session id, trigger, shown, choice, time.
- The database has exactly TWO collections:
  - `nudge_events` (anonymous), with exactly these fields: `sessionId` (random UUID from the browser), `triggerId`, `action` (`shown` | `thanks` | `not_now` | `why`), `createdAt`, `synthetic`.
  - `users`, with exactly `email` (lowercase, unique index), `passwordHash` (bcryptjs, cost 10), `createdAt`. No name, no phone, no chat data. Only through `lib/users.js`.
  No other collections.
- Never store chat text, names, phone numbers, IP address, or user agent. Emails only in `users`.
- Logging is opt-in and OFF by default (sidebar switch, `lib/telemetry.js`). Without opt-in the browser sends nothing to `/api/nudge-log`.
- `lib/eventValidation.js` accepts exactly `{ sessionId, triggerId, action }` and rejects any extra field.
- Events expire after 90 days (TTL index on `createdAt`). Users can delete their shared events (DELETE `/api/nudge-log`), which also starts a new session id.
- `/api/insights` returns only aggregated counts. Never raw documents or session ids.
- Server logs only the error name and code (`[nudge-log] insert failed: <name> <code>`), never the request body or the URI. `/api/chat` never logs file names, file content or image data.
- Chat history lives in browser localStorage only, under a key per session (`lib/chatKeys.js`): `mb_chats_user_<hash of userId>` or `mb_chats_demo_<personaId>`. Switching account never shows another account's chats. Logout does not delete chats ("Clear chats on this device" in Settings does).
- Send Gemini at most the last 10 sanitized messages for a chat reply, and only the approved nudge text (no chat text) for nudge rewording.
- Sanitize names, phone numbers, and addresses first (`lib/sanitizer.js`).

## Accounts and sessions
- Packages: `bcryptjs` (password hash, cost 10) and `jose` (JWT). Server only: `lib/auth.js`, `lib/users.js`, `app/api/auth/*`, `proxy.js`. Never import them from a client component.
- Session = signed JWT (HS256) in the httpOnly, SameSite=Lax cookie `mb_session` (Secure in production). Accounts 7 days, demo personas 2 hours.
- Demo login (`POST /api/auth/demo { personaId }`) creates NO database user. Persona chats are read-only starting conversations marked "Demo".
- `proxy.js` (Next.js 16 name for middleware, logic in `lib/routeGuard.js`): every page except /login, /register, /privacy, /support needs a session. `/api/chat` and `/api/nudge` return 401 without one (checked in the routes too). Demo sessions do not see /insights unless DEMO_ONLY is on.
- Register and login: rate limit 10 per hour per IP, generic errors that never reveal whether an email exists. Never log emails, passwords or tokens; log only `[auth] register|login failed: <name> <code>`.
- `/api/auth/me` returns only `{ kind, email, storageId }` or `{ kind: "demo", personaId }`. Never `passwordHash` or the raw user id.
- `DELETE /api/auth/me` (Settings > Account > "Delete my account") deletes only the caller's own `users` record (id from the session cookie, never from the request), needs an account session (401 without, 403 for demo), rate limit 5 per hour per IP, clears the cookie. Browser chats are not touched.

## Secrets
- `GEMINI_API_KEY` stays on the server only.
- Never use `NEXT_PUBLIC_` for secrets.
- `AUTH_SECRET` (at least 32 random characters) stays on the server only. Never commit `.env`.
- `MONGODB_URI` and `MONGODB_DB` stay on the server only (`lib/mongodb.js`). Never import `lib/mongodb.js` from a client component.
- Do not enable billing.
- Never create `.env.local` with real values. Use `.env.local.example` as the template.

## Demo data
- Demo and Insights use fictional personas and demo data only (`data/personas.js`).
- Fictional Insights events are created by `scripts/seed-demo-events.mjs` with `synthetic: true`. Its `--clear` flag deletes only `synthetic: true` documents.
- The Insights page always shows a banner saying which dataset is shown; the synthetic one says it is fictional, not real students, not real results.
- No real student text goes to Gemini.

## Two modes
- **Real chat** (local or authorised use): "/" is a normal study chat answered by Gemini. Rules run silently on every user message (`lib/chatTurn.js` -> `lib/rules.js`) and the nudge card appears below the bot reply. Gemini never decides the nudge.
- **Public demo** (`DEMO_ONLY=true` + `NEXT_PUBLIC_DEMO_ONLY=true`): Gemini is never called; typing on "/" is disabled; visitors use `/demo`.
- Real student text must NOT be sent to Gemini in any public deployment. Every public link runs with `DEMO_ONLY=true`.
- Persona text (`data/personas.js`) is used only on `/demo` and the login cards. Persona sessions get read-only seeded conversations from `data/personaDemos.js` (`lib/personaDemos.js`): never sent to Gemini or any API, no telemetry. Cards and fixed replies are referenced by id (never copied text); unknown ids fail the build and tests. Bump `DEMO_SEED_VERSION` after editing the seeds.
- Main UI wording: no "demo" except on `/demo`, the "Persona demo" link, DEMO_ONLY notices, and the Insights "Demo data" dataset label (fictional data must stay labelled).
- Keep these safety lines: the muted line under the input ("MindVero can make mistakes. It is not a medical or counselling service. Please do not enter personal information.", BN + EN) and the full disclaimer on the Privacy page. The Support link stays in the sidebar.
- Gemini fallback line: "I could not answer just now. Please try again in a moment." (`lib/chatProvider.js`).

## Chat features and attachments
- `GET /api/config` returns only `{ modelLabel, geminiEnabled, demoOnly, allowImages }`. The model label is derived from `GEMINI_MODEL` (`lib/appConfig.js`); never hard-code a model name in the UI. "Fallback mode" when Gemini is off or DEMO_ONLY is on.
- Text files: .txt/.md/.csv, max 100 KB, masked with `analyze()` (`lib/sanitizer.js`), max 4000 characters (`lib/attachments.js`). The server validates again and sends the text to Gemini only inside the untrusted file block (`buildFileBlock` in `lib/gemini.js`).
- A serious phrase in file text blocks Gemini (browser AND server) and shows only the Support card. Personal information in a file shows the personal_info nudge.
- **Image upload must stay OFF in any public deployment** (`ALLOW_IMAGE_UPLOAD` empty). When on: JPEG/PNG max 4 MB in the browser, re-encoded to JPEG 1024px quality 0.8 (drops EXIF/GPS); the server accepts only image/jpeg up to 1.5 MB, one image, never retried. A privacy confirm dialog appears before every image. Never claim that anything was detected in an image.
- All attachments are disabled when DEMO_ONLY is on.
- Image data is never stored (not in localStorage, not on the server). Only the masked file text is kept with the chat in localStorage (for Regenerate).
- Temporary chats are never written to localStorage. Rules, session timer and counters work as usual.
- No streaming. New replies are only revealed word by word in the browser (max 2 s, off with reduced motion); the nudge card shows after the reveal.
- Response style: `/api/chat` accepts only `length` (short | balanced | detailed) and `tone` (friendly | formal), validated in `lib/responseStyle.js`; the style line is built from fixed sentences and the safety rules in `SYSTEM_INSTRUCTION` always take priority.
- Editing the last user message sends it again through the normal flow (rules + serious-phrase block). Feedback (thumbs), pins and the style live in localStorage only (`mindbridge.feedback`, `mindbridge.pinnedChats`, `mindbridge.responseStyle`). Markdown export is generated in the browser; no network call.

## Public demo mode (DEMO_ONLY)
- `DEMO_ONLY=true` (server): `/api/chat` and `/api/nudge` always return the fallback / approved text and never call Gemini. Enforced on the server (`geminiConfig().demoOnly` in `lib/gemini.js` and in both routes).
- `NEXT_PUBLIC_DEMO_ONLY=true` (browser, not a secret, inlined at build time): the chat input on "/" is disabled with a note and a button to `/demo`. Set both to the same value.
- The statistics switch stays available in demo mode.

## Demo page
- Personas live only in `data/personas.js`, all labelled "Fictional persona, not a real student". No self-harm content.
- The nudge for each step comes from the real `evaluate()` (`lib/demo.js` runs `lib/rules.js`). Never hard-code a nudge. `lib/demo.test.mjs` checks every step's `expectedTrigger` in BN and EN.
- Demo bot replies are scripted and never call Gemini. Demo nudge events are sent only if the statistics switch is on.

## Support page
- Only helplines the project owner has verified.
- Helplines live only in `data/helplines.js` and are shown through `helplineView()` (`lib/helplines.js`). Entries without a number show "Details to be added by the research team."
- Wording: "Checked against the organisation's own page on <date>". Never say "certified".
- Do not list Shastho Batayon 16263 or NIMH.
- TODO: re-verify Moner Jotno (source: UNB news report, November 2024) before final submission.
- The UAP DSW number, hours, and room stay EMPTY until the project owner provides them.
- Never invent a phone number.

## UI
- UI language: Bangla and English.

## Workflow
- Work phase by phase. Do not start the next phase unless the project owner says so.
- Phases: 1 Setup, 2 Chat + Rules + Fallback, 3 Gemini route, 4 MongoDB + Insights, 5 Demo mode + Support + Privacy, 6 Slides + Recording.
- Do not run `git commit`. The project owner commits.
