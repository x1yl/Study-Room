import { parseRoomState } from "~/server/room-state";
import type { Room } from "~/lib/types";

type RoomRecord = {
  id: string;
  name: string;
  subject: string;
  goal: string;
  state: unknown;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  members: Array<{
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  }>;
  messages?: Array<{
    id: string;
    content: string;
    createdAt: Date;
    userId: string;
    user: { id: string; name: string | null };
  }>;
};

/**
 * Convert a Prisma room record into the shape the client UI works with.
 * Timestamps become milliseconds; members, messages and room state are
 * flattened into the same `Room` interface the local-first build used.
 */
export function presentRoom(record: RoomRecord): Room {
  const state = parseRoomState(record.state);
  const createdAt = record.createdAt.getTime();

  return {
    id: record.id,
    name: record.name,
    subject: record.subject || "General",
    goal: record.goal ?? "",
    createdAt,
    lastActivityAt: record.updatedAt.getTime(),
    createdBy: record.createdById,
    members: record.members.map((member) => ({
      id: member.id,
      name: member.name ?? "Member",
      role: member.id === record.createdById ? "owner" : "member",
      joinedAt: createdAt,
    })),
    messages: (record.messages ?? []).map((message) => ({
      id: message.id,
      authorId: message.userId,
      authorName: message.user.name ?? "Member",
      text: message.content,
      createdAt: message.createdAt.getTime(),
      kind: "text" as const,
    })),
    tasks: state.tasks,
    events: state.events,
    notes: state.notes,
    timer: state.timer,
    focusLog: state.focusLog,
  };
}
