import { Pool } from "pg";
import type { SpotifyTrack } from "./spotify";
import { MAX_TRACKS_PER_USER } from "./constants";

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

export async function getPlaylist(intraId: number): Promise<SpotifyTrack[]> {
  const result = await pool.query<{
    track_id: string;
    track_name: string;
    artists: string;
    album_name: string;
    album_art_url: string | null;
    external_url: string;
    duration_ms: number;
  }>(
    `SELECT track_id, track_name, artists, album_name, album_art_url, external_url, duration_ms
     FROM campus_user_tracks
     WHERE intra_id = $1
     ORDER BY created_at ASC`,
    [intraId]
  );
  return result.rows.map((row) => ({
    id: row.track_id,
    name: row.track_name,
    artists: row.artists,
    albumName: row.album_name,
    albumArtUrl: row.album_art_url,
    externalUrl: row.external_url,
    durationMs: row.duration_ms,
  }));
}

export async function addTrackToPlaylist(
  intraId: number,
  track: SpotifyTrack
): Promise<boolean> {
  const result = await pool.query(
    `INSERT INTO campus_user_tracks (intra_id, track_id, track_name, artists, album_name, album_art_url, external_url, duration_ms)
     SELECT $1, $2, $3, $4, $5, $6, $7, $8
     WHERE (SELECT count(*) FROM campus_user_tracks WHERE intra_id = $1) < $9
     ON CONFLICT (intra_id, track_id) DO NOTHING
     RETURNING id`,
    [
      intraId,
      track.id,
      track.name,
      track.artists,
      track.albumName,
      track.albumArtUrl,
      track.externalUrl,
      track.durationMs,
      MAX_TRACKS_PER_USER,
    ]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function removeTrackFromPlaylist(
  intraId: number,
  trackId: string
): Promise<void> {
  await pool.query(
    `DELETE FROM campus_user_tracks WHERE intra_id = $1 AND track_id = $2`,
    [intraId, trackId]
  );
}

export interface CampusUserRow {
  intraId: number;
  login: string;
  avatarUrl: string | null;
}

export async function upsertCampusUsers(
  users: CampusUserRow[]
): Promise<void> {
  if (users.length === 0) return;
  const values: unknown[] = [];
  const rows = users.map((u, i) => {
    const base = i * 3;
    values.push(u.intraId, u.login, u.avatarUrl);
    return `($${base + 1}, $${base + 2}, $${base + 3})`;
  });
  await pool.query(
    `INSERT INTO campus_users (intra_id, login, avatar_url)
     VALUES ${rows.join(", ")}
     ON CONFLICT (intra_id) DO UPDATE SET
       login = EXCLUDED.login,
       avatar_url = EXCLUDED.avatar_url,
       updated_at = now()`,
    values
  );
}

export async function searchCampusUsers(
  query: string
): Promise<CampusUserRow[]> {
  const result = await pool.query<{
    intra_id: number;
    login: string;
    avatar_url: string | null;
  }>(
    `SELECT intra_id, login, avatar_url
     FROM campus_users
     WHERE login ILIKE $1
     ORDER BY login
     LIMIT 20`,
    [`%${query}%`]
  );
  return result.rows.map((row) => ({
    intraId: row.intra_id,
    login: row.login,
    avatarUrl: row.avatar_url,
  }));
}

export interface CampusSyncState {
  syncing: boolean;
  currentPage: number;
  totalPages: number;
  lastSyncedAt: string | null;
  needsSync: boolean;
}

export async function getSyncState(): Promise<CampusSyncState> {
  const result = await pool.query<{
    syncing: boolean;
    current_page: number;
    total_pages: number;
    last_synced_at: Date | null;
    needs_sync: boolean;
  }>(
    `SELECT syncing, current_page, total_pages, last_synced_at,
       (syncing OR last_synced_at IS NULL OR last_synced_at < now() - interval '24 hours') AS needs_sync
     FROM campus_sync_state
     WHERE id = 1`
  );
  const row = result.rows[0];
  return {
    syncing: row.syncing,
    currentPage: row.current_page,
    totalPages: row.total_pages,
    lastSyncedAt: row.last_synced_at ? row.last_synced_at.toISOString() : null,
    needsSync: row.needs_sync,
  };
}

export async function tryClaimCampusSync(): Promise<boolean> {
  const result = await pool.query(
    `UPDATE campus_sync_state
     SET syncing = true, current_page = 0, total_pages = 0
     WHERE id = 1 AND syncing = false
       AND (last_synced_at IS NULL OR last_synced_at < now() - interval '24 hours')`
  );
  return (result.rowCount ?? 0) > 0;
}

export async function updateCampusSyncProgress(
  currentPage: number,
  totalPages: number
): Promise<void> {
  await pool.query(
    `UPDATE campus_sync_state SET current_page = $1, total_pages = $2 WHERE id = 1`,
    [currentPage, totalPages]
  );
}

export async function finishCampusSync(): Promise<void> {
  await pool.query(
    `UPDATE campus_sync_state SET syncing = false, last_synced_at = now() WHERE id = 1`
  );
}

export async function failCampusSync(): Promise<void> {
  await pool.query(`UPDATE campus_sync_state SET syncing = false WHERE id = 1`);
}

export interface AdminStats {
  campusUserCount: number;
  registeredUserCount: number;
  playlistCount: number;
  trackCount: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const [campusUsers, registeredUsers, playlists, tracks] = await Promise.all([
    pool.query<{ count: string }>(`SELECT count(*) FROM campus_users`),
    pool.query<{ count: string }>(`SELECT count(*) FROM users`),
    pool.query<{ count: string }>(
      `SELECT count(DISTINCT intra_id) FROM campus_user_tracks`
    ),
    pool.query<{ count: string }>(`SELECT count(*) FROM campus_user_tracks`),
  ]);
  return {
    campusUserCount: Number(campusUsers.rows[0].count),
    registeredUserCount: Number(registeredUsers.rows[0].count),
    playlistCount: Number(playlists.rows[0].count),
    trackCount: Number(tracks.rows[0].count),
  };
}

export interface AdminAppUser {
  login: string;
  avatarUrl: string | null;
  createdAt: string;
}

export async function getAppUsers(): Promise<AdminAppUser[]> {
  const result = await pool.query<{
    login: string;
    avatar_url: string | null;
    created_at: Date;
  }>(`SELECT login, avatar_url, created_at FROM users ORDER BY created_at DESC`);
  return result.rows.map((row) => ({
    login: row.login,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at.toISOString(),
  }));
}

export interface AdminPlaylistEntry {
  intraId: number;
  login: string;
  avatarUrl: string | null;
  tracks: {
    id: string;
    name: string;
    artists: string;
    albumArtUrl: string | null;
  }[];
}

export async function getAllPlaylists(): Promise<AdminPlaylistEntry[]> {
  const result = await pool.query<{
    intra_id: number;
    login: string;
    avatar_url: string | null;
    track_id: string;
    track_name: string;
    artists: string;
    album_art_url: string | null;
  }>(
    `SELECT cu.intra_id, cu.login, cu.avatar_url, cut.track_id, cut.track_name, cut.artists, cut.album_art_url
     FROM campus_user_tracks cut
     JOIN campus_users cu ON cu.intra_id = cut.intra_id
     ORDER BY cu.login, cut.created_at`
  );

  const entries = new Map<number, AdminPlaylistEntry>();
  for (const row of result.rows) {
    let entry = entries.get(row.intra_id);
    if (!entry) {
      entry = {
        intraId: row.intra_id,
        login: row.login,
        avatarUrl: row.avatar_url,
        tracks: [],
      };
      entries.set(row.intra_id, entry);
    }
    entry.tracks.push({
      id: row.track_id,
      name: row.track_name,
      artists: row.artists,
      albumArtUrl: row.album_art_url,
    });
  }
  return Array.from(entries.values());
}
