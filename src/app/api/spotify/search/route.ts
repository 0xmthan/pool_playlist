import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { searchTracks, SpotifyRateLimitError } from "@/lib/spotify";

export async function GET(request: NextRequest) {
  // TEMP: auth check disabled for local testing, re-enable before shipping
  // const session = await getSession();
  // if (!session) {
  //   return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // }

  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const tracks = await searchTracks(query);
    return NextResponse.json({ tracks });
  } catch (err) {
    console.error(`Spotify search failed for query "${query}":`, err);
    if (err instanceof SpotifyRateLimitError) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    return NextResponse.json({ error: "search_failed" }, { status: 502 });
  }
}
