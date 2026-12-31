"use client";

import { signIn } from "next-auth/react";
import { useMemo, useState } from "react";
import { CheckIcon } from "~/components/Icons";
import { api } from "~/trpc/react";

function formatAgendaTime(value: string | undefined | null): string {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow = date.toDateString() === tomorrow.toDateString();
  const hasTime = value.includes("T");
  const timeLabel = hasTime
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";
  if (isToday) return timeLabel ? `Today · ${timeLabel}` : "Today";
  if (isTomorrow) return timeLabel ? `Tomorrow · ${timeLabel}` : "Tomorrow";
  const dateLabel = date.toLocaleDateString([], { month: "short", day: "numeric" });
  return timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel;
}

export function GoogleAgendaPanel() {
  const [showSettings, setShowSettings] = useState(false);
  const [hiddenCalendars, setHiddenCalendars] = useState<Set<string>>(new Set());
  const [showTasks, setShowTasks] = useState(true);
  const [timeRange] = useState(() => ({
    timeMin: new Date().toISOString(),
    timeMax: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  }));

  const calendarQuery = api.calendar.getCalendarData.useQuery(timeRange, {
    retry: false,
    refetchInterval: 60_000,
  });
  const tasksQuery = api.tasks.getTasks.useQuery(undefined, {
    retry: false,
    refetchInterval: 60_000,
    enabled: showTasks,
  });

  const events = calendarQuery.data?.allEvents ?? [];
  const calendars = calendarQuery.data?.calendars ?? [];
  const tasks = tasksQuery.data ?? [];

  const notConnected =
    calendarQuery.error?.data?.code === "UNAUTHORIZED" ||
    tasksQuery.error?.data?.code === "UNAUTHORIZED";

  const items = useMemo(() => {
    const filteredEvents = events.filter(
      (event) => !hiddenCalendars.has(event.calendarId),
    );
    const combined = [
      ...filteredEvents.map((event) => ({
        kind: "event" as const,
        key: `event-${event.calendarId}-${event.id ?? event.summary}`,
        title: event.summary ?? "Untitled event",
        when: formatAgendaTime(event.start?.dateTime ?? event.start?.date),
        source: event.calendarTitle ?? "Calendar",
        location: event.location ?? null,
        sort: event.start?.dateTime ?? event.start?.date ?? "",
      })),
      ...(showTasks ? tasks : []).map((task) => ({
        kind: "task" as const,
        key: `task-${task.listId}-${task.id ?? task.title}`,
        title: task.title ?? "Untitled task",
        when: formatAgendaTime(task.due),
        source: task.listTitle ?? "Tasks",
        location: null,
        sort: task.due ?? "9999",
      })),
    ];
    combined.sort((a, b) => a.sort.localeCompare(b.sort));
    return combined;
  }, [events, tasks, hiddenCalendars, showTasks]);

  const isLoading = calendarQuery.isLoading || (showTasks && tasksQuery.isLoading);

  function connectGoogle() {
    void signIn("google", {
      callbackUrl:
        typeof window !== "undefined" ? window.location.href : "/dashboard",
    });
  }

  return (
    <section className="panel agenda-panel" aria-labelledby="agenda-heading">
      <div className="panel-head">
        <div>
          <h2 id="agenda-heading" className="panel-title display-md">
            Google Calendar
          </h2>
        </div>
        {!notConnected && !isLoading && (
          <button
            className="text-link"
            type="button"
            aria-expanded={showSettings}
            onClick={() => setShowSettings((value) => !value)}
          >
            {showSettings ? "Hide settings" : "Settings"}
          </button>
        )}
      </div>

      {notConnected ? (
        <div className="agenda-empty">
          <span className="micro">Not connected</span>
          <p>
            Sign in with Google to see your upcoming Calendar events and Tasks
            alongside this room’s schedule.
          </p>
          <button className="btn-ghost btn-ghost-sm" type="button" onClick={connectGoogle}>
            Connect Google
          </button>
        </div>
      ) : isLoading ? (
        <div className="agenda-empty" role="status">
          <span className="micro">Loading calendar…</span>
        </div>
      ) : calendarQuery.isError ? (
        <div className="agenda-empty">
          <span className="micro">Calendar unavailable</span>
          <p>{calendarQuery.error.message}</p>
          <button className="btn-ghost btn-ghost-sm" type="button" onClick={connectGoogle}>
            Reconnect Google
          </button>
        </div>
      ) : (
        <>
          {showSettings && (
            <div className="agenda-settings">
              <label className="agenda-check">
                <input
                  type="checkbox"
                  checked={showTasks}
                  onChange={(event) => setShowTasks(event.target.checked)}
                />
                <span>Show Google Tasks</span>
              </label>
              {calendars.length > 0 && (
                <div className="agenda-calendars">
                  <span className="micro">Calendars</span>
                  {calendars.map((calendar) => (
                    <label className="agenda-check" key={calendar.id}>
                      <input
                        type="checkbox"
                        checked={!hiddenCalendars.has(calendar.id ?? "")}
                        onChange={(event) => {
                          setHiddenCalendars((previous) => {
                            const next = new Set(previous);
                            const id = calendar.id ?? "";
                            if (event.target.checked) next.delete(id);
                            else next.add(id);
                            return next;
                          });
                        }}
                      />
                      <span>{calendar.summary ?? "Calendar"}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {items.length === 0 ? (
            <div className="agenda-empty">
              <span className="micro">Nothing upcoming</span>
              <p>
                No events or due tasks in the next 30 days. Add something to Google
                Calendar or reconnect Google if this looks wrong.
              </p>
              <button className="btn-ghost btn-ghost-sm" type="button" onClick={connectGoogle}>
                Reconnect Google
              </button>
            </div>
          ) : (
            <ul className="agenda-list" aria-label="Upcoming Google Calendar events and tasks">
              {items.slice(0, 10).map((item) => (
                <li className="agenda-item" key={item.key}>
                  <span className={`agenda-icon ${item.kind}`} aria-hidden="true">
                    {item.kind === "task" ? <CheckIcon size={12} /> : null}
                  </span>
                  <div className="agenda-info">
                    <span className="agenda-title">{item.title}</span>
                    <span className="micro agenda-meta">
                      {item.when}
                      {item.location ? ` · ${item.location}` : ""}
                    </span>
                  </div>
                  <span className="micro agenda-source">{item.source}</span>
                </li>
              ))}
            </ul>
          )}

          {items.length > 10 && (
            <p className="micro agenda-more">and {items.length - 10} more items</p>
          )}
        </>
      )}
    </section>
  );
}
