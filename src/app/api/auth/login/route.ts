import { NextResponse } from "next/server";
import { buildAuthorizeUrl, generateState } from "@/lib/ftOAuth";
import { setStateCookie } from "@/lib/session";

export async function GET() {
  const state = generateState();
  const response = NextResponse.redirect(buildAuthorizeUrl(state));
  setStateCookie(response, state);
  return response;
}
