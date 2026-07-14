"use client";

import { useEffect, useState } from "react";

interface SyncStatus {
  syncing: boolean;
  currentPage: number;
  totalPages: number;
}

export default function SyncGate() {
  const [status, setStatus] = useState<SyncStatus>({
    syncing: true,
    currentPage: 0,
    totalPages: 0,
  });

  useEffect(() => {
    let cancelled = false;

    const interval = setInterval(async () => {
      try {
        const response = await fetch("/api/ft/campus-users/sync-status");
        if (!response.ok || cancelled) return;
        const data: SyncStatus = await response.json();
        if (cancelled) return;
        setStatus(data);
        if (!data.syncing) {
          window.location.reload();
        }
      } catch {
        // ignore, retry on next tick
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const percent =
    status.totalPages > 0
      ? Math.round((status.currentPage / status.totalPages) * 100)
      : 0;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-zinc-50 px-4 dark:bg-black">
      <p className="text-sm font-medium text-black dark:text-white">
        Loading campus roster...
      </p>
      <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="h-full bg-foreground transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-xs text-zinc-500">
        {status.totalPages > 0
          ? `${status.currentPage} / ${status.totalPages} pages`
          : "Starting..."}
      </p>
    </div>
  );
}
