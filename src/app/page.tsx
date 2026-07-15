import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getSyncState } from "@/lib/db";
import { syncCampusUsersIfNeeded } from "@/lib/campusSync";
import { isAdmin } from "@/lib/admin";
import PlaylistManager from "@/components/PlaylistManager";
import SyncGate from "@/components/SyncGate";

export default async function Home() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const syncState = await getSyncState();
  if (syncState.needsSync) {
    void syncCampusUsersIfNeeded();
    return <SyncGate />;
  }

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-black">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <p className="text-sm font-medium text-black dark:text-zinc-50">
          {session.login}
        </p>
        {session.avatar && (
          <Image
            src={session.avatar}
            alt={session.login}
            width={40}
            height={40}
            className="aspect-square rounded-full object-cover"
          />
        )}
      </div>

      <PlaylistManager />

      <div className="absolute bottom-4 flex items-center gap-4">
        {isAdmin(session.login) && (
          <Link
            href="/admin"
            className="text-sm font-medium text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            Admin
          </Link>
        )}
        <a
          href="/api/auth/logout"
          className="text-sm font-medium text-zinc-500 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          Log out
        </a>
      </div>
    </div>
  );
}
