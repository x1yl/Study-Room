const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function fromDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function getGreeting(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatDayEyebrow(timestamp: number): string {
  const date = new Date(timestamp);
  return `${WEEKDAYS[date.getDay()]} · ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  let hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${pad2(hours)}:${minutes}:${seconds} ${suffix}`;
}

export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  let hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${suffix}`;
}

export function formatShortDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function formatRelativeDay(timestamp: number, now = Date.now()): string {
  const diff = startOfDay(now) - startOfDay(timestamp);
  const day = 86_400_000;
  if (diff === 0) return "Today";
  if (diff === day) return "Yesterday";
  if (diff === -day) return "Tomorrow";
  if (diff > day && diff < day * 7) return `${Math.round(diff / day)} days ago`;
  return formatShortDate(timestamp);
}

export function formatRelativeTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minute = 60_000;
  if (diff < minute) return "just now";
  if (diff < minute * 60) return `${Math.floor(diff / minute)}m ago`;
  if (diff < minute * 60 * 24) return `${Math.floor(diff / (minute * 60))}h ago`;
  return formatRelativeDay(timestamp, now);
}

export function formatMinutes(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  if (minutes < 60) return `${minutes} MIN`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}H ${rest}M` : `${hours}H`;
}

export function formatMinutesLong(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
}

/** Formats a 24-hour "HH:MM" input value as a 12-hour label. */
export function formatTimeValue(value: string): string {
  const [rawHour, rawMinute] = value.split(":").map(Number);
  if (rawHour === undefined || Number.isNaN(rawHour)) return value;
  const minutes = rawMinute === undefined || Number.isNaN(rawMinute) ? 0 : rawMinute;
  const suffix = rawHour >= 12 ? "PM" : "AM";
  const hour = rawHour % 12 || 12;
  return `${hour}:${pad2(minutes)} ${suffix}`;
}

export function formatEventDateKey(key: string): string {
  const date = fromDateKey(key);
  return `${WEEKDAYS_SHORT[date.getDay()]} · ${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}`;
}

export function weekdayShort(date: Date): string {
  return WEEKDAYS_SHORT[date.getDay()] ?? "";
}

export function weekdayName(date: Date): string {
  return WEEKDAYS[date.getDay()] ?? "";
}

/** "Today", "Tomorrow", or a short date label for a YYYY-MM-DD key. */
export function formatDueDate(key: string, todayKey: string): string {
  const tomorrowKey = toDateKey(addDays(fromDateKey(todayKey), 1));
  if (key === todayKey) return "Today";
  if (key === tomorrowKey) return "Tomorrow";
  return formatEventDateKey(key);
}

/** Returns initials for an avatar, e.g. "Kevin Zheng" -> "KZ". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "??";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0] ?? ""}${words[words.length - 1]![0] ?? ""}`.toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** Converts "HH:MM" on a date key to a timestamp, or null if malformed. */
export function eventTimestamp(dateKey: string, time: string): number | null {
  const [hour, minute] = time.split(":").map(Number);
  if (hour === undefined || minute === undefined || Number.isNaN(hour) || Number.isNaN(minute)) {
    return null;
  }
  const date = fromDateKey(dateKey);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

export function countdownLabel(target: number, now: number): string {
  const diff = target - now;
  if (diff <= 0) return "Now";
  const minutes = Math.ceil(diff / 60_000);
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours < 24) return rest ? `in ${hours}h ${rest}m` : `in ${hours}h`;
  return `in ${Math.ceil(hours / 24)}d`;
}
