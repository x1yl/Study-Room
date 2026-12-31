"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  firstName,
  formatClock,
  formatDayEyebrow,
  formatMinutes,
  formatRelativeTime,
  getGreeting,
} from "~/lib/format";
import { computeOverview, focusMinutesToday, taskProgress } from "~/lib/stats";
import {
  createRoom,
  deleteRoom,
  ensureSampleRoom,
  joinRoomByCode,
  leaveRoom,
  normalizeRoomCode,
  useProfile,
  useRooms,
} from "~/lib/store";
import { useNow } from "~/lib/useNow";
import { AppNav } from "./AppNav";
import { Onboarding } from "./Onboarding";
import { SiteFooter } from "./SiteFooter";

const SUBJECTS = [
  "General",
  "Math",
  "Science",
  "Humanities",
  "Languages",
  "Exam prep",
  "Project",
];

function TrashIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
    </svg>
  );
}

export function Dashboard() {
  const profile = useProfile();
  const rooms = useRooms();
  const router = useRouter();
  const now = useNow(1000);

  const [createName, setCreateName] = useState("");
  const [createSubject, setCreateSubject] = useState("General");
  const [createGoal, setCreateGoal] = useState("");
  const [createError, setCreateError] = useState("");

  const [joinCode, setJoinCode] = useState("");
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    ensureSampleRoom(profile);
  }, [profile]);

  const visibleRooms = useMemo(() => {
    if (!profile) return [];
    return Object.values(rooms)
      .filter((room) => room.members.some((member) => member.id === profile.id))
      .sort((a, b) => b.lastActivityAt - a.lastActivityAt);
  }, [rooms, profile]);

  const clockNow = now ?? 0;
  const overview = useMemo(
    () => computeOverview(visibleRooms, clockNow || Date.now()),
    [visibleRooms, clockNow],
  );

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    if (!createName.trim()) {
      setCreateError("Give the room a name first.");
      return;
    }
    const room = createRoom(profile, {
      name: createName,
      subject: createSubject,
      goal: createGoal,
    });
    if (!room) {
      setCreateError("Could not create that room. Check your browser storage and try again.");
      return;
    }
    setCreateError("");
    router.push(`/room/${room.id}`);
  }

  function handleJoin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const code = normalizeRoomCode(joinCode);
    if (code.length !== 6) {
      setJoinError("Room codes are six characters, like K7M2QX.");
      return;
    }
    const room = joinRoomByCode(profile, code);
    if (!room) {
      setJoinError("No room found for that code on this device.");
      return;
    }
    setJoinError("");
    router.push(`/room/${room.id}`);
  }

  function handleRemove(roomId: string, roomName: string, isOwner: boolean) {
    const message = isOwner
      ? `Delete “${roomName}”? Its tasks, messages, notes, and focus log will be removed from this browser.`
      : `Leave “${roomName}”? You can rejoin later with its room code if it still exists on this device.`;
    if (!window.confirm(message)) return;
    if (isOwner) deleteRoom(roomId);
    else if (profile) leaveRoom(roomId, profile.id);
  }

  if (profile === undefined) {
    return (
      <>
        <AppNav profile={undefined} />
        <main className="dash">
          <div className="dash-loading" role="status">
            <span className="live-dot" aria-hidden="true" />
            <span className="micro">Loading mission control…</span>
          </div>
        </main>
      </>
    );
  }

  if (profile === null) return <Onboarding />;

  const greeting = now
    ? `${getGreeting(new Date(now).getHours())}, ${firstName(profile.name)}.`
    : `Welcome back, ${firstName(profile.name)}.`;

  return (
    <>
      <AppNav profile={profile} />
      <main className="dash" id="top">
        <header className="dash-hero">
          <div className="dash-hero-main">
            <p className="eyebrow">
              Mission control · {now ? formatDayEyebrow(now) : "Standing by"}
            </p>
            <h1 className="display-xxl">{greeting}</h1>
            <p className="lead dash-lead">
              Pick a room, set a focus cycle, and let the shared clock do the remembering.
              Everything here lives in this browser — no account, no cloud.
            </p>
          </div>
          <div className="dash-clock" aria-label="Local time">
            <span className="micro">Local time</span>
            <strong>{now ? formatClock(now) : "--:--:-- --"}</strong>
            <span className="dash-clock-foot">
              <i className="live-dot" aria-hidden="true" /> System ready
            </span>
          </div>
        </header>

        <section className="telemetry" aria-label="Study telemetry">
          <div className="telemetry-cell">
            <span className="micro">Focus today</span>
            <strong>{formatMinutes(overview.todayMinutes)}</strong>
            <span className="telemetry-sub">
              {overview.sessionsToday === 0
                ? "No completed cycles yet"
                : `${overview.sessionsToday} ${overview.sessionsToday === 1 ? "cycle" : "cycles"} landed`}
            </span>
          </div>
          <div className="telemetry-cell">
            <span className="micro">Last 7 days</span>
            <strong>{formatMinutes(overview.weekMinutes)}</strong>
            <span className="telemetry-sub">Rolling focus total</span>
          </div>
          <div className="telemetry-cell">
            <span className="micro">Current streak</span>
            <strong>
              {String(overview.streak).padStart(2, "0")}
              <small> {overview.streak === 1 ? "day" : "days"}</small>
            </strong>
            <span className="telemetry-sub">Consecutive focus days</span>
          </div>
          <div className="telemetry-cell">
            <span className="micro">Open tasks</span>
            <strong>
              {String(overview.openTasks).padStart(2, "0")}
              <small> / {overview.totalTasks} total</small>
            </strong>
            <span className="telemetry-sub">{overview.doneTasks} completed</span>
          </div>
        </section>

        <section className="dash-section" id="rooms" aria-labelledby="rooms-title">
          <div className="band-head">
            <div>
              <p className="eyebrow">Hangar / Active rooms</p>
              <h2 id="rooms-title" className="display-lg">
                Your rooms
              </h2>
            </div>
            <p className="band-lead">
              Rooms live in this browser. Open one in a second tab to see the shared clock,
              chat, tasks, and notes stay in sync live.
            </p>
          </div>

          <div className="dash-actions">
            <form className="action-panel" onSubmit={handleCreate}>
              <div className="action-panel-head">
                <span className="eyebrow">01 / Start a room</span>
                <span className="micro">Takes ~15 seconds</span>
              </div>
              <div className="action-fields">
                <label className="field field-grow">
                  <span>Room name</span>
                  <input
                    value={createName}
                    onChange={(event) => {
                      setCreateName(event.target.value);
                      if (createError) setCreateError("");
                    }}
                    placeholder="e.g. Calculus finals"
                    maxLength={48}
                    required
                  />
                </label>
                <label className="field field-subject">
                  <span>Subject</span>
                  <select
                    value={createSubject}
                    onChange={(event) => setCreateSubject(event.target.value)}
                  >
                    {SUBJECTS.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="field">
                <span>
                  Objective <em>optional</em>
                </span>
                <input
                  value={createGoal}
                  onChange={(event) => setCreateGoal(event.target.value)}
                  placeholder="What does a good session look like?"
                  maxLength={180}
                />
              </label>
              {createError && (
                <p className="form-error" role="alert">
                  {createError}
                </p>
              )}
              <div className="action-foot">
                <button className="btn-solid" type="submit" disabled={!createName.trim()}>
                  Create room <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>

            <form className="action-panel" onSubmit={handleJoin}>
              <div className="action-panel-head">
                <span className="eyebrow">02 / Join with a code</span>
                <span className="micro">Six characters</span>
              </div>
              <label className="field">
                <span>Room code or invite link</span>
                <input
                  className="code-input"
                  value={joinCode}
                  onChange={(event) => {
                    setJoinCode(event.target.value);
                    if (joinError) setJoinError("");
                  }}
                  placeholder="K7M2QX"
                  maxLength={120}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </label>
              <p className="field-hint">
                Rooms are local-first, so a code finds rooms saved in this browser. On
                another device, create a room with the same code or restore a backup.
              </p>
              {joinError && (
                <p className="form-error" role="alert">
                  {joinError}
                </p>
              )}
              <div className="action-foot">
                <button className="btn-ghost" type="submit" disabled={!joinCode.trim()}>
                  Join room <span aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          </div>

          {visibleRooms.length === 0 ? (
            <div className="room-empty">
              <p className="eyebrow">Hangar empty</p>
              <h3 className="display-md">No rooms on the pad.</h3>
              <p>
                Start one above with a name and an objective, or join an existing room by
                its six-character code.
              </p>
            </div>
          ) : (
            <div className="room-grid">
              {visibleRooms.map((room, index) => {
                const progress = taskProgress(room);
                const todayMin = focusMinutesToday(room, clockNow || Date.now());
                const isOwner = room.createdBy === profile.id;
                return (
                  <article className="room-card" key={room.id}>
                    <div className="room-card-top">
                      <span className="room-index">{String(index + 1).padStart(2, "0")}</span>
                      <div className="room-tags">
                        <span className="chip">{room.subject}</span>
                        <span className="chip chip-code">{room.id}</span>
                      </div>
                    </div>
                    <Link className="room-title-link" href={`/room/${room.id}`}>
                      <h3 className="display-md">{room.name}</h3>
                    </Link>
                    <p className="room-goal">
                      {room.goal || "No objective set yet — write one in the room notes."}
                    </p>
                    <div className="room-card-meta">
                      <span>
                        {room.members.length} crew
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Active{" "}
                        {formatRelativeTime(
                          room.lastActivityAt,
                          clockNow || room.lastActivityAt,
                        )}
                      </span>
                    </div>
                    <div
                      className="room-progress"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progress.percent}
                      aria-label={`${progress.done} of ${progress.total} tasks complete`}
                    >
                      <span style={{ width: `${progress.percent}%` }} />
                    </div>
                    <div className="room-card-foot">
                      <span className="micro room-card-stats">
                        {progress.done}/{progress.total} tasks · {formatMinutes(todayMin)} today
                      </span>
                      <div className="room-card-actions">
                        <Link className="room-enter" href={`/room/${room.id}`}>
                          Enter room <span aria-hidden="true">→</span>
                        </Link>
                        <button
                          className="icon-btn room-delete"
                          type="button"
                          onClick={() => handleRemove(room.id, room.name, isOwner)}
                          aria-label={isOwner ? `Delete ${room.name}` : `Leave ${room.name}`}
                          title={isOwner ? "Delete room" : "Leave room"}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
