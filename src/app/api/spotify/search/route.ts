import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { searchTracks } from "@/lib/spotify";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const tracks = await searchTracks(query);
    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json({ error: "search_failed" }, { status: 502 });
  }
}
