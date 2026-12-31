"use client";

import { useSyncExternalStore } from "react";
import { addDays, toDateKey } from "./format";
import {
  DEFAULT_DURATIONS,
  freshTimer,
  type Durations,
  type FocusLogEntry,
  type Member,
  type Message,
  type Profile,
  type Room,
  type RoomsMap,
  type StudyEvent,
  type Task,
  type TimerMode,
  type TimerState,
} from "./types";

const ROOMS_KEY = "sr-rooms-v1";
const PROFILE_KEY = "sr-profile-v1";
const SOUND_KEY = "sr-sound-v1";
const SEEDED_KEY = "sr-seeded-v1";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const EMPTY_ROOMS: RoomsMap = {};

let roomsCache: RoomsMap | null = null;
let profileCache: Profile | null | undefined;
let soundCache: boolean | undefined;
let crossTabBound = false;

const listeners = new Set<() => void>();

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

function emit(): void {
  for (const listener of listeners) listener();
}

function bindCrossTab(): void {
  if (crossTabBound || !hasWindow()) return;
  crossTabBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key === ROOMS_KEY) {
      roomsCache = parseRooms(event.newValue);
      emit();
    } else if (event.key === PROFILE_KEY) {
      profileCache = parseProfile(event.newValue);
      emit();
    } else if (event.key === SOUND_KEY) {
      soundCache = event.newValue !== "0";
      emit();
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  bindCrossTab();
  return () => {
    listeners.delete(listener);
  };
}

/* -------------------------------------------------------------------------- */
/*  IDs + normalisation                                                        */
/* -------------------------------------------------------------------------- */

function randomInts(length: number): Uint32Array {
  const values = new Uint32Array(length);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(values);
  } else {
    for (let index = 0; index < length; index += 1) {
      values[index] = Math.floor(Math.random() * 0xffffffff);
    }
  }
  return values;
}

function uid(prefix: string): string {
  const values = randomInts(4);
  const body = Array.from(values, (value) => value.toString(36).padStart(4, "0").slice(-4)).join("");
  return `${prefix}_${body.slice(0, 14)}`;
}

function generateRoomCode(existing: RoomsMap): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const values = randomInts(6);
    let code = "";
    for (let index = 0; index < 6; index += 1) {
      const pick = (values[index] ?? 0) % CODE_ALPHABET.length;
      code += CODE_ALPHABET[pick] ?? "X";
    }
    if (!existing[code]) return code;
  }
  return `R${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

export function normalizeRoomCode(raw: string): string {
  const trimmed = raw.trim();
  const fromUrl = /\/room\/([a-z0-9]{4,10})(?:[/?#]|$)/i.exec(trimmed);
  const source = fromUrl?.[1] ?? trimmed;
  return source
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

function cleanName(value: unknown, fallback = "Guest"): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/\s+/g, " ").trim().slice(0, 24);
  return cleaned || fallback;
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function clampDuration(value: unknown, fallback: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(180, Math.max(1, Math.round(number)));
}

function makeSystemMessage(text: string, createdAt = Date.now()): Message {
  return {
    id: uid("msg"),
    authorId: "system",
    authorName: "System",
    text,
    createdAt,
    kind: "system",
  };
}

/* -------------------------------------------------------------------------- */
/*  Parsing + persistence                                                      */
/* -------------------------------------------------------------------------- */

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function sanitizeDurations(value: unknown): Durations {
  const record = asRecord(value);
  return {
    focus: clampDuration(record?.focus, DEFAULT_DURATIONS.focus),
    short: clampDuration(record?.short, DEFAULT_DURATIONS.short),
    long: clampDuration(record?.long, DEFAULT_DURATIONS.long),
  };
}

function sanitizeTimer(value: unknown): TimerState {
  const record = asRecord(value);
  const durations = sanitizeDurations(record?.durations);
  const mode: TimerMode =
    record?.mode === "short" || record?.mode === "long" ? record.mode : "focus";
  const fallback = freshTimer({ mode, durations });
  const remainingSec = Math.max(
    0,
    Math.round(Number(record?.remainingSec ?? fallback.remainingSec) || 0),
  );
  const totalSec = Math.max(
    1,
    Math.round(Number(record?.totalSec ?? fallback.totalSec) || fallback.totalSec),
  );
  const rawEndsAt = Number(record?.endsAt);
  const running = Boolean(record?.running) && Number.isFinite(rawEndsAt) && rawEndsAt > 0;
  const rawUpdatedAt = Number(record?.updatedAt);
  const rawCycle = Number(record?.cycle);

  return {
    mode,
    running,
    endsAt: running ? rawEndsAt : null,
    remainingSec,
    totalSec,
    cycle: Number.isFinite(rawCycle) ? Math.max(0, Math.round(rawCycle)) : 0,
    durations,
    updatedAt: Number.isFinite(rawUpdatedAt) ? rawUpdatedAt : Date.now(),
    updatedBy: typeof record?.updatedBy === "string" ? record.updatedBy : null,
    updatedByName: typeof record?.updatedByName === "string" ? record.updatedByName : null,
  };
}

function sanitizeMembers(value: unknown): Member[] {
  if (!Array.isArray(value)) return [];
  const members: Member[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (!record || typeof record.id !== "string" || typeof record.name !== "string") continue;
    if (members.some((member) => member.id === record.id)) continue;
    members.push({
      id: record.id,
      name: cleanName(record.name),
      role: record.role === "owner" ? "owner" : "member",
      joinedAt: Number(record.joinedAt) || Date.now(),
    });
  }
  return members;
}

function sanitizeMessages(value: unknown): Message[] {
  if (!Array.isArray(value)) return [];
  const messages: Message[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (!record || typeof record.text !== "string") continue;
    messages.push({
      id: typeof record.id === "string" ? record.id : uid("msg"),
      authorId: typeof record.authorId === "string" ? record.authorId : "unknown",
      authorName: cleanName(record.authorName, "Guest"),
      text: record.text.slice(0, 600),
      createdAt: Number(record.createdAt) || Date.now(),
      kind: record.kind === "system" ? "system" : "text",
    });
  }
  return messages.slice(-200);
}

function sanitizeTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  const tasks: Task[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (!record || typeof record.title !== "string" || !record.title.trim()) continue;
    tasks.push({
      id: typeof record.id === "string" ? record.id : uid("task"),
      title: record.title.trim().slice(0, 160),
      done: Boolean(record.done),
      createdAt: Number(record.createdAt) || Date.now(),
      completedAt: Number(record.completedAt) || null,
      dueDate: typeof record.dueDate === "string" ? record.dueDate : null,
      createdBy: typeof record.createdBy === "string" ? record.createdBy : "unknown",
      createdByName: cleanName(record.createdByName, "Guest"),
    });
  }
  return tasks;
}

function sanitizeEvents(value: unknown): StudyEvent[] {
  if (!Array.isArray(value)) return [];
  const events: StudyEvent[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (
      !record ||
      typeof record.title !== "string" ||
      !record.title.trim() ||
      typeof record.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(record.date)
    ) {
      continue;
    }
    const time =
      typeof record.time === "string" && /^\d{2}:\d{2}$/.test(record.time)
        ? record.time
        : "18:00";
    events.push({
      id: typeof record.id === "string" ? record.id : uid("evt"),
      title: record.title.trim().slice(0, 100),
      date: record.date,
      time,
      durationMin: clampDuration(record.durationMin, 30),
      createdAt: Number(record.createdAt) || Date.now(),
      createdBy: typeof record.createdBy === "string" ? record.createdBy : "unknown",
      createdByName: cleanName(record.createdByName, "Guest"),
    });
  }
  return events;
}

function sanitizeFocusLog(value: unknown): FocusLogEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: FocusLogEntry[] = [];
  for (const item of value) {
    const record = asRecord(item);
    if (!record) continue;
    const endedAt = Number(record.endedAt);
    if (!Number.isFinite(endedAt)) continue;
    entries.push({
      id: typeof record.id === "string" ? record.id : uid("focus"),
      startedAt: Number(record.startedAt) || endedAt,
      endedAt,
      minutes: Math.min(180, Math.max(1, Math.round(Number(record.minutes) || 25))),
      memberId: typeof record.memberId === "string" ? record.memberId : "unknown",
      memberName: cleanName(record.memberName, "Guest"),
    });
  }
  return entries.slice(-400);
}

function sanitizeRoom(value: unknown, fallbackId?: string): Room | null {
  const record = asRecord(value);
  if (!record) return null;
  const id = normalizeRoomCode(typeof record.id === "string" ? record.id : (fallbackId ?? ""));
  const name = cleanText(record.name, 60);
  if (id.length < 4 || !name) return null;
  const now = Date.now();
  const timer = sanitizeTimer(record.timer);

  return {
    id,
    name,
    subject: cleanText(record.subject, 24).toUpperCase() || "GENERAL",
    goal: cleanText(record.goal, 180),
    createdAt: Number(record.createdAt) || now,
    lastActivityAt: Number(record.lastActivityAt) || Number(record.createdAt) || now,
    createdBy: typeof record.createdBy === "string" ? record.createdBy : "unknown",
    members: sanitizeMembers(record.members),
    messages: sanitizeMessages(record.messages),
    tasks: sanitizeTasks(record.tasks),
    events: sanitizeEvents(record.events),
    notes: typeof record.notes === "string" ? record.notes.slice(0, 20_000) : "",
    timer,
    focusLog: sanitizeFocusLog(record.focusLog),
  };
}

function parseRooms(raw: string | null): RoomsMap {
  if (!raw) return {};
  try {
    const parsed = asRecord(JSON.parse(raw));
    if (!parsed) return {};
    const result: RoomsMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      const room = sanitizeRoom(value, key);
      if (room) result[room.id] = room;
    }
    return result;
  } catch {
    return {};
  }
}

function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null;
  try {
    const record = asRecord(JSON.parse(raw));
    if (!record || typeof record.id !== "string" || typeof record.name !== "string") return null;
    return {
      id: record.id,
      name: cleanName(record.name),
      createdAt: Number(record.createdAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

function readRooms(): RoomsMap {
  if (!hasWindow()) return EMPTY_ROOMS;
  if (roomsCache !== null) return roomsCache;
  try {
    roomsCache = parseRooms(window.localStorage.getItem(ROOMS_KEY));
  } catch {
    roomsCache = {};
  }
  return roomsCache;
}

/** Always reads from localStorage so two tabs cannot clobber each other's writes. */
function readRoomsFresh(): RoomsMap {
  if (!hasWindow()) return EMPTY_ROOMS;
  try {
    const raw = window.localStorage.getItem(ROOMS_KEY);
    const fresh = raw ? parseRooms(raw) : (roomsCache ?? {});
    roomsCache = fresh;
    return fresh;
  } catch {
    return readRooms();
  }
}

function writeRooms(next: RoomsMap): void {
  roomsCache = next;
  try {
    window.localStorage.setItem(ROOMS_KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private mode / quota). Keep the in-memory copy.
  }
  emit();
}

function writeProfileInternal(next: Profile | null): void {
  profileCache = next;
  try {
    if (next) window.localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(PROFILE_KEY);
  } catch {
    // ignore
  }
  emit();
}

function readProfile(): Profile | null {
  if (!hasWindow()) return null;
  if (profileCache !== undefined) return profileCache;
  try {
    profileCache = parseProfile(window.localStorage.getItem(PROFILE_KEY));
  } catch {
    profileCache = null;
  }
  return profileCache;
}

/* -------------------------------------------------------------------------- */
/*  React hooks                                                                */
/* -------------------------------------------------------------------------- */

function getRoomsSnapshot(): RoomsMap {
  return readRooms();
}

function getServerRoomsSnapshot(): RoomsMap {
  return EMPTY_ROOMS;
}

export function useRooms(): RoomsMap {
  return useSyncExternalStore(subscribe, getRoomsSnapshot, getServerRoomsSnapshot);
}

function getProfileSnapshot(): Profile | null {
  return readProfile();
}

function getServerProfileSnapshot(): undefined {
  return undefined;
}

/** `undefined` while hydrating, `null` when no callsign has been set yet. */
export function useProfile(): Profile | null | undefined {
  return useSyncExternalStore(subscribe, getProfileSnapshot, getServerProfileSnapshot);
}

function getSoundSnapshot(): boolean {
  if (!hasWindow()) return true;
  if (soundCache !== undefined) return soundCache;
  try {
    soundCache = window.localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    soundCache = true;
  }
  return soundCache;
}

function getServerSoundSnapshot(): boolean {
  return true;
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, getSoundSnapshot, getServerSoundSnapshot);
}

export function setSoundEnabled(enabled: boolean): void {
  soundCache = enabled;
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
  emit();
}

/* -------------------------------------------------------------------------- */
/*  Profile + room lifecycle                                                   */
/* -------------------------------------------------------------------------- */

function buildSampleRoom(profile: Profile, rooms: RoomsMap): Room {
  const now = Date.now();
  const today = new Date(now);
  const todayKey = toDateKey(today);
  const tomorrowKey = toDateKey(addDays(today, 1));
  const plusThreeKey = toDateKey(addDays(today, 3));
  const hostId = "host_mission_control";

  return {
    id: generateRoomCode(rooms),
    name: "Final Exam Sprint",
    subject: "SAMPLE ROOM",
    goal: "One quiet hour. Two focus cycles. No notifications.",
    createdAt: now - 1000 * 60 * 38,
    lastActivityAt: now - 1000 * 60 * 8,
    createdBy: profile.id,
    members: [
      { id: profile.id, name: profile.name, role: "owner", joinedAt: now - 1000 * 60 * 38 },
      { id: hostId, name: "Mission Control", role: "member", joinedAt: now - 1000 * 60 * 38 },
    ],
    messages: [
      makeSystemMessage("ROOM CREATED · SHARED CLOCK ONLINE", now - 1000 * 60 * 38),
      {
        id: uid("msg"),
        authorId: hostId,
        authorName: "Mission Control",
        text: "Welcome to your sample study room. Start the focus timer, check off a task, or leave a note for later.",
        createdAt: now - 1000 * 60 * 37,
        kind: "text",
      },
      {
        id: uid("msg"),
        authorId: hostId,
        authorName: "Mission Control",
        text: "Open this room in a second tab and everything stays in sync — timer, chat, tasks, and notes.",
        createdAt: now - 1000 * 60 * 36,
        kind: "text",
      },
    ],
    tasks: [
      {
        id: uid("task"),
        title: "Review integration techniques",
        done: true,
        createdAt: now - 1000 * 60 * 30,
        completedAt: now - 1000 * 60 * 14,
        dueDate: todayKey,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
      {
        id: uid("task"),
        title: "Draft essay outline — thesis + three claims",
        done: false,
        createdAt: now - 1000 * 60 * 29,
        completedAt: null,
        dueDate: todayKey,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
      {
        id: uid("task"),
        title: "Problem set 4 · questions 1–12",
        done: false,
        createdAt: now - 1000 * 60 * 28,
        completedAt: null,
        dueDate: tomorrowKey,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
      {
        id: uid("task"),
        title: "Make a one-page formula sheet",
        done: false,
        createdAt: now - 1000 * 60 * 27,
        completedAt: null,
        dueDate: null,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
    ],
    events: [
      {
        id: uid("evt"),
        title: "Calculus review",
        date: todayKey,
        time: "18:00",
        durationMin: 45,
        createdAt: now - 1000 * 60 * 25,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
      {
        id: uid("evt"),
        title: "Essay brainstorming",
        date: plusThreeKey,
        time: "16:30",
        durationMin: 30,
        createdAt: now - 1000 * 60 * 24,
        createdBy: hostId,
        createdByName: "Mission Control",
      },
    ],
    notes: [
      "FINAL EXAM SPRINT — GAME PLAN",
      "",
      "1. Calculus — integration by parts, trig substitution, improper integrals",
      "2. English — thesis, three body paragraphs, one counterargument",
      "3. Physics — formula sheet, one page only",
      "",
      "Questions for office hours:",
      "— When do I use u-substitution before integration by parts?",
      "— How specific should the thesis be?",
    ].join("\n"),
    timer: freshTimer(),
    focusLog: [
      {
        id: uid("focus"),
        startedAt: now - 1000 * 60 * 84,
        endedAt: now - 1000 * 60 * 59,
        minutes: 25,
        memberId: hostId,
        memberName: "Mission Control",
      },
      {
        id: uid("focus"),
        startedAt: now - 1000 * 60 * 47,
        endedAt: now - 1000 * 60 * 22,
        minutes: 25,
        memberId: hostId,
        memberName: "Mission Control",
      },
    ],
  };
}

/** Seeds one clearly-labelled sample room on first launch. Never runs twice. */
export function ensureSampleRoom(profile: Profile | null | undefined): void {
  if (!hasWindow() || !profile) return;
  try {
    if (window.localStorage.getItem(SEEDED_KEY) === "1") return;
    const fresh = readRoomsFresh();
    if (Object.keys(fresh).length === 0) {
      const sample = buildSampleRoom(profile, fresh);
      writeRooms({ ...fresh, [sample.id]: sample });
    }
    window.localStorage.setItem(SEEDED_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export function saveProfile(rawName: string): Profile {
  const name = cleanName(rawName);
  const existing = readProfile();
  let next: Profile;

  if (existing) {
    next = { ...existing, name };
    const fresh = readRoomsFresh();
    let changed = false;
    const updatedRooms: RoomsMap = {};
    for (const [id, room] of Object.entries(fresh)) {
      if (room.members.some((member) => member.id === existing.id && member.name !== name)) {
        changed = true;
        updatedRooms[id] = {
          ...room,
          members: room.members.map((member) =>
            member.id === existing.id ? { ...member, name } : member,
          ),
        };
      } else {
        updatedRooms[id] = room;
      }
    }
    writeProfileInternal(next);
    if (changed) writeRooms(updatedRooms);
    return next;
  }

  next = { id: uid("usr"), name, createdAt: Date.now() };
  writeProfileInternal(next);
  ensureSampleRoom(next);
  return next;
}

function blankRoom(profile: Profile, input: { name: string; subject?: string; goal?: string }, rooms: RoomsMap): Room {
  const now = Date.now();
  return {
    id: generateRoomCode(rooms),
    name: cleanText(input.name, 48) || "Untitled Room",
    subject: cleanText(input.subject, 24).toUpperCase() || "GENERAL",
    goal: cleanText(input.goal, 180),
    createdAt: now,
    lastActivityAt: now,
    createdBy: profile.id,
    members: [{ id: profile.id, name: profile.name, role: "owner", joinedAt: now }],
    messages: [makeSystemMessage("ROOM CREATED · SHARED CLOCK ONLINE")],
    tasks: [],
    events: [],
    notes: "",
    timer: freshTimer(),
    focusLog: [],
  };
}

export function createRoom(
  profile: Profile,
  input: { name: string; subject?: string; goal?: string },
): Room | null {
  if (!hasWindow()) return null;
  const name = cleanText(input.name, 48);
  if (!name) return null;
  const fresh = readRoomsFresh();
  const room = blankRoom(profile, { ...input, name }, fresh);
  writeRooms({ ...fresh, [room.id]: room });
  return room;
}

export function joinRoomByCode(profile: Profile, rawCode: string): Room | null {
  if (!hasWindow()) return null;
  const code = normalizeRoomCode(rawCode);
  if (code.length !== 6) return null;
  const fresh = readRoomsFresh();
  const existing = fresh[code];
  if (!existing) return null;
  if (existing.members.some((member) => member.id === profile.id)) return existing;

  const joined: Room = {
    ...existing,
    lastActivityAt: Date.now(),
    members: [
      ...existing.members,
      { id: profile.id, name: profile.name, role: "member", joinedAt: Date.now() },
    ],
    messages: [
      ...existing.messages,
      makeSystemMessage(`${profile.name.toUpperCase()} JOINED THE ROOM`),
    ].slice(-200),
  };
  writeRooms({ ...fresh, [code]: joined });
  return joined;
}

export function updateRoom(
  roomId: string,
  updater: (room: Room) => Room,
  options: { touch?: boolean } = {},
): void {
  if (!hasWindow()) return;
  const code = normalizeRoomCode(roomId);
  const fresh = readRoomsFresh();
  const existing = fresh[code];
  if (!existing) return;
  const updated = updater(existing);
  if (updated === existing) {
    roomsCache = fresh;
    emit();
    return;
  }
  const stamped =
    options.touch === false ? updated : { ...updated, lastActivityAt: Date.now() };
  writeRooms({ ...fresh, [code]: stamped });
}

export function deleteRoom(roomId: string): void {
  if (!hasWindow()) return;
  const code = normalizeRoomCode(roomId);
  const fresh = readRoomsFresh();
  if (!fresh[code]) return;
  const next = { ...fresh };
  delete next[code];
  writeRooms(next);
}

export function leaveRoom(roomId: string, profileId: string): void {
  updateRoom(roomId, (room) => {
    if (room.createdBy === profileId) return room;
    const members = room.members.filter((member) => member.id !== profileId);
    if (members.length === room.members.length) return room;
    return { ...room, members };
  });
}

/* -------------------------------------------------------------------------- */
/*  Tasks, events, messages, notes                                             */
/* -------------------------------------------------------------------------- */

export function addTask(roomId: string, profile: Profile, rawTitle: string, dueDate: string | null): void {
  const title = cleanText(rawTitle, 140);
  if (!title) return;
  updateRoom(roomId, (room) => ({
    ...room,
    tasks: [
      ...room.tasks,
      {
        id: uid("task"),
        title,
        done: false,
        createdAt: Date.now(),
        completedAt: null,
        dueDate: dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : null,
        createdBy: profile.id,
        createdByName: profile.name,
      },
    ],
  }));
}

export function toggleTask(roomId: string, taskId: string): void {
  updateRoom(roomId, (room) => {
    let changed = false;
    const tasks = room.tasks.map((task) => {
      if (task.id !== taskId) return task;
      changed = true;
      const done = !task.done;
      return { ...task, done, completedAt: done ? Date.now() : null };
    });
    return changed ? { ...room, tasks } : room;
  });
}

export function deleteTask(roomId: string, taskId: string): void {
  updateRoom(roomId, (room) => {
    const tasks = room.tasks.filter((task) => task.id !== taskId);
    return tasks.length === room.tasks.length ? room : { ...room, tasks };
  });
}

export function clearCompletedTasks(roomId: string): void {
  updateRoom(roomId, (room) => {
    const tasks = room.tasks.filter((task) => !task.done);
    return tasks.length === room.tasks.length ? room : { ...room, tasks };
  });
}

export function addEvent(
  roomId: string,
  profile: Profile,
  input: { title: string; date: string; time: string; durationMin: number },
): void {
  const title = cleanText(input.title, 90);
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return;
  const time = /^\d{2}:\d{2}$/.test(input.time) ? input.time : "18:00";
  updateRoom(roomId, (room) => ({
    ...room,
    events: [
      ...room.events,
      {
        id: uid("evt"),
        title,
        date: input.date,
        time,
        durationMin: clampDuration(input.durationMin, 30),
        createdAt: Date.now(),
        createdBy: profile.id,
        createdByName: profile.name,
      },
    ],
  }));
}

export function deleteEvent(roomId: string, eventId: string): void {
  updateRoom(roomId, (room) => {
    const events = room.events.filter((event) => event.id !== eventId);
    return events.length === room.events.length ? room : { ...room, events };
  });
}

export function sendMessage(roomId: string, profile: Profile, rawText: string): void {
  const text = cleanText(rawText, 500);
  if (!text) return;
  updateRoom(roomId, (room) => ({
    ...room,
    messages: [
      ...room.messages,
      {
        id: uid("msg"),
        authorId: profile.id,
        authorName: profile.name,
        text,
        createdAt: Date.now(),
        kind: "text" as const,
      },
    ].slice(-200),
  }));
}

export function setRoomNotes(roomId: string, notes: string): void {
  const next = notes.slice(0, 20_000);
  updateRoom(roomId, (room) => (room.notes === next ? room : { ...room, notes: next }));
}

/* -------------------------------------------------------------------------- */
/*  Shared timer                                                               */
/* -------------------------------------------------------------------------- */

function durationSec(timer: TimerState, mode: TimerMode): number {
  return clampDuration(timer.durations[mode], DEFAULT_DURATIONS[mode]) * 60;
}

export function startTimer(roomId: string, profile: Profile): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    if (timer.running) return room;
    const remaining = timer.remainingSec > 0 ? timer.remainingSec : timer.totalSec;
    const now = Date.now();
    return {
      ...room,
      timer: {
        ...timer,
        running: true,
        endsAt: now + remaining * 1000,
        remainingSec: remaining,
        totalSec: Math.max(timer.totalSec, remaining),
        updatedAt: now,
        updatedBy: profile.id,
        updatedByName: profile.name,
      },
    };
  });
}

export function pauseTimer(roomId: string): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    if (!timer.running) return room;
    const remaining = timer.endsAt
      ? Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000))
      : timer.remainingSec;
    return {
      ...room,
      timer: { ...timer, running: false, endsAt: null, remainingSec: remaining, updatedAt: Date.now() },
    };
  });
}

export function resetTimer(roomId: string): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    const total = durationSec(timer, timer.mode);
    return {
      ...room,
      timer: {
        ...timer,
        running: false,
        endsAt: null,
        remainingSec: total,
        totalSec: total,
        updatedAt: Date.now(),
      },
    };
  });
}

export function selectTimerMode(roomId: string, mode: TimerMode): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    if (timer.mode === mode && !timer.running) return room;
    const total = durationSec(timer, mode);
    return {
      ...room,
      timer: {
        ...timer,
        mode,
        running: false,
        endsAt: null,
        remainingSec: total,
        totalSec: total,
        updatedAt: Date.now(),
      },
    };
  });
}

export function skipTimer(roomId: string): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    const nextMode: TimerMode =
      timer.mode === "focus"
        ? (timer.cycle + 1) % 4 === 0
          ? "long"
          : "short"
        : "focus";
    const total = durationSec(timer, nextMode);
    return {
      ...room,
      timer: {
        ...timer,
        mode: nextMode,
        running: false,
        endsAt: null,
        remainingSec: total,
        totalSec: total,
        updatedAt: Date.now(),
      },
    };
  });
}

export function updateDurations(roomId: string, raw: Durations): void {
  const durations: Durations = {
    focus: clampDuration(raw.focus, DEFAULT_DURATIONS.focus),
    short: clampDuration(raw.short, DEFAULT_DURATIONS.short),
    long: clampDuration(raw.long, DEFAULT_DURATIONS.long),
  };
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    const total = durations[timer.mode] * 60;
    return {
      ...room,
      timer: {
        ...timer,
        running: false,
        endsAt: null,
        remainingSec: total,
        totalSec: total,
        cycle: 0,
        durations,
        updatedAt: Date.now(),
      },
    };
  });
}

/** Advances the shared clock once. Safe to call from multiple tabs. */
export function completeTimer(
  roomId: string,
  expectedEndsAt: number,
  fallback?: { id: string; name: string } | null,
): void {
  updateRoom(roomId, (room) => {
    const timer = room.timer;
    if (!timer.running || timer.endsAt !== expectedEndsAt) return room;

    const finishedFocus = timer.mode === "focus";
    const nextCycle = finishedFocus ? timer.cycle + 1 : timer.cycle;
    const nextMode: TimerMode = finishedFocus
      ? nextCycle % 4 === 0
        ? "long"
        : "short"
      : "focus";
    const nextTotal = durationSec(timer, nextMode);
    const now = Date.now();
    const minutes = Math.max(1, Math.round(timer.totalSec / 60));
    const actorId = timer.updatedBy ?? fallback?.id ?? "system";
    const actorName = timer.updatedByName ?? fallback?.name ?? "Guest";

    const focusLog: FocusLogEntry[] = finishedFocus
      ? [
          ...room.focusLog,
          {
            id: uid("focus"),
            startedAt: expectedEndsAt - timer.totalSec * 1000,
            endedAt: expectedEndsAt,
            minutes,
            memberId: actorId,
            memberName: actorName,
          },
        ].slice(-400)
      : room.focusLog;

    const logMessage = makeSystemMessage(
      finishedFocus ? `FOCUS COMPLETE · ${minutes} MIN LOGGED` : "BREAK COMPLETE · READY FOR FOCUS",
      now,
    );

    return {
      ...room,
      focusLog,
      messages: [...room.messages, logMessage].slice(-200),
      timer: {
        ...timer,
        mode: nextMode,
        running: false,
        endsAt: null,
        remainingSec: nextTotal,
        totalSec: nextTotal,
        cycle: nextCycle,
        updatedAt: now,
        updatedBy: null,
        updatedByName: null,
      },
    };
  });
}

/* -------------------------------------------------------------------------- */
/*  Backup + reset                                                             */
/* -------------------------------------------------------------------------- */

export function exportData(): string {
  if (!hasWindow()) return "{}";
  return JSON.stringify(
    {
      app: "study-room",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: readProfile(),
      rooms: readRoomsFresh(),
    },
    null,
    2,
  );
}

export function importData(raw: string): { ok: boolean; error?: string } {
  if (!hasWindow()) return { ok: false, error: "Backups can only be restored in the browser." };
  try {
    const parsed = asRecord(JSON.parse(raw));
    if (!parsed || typeof parsed.rooms !== "object" || parsed.rooms === null) {
      return { ok: false, error: "That file is not a Study Room backup." };
    }
    const rooms = parseRooms(JSON.stringify(parsed.rooms));
    const profileRecord = asRecord(parsed.profile);
    const profile =
      profileRecord && typeof profileRecord.id === "string" && typeof profileRecord.name === "string"
        ? { id: profileRecord.id, name: cleanName(profileRecord.name), createdAt: Number(profileRecord.createdAt) || Date.now() }
        : null;

    writeRooms(rooms);
    if (profile) writeProfileInternal(profile);
    try {
      window.localStorage.setItem(SEEDED_KEY, "1");
    } catch {
      // ignore
    }
    emit();
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not read that backup file." };
  }
}

export function resetAllData(): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(ROOMS_KEY);
    window.localStorage.removeItem(PROFILE_KEY);
    window.localStorage.removeItem(SOUND_KEY);
    window.localStorage.removeItem(SEEDED_KEY);
  } catch {
    // ignore
  }
  roomsCache = null;
  profileCache = null;
  soundCache = undefined;
  emit();
}
