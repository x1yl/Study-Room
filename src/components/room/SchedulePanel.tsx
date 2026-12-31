"use client";

import { useEffect, useMemo, useState } from "react";
import { PlusIcon, TrashIcon } from "~/components/Icons";
import {
  addDays,
  countdownLabel,
  eventTimestamp,
  formatEventDateKey,
  formatTimeValue,
  fromDateKey,
  toDateKey,
  weekdayName,
  weekdayShort,
} from "~/lib/format";
import { addEvent, deleteEvent } from "~/lib/store";
import type { Profile, Room } from "~/lib/types";

const DURATION_OPTIONS = [15, 20, 25, 30, 45, 60, 90, 120];

export function SchedulePanel({
  room,
  profile,
  now,
}: {
  room: Room;
  profile: Profile;
  now: number | null;
}) {
  const todayKey = now ? toDateKey(new Date(now)) : "";
  const [selectedDate, setSelectedDate] = useState("");
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("18:00");
  const [duration, setDuration] = useState("30");

  useEffect(() => {
    if (todayKey && !selectedDate) setSelectedDate(todayKey);
  }, [todayKey, selectedDate]);

  const week = useMemo(() => {
    if (!todayKey) return [];
    const base = fromDateKey(todayKey);
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(base, index);
      const key = toDateKey(date);
      const count = room.events.filter((event) => event.date === key).length;
      return {
        key,
        date,
        weekday: weekdayShort(date),
        weekdayLong: weekdayName(date),
        dayNumber: date.getDate(),
        count,
      };
    });
  }, [todayKey, room.events]);

  const activeDate = selectedDate || todayKey;

  const dayEvents = useMemo(
    () =>
      room.events
        .filter((event) => event.date === activeDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [room.events, activeDate],
  );

  const activeLabel = !activeDate
    ? "the selected day"
    : todayKey && activeDate === todayKey
      ? "today"
      : formatEventDateKey(activeDate);

  function submitEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !activeDate) return;
    addEvent(room.id, profile, {
      title,
      date: activeDate,
      time,
      durationMin: Number(duration),
    });
    setTitle("");
  }

  return (
    <section className="panel schedule-panel" aria-labelledby="schedule-heading">
      <div className="panel-head">
        <div>
          <p className="eyebrow">04 / Schedule</p>
          <h2 id="schedule-heading" className="panel-title display-md">
            Next seven days
          </h2>
        </div>
        <span className="micro">{room.events.length} events</span>
      </div>

      {week.length > 0 ? (
        <div className="week-strip" role="group" aria-label="Select a day in the next seven days">
          {week.map((day) => {
            const active = day.key === activeDate;
            const isToday = day.key === todayKey;
            return (
              <button
                key={day.key}
                className={`week-day ${active ? "active" : ""}`}
                type="button"
                aria-pressed={active}
                aria-label={`${day.weekdayLong} ${day.dayNumber}${isToday ? ", today" : ""}, ${day.count} ${day.count === 1 ? "event" : "events"}`}
                onClick={() => setSelectedDate(day.key)}
              >
                <span className="week-day-name">{day.weekday}</span>
                <span className="week-day-num">{day.dayNumber}</span>
                <span className={`week-day-dot ${day.count > 0 ? "visible" : ""}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="week-strip week-strip-placeholder" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => (
            <span className="week-day" key={index} />
          ))}
        </div>
      )}

      {dayEvents.length === 0 ? (
        <div className="event-empty">
          <span className="micro">Nothing scheduled</span>
          <p>Add a block below. Forty-five minutes is usually enough to make a dent.</p>
        </div>
      ) : (
        <ul className="event-list">
          {dayEvents.map((event) => {
            const start = eventTimestamp(event.date, event.time);
            const end = start !== null ? start + event.durationMin * 60_000 : null;
            let badge: string | null = null;
            let badgeState = "upcoming";
            if (now !== null && start !== null) {
              if (end !== null && end <= now) {
                badge = "Ended";
                badgeState = "ended";
              } else if (start <= now) {
                badge = "Now";
                badgeState = "now";
              } else {
                badge = countdownLabel(start, now);
              }
            }
            return (
              <li className={`event-item ${badgeState === "ended" ? "ended" : ""}`} key={event.id}>
                <span className="event-time">{formatTimeValue(event.time)}</span>
                <div className="event-info">
                  <span className="event-title">{event.title}</span>
                  <span className="micro event-meta">
                    {event.durationMin} min · added by {event.createdByName}
                  </span>
                </div>
                <div className="event-side">
                  {badge && <span className={`event-badge ${badgeState}`}>{badge}</span>}
                  <button
                    className="icon-btn event-delete"
                    type="button"
                    aria-label={`Delete event “${event.title}”`}
                    title="Delete event"
                    onClick={() => deleteEvent(room.id, event.id)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form className="event-form" onSubmit={submitEvent}>
        <p className="micro event-form-label">Add to {activeLabel}</p>
        <label className="field" htmlFor="event-title">
          <span>Event title</span>
          <input
            id="event-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Calculus review"
            maxLength={90}
            autoComplete="off"
          />
        </label>
        <div className="event-form-row">
          <label className="field" htmlFor="event-time">
            <span>Time</span>
            <input
              id="event-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              required
            />
          </label>
          <label className="field" htmlFor="event-duration">
            <span>Minutes</span>
            <select
              id="event-duration"
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
            >
              {DURATION_OPTIONS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} min
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn-solid btn-sm event-add"
            type="submit"
            disabled={!title.trim() || !activeDate}
          >
            <PlusIcon /> Add
          </button>
        </div>
      </form>
    </section>
  );
}
