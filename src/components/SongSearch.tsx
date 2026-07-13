"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { SpotifyTrack } from "@/lib/spotify";

export default function SongSearch() {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<SpotifyTrack[]>([]);

  function addTrack(track: SpotifyTrack) {
    setSelected((prev) =>
      prev.some((t) => t.id === track.id) ? prev : [...prev, track]
    );
  }

  function removeTrack(id: string) {
    setSelected((prev) => prev.filter((t) => t.id !== id));
  }

  useEffect(() => {
    const trimmed = query.trim();
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      if (!trimmed) {
        setTracks([]);
        setError(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(
          `/api/spotify/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("search failed");
        const data = await response.json();
        setTracks(data.tracks ?? []);
        setError(false);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(true);
          setTracks([]);
        }
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="w-full max-w-md">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a song..."
        className="w-full rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm text-black outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
      />

      {loading && (
        <p className="mt-2 text-sm text-zinc-500">Searching...</p>
      )}
      {error && (
        <p className="mt-2 text-sm text-red-500">
          Something went wrong. Try again.
        </p>
      )}

      {tracks.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {tracks.map((track) => {
            const isSelected = selected.some((t) => t.id === track.id);
            return (
              <li key={track.id}>
                <button
                  type="button"
                  onClick={() => addTrack(track)}
                  disabled={isSelected}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-900"
                >
                  {track.albumArtUrl && (
                    <Image
                      src={track.albumArtUrl}
                      alt={track.albumName}
                      width={48}
                      height={48}
                      className="rounded"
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
                    {isSelected ? "Added" : "+ Add"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-black dark:text-white">
            Your list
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
                    className="rounded"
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
    </div>
  );
}
