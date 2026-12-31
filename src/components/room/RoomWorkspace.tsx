"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CopyIcon, TrashIcon } from "~/components/Icons";
import { ProfileMenu } from "~/components/ProfileMenu";
import { SiteFooter } from "~/components/SiteFooter";
import { ThemeToggle } from "~/components/ThemeToggle";
import { initials } from "~/lib/format";
import { normalizeRoomCode } from "~/lib/room-code";
import { playChime } from "~/lib/sound";
import { useSoundEnabled } from "~/lib/sound-store";
import type { FocusStatus, Profile } from "~/lib/types";
import { useNow } from "~/lib/useNow";
import { usePresence } from "~/lib/usePresence";
import { api } from "~/trpc/react";
import { CommsPanel } from "./CommsPanel";
import { FocusConsole } from "./FocusConsole";
import { GoogleAgendaPanel } from "./GoogleAgendaPanel";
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

export function RoomWorkspace({
  roomId,
  profile,
}: {
  roomId: string;
  profile: Profile;
}) {
  const router = useRouter();
  const utils = api.useUtils();
  const now = useNow(500);
  const soundOn = useSoundEnabled();
  const code = normalizeRoomCode(roomId);

  const [joined, setJoined] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [actionError, setActionError] = useState("");
  const copyTimer = useRef<number | null>(null);
  const completedRef = useRef<number | null>(null);

  const autoJoin = api.room.autoJoin.useMutation({
    onSuccess: () => {
      setJoinError("");
      setJoined(true);
      void utils.room.getRoom.invalidate({ roomId: code });
    },
    onError: (error) => setJoinError(error.message),
  });
  const autoJoinRef = useRef(autoJoin.mutate);
  autoJoinRef.current = autoJoin.mutate;

  useEffect(() => {
    setJoined(false);
    setJoinError("");
    setActionError("");
    completedRef.current = null;
    if (code.length !== 6) {
      setJoinError("Room codes are six characters, like K7M2QX.");
      return;
    }
    autoJoinRef.current({ roomId: code });
  }, [code]);

  const roomQuery = api.room.getRoom.useQuery(
    { roomId: code },
    {
      enabled: joined && code.length === 6,
      refetchInterval: 1500,
      retry: false,
    },
  );

  const completeTimer = api.room.completeTimer.useMutation({
    onSuccess: (result) => {
      if (result.completed) {
        void utils.room.getRoom.invalidate({ roomId: code });
      }
    },
    onError: () => {
      completedRef.current = null;
    },
  });

  const deleteRoom = api.room.deleteRoom.useMutation({
    onSuccess: () => {
      void utils.room.getUserRooms.invalidate();
      router.push("/dashboard");
    },
    onError: (error) => setActionError(error.message),
  });

  const leaveRoom = api.room.removeMember.useMutation({
    onSuccess: () => {
      void utils.room.getUserRooms.invalidate();
      router.push("/dashboard");
    },
    onError: (error) => setActionError(error.message),
  });

  const room = roomQuery.error ? undefined : roomQuery.data;
  const timer = room?.timer;
  const ownStatus: FocusStatus = timer?.running
    ? timer.mode === "focus"
      ? "focusing"
      : "break"
    : "standby";

  const { peers } = usePresence(room?.id ?? null, profile, ownStatus);
  const onlineCount = 1 + peers.length;

  /* Complete the shared timer as soon as it reaches zero. */
  useEffect(() => {
    if (!room || now === null) return;
    const clock = room.timer;
    if (!clock.running || !clock.endsAt || now < clock.endsAt) return;
    if (completedRef.current === clock.endsAt) return;
    completedRef.current = clock.endsAt;
    completeTimer.mutate({ roomId: room.id, expectedEndsAt: clock.endsAt });
    if (soundOn) playChime();
  }, [room, now, soundOn, completeTimer]);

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
    if (!room) return;
    const isOwner = room.createdBy === profile.id;
    const message = isOwner
      ? `Delete “${room.name}”? Its messages, tasks, notes, and focus log will be removed for everyone.`
      : `Leave “${room.name}”? You can rejoin later with its room code if it still exists.`;
    if (!window.confirm(message)) return;
    if (isOwner) deleteRoom.mutate({ roomId: room.id });
    else leaveRoom.mutate({ roomId: room.id, userId: "self" });
  }

  const errorMessage =
    joinError || autoJoin.error?.message || roomQuery.error?.message || "";

  if (!room) {
    if (!errorMessage) {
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
                <ThemeToggle />
                <ProfileMenu profile={profile} />
              </div>
            </div>
          </header>
          <main className="dash">
            <div className="dash-loading" role="status">
              <span className="live-dot" aria-hidden="true" />
              <span className="micro">Opening the room…</span>
            </div>
          </main>
        </>
      );
    }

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
              <ThemeToggle />
              <ProfileMenu profile={profile} />
            </div>
          </div>
        </header>
        <main className="room-missing" id="top">
          <h1 className="display-xxl">Room not found.</h1>
          <p className="lead">
            {code.length === 6 ? (
              <>
                No room matches <strong>{code}</strong>. Check the code, or ask the
                host for a fresh invite link.
              </>
            ) : (
              "That room code doesn’t look right. Room codes are six characters, like K7M2QX."
            )}
          </p>
          {errorMessage && <p className="micro">{errorMessage}</p>}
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
                disabled={deleteRoom.isPending || leaveRoom.isPending}
                onClick={handleRemoveRoom}
                aria-label={isOwner ? `Delete ${room.name}` : `Leave ${room.name}`}
                title={isOwner ? "Delete room" : "Leave room"}
              >
                <TrashIcon />
              </button>
            </div>
          </div>
        </header>

        {actionError && (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        )}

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
            <GoogleAgendaPanel />
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
