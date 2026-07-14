import { fetchCampusUsersPage } from "./ftOAuth";
import {
  failCampusSync,
  finishCampusSync,
  tryClaimCampusSync,
  updateCampusSyncProgress,
  upsertCampusUsers,
} from "./db";

const CONCURRENCY = 2;
const PAGE_DELAY_MS = 400;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function syncCampusUsersIfNeeded(): Promise<void> {
  const claimed = await tryClaimCampusSync();
  if (!claimed) return;

  try {
    const first = await fetchCampusUsersPage(1);
    await upsertCampusUsers(first.users);
    const totalPages = first.totalPages;
    await updateCampusSyncProgress(1, totalPages);

    let nextPage = 2;
    let completed = 1;

    async function worker() {
      while (true) {
        const page = nextPage++;
        if (page > totalPages) return;
        await sleep(PAGE_DELAY_MS);
        const result = await fetchCampusUsersPage(page);
        await upsertCampusUsers(result.users);
        completed += 1;
        await updateCampusSyncProgress(completed, totalPages);
      }
    }

    const workerCount = Math.min(CONCURRENCY, Math.max(totalPages - 1, 0));
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    await finishCampusSync();
  } catch (err) {
    console.error("Campus user sync failed:", err);
    await failCampusSync();
  }
}
