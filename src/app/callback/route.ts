import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForToken, fetchFtMe, getAppOrigin } from "@/lib/ftOAuth";
import { upsertUser } from "@/lib/db";
import {
  clearStateCookie,
  createSessionToken,
  setSessionCookie,
  STATE_COOKIE_NAME,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const expectedState = request.cookies.get(STATE_COOKIE_NAME)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    const response = NextResponse.redirect(
      new URL("/login?error=state_mismatch", getAppOrigin())
    );
    clearStateCookie(response);
    return response;
  }

  try {
    const tokenResponse = await exchangeCodeForToken(code);
    const ftUser = await fetchFtMe(tokenResponse.access_token);
    const dbUser = await upsertUser({
      intraId: ftUser.intraId,
      login: ftUser.login,
      avatarUrl: ftUser.avatarUrl,
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token,
      expiresInSeconds: tokenResponse.expires_in,
    });

    const sessionToken = await createSessionToken({
      sub: dbUser.id,
      login: dbUser.login,
      avatar: dbUser.avatarUrl ?? "",
    });

    const response = NextResponse.redirect(new URL("/", getAppOrigin()));
    clearStateCookie(response);
    setSessionCookie(response, sessionToken);
    return response;
  } catch {
    const response = NextResponse.redirect(
      new URL("/login?error=auth_failed", getAppOrigin())
    );
    clearStateCookie(response);
    return response;
  }
}
