"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { SpotifyTrack } from "@/lib/spotify";
import { MAX_TRACKS_PER_USER } from "@/lib/constants";

interface SongSearchProps {
  intraId: number;
  login: string;
  avatarUrl: string | null;
  onBack: () => void;
}

export default function SongSearch({
  intraId,
  login,
  avatarUrl,
  onBack,
}: SongSearchProps) {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<"none" | "rate_limited" | "generic">(
    "none"
  );
  const [selected, setSelected] = useState<SpotifyTrack[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/playlist/${intraId}`)
      .then((res) => (res.ok ? res.json() : { tracks: [] }))
      .then((data) => {
        if (!cancelled) setSelected(data.tracks ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [intraId]);

  function addTrack(track: SpotifyTrack) {
    if (
      selected.some((t) => t.id === track.id) ||
      selected.length >= MAX_TRACKS_PER_USER
    ) {
      return;
    }
    setSelected((prev) => [...prev, track]);
    fetch(`/api/playlist/${intraId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(track),
    }).then((res) => {
      if (!res.ok) {
        setSelected((prev) => prev.filter((t) => t.id !== track.id));
      }
    });
  }

  function removeTrack(id: string) {
    setSelected((prev) => prev.filter((t) => t.id !== id));
    fetch(`/api/playlist/${intraId}?trackId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  async function runSearch(q: string) {
    const trimmed = q.trim();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!trimmed) {
      setTracks([]);
      setError("none");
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
        `/api/spotify/search?q=${encodeURIComponent(trimmed)}`,
        { signal: controller.signal }
      );
      if (response.status === 429) {
        setError("rate_limited");
        setTracks([]);
        return;
      }
      if (!response.ok) throw new Error("search failed");
      const data = await response.json();
      setTracks(data.tracks ?? []);
      setError("none");
      setHasSearched(true);
    } catch (err) {
      if ((err as Error).name !== "AbortError" || timedOut) {
        setError("generic");
        setTracks([]);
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
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {avatarUrl && (
            <Image
              src={avatarUrl}
              alt={login}
              width={32}
              height={32}
              className="aspect-square shrink-0 rounded-full object-cover"
            />
          )}
          <span className="text-sm font-medium text-black dark:text-white">
            {login}
          </span>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-zinc-500 hover:text-black dark:hover:text-white"
        >
          Change person
        </button>
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a song..."
        className="w-full rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm text-black outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
      />

      {selected.length > 0 && (
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-black dark:text-white">
            Your list ({selected.length}/{MAX_TRACKS_PER_USER})
          </h2>
          <ul className="mt-2 flex flex-col gap-2">
            {selected.map((track) => (
              <li
                key={track.id}
                className="flex items-center gap-3 rounded-lg p-2"
              >
                {track.albumArtUrl && (
                  <Image
                    src={track.albumArtUrl}
                    alt={track.albumName}
                    width={40}
                    height={40}
                    className="aspect-square shrink-0 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-black dark:text-white">
                    {track.name}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {track.artists}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeTrack(track.id)}
                  className="text-xs text-zinc-500 hover:text-red-500"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {loading && (
        <p className="mt-2 text-sm text-zinc-500">Searching...</p>
      )}
      {error === "rate_limited" && (
        <p className="mt-2 text-sm text-red-500">
          Rate limit hit. Try again in a moment.
        </p>
      )}
      {error === "generic" && (
        <p className="mt-2 text-sm text-red-500">
          Something went wrong. Try again.
        </p>
      )}
      {!loading && error === "none" && hasSearched && tracks.length === 0 && (
        <p className="mt-2 text-sm text-zinc-500">No results found.</p>
      )}

      {tracks.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {tracks.map((track) => {
            const isSelected = selected.some((t) => t.id === track.id);
            const limitReached = selected.length >= MAX_TRACKS_PER_USER;
            return (
              <li key={track.id}>
                <button
                  type="button"
                  onClick={() => addTrack(track)}
                  disabled={isSelected || limitReached}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-900"
                >
                  {track.albumArtUrl && (
                    <Image
                      src={track.albumArtUrl}
                      alt={track.albumName}
                      width={48}
                      height={48}
                      className="aspect-square shrink-0 rounded-full object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-black dark:text-white">
                      {track.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {track.artists}
                    </p>
                  </div>
                  <span className="text-xs text-zinc-500">
                    {isSelected
                      ? "Added"
                      : limitReached
                        ? "Limit reached"
                        : "+ Add"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
