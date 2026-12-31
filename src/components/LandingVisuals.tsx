import type { ReactNode } from "react";

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M2 6.2 4.7 9 10 3.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
    </svg>
  );
}

function TimerMock() {
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const angle = (index * 6 * Math.PI) / 180;
    const major = index % 5 === 0;
    const inner = major ? 144 : 149;
    const outer = 157;
    return (
      <line
        key={index}
        x1={160 + Math.cos(angle) * inner}
        y1={160 + Math.sin(angle) * inner}
        x2={160 + Math.cos(angle) * outer}
        y2={160 + Math.sin(angle) * outer}
      />
    );
  });

  return (
    <div className="mock mock-timer" aria-hidden="true">
      <div className="mock-top">
        <span className="micro">Focus console</span>
        <span className="mock-live">
          <i className="live-dot" /> In session
        </span>
      </div>
      <div className="mock-timer-body">
        <div className="mock-ring">
          <svg viewBox="0 0 320 320">
            <g stroke="currentColor" strokeWidth="1" opacity="0.32">
              {ticks}
            </g>
            <circle
              cx="160"
              cy="160"
              r="132"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
            <circle
              cx="160"
              cy="160"
              r="132"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="590 830"
              transform="rotate(-90 160 160)"
            />
            <circle cx="160" cy="28" r="3.5" fill="currentColor" />
          </svg>
          <div className="mock-ring-center">
            <span className="mock-time">24:38</span>
            <span className="micro">Focus · Cycle 02 / 04</span>
          </div>
        </div>
        <div className="mock-timer-side">
          <div className="mock-modes">
            <span className="mock-pill active">Focus 25</span>
            <span className="mock-pill">Short 05</span>
            <span className="mock-pill">Long 15</span>
          </div>
          <div className="mock-controls">
            <span className="btn-solid btn-sm">Pause</span>
            <span className="btn-ghost btn-ghost-sm">Reset</span>
            <span className="btn-ghost btn-ghost-sm">Skip</span>
          </div>
          <div className="mock-stats">
            <div>
              <span className="mock-stat-num">50</span>
              <span className="micro">Minutes today</span>
            </div>
            <div>
              <span className="mock-stat-num">02</span>
              <span className="micro">Cycles done</span>
            </div>
          </div>
          <p className="mock-caption">Shared clock · started by Kevin</p>
        </div>
      </div>
    </div>
  );
}

function TasksMock() {
  const rows: Array<{ title: string; meta: string; done: boolean }> = [
    { title: "Review integration techniques", meta: "Today", done: true },
    { title: "Draft essay outline — thesis + claims", meta: "Today", done: false },
    { title: "Problem set 4 · questions 1–12", meta: "Tomorrow", done: false },
    { title: "Make a one-page formula sheet", meta: "No due date", done: true },
  ];

  return (
    <div className="mock mock-tasks" aria-hidden="true">
      <div className="mock-top">
        <span className="micro">Task manifest</span>
        <span className="micro">2 / 4 complete</span>
      </div>
      <div className="mock-progress">
        <span style={{ width: "50%" }} />
      </div>
      <ul className="mock-task-list">
        {rows.map((row) => (
          <li key={row.title} className={row.done ? "done" : ""}>
            <span className="mock-check">{row.done && <CheckIcon />}</span>
            <span className="mock-task-title">{row.title}</span>
            <span className="micro mock-task-meta">{row.meta}</span>
          </li>
        ))}
      </ul>
      <div className="mock-add">
        <span className="micro">Add a task to the manifest…</span>
        <span className="mock-pill active">Add</span>
      </div>
    </div>
  );
}

function CommsMock() {
  return (
    <div className="mock mock-comms" aria-hidden="true">
      <div className="mock-top">
        <span className="micro">Crew comms</span>
        <span className="mock-live">
          <i className="live-dot" /> 2 online
        </span>
      </div>
      <div className="mock-crew">
        <div className="mock-crew-person">
          <span className="avatar avatar-sm">KZ</span>
          <span>
            <strong>Kevin</strong>
            <em>Focusing · 24:38 left</em>
          </span>
        </div>
        <div className="mock-crew-person">
          <span className="avatar avatar-sm avatar-ghost">MC</span>
          <span>
            <strong>Mission Control</strong>
            <em>Standby</em>
          </span>
        </div>
      </div>
      <div className="mock-chat">
        <div className="mock-sys micro">FOCUS COMPLETE · 25 MIN LOGGED</div>
        <div className="mock-bubble-row">
          <span className="avatar avatar-sm avatar-ghost">MC</span>
          <div className="mock-bubble">
            <span className="micro">Mission Control · 2m ago</span>
            <p>Starting a 25-minute calc block. Ping me at the break?</p>
          </div>
        </div>
        <div className="mock-bubble-row own">
          <div className="mock-bubble own">
            <span className="micro">Kevin · 1m ago</span>
            <p>In. I’ll take integration by parts.</p>
          </div>
        </div>
      </div>
      <div className="mock-quick">
        <span className="mock-pill">Starting now</span>
        <span className="mock-pill">On a break</span>
        <span className="mock-pill">Need help?</span>
      </div>
    </div>
  );
}

function ScheduleMock() {
  const days: Array<{ day: string; date: string; active?: boolean; dot?: boolean }> = [
    { day: "Mon", date: "12" },
    { day: "Tue", date: "13", active: true, dot: true },
    { day: "Wed", date: "14" },
    { day: "Thu", date: "15", dot: true },
    { day: "Fri", date: "16" },
    { day: "Sat", date: "17" },
    { day: "Sun", date: "18" },
  ];

  return (
    <div className="mock mock-schedule" aria-hidden="true">
      <div className="mock-top">
        <span className="micro">Schedule</span>
        <span className="micro">Next 7 days</span>
      </div>
      <div className="mock-week">
        {days.map((item) => (
          <span
            key={item.day}
            className={`mock-day ${item.active ? "active" : ""}`}
          >
            <em>{item.day}</em>
            <strong>{item.date}</strong>
            {item.dot && <i />}
          </span>
        ))}
      </div>
      <div className="mock-events">
        <div className="mock-event">
          <span className="mock-event-time">18:00</span>
          <div>
            <strong>Calculus review</strong>
            <span className="micro">45 min · Today</span>
          </div>
          <span className="mock-event-count">in 2h</span>
        </div>
        <div className="mock-event">
          <span className="mock-event-time">20:30</span>
          <div>
            <strong>Flashcards + wind-down</strong>
            <span className="micro">20 min · Today</span>
          </div>
          <span className="mock-event-count">in 4h</span>
        </div>
      </div>
      <div className="mock-notes">
        <span className="micro">Room notes · autosaved</span>
        <p>Integration by parts: pick u so that du gets simpler…</p>
      </div>
    </div>
  );
}

export function Showcase({
  index,
  label,
  title,
  copy,
  points,
  visual,
  reverse = false,
}: {
  index: string;
  label: string;
  title: string;
  copy: string;
  points: string[];
  visual: ReactNode;
  reverse?: boolean;
}) {
  return (
    <article className={`showcase ${reverse ? "reverse" : ""}`}>
      <div className="showcase-copy">
        <p className="eyebrow">
          {index} / {label}
        </p>
        <h3 className="display-lg">{title}</h3>
        <p>{copy}</p>
        <ul className="showcase-points">
          {points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </div>
      <div className="showcase-visual">{visual}</div>
    </article>
  );
}

export { TimerMock, TasksMock, CommsMock, ScheduleMock };
