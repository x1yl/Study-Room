import { addDays, fromDateKey, startOfDay, toDateKey } from "./format";
import type { Room } from "./types";

const DAY_MS = 86_400_000;

export function focusMinutesSince(room: Room, since: number): number {
  return room.focusLog.reduce(
    (total, entry) => (entry.endedAt >= since ? total + entry.minutes : total),
    0,
  );
}

export function focusMinutesToday(room: Room, now: number): number {
  return focusMinutesSince(room, startOfDay(now));
}

export function taskProgress(room: Room): { done: number; total: number; percent: number } {
  const total = room.tasks.length;
  const done = room.tasks.filter((task) => task.done).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export interface Overview {
  todayMinutes: number;
  weekMinutes: number;
  streak: number;
  openTasks: number;
  doneTasks: number;
  totalTasks: number;
  sessionsToday: number;
}

export function computeOverview(rooms: Room[], now: number): Overview {
  const todayStart = startOfDay(now);
  const weekStart = todayStart - DAY_MS * 6;
  const logs = rooms.flatMap((room) => room.focusLog);

  let todayMinutes = 0;
  let weekMinutes = 0;
  let sessionsToday = 0;
  const activeDays = new Set<string>();

  for (const entry of logs) {
    if (entry.endedAt >= todayStart) {
      todayMinutes += entry.minutes;
      sessionsToday += 1;
    }
    if (entry.endedAt >= weekStart) weekMinutes += entry.minutes;
    activeDays.add(toDateKey(new Date(entry.endedAt)));
  }

  let cursor = fromDateKey(toDateKey(new Date(now)));
  if (!activeDays.has(toDateKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (activeDays.has(toDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  const tasks = rooms.flatMap((room) => room.tasks);
  const doneTasks = tasks.filter((task) => task.done).length;

  return {
    todayMinutes,
    weekMinutes,
    streak,
    openTasks: tasks.length - doneTasks,
    doneTasks,
    totalTasks: tasks.length,
    sessionsToday,
  };
}
