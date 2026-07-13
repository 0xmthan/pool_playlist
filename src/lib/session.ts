import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import type { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = process.env.JWT_COOKIE_NAME || "session";
export const STATE_COOKIE_NAME = "ft_oauth_state";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
const STATE_MAX_AGE_SECONDS = 60 * 10; // 10 minutes

function getSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  login: string;
  avatar: string;
}

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT({ login: payload.login, avatar: payload.avatar })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.login !== "string" ||
      typeof payload.avatar !== "string"
    ) {
      return null;
    }
    return { sub: payload.sub, login: payload.login, avatar: payload.avatar };
  } catch (err) {
    console.error("[debug] verifySessionToken failed:", err);
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  console.error(
    "[debug] getSession cookie name:",
    SESSION_COOKIE_NAME,
    "present:",
    !!token,
    "all cookie names:",
    cookieStore.getAll().map((c) => c.name)
  );
  if (!token) return null;
  return verifySessionToken(token);
}

const isProduction = process.env.NODE_ENV === "production";

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function setStateCookie(response: NextResponse, state: string) {
  response.cookies.set(STATE_COOKIE_NAME, state, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: STATE_MAX_AGE_SECONDS,
  });
}

export function clearStateCookie(response: NextResponse) {
  response.cookies.set(STATE_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
