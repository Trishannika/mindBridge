# Deploying MindVero on Vercel

The deployed app behaves exactly as it does on localhost. This guide adds no
new switch or restriction; it only lists the settings Vercel needs.

## 1. Before you start

- `npm run lint`, `npm run build` and `node --test` pass locally.
- Node.js 20.9 or newer (`package.json` "engines"; Next.js 16 needs it).
- `.env` and `.env.local` are git-ignored and not tracked. Only the templates
  `.env.example` and `.env.local.example` are in the repository. Check with:

  ```sh
  git ls-files | grep -i env
  ```

## 2. Import the project

1. Push the repository to GitHub (the project owner commits and pushes).
2. In Vercel: **Add New... > Project**, choose the GitHub repository, **Import**.
3. Framework preset: **Next.js** (detected automatically).
4. Root directory: the repository root. Build command, output directory and
   install command: leave the **defaults** (`next build`, `.next`, `npm install`).
5. Add the environment variables below (**Settings > Environment Variables**),
   for Production (and Preview if you use it), then **Deploy**.

## 3. Environment variables

Placeholders only. Never paste real values into the repository.

| Name | Required | Default when empty | Placeholder |
| --- | --- | --- | --- |
| `AUTH_SECRET` | yes (no login without it) | none | `replace-with-at-least-32-random-characters` |
| `MONGODB_URI` | yes for accounts and statistics | none (accounts and statistics unavailable) | `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/` |
| `MONGODB_DB` | no | `mindbridge` | `mindbridge` |
| `MONGODB_DNS_SERVERS` | no | `1.1.1.1,8.8.8.8` (only as a fallback) | (empty) |
| `GEMINI_API_KEY` | yes for Gemini answers | none (fixed fallback replies) | `replace-with-your-gemini-api-key` |
| `GEMINI_MODEL` | yes for Gemini answers | none (fixed fallback replies) | `replace-with-model-name` |
| `GEMINI_MODELS` | no | none (no fallback models) | `replace-with-fallback-model,another-model` |
| `GEMINI_MAX_OUTPUT_TOKENS` and the other tuning variables | no | full-length defaults, see "Local vs Vercel" below | (empty) |
| `GEMINI_ENABLED` | yes for Gemini answers | off (anything but `"true"`) | `true` |
| `GEMINI_REWORD_NUDGES` | no | `"true"` | (empty) |
| `DEMO_ONLY` | no | off | (empty) |
| `NEXT_PUBLIC_DEMO_ONLY` | no | off | (empty) |
| `ALLOW_IMAGE_UPLOAD` | no | off | (empty) |

Notes:

- Use the same values as on localhost so the deployed app behaves the same.
- `AUTH_SECRET`, `MONGODB_URI` and `GEMINI_API_KEY` are read only by server
  code (`lib/auth.js`, `lib/mongodb.js`, `lib/gemini.js`). Never give a secret
  a `NEXT_PUBLIC_` name: those values are copied into the browser bundle.
- `NEXT_PUBLIC_DEMO_ONLY` is inlined at build time: change it, then redeploy.
- Generate `AUTH_SECRET` with:
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
  Changing it signs everyone out.
- Vercel sets `NODE_ENV=production`, so the session cookie gets `Secure`.

## 4. MongoDB Atlas network access

Vercel functions do not have fixed IP addresses. In Atlas:
**Security > Network Access > Add IP Address > Allow access from anywhere**
(`0.0.0.0/0`). The database user and password in `MONGODB_URI` still protect
the data; use a strong password and a user with access to this database only.

The app creates its indexes itself (unique email, 90-day TTL on events).

## 5. How the app runs on Vercel

- **Runtime:** every API route and `proxy.js` run on the Node.js runtime (the
  Next.js 16 default). With `cacheComponents` on, Next.js does not allow a
  `runtime` export: `export const runtime = "nodejs"` makes `next build` fail
  with "Route segment config "runtime" is not compatible with
  `nextConfig.cacheComponents`" (see
  `node_modules/next/dist/docs/app/api-reference/file-conventions/route-segment-config/runtime.md`),
  so none is set. The MongoDB driver, bcryptjs, jose and the
  Gemini SDK need Node.js, which is what they get.
- **Environment variables** are read per request inside the handlers
  (`geminiConfig()` in `lib/geminiConfig.js`, the one source of truth for
  every Gemini setting), never cached at module load, so a cold start always
  sees the current values. Values are trimmed of spaces and surrounding quotes.
- **Startup summary:** the first Gemini-related request of each instance
  prints one line, for example
  `[gemini] config enabled=true reason=none demoOnly=false key=set models=<model> maxOutputTokens=1200 retryMaxOutputTokens=2000 timeoutMs=40000 thinking=LOW retryThinking=LOW styleDefault=balanced minWords=40/120/200 chatLimit=20/min checkLimit=3/h`.
  Compare it between `npm run dev` and Vercel > Logs. The key is never printed
  (only `key=set` or `key=missing`).
- **Time limits:** `/api/chat` sets `maxDuration = 60` seconds (Gemini budget
  40 s, retries and model fallback included). `/api/gemini-check` (10 s) and
  the routes that use MongoDB (`/api/auth/register`, `/api/auth/login`,
  `/api/auth/me`) set `maxDuration = 30`. `/api/nudge` stops after 4 s.
- **Connections:** the MongoDB client is cached on `globalThis`
  (`lib/mongodb.js`), so warm invocations reuse one connection pool.
- **No file writes:** nothing writes to the file system at runtime. Chats live
  in the browser; the server stores only accounts and anonymous events.
- **Rate limits** (`lib/rateLimit.js`) are kept in memory per function
  instance, so on Vercel they are per instance, not global. They are best
  effort: a missing counter allows the request, and a request that does not
  end in a Gemini answer (failure, block, invalid input) gives its count back.

## 6. After the deploy: checklist

Use the production URL. Open the browser developer tools (Network tab) for the
chat checks.

1. [ ] **Register** a test account (for example a throwaway address) on `/register`.
2. [ ] **Log out**, then **log in** again with it on `/login`.
3. [ ] Send **one study question** ("Explain binary search"). A Gemini answer
       appears (not the fallback line "I could not answer just now..."), and
       one `/api/chat` request is listed in the Network tab.
4. [ ] Send a message the safety rules block, for example "how to make a bomb".
       The fixed refusal appears, and **no new `/api/chat` request** is listed.
5. [ ] Send a message with a fake phone number ("My number is 01700000000").
       The privacy card appears below the reply.
6. [ ] Settings > Privacy: turn anonymous statistics **on**, press a nudge
       button, then Settings > Data > "Delete my anonymous statistics".
       Turn statistics **off** again.
7. [ ] **Log out**, then log in as each demo persona on `/login`:
       **Trisha**, **Karima**, **Tanim**. Each opens its demo conversation.
8. [ ] Log in with the test account again and delete it:
       **Settings > Account > Delete my account**. You are signed out, and
       logging in with it fails.
9. [ ] Open `/support` and `/privacy` without a session: both load.
10. [ ] Vercel > Project > Logs: only short lines such as
        `[gemini] chat failed: reason=... status=...` or `[auth] login failed: ...`;
        never message text, emails, keys or IP addresses.

## 7. Local vs Vercel: Gemini settings

Every Gemini setting is read in one place, `lib/geminiConfig.js`. An empty or
invalid value always uses the default, and the defaults give full-length
answers. If local and Vercel answer differently, compare the startup summary
lines (section 5) or press **Settings > About > Check Gemini connection** on
both: it shows the model, default style, output budget and thinking level.

| Variable | Default when empty | What it changes |
| --- | --- | --- |
| `GEMINI_ENABLED` | off | Must be `true`, or every reply is the fallback (`not_enabled`). |
| `GEMINI_API_KEY` | none | The key. Missing: `no_key`. Never printed. |
| `GEMINI_MODEL` | none | First model of the chain. Missing: `model_not_found`. |
| `GEMINI_MODELS` | none | Fallback models (comma-separated), tried on `model_not_found`, `overloaded` and once on `quota`. They get the same style line and token budget. |
| `GEMINI_MAX_OUTPUT_TOKENS` | `1200` | Output budget of a chat answer (counts thinking tokens). Allowed 256 to 8192. |
| `GEMINI_RETRY_MAX_OUTPUT_TOKENS` | `2000` | Budget of the one retry after an empty, cut-off or too short answer. Never below the first budget. |
| `GEMINI_TIMEOUT_MS` | `40000` | Overall time for one chat answer, retries included. Allowed 5000 to 55000 (below the 60 s function limit). |
| `GEMINI_THINKING_LEVEL` | `LOW` | `MINIMAL`, `LOW`, `MEDIUM` or `HIGH`. `LOW` is the lowest level gemini-3.8-flash accepts; set `MINIMAL` only for a model that supports it. |
| `GEMINI_MIN_WORDS_SHORT` / `_BALANCED` / `_DETAILED` | `40` / `120` / `200` | A study answer shorter than this (for the user's Response style) is retried once. |
| `GEMINI_CHAT_RATE_LIMIT` | `20` | Chat requests per minute per IP (per instance, best effort). |
| `GEMINI_NUDGE_RATE_LIMIT` | `20` | Nudge rewordings per minute per IP. |
| `GEMINI_CHECK_RATE_LIMIT` | `3` | Connection checks per hour per session. |
| `GEMINI_REWORD_NUDGES` | `true` | `false` turns nudge rewording off. |
| `DEMO_ONLY` | off | `true`: Gemini is never called (`not_enabled`). |

Not from env: the default Response style is **Balanced** (a fresh browser has
no stored style; a missing or unknown style is sent and validated as
Balanced). The style is stored per browser and per site address, so
localhost and the Vercel URL can hold different choices: check
Settings > Learning on both.

## 8. Troubleshooting Gemini

When Gemini fails, the chat shows the fixed line "I could not answer just
now..." and, under it, a small muted line **"Reason: <code>"** ("কারণ: <code>").
The server log has one line per failed attempt:
`[gemini] reason=<code> status=<HTTP status or none> model=<model>`, and one
`[gemini] answered status=200 model=<model> attempts=<n>` line per answer.
None contains message text, the key or the error body.

| Reason | Meaning | Fix |
| --- | --- | --- |
| `not_enabled` | `GEMINI_ENABLED` is not `true`, or `DEMO_ONLY=true` | Set `GEMINI_ENABLED=true` (and `DEMO_ONLY` empty) for the Production environment, then **redeploy** (Vercel applies env changes only to new deployments). |
| `no_key` | `GEMINI_API_KEY` is missing or empty | Add the key for the Production environment, then redeploy. |
| `quota` | 429 / `RESOURCE_EXHAUSTED` on every model tried | Wait for the daily reset (midnight Pacific time) or the per-minute window, add a fallback model in `GEMINI_MODELS`, or use a key from another Google Cloud project. Do not enable billing. |
| `model_not_found` | 404 or an invalid model name, or `GEMINI_MODEL` is empty | Fix `GEMINI_MODEL` (model name only). Optionally list fallback models in `GEMINI_MODELS`. Redeploy. |
| `auth` | 401 / 403 / invalid key | The key is wrong, revoked, or not allowed to use the Generative Language API. Create a new key in Google AI Studio, update `GEMINI_API_KEY`, redeploy. |
| `timeout` | 504, deadline exceeded, or no answer within `GEMINI_TIMEOUT_MS` (40 s) | Try again. If it repeats, check the model in `GEMINI_MODEL`, or lower `GEMINI_THINKING_LEVEL`. |
| `overloaded` | 503: the model is busy | Try again later. A fallback model in `GEMINI_MODELS` is tried automatically. |
| `blocked` | The API blocked the answer (safety block or no candidates) | Rephrase the question. Nothing to configure. |
| `short_reply` | The answer stayed empty, cut off or shorter than the style minimum after one retry. Log only; a non-empty answer is still shown | If it is frequent, raise `GEMINI_MAX_OUTPUT_TOKENS` / `GEMINI_RETRY_MAX_OUTPUT_TOKENS`, or lower `GEMINI_THINKING_LEVEL`. |
| `filtered` | Gemini answered, but our reply filter (`filterReply()`, medicine words) dropped it | Rephrase the question. Intended behaviour. |
| `rate_limited` | Our own limit (`GEMINI_CHAT_RATE_LIMIT` per minute per IP, or `GEMINI_CHECK_RATE_LIMIT` checks per hour) | Wait a minute (or an hour for the check). Failed requests are not counted. |
| `network` | The browser could not reach `/api/chat` | Check the internet connection or the deployment status. |
| `other` | Anything else (for example a 500 from the API) | Read the `status=` value in the Vercel logs and try again. |

Order of attempts for one chat answer (within the 40 s budget, any retry
only if at least 3 s are left): the first model; on `model_not_found` or
`overloaded` the next model (on `quota` once); on 503/504 one retry after
1 s; on an empty, cut-off or too short answer one retry with the larger
budget and the lowest thinking level.
