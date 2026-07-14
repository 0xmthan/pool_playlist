import { NextResponse } from "next/server";
import { getAppOrigin } from "@/lib/ftOAuth";
import { clearSessionCookie } from "@/lib/session";

export async function GET() {
  const response = NextResponse.redirect(new URL("/login", getAppOrigin()));
  clearSessionCookie(response);
  return response;
}
