# mindvero-companion

## Purpose

CSE 400 thesis prototype for an HCI study on AI chatbot dependency among Bangladeshi undergraduate students.

It is a **design demonstration** of a proactive, rule-based nudge companion. It uses fictional personas only. It is **not** a clinical tool and does not diagnose anyone.

## Stack

- Next.js (App Router, JavaScript) + Tailwind CSS
- Node API routes (`app/api/*`)
- MongoDB Atlas (anonymous nudge events only)
- Gemini free API via `@google/genai` (answers study questions; nudge cards use fixed approved texts with 3 wording variants)

## How to run

1. Install dependencies: `npm install`
2. Copy `.env.local.example` to `.env.local` and fill in the values. Never commit `.env.local`.
   - `GEMINI_API_KEY`: a free-tier key from Google AI Studio (do not enable billing).
   - `GEMINI_MODEL`: the model name to use.
   - `GEMINI_ENABLED=true` to call Gemini. Without it the app uses fixed fallback replies.
   - `GEMINI_REWORD_NUDGES=false` turns off rewording in `/api/nudge` (default on). The app itself no longer calls that route: nudge cards show one of 3 approved variants.
   - `MONGODB_URI`: MongoDB Atlas connection string (optional; without it, event logging is skipped and Insights shows an error message).
   - `MONGODB_DB`: database name (default `mindbridge`).
   - `DEMO_ONLY=true` and `NEXT_PUBLIC_DEMO_ONLY=true`: public demo mode (see below). Set both to the same value; rebuild after changing `NEXT_PUBLIC_DEMO_ONLY`.
   - `ALLOW_IMAGE_UPLOAD=true`: allows image upload in the chat (local or authorised use only). Keep it empty in any public deployment. It is ignored when `DEMO_ONLY=true`.
3. Start the dev server: `npm run dev`
4. Open http://localhost:3000

Other commands: `npm run lint`, `npm run build`, `npm start`, `node --test` (unit tests, no network).

## Phase 3 notes (Gemini)

- The browser calls only `/api/chat` and `/api/nudge`. The API key stays on the server.
- `/api/chat` gets at most the last 10 sanitized messages. Messages with serious phrases are never sent to Gemini.
- `/api/nudge` gets only a trigger id and language. Gemini may lightly reword the approved nudge text; otherwise the approved text is returned. The browser no longer calls it (see `docs/RULES.md`, "Fixed messages").
- If Gemini is off, slow, rate limited, or fails, the app shows a fixed fallback reply.
- The server logs only an error status code, never message text.

## Phase 4 notes (MongoDB + Insights)

- Anonymous nudge statistics are **opt-in and off by default** (sidebar switch). Without opt-in, nothing is sent.
- When on, the browser sends `{ sessionId, triggerId, action }` to `/api/nudge-log` for `shown`, `thanks`, `not_now` and `why`. No chat text.
- MongoDB stores one collection, `nudge_events`, with exactly: `sessionId`, `triggerId`, `action`, `createdAt`, `synthetic` (plus MongoDB's own `_id`). Events expire after 90 days.
- "Delete my shared statistics" in the sidebar deletes this browser's events and starts a new random session id.
- `/insights` shows only aggregated counts and rates. Switch between **Demo data** (fictional) and **Opt-in data**.
- Fictional demo events: `node --env-file=.env.local scripts/seed-demo-events.mjs` (about 300 events, 40 fake sessions, last 14 days). Remove them with `--clear` (deletes only `synthetic: true`).

## Two modes

| Mode | Settings | Who | What happens |
|---|---|---|---|
| **Real chat** | `DEMO_ONLY` empty or `false`, `GEMINI_ENABLED=true` | Local or authorised use only | "/" is a normal study chat. Gemini answers (last 10 sanitized messages). The rules run silently on every message and show a nudge card **below** the reply when a trigger matches. |
| **Public demo** | `DEMO_ONLY=true` and `NEXT_PUBLIC_DEMO_ONLY=true` | Any public link | Gemini is never called (enforced on the server). Typing on "/" is disabled; visitors use the fictional personas at `/demo`. |

**Important:** real student text must not be sent to Gemini in any public deployment. Every public link must run with `DEMO_ONLY=true`.

- The rules engine (`lib/rules.js`, `lib/triggers.js`, run per message through `lib/chatTurn.js`) decides the nudge. Gemini never decides it, and the nudge text is never part of Gemini's answer.
- A serious phrase shows only the Support card, and the message is never sent to Gemini (checked in the browser and again on the server).
- If Gemini fails or the quota is used up, the chat shows: "I could not answer just now. Please try again in a moment." The nudge logic keeps working.
- The persona demo (`/demo`) is separate: its scripted, fictional conversations never mix into the real chat.

## Chat features

- **Model chip** under the input, from `GET /api/config` (label derived from `GEMINI_MODEL`, or "Fallback mode").
- **Attach menu** ("+"): text files (.txt, .md, .csv, max 100 KB; personal information is masked and the chip lists what was hidden; max 4000 characters sent) and, only with `ALLOW_IMAGE_UPLOAD=true`, one JPEG/PNG image per message (re-encoded in the browser to strip EXIF/GPS, with a privacy confirm dialog). Drag and drop works for files.
- Stop while waiting, Regenerate on the last reply (uses one request), copy, hover timestamps, toasts.
- Sidebar search and inline rename. Temporary chat (top bar): not saved, gone when the page closes.
- Character counter after 800 of 1000 characters.
- Replies are revealed word by word (click or Esc shows all). Edit the last message (uses one request), thumbs up/down (stored only in this browser).
- Chat menu ("..."): Rename, Pin (Pinned group above Today), Export chat (Markdown, made in the browser), Delete.
- Settings: response style presets (length Short / Balanced / Detailed, tone Friendly / Formal).
- `Ctrl+K` searches chat titles and messages (local only); `?` lists the keyboard shortcuts.
- Shortcuts: `/` focuses the input, `Ctrl+Shift+O` starts a new chat.
- First-visit notice (shown once). Settings: language, theme, text size (Small / Medium / Large for projectors), statistics switch, clear all chats.

## Phase 5 notes (Demo, Support, Privacy, DEMO_ONLY)

- **DEMO_ONLY flag.** With `DEMO_ONLY=true` the server never calls Gemini: `/api/chat` returns the fallback and `/api/nudge` returns the approved text. With `NEXT_PUBLIC_DEMO_ONLY=true` the chat input on "/" is disabled and points visitors to `/demo`. The statistics switch stays available.
- **Demo page (`/demo`).** Three fictional personas (`data/personas.js`). Next, Auto-play and Reset. The side panel "What the rules saw" shows the hour, session minutes, detected flags, the trigger that fired, its guideline and the survey line. Each nudge is computed by the real rules (`lib/demo.js` -> `lib/rules.js`), and bot replies are scripted.
- **Support page (`/support`).** Helplines from `data/helplines.js`, plus a separate emergency box (999). The UAP DSW entry is empty on purpose and shows "Details to be added by the research team."
  - **TODO: re-verify Moner Jotno before final submission** (current source: a UNB news report from November 2024).
  - TODO: fill in SHOJON's `checkedOn` date.
- **Privacy page (`/privacy`).** Explains what stays in the browser, what the database stores (only with the switch on), what goes to Gemini and what is never stored. Includes the statistics switch and "Delete everything" (with a confirmation step).

## Phases

1. Setup
2. Chat + Rules + Fallback
3. Gemini route
4. MongoDB + Insights
5. Demo mode + Support + Privacy
6. Slides + Recording

See `CLAUDE.md` for the project rules.
