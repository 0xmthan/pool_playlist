# pool_playlist

A Next.js app with 42 School OAuth login. Once signed in, the home page shows only the logged-in user's 42 login and profile picture.

## Setup

1. Register (or edit) your app at https://profile.intra.42.fr/oauth/applications with the redirect URI:
   ```
   http://127.0.0.1:8081/callback
   ```
2. Copy `.env.local.example` to `.env` (or reuse your existing `.env`) and fill in:
   - `UID` / `SECRET` — your 42 app's client id/secret
   - `JWT_SECRET` — a long random string, e.g. `openssl rand -base64 32`
   - Postgres vars (`POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` / `DATABASE_URL`) — defaults in the example file work out of the box
3. Start Postgres:
   ```bash
   docker compose up -d
   ```
4. Install dependencies and run the dev server (binds to port 8081 to match the redirect URI):
   ```bash
   pnpm install
   pnpm dev
   ```
5. Open http://127.0.0.1:8081 — you'll be redirected to `/login`. Click "Login with 42" to sign in.

## How it works

- `/login` — shows a "Login with 42" link.
- `/api/auth/login` — redirects to 42's OAuth authorize page with a CSRF `state` param.
- `/callback` — 42 redirects here after authorization; the code is exchanged for a token, the user's `/v2/me` profile is fetched, upserted into Postgres, and a signed JWT session cookie is set.
- `/` — reads the session cookie; if valid, renders the user's login + avatar; otherwise redirects to `/login`.
- `/api/auth/logout` — clears the session cookie.

Postgres schema lives in `db/init.sql` and is applied automatically the first time the `db` container initializes its data volume.
