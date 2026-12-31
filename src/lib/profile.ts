import type { Profile, SessionUser } from "./types";

export function profileFromUser(user: SessionUser): Profile {
  return {
    id: user.id,
    name: user.name?.trim() || "Member",
    createdAt: 0,
    email: user.email ?? null,
    image: user.image ?? null,
  };
}
