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
