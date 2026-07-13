import { Pool } from "pg";

const globalForPg = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}

export interface UpsertUserInput {
  intraId: number;
  login: string;
  avatarUrl: string | null;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface DbUser {
  id: string;
  login: string;
  avatarUrl: string | null;
}

export async function upsertUser(input: UpsertUserInput): Promise<DbUser> {
  const result = await pool.query<{
    id: string;
    login: string;
    avatar_url: string | null;
  }>(
    `INSERT INTO users (intra_id, login, avatar_url, ft_access_token, ft_refresh_token, ft_token_expires_at)
     VALUES ($1, $2, $3, $4, $5, now() + ($6 || ' seconds')::interval)
     ON CONFLICT (intra_id) DO UPDATE SET
       login = EXCLUDED.login,
       avatar_url = EXCLUDED.avatar_url,
       ft_access_token = EXCLUDED.ft_access_token,
       ft_refresh_token = EXCLUDED.ft_refresh_token,
       ft_token_expires_at = EXCLUDED.ft_token_expires_at,
       updated_at = now()
     RETURNING id, login, avatar_url`,
    [
      input.intraId,
      input.login,
      input.avatarUrl,
      input.accessToken,
      input.refreshToken,
      input.expiresInSeconds,
    ]
  );
  const row = result.rows[0];
  return { id: row.id, login: row.login, avatarUrl: row.avatar_url };
}
