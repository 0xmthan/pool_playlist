"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export interface CampusUser {
  intraId: number;
  login: string;
  avatarUrl: string | null;
}

export default function UserSearch({
  onSelect,
}: {
  onSelect: (user: CampusUser) => void;
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<CampusUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function runSearch(q: string) {
    const trimmed = q.trim();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!trimmed) {
      setUsers([]);
      setError(false);
      setLoading(false);
      setHasSearched(false);
      return;
    }

    setLoading(true);
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10_000);
    try {
      const response = await fetch(
        `/api/ft/campus-users?q=${encodeURIComponent(trimmed)}`,
        { signal: controller.signal }
      );
      if (!response.ok) throw new Error("search failed");
      const data = await response.json();
      setUsers(data.users ?? []);
      setError(false);
      setHasSearched(true);
    } catch (err) {
      if ((err as Error).name !== "AbortError" || timedOut) {
        setError(true);
        setUsers([]);
      }
    } finally {
      clearTimeout(timeoutId);
      if (abortRef.current === controller) setLoading(false);
    }
  }

  useEffect(() => {
    timeoutRef.current = setTimeout(() => {
      runSearch(query);
    }, 700);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [query]);

  return (
    <div className="w-full max-w-md">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a person..."
        className="w-full rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm text-black outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
      />

      {loading && <p className="mt-2 text-sm text-zinc-500">Searching...</p>}
      {error && (
        <p className="mt-2 text-sm text-red-500">
          Something went wrong. Try again.
        </p>
      )}
      {!loading && !error && hasSearched && users.length === 0 && (
        <p className="mt-2 text-sm text-zinc-500">No results found.</p>
      )}

      {users.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {users.map((user) => (
            <li key={user.intraId}>
              <button
                type="button"
                onClick={() => onSelect(user)}
                className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900"
              >
                {user.avatarUrl && (
                  <Image
                    src={user.avatarUrl}
                    alt={user.login}
                    width={40}
                    height={40}
                    className="aspect-square shrink-0 rounded-full object-cover"
                  />
                )}
                <span className="text-sm font-medium text-black dark:text-white">
                  {user.login}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
