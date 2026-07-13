import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import SongSearch from "@/components/SongSearch";

export default async function Home() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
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
            className="rounded-full"
          />
        )}
      </div>

      <SongSearch />
    </div>
  );
}
