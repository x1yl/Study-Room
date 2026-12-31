export type TimerMode = "focus" | "short" | "long";

export type FocusStatus = "focusing" | "break" | "standby";

export interface Durations {
  focus: number;
  short: number;
  long: number;
}

export interface TimerState {
  mode: TimerMode;
  running: boolean;
  endsAt: number | null;
  remainingSec: number;
  totalSec: number;
  cycle: number;
  durations: Durations;
  updatedAt: number;
  updatedBy: string | null;
  updatedByName: string | null;
}

export interface Member {
  id: string;
  name: string;
  role: "owner" | "member";
  joinedAt: number;
}

export interface Message {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
  kind: "text" | "system";
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  completedAt: number | null;
  dueDate: string | null;
  createdBy: string;
  createdByName: string;
}

export interface StudyEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  durationMin: number;
  createdAt: number;
  createdBy: string;
  createdByName: string;
}

export interface FocusLogEntry {
  id: string;
  startedAt: number;
  endedAt: number;
  minutes: number;
  memberId: string;
  memberName: string;
}

export interface Room {
  id: string;
  name: string;
  subject: string;
  goal: string;
  createdAt: number;
  lastActivityAt: number;
  createdBy: string;
  members: Member[];
  messages: Message[];
  tasks: Task[];
  events: StudyEvent[];
  notes: string;
  timer: TimerState;
  focusLog: FocusLogEntry[];
}

export type RoomsMap = Record<string, Room>;

export interface RoomState {
  tasks: Task[];
  events: StudyEvent[];
  notes: string;
  timer: TimerState;
  focusLog: FocusLogEntry[];
}

export interface Profile {
  id: string;
  name: string;
  createdAt: number;
  email?: string | null;
  image?: string | null;
}

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

export interface Peer {
  tabId: string;
  memberId: string;
  name: string;
  status: FocusStatus;
  lastSeen: number;
}

export const DEFAULT_DURATIONS: Durations = {
  focus: 25,
  short: 5,
  long: 15,
};

export function freshTimer(overrides: Partial<TimerState> = {}): TimerState {
  const durations = overrides.durations ?? DEFAULT_DURATIONS;
  const mode = overrides.mode ?? "focus";
  const totalSec = durations[mode] * 60;

  return {
    mode,
    running: false,
    endsAt: null,
    remainingSec: totalSec,
    totalSec,
    cycle: 0,
    durations,
    updatedAt: Date.now(),
    updatedBy: null,
    updatedByName: null,
    ...overrides,
  };
}
