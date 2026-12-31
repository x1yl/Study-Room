"use client";

import { useEffect, useState } from "react";
import { formatMinutes, formatTimer } from "~/lib/format";
import { focusMinutesToday } from "~/lib/stats";
import { setSoundEnabled, useSoundEnabled } from "~/lib/sound-store";
import type { Profile, Room, TimerMode } from "~/lib/types";
import { api } from "~/trpc/react";
import { PauseIcon, PlayIcon, SoundOffIcon, SoundOnIcon } from "~/components/Icons";

const MODE_LABEL: Record<TimerMode, string> = {
  focus: "Focus session",
  short: "Short break",
  long: "Long break",
};

const MODES: TimerMode[] = ["focus", "short", "long"];

const RING_RADIUS = 144;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = (index * 6 * Math.PI) / 180;
  const major = index % 5 === 0;
  const inner = major ? 160 : 166;
  const outer = 175;
  return {
    x1: 180 + Math.cos(angle) * inner,
    y1: 180 + Math.sin(angle) * inner,
    x2: 180 + Math.cos(angle) * outer,
    y2: 180 + Math.sin(angle) * outer,
  };
});

export function FocusConsole({
  room,
  profile,
  now,
}: {
  room: Room;
  profile: Profile;
  now: number | null;
}) {
  const timer = room.timer;
  const soundOn = useSoundEnabled();
  const utils = api.useUtils();
  const [actionError, setActionError] = useState("");
  const timerMutation = api.room.updateTimer.useMutation({
    onSuccess: () => {
      setActionError("");
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (error) => setActionError(error.message),
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draft, setDraft] = useState({
    focus: String(timer.durations.focus),
    short: String(timer.durations.short),
    long: String(timer.durations.long),
  });

  useEffect(() => {
    if (settingsOpen) {
      setDraft({
        focus: String(timer.durations.focus),
        short: String(timer.durations.short),
        long: String(timer.durations.long),
      });
    }
  }, [settingsOpen, timer.durations]);

  const remainingSec =
    timer.running && timer.endsAt && now !== null
      ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
      : timer.remainingSec;
  const progress =
    timer.totalSec > 0
      ? Math.min(1, Math.max(0, 1 - remainingSec / timer.totalSec))
      : 0;
  const timeLabel = formatTimer(remainingSec);
  const headAngle = (progress * 360 - 90) * (Math.PI / 180);
  const headX = 180 + Math.cos(headAngle) * RING_RADIUS;
  const headY = 180 + Math.sin(headAngle) * RING_RADIUS;

  const landed = timer.cycle % 4;
  const setProgress =
    timer.cycle > 0 && landed === 0 ? (timer.mode === "long" ? 4 : 0) : landed;
  const cycleNumber = Math.min(4, setProgress + (timer.mode === "focus" ? 1 : 0));
  const todayMin = now !== null ? focusMinutesToday(room, now) : 0;

  function openSettings() {
    setDraft({
      focus: String(timer.durations.focus),
      short: String(timer.durations.short),
      long: String(timer.durations.long),
    });
    setSettingsOpen(true);
  }

  function runTimer(
    input:
      | { action: "start" | "pause" | "reset" | "skip" }
      | { action: "mode"; mode: TimerMode }
      | { action: "durations"; durations: { focus: number; short: number; long: number } },
  ) {
    timerMutation.mutate({ roomId: room.id, ...input });
  }

  function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runTimer({
      action: "durations",
      durations: {
        focus: Number(draft.focus),
        short: Number(draft.short),
        long: Number(draft.long),
      },
    });
    setSettingsOpen(false);
  }

  return (
    <section className="panel focus-panel" aria-labelledby="focus-heading">
      <div className="panel-head">
        <div>
          <h2 id="focus-heading" className="panel-title display-md">
            {MODE_LABEL[timer.mode]}
          </h2>
        </div>
        <div className="mode-tabs" role="group" aria-label="Timer mode">
          {MODES.map((mode) => (
            <button
              key={mode}
              className={`mode-tab ${timer.mode === mode ? "active" : ""}`}
              type="button"
              aria-pressed={timer.mode === mode}
              disabled={timerMutation.isPending}
              onClick={() => runTimer({ action: "mode", mode })}
            >
              {mode === "focus" ? "Focus" : mode === "short" ? "Short" : "Long"}{" "}
              <span>{String(timer.durations[mode]).padStart(2, "0")}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="timer-stage">
        <div className={`orbit ${timer.running ? "running" : ""}`}>
          <svg className="orbit-svg" viewBox="0 0 360 360" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="1" opacity="0.32">
              {TICKS.map((tick, index) => (
                <line
                  key={index}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                />
              ))}
            </g>
            <circle
              cx="180"
              cy="180"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.13"
              strokeWidth="1"
            />
            <circle
              cx="180"
              cy="180"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray={`${progress * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
              transform="rotate(-90 180 180)"
            />
            <circle
              className="orbit-head"
              cx={headX}
              cy={headY}
              r="4"
              fill="currentColor"
            />
            <path
              d="M180 22v10M180 328v10M22 180h10M328 180h10"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.5"
            />
          </svg>
          <div className="orbit-center">
            <span className="orbit-time" role="timer" aria-label={`${timeLabel} remaining`}>
              {timeLabel}
            </span>
            <span className="micro orbit-mode">
              {MODE_LABEL[timer.mode]} · Cycle {String(cycleNumber).padStart(2, "0")} / 04
            </span>
          </div>
        </div>

        <div className="timer-side">
          <div className="timer-status">
            <i className={`live-dot ${timer.running ? "" : "idle"}`} aria-hidden="true" />
            <span className="micro">
              {timer.running
                ? timer.mode === "focus"
                  ? `In session · started by ${timer.updatedByName ?? profile.name}`
                  : "On break · step away from the desk"
                : "Standby · ready when you are"}
            </span>
          </div>

          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}

          <div className="timer-actions">
            {timer.running ? (
              <button
                className="btn-solid timer-main-btn"
                type="button"
                disabled={timerMutation.isPending}
                onClick={() => runTimer({ action: "pause" })}
              >
                <PauseIcon /> Pause
              </button>
            ) : (
              <button
                className="btn-solid timer-main-btn"
                type="button"
                disabled={timerMutation.isPending}
                onClick={() => runTimer({ action: "start" })}
              >
                <PlayIcon /> {timer.mode === "focus" ? "Start focus" : "Start break"}
              </button>
            )}
            <button
              className="btn-ghost timer-sec-btn"
              type="button"
              disabled={timerMutation.isPending}
              onClick={() => runTimer({ action: "reset" })}
            >
              Reset
            </button>
            <button
              className="btn-ghost timer-sec-btn"
              type="button"
              disabled={timerMutation.isPending}
              onClick={() => runTimer({ action: "skip" })}
            >
              Skip
            </button>
          </div>

          <div className="cycle-row">
            <span className="micro">Cycle progress</span>
            <div className="cycle-dots" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <span
                  key={index}
                  className={`cycle-dot ${index < setProgress ? "done" : ""}`}
                />
              ))}
            </div>
            <span className="micro">
              {String(timer.cycle).padStart(2, "0")} landed
            </span>
          </div>

          <div className="timer-stats">
            <div>
              <strong>{formatMinutes(todayMin)}</strong>
              <span className="micro">Today in room</span>
            </div>
            <div>
              <strong>{String(room.focusLog.length).padStart(2, "0")}</strong>
              <span className="micro">Cycles logged</span>
            </div>
            <div>
              <strong>
                {timer.durations.focus} / {String(timer.durations.short).padStart(2, "0")} /{" "}
                {String(timer.durations.long).padStart(2, "0")}
              </strong>
              <span className="micro">Focus / short / long</span>
            </div>
          </div>

          <div className="timer-extras">
            <button
              className="text-link"
              type="button"
              aria-expanded={settingsOpen}
              onClick={() => (settingsOpen ? setSettingsOpen(false) : openSettings())}
            >
              {settingsOpen ? "Hide timer settings" : "Timer settings"}
            </button>
            <button
              className="sound-toggle"
              type="button"
              aria-pressed={soundOn}
              title={soundOn ? "Mute cycle chime" : "Unmute cycle chime"}
              onClick={() => setSoundEnabled(!soundOn)}
            >
              {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
              {soundOn ? "Chime on" : "Chime off"}
            </button>
          </div>
        </div>
      </div>

      {settingsOpen && (
        <form className="timer-settings" onSubmit={saveSettings}>
          <div className="settings-grid">
            <label className="field">
              <span>
                Focus <em>minutes</em>
              </span>
              <input
                type="number"
                min={1}
                max={180}
                step={1}
                value={draft.focus}
                onChange={(event) => setDraft((d) => ({ ...d, focus: event.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>
                Short break <em>minutes</em>
              </span>
              <input
                type="number"
                min={1}
                max={180}
                step={1}
                value={draft.short}
                onChange={(event) => setDraft((d) => ({ ...d, short: event.target.value }))}
                required
              />
            </label>
            <label className="field">
              <span>
                Long break <em>minutes</em>
              </span>
              <input
                type="number"
                min={1}
                max={180}
                step={1}
                value={draft.long}
                onChange={(event) => setDraft((d) => ({ ...d, long: event.target.value }))}
                required
              />
            </label>
          </div>
          <div className="settings-foot">
            <p className="micro">
              Saving resets the shared timer and cycle for everyone in this room.
            </p>
            <div className="settings-actions">
              <button className="btn-solid btn-sm" type="submit">
                Save lengths
              </button>
              <button
                className="btn-ghost btn-ghost-sm"
                type="button"
                onClick={() => setSettingsOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}
    </section>
  );
}
