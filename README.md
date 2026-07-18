*vibe coded app to collect songs from students to make a piscine playlist*

<details>
<summary>needed to spin up</summary>

note to self:

- **Postgres** — `docker compose up db`, or point `DATABASE_URL` at any instance. Schema auto-applies from `db/init.sql` on first boot.
- **42 OAuth app** (profile.intra.42.fr/oauth/applications) — gives `UID` + `SECRET`. `FT_REDIRECT_URI` must exactly match the redirect URI registered there.
- **Spotify app** (developer.spotify.com/dashboard) — gives `SPOTIFY_CLIENT_ID` + `SPOTIFY_SECRET`. Client-credentials flow only (for search), no user login needed.
- **JWT_SECRET** — random string to sign the session cookie, e.g. `openssl rand -base64 32`.
- copy `.env.local.example` → `.env.local` and fill in the above.
- run with `docker compose up -d --build` (full stack: app + db + cloudflared tunnel). Tunnel needs `CLOUDFLARE_TUNNEL_TOKEN`. For quick local iteration without Docker: `pnpm install && pnpm dev` (serves on :8081).

</details>