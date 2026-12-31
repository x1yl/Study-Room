"use client";

import { useEffect, useRef, useState } from "react";
import { SendIcon, TrashIcon } from "~/components/Icons";
import { formatTime, initials } from "~/lib/format";
import type { FocusStatus, Peer, Profile, Room } from "~/lib/types";
import { api } from "~/trpc/react";

const QUICK_MESSAGES = ["Starting now", "On a break", "Need help?"];

const STATUS_LABEL: Record<FocusStatus | "offline", string> = {
  focusing: "Focusing",
  break: "On break",
  standby: "Standby",
  offline: "Offline",
};

export function CommsPanel({
  room,
  profile,
  peers,
  ownStatus,
  onlineCount,
}: {
  room: Room;
  profile: Profile;
  peers: Peer[];
  ownStatus: FocusStatus;
  onlineCount: number;
}) {
  const [text, setText] = useState("");
  const [memberName, setMemberName] = useState("");
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageCount = room.messages.length;
  const utils = api.useUtils();
  const isOwner = room.createdBy === profile.id;

  const sendMessage = api.room.sendMessage.useMutation({
    onSuccess: () => {
      setError("");
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const addMember = api.room.addMember.useMutation({
    onSuccess: () => {
      setError("");
      setMemberName("");
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  const removeMember = api.room.removeMember.useMutation({
    onSuccess: () => {
      setError("");
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (mutationError) => setError(mutationError.message),
  });

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messageCount]);

  function statusFor(memberId: string): FocusStatus | "offline" {
    const statuses = peers
      .filter((peer) => peer.memberId === memberId)
      .map((peer) => peer.status);
    if (memberId === profile.id) statuses.push(ownStatus);
    if (statuses.length === 0) return "offline";
    if (statuses.includes("focusing")) return "focusing";
    if (statuses.includes("break")) return "break";
    return "standby";
  }

  function submitMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    sendMessage.mutate({ roomId: room.id, content: cleaned });
    setText("");
  }

  function quickSend(value: string) {
    sendMessage.mutate({ roomId: room.id, content: value });
  }

  function submitMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = memberName.trim();
    if (!username) return;
    addMember.mutate({ roomId: room.id, username });
  }

  function handleRemoveMember(memberId: string, name: string) {
    if (!window.confirm(`Remove ${name} from the room?`)) return;
    removeMember.mutate({ roomId: room.id, userId: memberId });
  }

  return (
    <section className="panel comms-panel" aria-labelledby="comms-heading">
      <div className="panel-head">
        <div>
          <h2 id="comms-heading" className="panel-title display-md">
            Room channel
          </h2>
        </div>
        <span className="online-pill">
          <i className="live-dot" aria-hidden="true" />
          {onlineCount} online
        </span>
      </div>

      <ul className="crew-list" aria-label="Room crew">
        {room.members.map((member) => {
          const status = statusFor(member.id);
          const isSelf = member.id === profile.id;
          return (
            <li className={`crew-row ${status === "offline" ? "offline" : ""}`} key={member.id}>
              <span
                className={`avatar avatar-sm avatar-ghost ${status !== "offline" ? "avatar-online" : ""}`}
                aria-hidden="true"
              >
                {initials(member.name)}
              </span>
              <div className="crew-info">
                <span className="crew-name">
                  {member.name}
                  {isSelf && <em>you</em>}
                </span>
                <span className="micro crew-role">
                  {member.role === "owner" ? "Host" : "Crew"}
                </span>
              </div>
              {isOwner && member.id !== room.createdBy && (
                <button
                  className="icon-btn crew-remove"
                  type="button"
                  disabled={removeMember.isPending}
                  onClick={() => handleRemoveMember(member.id, member.name)}
                  aria-label={`Remove ${member.name} from the room`}
                  title="Remove member"
                >
                  <TrashIcon />
                </button>
              )}
              <span className={`crew-status status-${status}`}>
                <i className="live-dot" aria-hidden="true" />
                {STATUS_LABEL[status]}
              </span>
            </li>
          );
        })}
      </ul>

      {isOwner && (
        <form className="crew-add" onSubmit={submitMember}>
          <label className="sr-only" htmlFor="crew-add-name">
            Add member by display name
          </label>
          <input
            id="crew-add-name"
            className="crew-add-input"
            value={memberName}
            onChange={(event) => setMemberName(event.target.value)}
            placeholder="Add member by display name…"
            maxLength={64}
            autoComplete="off"
          />
          <button
            className="btn-ghost btn-ghost-sm"
            type="submit"
            disabled={!memberName.trim() || addMember.isPending}
          >
            {addMember.isPending ? "Adding…" : "Add"}
          </button>
        </form>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div
        className="chat-scroll"
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Room messages"
        tabIndex={0}
      >
        {room.messages.length === 0 ? (
          <div className="chat-empty">
            <span className="micro">Channel quiet</span>
            <p>Say hello or send a quick status below.</p>
          </div>
        ) : (
          room.messages.map((message) => {
            if (message.kind === "system") {
              return (
                <div className="msg-system" key={message.id}>
                  <span className="micro">{message.text}</span>
                  <span className="msg-system-rule" aria-hidden="true" />
                </div>
              );
            }
            const own = message.authorId === profile.id;
            return (
              <div className={`msg-row ${own ? "own" : ""}`} key={message.id}>
                {!own && (
                  <span className="avatar avatar-sm avatar-ghost" aria-hidden="true">
                    {initials(message.authorName)}
                  </span>
                )}
                <div className="msg-bubble">
                  <div className="msg-meta">
                    <span className="micro">{own ? "You" : message.authorName}</span>
                    <time className="micro" dateTime={new Date(message.createdAt).toISOString()}>
                      {formatTime(message.createdAt)}
                    </time>
                  </div>
                  <p className="msg-text">{message.text}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="quick-chips" aria-label="Quick messages">
        {QUICK_MESSAGES.map((quick) => (
          <button
            key={quick}
            className="chip quick-chip"
            type="button"
            disabled={sendMessage.isPending}
            onClick={() => quickSend(quick)}
          >
            {quick}
          </button>
        ))}
      </div>

      <form className="chat-form" onSubmit={submitMessage}>
        <label className="sr-only" htmlFor="chat-input">
          Message the room
        </label>
        <input
          id="chat-input"
          className="chat-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Message the room…"
          maxLength={500}
          autoComplete="off"
        />
        <button
          className="btn-solid btn-sm chat-send"
          type="submit"
          disabled={!text.trim() || sendMessage.isPending}
        >
          <SendIcon /> Send
        </button>
      </form>
    </section>
  );
}
