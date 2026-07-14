"use client";

import { useState } from "react";
import UserSearch, { type CampusUser } from "./UserSearch";
import SongSearch from "./SongSearch";

export default function PlaylistManager() {
  const [selectedUser, setSelectedUser] = useState<CampusUser | null>(null);

  if (!selectedUser) {
    return <UserSearch onSelect={setSelectedUser} />;
  }

  return (
    <SongSearch
      intraId={selectedUser.intraId}
      login={selectedUser.login}
      avatarUrl={selectedUser.avatarUrl}
      onBack={() => setSelectedUser(null)}
    />
  );
}
