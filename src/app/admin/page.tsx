import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isAdmin } from "@/lib/admin";
import AdminTabs from "@/components/AdminTabs";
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
        <StatCard label="Users with songs" value={stats.playlistCount} />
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

      <AdminTabs users={playlists} />
    </div>
  );
}
