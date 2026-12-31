import { z } from "zod";
import { DEFAULT_DURATIONS, freshTimer, type Room, type RoomState } from "~/lib/types";

const taskSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(140),
  done: z.boolean(),
  createdAt: z.number(),
  completedAt: z.number().nullable(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  createdBy: z.string().min(1).max(80),
  createdByName: z.string().min(1).max(80),
});

const eventSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(90),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  durationMin: z.number().min(1).max(180),
  createdAt: z.number(),
  createdBy: z.string().min(1).max(80),
  createdByName: z.string().min(1).max(80),
});

const durationsSchema = z.object({
  focus: z.number().min(1).max(180),
  short: z.number().min(1).max(180),
  long: z.number().min(1).max(180),
});

const timerSchema = z.object({
  mode: z.enum(["focus", "short", "long"]),
  running: z.boolean(),
  endsAt: z.number().nullable(),
  remainingSec: z.number().min(0).max(10_800),
  totalSec: z.number().min(1).max(10_800),
  cycle: z.number().min(0).max(10_000),
  durations: durationsSchema,
  updatedAt: z.number(),
  updatedBy: z.string().nullable(),
  updatedByName: z.string().nullable(),
});

const focusLogSchema = z.object({
  id: z.string().min(1).max(80),
  startedAt: z.number(),
  endedAt: z.number(),
  minutes: z.number().min(1).max(180),
  memberId: z.string().min(1).max(80),
  memberName: z.string().min(1).max(80),
});

export const roomStateSchema = z.object({
  tasks: z.array(taskSchema).default([]).catch([]),
  events: z.array(eventSchema).default([]).catch([]),
  notes: z.string().max(20_000).default("").catch(""),
  timer: timerSchema.default(() => freshTimer()).catch(() => freshTimer()),
  focusLog: z.array(focusLogSchema).default([]).catch([]),
});

export const tasksInputSchema = z.array(taskSchema).max(300);
export const eventsInputSchema = z.array(eventSchema).max(300);
export const notesInputSchema = z.string().max(20_000);
export const durationsInputSchema = z.object({
  focus: z.number().min(1).max(180),
  short: z.number().min(1).max(180),
  long: z.number().min(1).max(180),
});

export function emptyRoomState(): RoomState {
  return {
    tasks: [],
    events: [],
    notes: "",
    timer: freshTimer(),
    focusLog: [],
  };
}

export function parseRoomState(value: unknown): RoomState {
  const source =
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? value
      : {};
  return roomStateSchema.parse(source);
}

/** Clamp durations the same way the UI does before persisting a timer change. */
export function clampDurations(raw: { focus: number; short: number; long: number }) {
  const clamp = (value: number, fallback: number) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(180, Math.max(1, Math.round(number)));
  };
  return {
    focus: clamp(raw.focus, DEFAULT_DURATIONS.focus),
    short: clamp(raw.short, DEFAULT_DURATIONS.short),
    long: clamp(raw.long, DEFAULT_DURATIONS.long),
  };
}

export type RoomWithRelations = Room & {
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
