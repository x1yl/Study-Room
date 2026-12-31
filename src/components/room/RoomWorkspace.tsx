"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppNav } from "~/components/AppNav";
import { CopyIcon, TrashIcon } from "~/components/Icons";
import { Onboarding } from "~/components/Onboarding";
import { ProfileMenu } from "~/components/ProfileMenu";
import { SiteFooter } from "~/components/SiteFooter";
import { ThemeToggle } from "~/components/ThemeToggle";
import { initials } from "~/lib/format";
import { playChime } from "~/lib/sound";
import {
  completeTimer,
  deleteRoom,
  joinRoomByCode,
  leaveRoom,
  normalizeRoomCode,
  useProfile,
  useRooms,
  useSoundEnabled,
} from "~/lib/store";
import type { FocusStatus } from "~/lib/types";
import { useNow } from "~/lib/useNow";
import { usePresence } from "~/lib/usePresence";
import { CommsPanel } from "./CommsPanel";
import { FocusConsole } from "./FocusConsole";
import { NotesPanel } from "./NotesPanel";
import { SchedulePanel } from "./SchedulePanel";
import { TaskManifest } from "./TaskManifest";

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function RoomWorkspace({ roomId }: { roomId: string }) {
  const router = useRouter();
  const profile = useProfile();
  const rooms = useRooms();
  const now = useNow(500);
  const soundOn = useSoundEnabled();

  const code = normalizeRoomCode(roomId);
  const room = rooms[code];

  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const copyTimer = useRef<number | null>(null);
  const completedRef = useRef<number | null>(null);

  const timer = room?.timer;
  const ownStatus: FocusStatus = timer?.running
    ? timer.mode === "focus"
      ? "focusing"
      : "break"
    : "standby";

  const { peers, tabId } = usePresence(room?.id ?? null, profile ?? null, ownStatus);
  const onlineCount = profile ? 1 + peers.length : 0;

  /* Auto-join when arriving through an invite link. */
  useEffect(() => {
    if (!profile || !room) return;
    if (!room.members.some((member) => member.id === profile.id)) {
      joinRoomByCode(profile, room.id);
    }
  }, [profile, room]);

  /* Complete the shared timer as soon as it reaches zero. */
  useEffect(() => {
    if (!room || !profile || now === null) return;
    const clock = room.timer;
    if (!clock.running || !clock.endsAt || now < clock.endsAt) return;
    if (completedRef.current === clock.endsAt) return;
    completedRef.current = clock.endsAt;
    completeTimer(room.id, clock.endsAt, { id: profile.id, name: profile.name });
    if (soundOn) playChime();
  }, [room, profile, now, soundOn]);

  useEffect(() => {
    if (!room) return;
    const previous = document.title;
    document.title = `${room.name} — Study Room`;
    return () => {
      document.title = previous;
    };
  }, [room]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  function flashCopied(kind: "code" | "link") {
    setCopied(kind);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 2200);
  }

  async function handleCopyCode() {
    if (!room) return;
    if (await copyText(room.id)) flashCopied("code");
  }

  async function handleCopyLink() {
    if (!room) return;
    const url = `${window.location.origin}/room/${room.id}`;
    if (await copyText(url)) flashCopied("link");
  }

  function handleRemoveRoom() {
    if (!room || !profile) return;
    const isOwner = room.createdBy === profile.id;
    const message = isOwner
      ? `Delete “${room.name}”? Its tasks, messages, notes, and focus log will be removed from this browser.`
      : `Leave “${room.name}”? You can rejoin later with its room code if it still exists on this device.`;
    if (!window.confirm(message)) return;
    if (isOwner) deleteRoom(room.id);
    else leaveRoom(room.id, profile.id);
    router.push("/dashboard");
  }

  if (profile === undefined) {
    return (
      <>
        <AppNav profile={undefined} />
        <main className="dash">
          <div className="dash-loading" role="status">
            <span className="live-dot" aria-hidden="true" />
            <span className="micro">Opening the room…</span>
          </div>
        </main>
      </>
    );
  }

  if (profile === null) return <Onboarding roomContext />;

  if (!room) {
    return (
      <>
        <AppNav profile={profile} />
        <main className="room-missing" id="top">
          <p className="eyebrow">404 / Signal lost</p>
          <h1 className="display-xxl">Room not found.</h1>
          <p className="lead">
            {code.length === 6 ? (
              <>
                No room matches <strong>{code}</strong> in this browser. Rooms are
                local-first, so they only exist on the device that created them.
              </>
            ) : (
              "That room code doesn’t look right. Room codes are six characters, like K7M2QX."
            )}
          </p>
          <div className="room-missing-actions">
            <Link className="btn-ghost" href="/dashboard">
              Back to mission control
            </Link>
            <Link className="btn-ghost" href="/">
              Return home
            </Link>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const isOwner = room.createdBy === profile.id;

  return (
    <>
      <header className="room-bar">
        <div className="room-bar-inner">
          <div className="room-bar-left">
            <Link className="nav-brand" href="/">
              Study Room
            </Link>
            <span className="room-bar-sep" aria-hidden="true">
              /
            </span>
            <Link className="room-bar-crumb" href="/dashboard">
              Mission Control
            </Link>
          </div>
          <div className="room-bar-right">
            <button
              className="chip room-code-chip"
              type="button"
              onClick={() => void handleCopyCode()}
              title="Copy room code"
            >
              <CopyIcon size={13} />
              {copied === "code" ? "Copied" : `Code · ${room.id}`}
            </button>
            <span className="online-pill room-online">
              <i className="live-dot" aria-hidden="true" />
              {onlineCount} online
            </span>
            <ThemeToggle />
            <ProfileMenu profile={profile} />
          </div>
        </div>
      </header>

      <main className="room-page" id="top">
        <header className="room-hero">
          <div className="room-hero-main">
            <p className="eyebrow">
              Room / {room.subject} / {room.id}
            </p>
            <h1 className="display-xl room-title">{room.name}</h1>
            <p className="lead room-goal">
              {room.goal || "No objective set yet — add one to the room notes so everyone knows what today is for."}
            </p>
          </div>
          <div className="room-hero-side">
            <div className="member-stack" aria-label={`${room.members.length} crew members`}>
              {room.members.slice(0, 5).map((member) => {
                const online =
                  member.id === profile.id ||
                  peers.some((peer) => peer.memberId === member.id);
                return (
                  <span
                    key={member.id}
                    className={`avatar avatar-ghost ${online ? "avatar-online" : ""}`}
                    title={`${member.name}${online ? " · online" : " · offline"}`}
                  >
                    {initials(member.name)}
                  </span>
                );
              })}
              {room.members.length > 5 && (
                <span className="avatar avatar-ghost">+{room.members.length - 5}</span>
              )}
            </div>
            <span className="micro room-crew-line">
              {room.members.length} crew · {onlineCount} online now
            </span>
            <div className="room-hero-actions">
              <button
                className="btn-ghost btn-ghost-sm"
                type="button"
                onClick={() => void handleCopyLink()}
              >
                <CopyIcon size={13} />
                {copied === "link" ? "Link copied" : "Copy invite link"}
              </button>
              <button
                className="icon-btn"
                type="button"
                onClick={handleRemoveRoom}
                aria-label={isOwner ? `Delete ${room.name}` : `Leave ${room.name}`}
                title={isOwner ? "Delete room" : "Leave room"}
              >
                <TrashIcon />
              </button>
            </div>
          </div>
        </header>

        <div className="room-layout">
          <div className="col-main">
            <FocusConsole room={room} profile={profile} now={now} />
            <TaskManifest room={room} profile={profile} now={now} />
            <NotesPanel room={room} />
          </div>
          <div className="col-side">
            <CommsPanel
              room={room}
              profile={profile}
              peers={peers}
              ownStatus={ownStatus}
              onlineCount={onlineCount}
            />
            <SchedulePanel room={room} profile={profile} now={now} />
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
