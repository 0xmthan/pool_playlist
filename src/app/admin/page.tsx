import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isAdmin } from "@/lib/admin";
import {
  getAdminStats,
  getAllPlaylists,
  getAppUsers,
  getSyncState,
} from "@/lib/db";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <p className="text-xl font-semibold tabular-nums text-black dark:text-white">
        {value}
      </p>
      <p className="text-xs text-zinc-500">{label}</p>
    </div>
  );
}

export default async function AdminPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (!isAdmin(session.login)) {
    redirect("/");
  }

  const [stats, appUsers, playlists, syncState] = await Promise.all([
    getAdminStats(),
    getAppUsers(),
    getAllPlaylists(),
    getSyncState(),
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 bg-zinc-50 px-4 py-8 dark:bg-black">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-black dark:text-white">
          Admin
        </h1>
        <Link
          href="/"
          className="text-xs text-zinc-500 hover:text-black dark:hover:text-white"
        >
          Back
        </Link>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Campus roster" value={stats.campusUserCount} />
        <StatCard label="Registered users" value={stats.registeredUserCount} />
        <StatCard label="Playlists" value={stats.playlistCount} />
        <StatCard label="Tracks added" value={stats.trackCount} />
      </div>

      <p className="mb-8 text-xs text-zinc-500">
        Roster last synced:{" "}
        {syncState.lastSyncedAt
          ? new Date(syncState.lastSyncedAt).toLocaleString()
          : "never"}
        {syncState.syncing && " — syncing now..."}
      </p>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-semibold text-black dark:text-white">
          Registered users
        </h2>
        <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-2 font-medium">User</th>
                <th className="px-3 py-2 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {appUsers.map((u) => (
                <tr key={u.login}>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      {u.avatarUrl && (
                        <Image
                          src={u.avatarUrl}
                          alt={u.login}
                          width={40}
                          height={40}
                          className="aspect-square shrink-0 rounded-full object-cover"
                        />
                      )}
                      <span className="text-black dark:text-white">
                        {u.login}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-zinc-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {appUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={2}
                    className="px-3 py-4 text-center text-xs text-zinc-500"
                  >
                    No registered users yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-black dark:text-white">
          Playlists
        </h2>
        <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="w-48 px-3 py-2 font-medium">Person</th>
                <th className="px-3 py-2 font-medium">Tracks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {playlists.map((p) => (
                <tr key={p.intraId}>
                  <td className="px-3 py-2 align-top">
                    <div className="flex items-center gap-2">
                      {p.avatarUrl && (
                        <Image
                          src={p.avatarUrl}
                          alt={p.login}
                          width={40}
                          height={40}
                          className="aspect-square shrink-0 rounded-full object-cover"
                        />
                      )}
                      <span className="text-black dark:text-white">
                        {p.login}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="flex gap-2 overflow-x-auto py-1">
                      {p.tracks.map((t) => (
                        <div
                          key={t.id}
                          className="group relative shrink-0"
                        >
                          {t.albumArtUrl ? (
                            <Image
                              src={t.albumArtUrl}
                              alt={t.name}
                              width={40}
                              height={40}
                              className="aspect-square shrink-0 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-zinc-200 text-[8px] text-zinc-500 dark:bg-zinc-800">
                              N/A
                            </div>
                          )}
                          <div className="pointer-events-none absolute top-1/2 left-full z-10 ml-2 -translate-y-1/2 rounded bg-black px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-white dark:text-black">
                            {t.name} — {t.artists}
                          </div>
                        </div>
                      ))}
                      {p.tracks.length === 0 && (
                        <span className="text-xs text-zinc-500">
                          No tracks yet.
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {playlists.length === 0 && (
                <tr>
                  <td
                    colSpan={2}
                    className="px-3 py-4 text-center text-xs text-zinc-500"
                  >
                    No playlists yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
