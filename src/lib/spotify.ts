const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_SEARCH_URL = "https://api.spotify.com/v1/search";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const globalForSpotify = globalThis as unknown as {
  spotifyToken?: { value: string; expiresAt: number };
};

async function getAccessToken(): Promise<string> {
  const cached = globalForSpotify.spotifyToken;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const clientId = requireEnv("SPOTIFY_CLIENT_ID");
  const clientSecret = requireEnv("SPOTIFY_SECRET");
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${credentials}`,
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch Spotify access token: ${response.status}`);
  }

  const data = await response.json();
  const token = {
    value: data.access_token as string,
    // refresh a bit early to avoid edge-of-expiry failures
    expiresAt: Date.now() + (data.expires_in as number) * 1000 - 30_000,
  };
  globalForSpotify.spotifyToken = token;
  return token.value;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: string;
  albumName: string;
  albumArtUrl: string | null;
  externalUrl: string;
  durationMs: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SpotifyRateLimitError extends Error {
  constructor() {
    super("Spotify rate limit exceeded");
    this.name = "SpotifyRateLimitError";
  }
}

const MAX_RETRIES = 1;
const MAX_RETRY_WAIT_MS = 1500;

export async function searchTracks(query: string): Promise<SpotifyTrack[]> {
  const token = await getAccessToken();
  const params = new URLSearchParams({
    q: query,
    type: "track",
    limit: "10",
  });
  const url = `${SPOTIFY_SEARCH_URL}?${params.toString()}`;

  let response: Response;
  let attempt = 0;
  while (true) {
    try {
      response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    } catch (err) {
      if (attempt >= MAX_RETRIES) {
        throw err;
      }
      attempt += 1;
      await sleep(300 * attempt);
      continue;
    }

    if (response.status === 429 && attempt < MAX_RETRIES) {
      const retryAfterHeader = response.headers.get("retry-after");
      const waitMs = Math.min(
        retryAfterHeader ? Number(retryAfterHeader) * 1000 : 500,
        MAX_RETRY_WAIT_MS
      );
      attempt += 1;
      await sleep(waitMs);
      continue;
    }
    break;
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new SpotifyRateLimitError();
    }
    throw new Error(`Spotify search failed: ${response.status}`);
  }

  const data = await response.json();
  interface SpotifyApiTrack {
    id: string;
    name: string;
    duration_ms: number;
    artists: { name: string }[];
    album: { name: string; images: { url: string }[] };
    external_urls: { spotify: string };
  }
  const items: SpotifyApiTrack[] = data.tracks?.items ?? [];

  return items.map((track) => ({
    id: track.id,
    name: track.name,
    artists: track.artists.map((a) => a.name).join(", "),
    albumName: track.album.name,
    albumArtUrl: track.album.images[0]?.url ?? null,
    externalUrl: track.external_urls.spotify,
    durationMs: track.duration_ms,
  }));
}
