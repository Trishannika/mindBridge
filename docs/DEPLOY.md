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
  `runtime` export, so none is set. The MongoDB driver, bcryptjs, jose and the
  Gemini SDK need Node.js, which is what they get.
- **Time limits:** `/api/chat` (Gemini budget 15 s, retry included) and the
  routes that use MongoDB (`/api/auth/register`, `/api/auth/login`,
  `/api/auth/me`, `/api/nudge-log`, `/api/insights`) set `maxDuration = 30`
  seconds. The free plan allows up to 60. `/api/nudge` stops after 4 s.
- **Connections:** the MongoDB client is cached on `globalThis`
  (`lib/mongodb.js`), so warm invocations reuse one connection pool.
- **No file writes:** nothing writes to the file system at runtime. Chats live
  in the browser; the server stores only accounts and anonymous events.
- **Rate limits** (`lib/rateLimit.js`) are kept in memory per function
  instance, so on Vercel they are per instance, not global. Same code as
  localhost; noted here so the numbers are read correctly.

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
        `[gemini] chat failed: status=...` or `[auth] login failed: ...`;
        never message text, emails, keys or IP addresses.
