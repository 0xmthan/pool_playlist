CREATE TABLE IF NOT EXISTS users (
  id                   BIGSERIAL PRIMARY KEY,
  intra_id             INTEGER NOT NULL UNIQUE,
  login                TEXT NOT NULL,
  avatar_url           TEXT,
  ft_access_token      TEXT NOT NULL,
  ft_refresh_token     TEXT NOT NULL,
  ft_token_expires_at  TIMESTAMPTZ NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS campus_user_tracks (
  id             BIGSERIAL PRIMARY KEY,
  intra_id       INTEGER NOT NULL,
  track_id       TEXT NOT NULL,
  track_name     TEXT NOT NULL,
  artists        TEXT NOT NULL,
  album_name     TEXT NOT NULL,
  album_art_url  TEXT,
  external_url   TEXT NOT NULL,
  duration_ms    INTEGER NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (intra_id, track_id)
);

CREATE TABLE IF NOT EXISTS campus_users (
  intra_id    INTEGER PRIMARY KEY,
  login       TEXT NOT NULL,
  avatar_url  TEXT,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS campus_users_login_idx ON campus_users (login);

CREATE TABLE IF NOT EXISTS campus_sync_state (
  id              INTEGER PRIMARY KEY DEFAULT 1,
  syncing         BOOLEAN NOT NULL DEFAULT false,
  current_page    INTEGER NOT NULL DEFAULT 0,
  total_pages     INTEGER NOT NULL DEFAULT 0,
  last_synced_at  TIMESTAMPTZ,
  CONSTRAINT campus_sync_state_singleton CHECK (id = 1)
);

INSERT INTO campus_sync_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
