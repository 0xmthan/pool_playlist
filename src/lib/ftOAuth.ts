import { randomBytes } from "crypto";

const FT_AUTHORIZE_URL = "https://api.intra.42.fr/oauth/authorize";
const FT_TOKEN_URL = "https://api.intra.42.fr/oauth/token";
const FT_ME_URL = "https://api.intra.42.fr/v2/me";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function generateState(): string {
  return randomBytes(32).toString("base64url");
}

export function getAppOrigin(): string {
  return new URL(requireEnv("FT_REDIRECT_URI")).origin;
}

const CAMPUS_ID = "49";

const globalForFt = globalThis as unknown as {
  ftAppToken?: { value: string; expiresAt: number };
};

async function getAppAccessToken(): Promise<string> {
  const cached = globalForFt.ftAppToken;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const response = await fetch(FT_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: requireEnv("UID"),
      client_secret: requireEnv("SECRET"),
      scope: "public",
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch 42 app access token: ${response.status}`);
  }

  const data = await response.json();
  const token = {
    value: data.access_token as string,
    expiresAt: Date.now() + (data.expires_in as number) * 1000 - 30_000,
  };
  globalForFt.ftAppToken = token;
  return token.value;
}

export interface CampusUser {
  intraId: number;
  login: string;
  avatarUrl: string | null;
}

interface FtCampusUserApiResponse {
  id: number;
  login: string;
  image?: { link?: string; versions?: { medium?: string } };
}

export interface CampusUsersPage {
  users: CampusUser[];
  totalPages: number;
}

function parseLastPage(linkHeader: string | null): number | null {
  if (!linkHeader) return null;
  const match = linkHeader.match(/page=(\d+)>;\s*rel="last"/);
  return match ? Number(match[1]) : null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const MAX_RATE_LIMIT_RETRIES = 8;

export async function fetchCampusUsersPage(
  page: number
): Promise<CampusUsersPage> {
  const token = await getAppAccessToken();
  const params = new URLSearchParams({
    "page[size]": "100",
    "page[number]": String(page),
  });
  const url = `https://api.intra.42.fr/v2/campus/${CAMPUS_ID}/users?${params.toString()}`;

  let response: Response;
  let attempt = 0;
  while (true) {
    response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (response.status !== 429 || attempt >= MAX_RATE_LIMIT_RETRIES) break;
    const retryAfterHeader = response.headers.get("retry-after");
    const waitMs = retryAfterHeader
      ? Number(retryAfterHeader) * 1000
      : Math.min(1000 * 2 ** attempt, 15_000);
    await sleep(waitMs);
    attempt += 1;
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch campus users page ${page}: ${response.status}`);
  }
  const data: FtCampusUserApiResponse[] = await response.json();
  const users = data.map((u) => ({
    intraId: u.id,
    login: u.login,
    avatarUrl: u.image?.versions?.medium ?? u.image?.link ?? null,
  }));
  const totalPages = parseLastPage(response.headers.get("link")) ?? page;
  return { users, totalPages };
}

export function buildAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: requireEnv("UID"),
    redirect_uri: requireEnv("FT_REDIRECT_URI"),
    response_type: "code",
    scope: "public",
    state,
  });
  return `${FT_AUTHORIZE_URL}?${params.toString()}`;
}

interface FtTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export async function exchangeCodeForToken(
  code: string
): Promise<FtTokenResponse> {
  const response = await fetch(FT_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: requireEnv("UID"),
      client_secret: requireEnv("SECRET"),
      code,
      redirect_uri: requireEnv("FT_REDIRECT_URI"),
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to exchange code for token: ${response.status}`);
  }
  return response.json();
}

export interface FtUser {
  intraId: number;
  login: string;
  avatarUrl: string | null;
}

export async function fetchFtMe(accessToken: string): Promise<FtUser> {
  const response = await fetch(FT_ME_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch 42 user info: ${response.status}`);
  }
  const data = await response.json();
  return {
    intraId: data.id,
    login: data.login,
    avatarUrl: data.image?.versions?.medium ?? data.image?.link ?? null,
  };
}
