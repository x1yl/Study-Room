"use client";

import { useEffect, useRef, useState } from "react";
import type { FocusStatus, Peer, Profile } from "./types";

const CHANNEL_NAME = "study-room-presence";
const HEARTBEAT_MS = 2000;
const STALE_MS = 6500;

function createTabId(): string {
  try {
    const existing = window.sessionStorage.getItem("sr-tab-id");
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `tab_${Math.random().toString(36).slice(2)}`;
    window.sessionStorage.setItem("sr-tab-id", id);
    return id;
  } catch {
    return `tab_${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Lightweight cross-tab presence over BroadcastChannel. Each open tab
 * announces itself every two seconds; stale tabs expire automatically.
 * Nothing leaves the browser.
 */
export function usePresence(
  roomId: string | null,
  profile: Profile | null | undefined,
  status: FocusStatus,
) {
  const [peers, setPeers] = useState<Peer[]>([]);
  const tabIdRef = useRef<string>("");
  const statusRef = useRef<FocusStatus>(status);
  const announceRef = useRef<() => void>(() => undefined);

  if (!tabIdRef.current && typeof window !== "undefined") {
    tabIdRef.current = createTabId();
  }

  useEffect(() => {
    statusRef.current = status;
    announceRef.current();
  }, [status]);

  useEffect(() => {
    setPeers([]);
    announceRef.current = () => undefined;
    if (!roomId || !profile || typeof BroadcastChannel === "undefined") return;

    const tabId = tabIdRef.current || createTabId();
    tabIdRef.current = tabId;
    const channel = new BroadcastChannel(CHANNEL_NAME);

    const makePeer = (): Peer => ({
      tabId,
      memberId: profile.id,
      name: profile.name,
      status: statusRef.current,
      lastSeen: Date.now(),
    });

    type Signal = { type?: string; roomId?: string; peer?: Peer };

    const post = (type: "hello" | "presence" | "leave") => {
      try {
        channel.postMessage({ type, roomId, peer: makePeer() } satisfies Signal);
      } catch {
        // Channel may already be closing during unload.
      }
    };

    const merge = (peer: Peer) => {
      setPeers((previous) => {
        const cutoff = Date.now() - STALE_MS;
        const next = previous.filter(
          (item) => item.tabId !== peer.tabId && item.lastSeen >= cutoff,
        );
        next.push({ ...peer, lastSeen: Date.now() });
        return next;
      });
    };

    channel.onmessage = (event: MessageEvent<Signal>) => {
      const data = event.data;
      if (!data || data.roomId !== roomId || !data.peer) return;
      if (data.peer.tabId === tabId) return;
      if (data.type === "leave") {
        setPeers((previous) => previous.filter((item) => item.tabId !== data.peer?.tabId));
      } else if (data.type === "hello") {
        post("presence");
      } else if (data.type === "presence") {
        merge(data.peer);
      }
    };

    announceRef.current = () => post("presence");
    post("hello");
    post("presence");

    const heartbeat = window.setInterval(() => {
      post("presence");
      const cutoff = Date.now() - STALE_MS;
      setPeers((previous) => {
        const next = previous.filter((item) => item.lastSeen >= cutoff);
        return next.length === previous.length ? previous : next;
      });
    }, HEARTBEAT_MS);

    const handleUnload = () => post("leave");
    const handleVisibility = () => {
      if (document.visibilityState === "visible") post("presence");
    };

    window.addEventListener("beforeunload", handleUnload);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      post("leave");
      announceRef.current = () => undefined;
      window.clearInterval(heartbeat);
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("visibilitychange", handleVisibility);
      channel.close();
    };
  }, [roomId, profile]);

  return { peers, tabId: tabIdRef.current };
}
