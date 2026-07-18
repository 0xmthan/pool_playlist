"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { AdminPlaylistEntry } from "@/lib/db";

type Tab = "users" | "songs" | "artists";

interface Voter {
  login: string;
  avatarUrl: string | null;
}

interface SongRow {
  id: string;
  name: string;
  artists: string;
  albumArtUrl: string | null;
  voters: Voter[];
}

interface ArtistRow {
  name: string;
  songCount: number;
  userCount: number;
  tracks: string[];
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? "bg-black text-white dark:bg-white dark:text-black"
          : "text-zinc-500 hover:text-black dark:hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

function UsersTable({ users }: { users: AdminPlaylistEntry[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
          <tr>
            <th className="w-48 px-3 py-2 font-medium">User</th>
            <th className="px-3 py-2 font-medium">Tracks</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {users.map((u) => (
            <tr key={u.intraId}>
              <td className="px-3 py-2 align-top">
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
              <td className="px-3 py-2 align-top">
                <div className="flex gap-2 overflow-x-auto py-1">
                  {u.tracks.map((t) => (
                    <div key={t.id} className="group relative shrink-0">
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
                  {u.tracks.length === 0 && (
                    <span className="text-xs text-zinc-500">
                      No tracks yet.
                    </span>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td
                colSpan={2}
                className="px-3 py-4 text-center text-xs text-zinc-500"
              >
                No users yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function SongsTable({ songs }: { songs: SongRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
          <tr>
            <th className="w-10 px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Song</th>
            <th className="px-3 py-2 font-medium">Artist</th>
            <th className="w-16 px-3 py-2 font-medium">Votes</th>
            <th className="px-3 py-2 font-medium">Voted by</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {songs.map((s, i) => (
            <tr key={s.id}>
              <td className="px-3 py-2 tabular-nums text-zinc-500">
                {i + 1}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  {s.albumArtUrl ? (
                    <Image
                      src={s.albumArtUrl}
                      alt={s.name}
                      width={32}
                      height={32}
                      className="aspect-square shrink-0 rounded object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-zinc-200 text-[8px] text-zinc-500 dark:bg-zinc-800">
                      N/A
                    </div>
                  )}
                  <span className="text-black dark:text-white">{s.name}</span>
                </div>
              </td>
              <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                {s.artists}
              </td>
              <td className="px-3 py-2 tabular-nums text-black dark:text-white">
                {s.voters.length}
              </td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-1 py-2">
                  {s.voters.map((v, vi) => (
                    <div
                      key={`${v.login}-${vi}`}
                      className="group/voter relative shrink-0"
                    >
                      {v.avatarUrl ? (
                        <Image
                          src={v.avatarUrl}
                          alt={v.login}
                          width={28}
                          height={28}
                          className="aspect-square shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[8px] text-zinc-500 dark:bg-zinc-800">
                          {v.login.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="pointer-events-none absolute top-full left-1/2 z-10 mt-1 -translate-x-1/2 rounded bg-black px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover/voter:opacity-100 dark:bg-white dark:text-black">
                        {v.login}
                      </div>
                    </div>
                  ))}
                </div>
              </td>
            </tr>
          ))}
          {songs.length === 0 && (
            <tr>
              <td
                colSpan={5}
                className="px-3 py-4 text-center text-xs text-zinc-500"
              >
                No songs yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function ArtistsTable({ artists }: { artists: ArtistRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-100 text-xs text-zinc-500 dark:bg-zinc-900">
          <tr>
            <th className="w-10 px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Artist</th>
            <th className="w-20 px-3 py-2 font-medium">Songs</th>
            <th className="w-20 px-3 py-2 font-medium">Added by</th>
            <th className="px-3 py-2 font-medium">Tracks</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {artists.map((a, i) => (
            <tr key={a.name}>
              <td className="px-3 py-2 tabular-nums text-zinc-500">
                {i + 1}
              </td>
              <td className="px-3 py-2 text-black dark:text-white">
                {a.name}
              </td>
              <td className="px-3 py-2 tabular-nums text-zinc-600 dark:text-zinc-400">
                {a.songCount}
              </td>
              <td className="px-3 py-2 tabular-nums text-black dark:text-white">
                {a.userCount}
              </td>
              <td className="px-3 py-2 text-xs text-zinc-500">
                {a.tracks.join(", ")}
              </td>
            </tr>
          ))}
          {artists.length === 0 && (
            <tr>
              <td
                colSpan={5}
                className="px-3 py-4 text-center text-xs text-zinc-500"
              >
                No artists yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminTabs({ users }: { users: AdminPlaylistEntry[] }) {
  const [tab, setTab] = useState<Tab>("users");

  const songs = useMemo<SongRow[]>(() => {
    const map = new Map<string, SongRow>();
    for (const u of users) {
      for (const t of u.tracks) {
        let row = map.get(t.id);
        if (!row) {
          row = {
            id: t.id,
            name: t.name,
            artists: t.artists,
            albumArtUrl: t.albumArtUrl,
            voters: [],
          };
          map.set(t.id, row);
        }
        row.voters.push({ login: u.login, avatarUrl: u.avatarUrl });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.voters.length - a.voters.length || a.name.localeCompare(b.name)
    );
  }, [users]);

  const artists = useMemo<ArtistRow[]>(() => {
    const map = new Map<
      string,
      { name: string; songCount: number; tracks: string[]; logins: Set<string> }
    >();
    for (const u of users) {
      for (const t of u.tracks) {
        const names = t.artists
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean);
        for (const name of names) {
          let row = map.get(name);
          if (!row) {
            row = { name, songCount: 0, tracks: [], logins: new Set() };
            map.set(name, row);
          }
          row.songCount += 1;
          row.tracks.push(t.name);
          row.logins.add(u.login);
        }
      }
    }
    return Array.from(map.values())
      .map((r) => ({
        name: r.name,
        songCount: r.songCount,
        userCount: r.logins.size,
        tracks: r.tracks,
      }))
      .sort(
        (a, b) =>
          b.userCount - a.userCount ||
          b.songCount - a.songCount ||
          a.name.localeCompare(b.name)
      );
  }, [users]);

  return (
    <section>
      <div className="mb-2 flex items-center gap-1 rounded-lg border border-zinc-200 p-1 dark:border-zinc-800">
        <TabButton active={tab === "users"} onClick={() => setTab("users")}>
          Users
        </TabButton>
        <TabButton active={tab === "songs"} onClick={() => setTab("songs")}>
          Songs
        </TabButton>
        <TabButton
          active={tab === "artists"}
          onClick={() => setTab("artists")}
        >
          Artists
        </TabButton>
      </div>

      {tab === "users" && <UsersTable users={users} />}
      {tab === "songs" && <SongsTable songs={songs} />}
      {tab === "artists" && <ArtistsTable artists={artists} />}
    </section>
  );
}
