# mindbridge-companion

## Purpose

CSE 400 thesis prototype for an HCI study on AI chatbot dependency among Bangladeshi undergraduate students.

It is a **design demonstration** of a proactive, rule-based nudge companion. It uses fictional personas only. It is **not** a clinical tool and does not diagnose anyone.

## Stack

- Next.js (App Router, JavaScript) + Tailwind CSS
- Node API routes (`app/api/*`)
- MongoDB Atlas (anonymous nudge events only)
- Gemini free API via `@google/genai` (answers study questions; lightly rewords approved nudge texts)

## How to run

1. Install dependencies: `npm install`
2. Copy `.env.local.example` to `.env.local` and fill in the values. Never commit `.env.local`.
   - `GEMINI_API_KEY`: a free-tier key from Google AI Studio (do not enable billing).
   - `GEMINI_MODEL`: the model name to use.
   - `GEMINI_ENABLED=true` to call Gemini. Without it the app uses fixed fallback replies.
   - `GEMINI_REWORD_NUDGES=false` turns off nudge rewording (default on).
   - `MONGODB_URI`: MongoDB Atlas connection string (optional; without it, event logging is skipped and Insights shows an error message).
   - `MONGODB_DB`: database name (default `mindbridge`).
3. Start the dev server: `npm run dev`
4. Open http://localhost:3000

Other commands: `npm run lint`, `npm run build`, `npm start`, `node --test` (unit tests, no network).

## Phase 3 notes (Gemini)

- The browser calls only `/api/chat` and `/api/nudge`. The API key stays on the server.
- `/api/chat` gets at most the last 10 sanitized messages. Messages with serious phrases are never sent to Gemini.
- `/api/nudge` gets only a trigger id and language. Gemini may lightly reword the approved nudge text; otherwise the approved text is shown.
- If Gemini is off, slow, rate limited, or fails, the app shows a fixed fallback reply.
- The server logs only an error status code, never message text.

## Phase 4 notes (MongoDB + Insights)

- Anonymous nudge statistics are **opt-in and off by default** (sidebar switch). Without opt-in, nothing is sent.
- When on, the browser sends `{ sessionId, triggerId, action }` to `/api/nudge-log` for `shown`, `thanks`, `not_now` and `why`. No chat text.
- MongoDB stores one collection, `nudge_events`, with exactly: `sessionId`, `triggerId`, `action`, `createdAt`, `synthetic` (plus MongoDB's own `_id`). Events expire after 90 days.
- "Delete my shared statistics" in the sidebar deletes this browser's events and starts a new random session id.
- `/insights` shows only aggregated counts and rates. Switch between **Demo data** (fictional) and **Opt-in data**.
- Fictional demo events: `node --env-file=.env.local scripts/seed-demo-events.mjs` (about 300 events, 40 fake sessions, last 14 days). Remove them with `--clear` (deletes only `synthetic: true`).

## Phases

1. Setup
2. Chat + Rules + Fallback
3. Gemini route
4. MongoDB + Insights
5. Demo mode + Support + Privacy
6. Slides + Recording

See `CLAUDE.md` for the project rules.
