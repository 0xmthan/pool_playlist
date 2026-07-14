import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { addTrackToPlaylist, getPlaylist, removeTrackFromPlaylist } from "@/lib/db";
import type { SpotifyTrack } from "@/lib/spotify";

interface RouteParams {
  params: Promise<{ intraId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { intraId } = await params;
  const tracks = await getPlaylist(Number(intraId));
  return NextResponse.json({ tracks });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { intraId } = await params;
  const track: SpotifyTrack = await request.json();
  const added = await addTrackToPlaylist(Number(intraId), track);
  if (!added) {
    return NextResponse.json({ error: "limit_reached" }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { intraId } = await params;
  const trackId = request.nextUrl.searchParams.get("trackId");
  if (!trackId) {
    return NextResponse.json({ error: "missing_track_id" }, { status: 400 });
  }
  await removeTrackFromPlaylist(Number(intraId), trackId);
  return NextResponse.json({ ok: true });
}
