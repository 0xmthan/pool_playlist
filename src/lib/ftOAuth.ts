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
