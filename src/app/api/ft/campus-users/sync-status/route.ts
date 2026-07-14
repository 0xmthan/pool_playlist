import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSyncState } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const state = await getSyncState();
  return NextResponse.json({
    syncing: state.syncing,
    currentPage: state.currentPage,
    totalPages: state.totalPages,
  });
}
