import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { searchCampusUsers } from "@/lib/db";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ users: [] });
  }

  const users = await searchCampusUsers(query);
  return NextResponse.json({ users });
}
