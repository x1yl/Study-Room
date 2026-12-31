"use client";

import { useSyncExternalStore } from "react";

const SOUND_KEY = "sr-sound-v1";

let soundCache: boolean | undefined;
let crossTabBound = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

function readSound(): boolean {
  if (soundCache !== undefined) return soundCache;
  if (!hasWindow()) return true;
  try {
    const stored = window.localStorage.getItem(SOUND_KEY);
    soundCache = stored !== "0";
  } catch {
    soundCache = true;
  }
  return soundCache;
}

function bindCrossTab(): void {
  if (crossTabBound || !hasWindow()) return;
  crossTabBound = true;
  window.addEventListener("storage", (event) => {
    if (event.key === SOUND_KEY) {
      soundCache = event.newValue !== "0";
      emit();
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  bindCrossTab();
  return () => {
    listeners.delete(listener);
  };
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, readSound, () => true);
}

export function setSoundEnabled(enabled: boolean): void {
  if (!hasWindow()) return;
  soundCache = enabled;
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage failures (private mode, quota).
  }
  emit();
}
