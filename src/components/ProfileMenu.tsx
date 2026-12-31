"use client";

import { useEffect, useRef, useState } from "react";
import { initials } from "~/lib/format";
import { exportData, importData, resetAllData, saveProfile } from "~/lib/store";
import type { Profile } from "~/lib/types";

export function ProfileMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(profile.name);
  const [notice, setNotice] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noticeTimer = useRef<number | null>(null);

  useEffect(() => {
    setName(profile.name);
  }, [profile.name]);

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  useEffect(() => {
    if (editOpen) {
      const timer = window.setTimeout(() => inputRef.current?.select(), 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [editOpen]);

  useEffect(
    () => () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    },
    [],
  );

  function flash(message: string) {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3200);
  }

  function handleExport() {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `study-room-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setOpen(false);
    flash("Backup downloaded.");
  }

  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const result = importData(text);
      if (!result.ok) {
        flash(result.error ?? "Import failed.");
        return;
      }
      setOpen(false);
      window.location.reload();
    } catch {
      flash("Could not read that backup file.");
    }
  }

  function handleReset() {
    const confirmed = window.confirm(
      "Reset all Study Room data on this device? Every room, message, task, and your callsign will be removed.",
    );
    if (!confirmed) return;
    resetAllData();
    window.location.href = "/";
  }

  function submitRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    saveProfile(trimmed);
    setEditOpen(false);
    setOpen(false);
    flash("Callsign updated.");
  }

  return (
    <div className="profile-wrap" ref={wrapRef}>
      <button
        className="profile-btn"
        type="button"
        aria-label={`${profile.name} · profile and settings`}
        aria-haspopup="menu"
        aria-expanded={open}
        title={profile.name}
        onClick={() => setOpen((value) => !value)}
      >
        {initials(profile.name)}
      </button>

      {open && (
        <div className="profile-menu" role="menu" aria-label="Profile and data">
          <div className="profile-menu-head">
            <span className="profile-menu-avatar" aria-hidden="true">
              {initials(profile.name)}
            </span>
            <div>
              <strong>{profile.name}</strong>
              <span>Local profile · no account</span>
            </div>
          </div>
          <button
            className="profile-menu-item"
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setName(profile.name);
              setEditOpen(true);
            }}
          >
            Edit callsign
          </button>
          <button
            className="profile-menu-item"
            type="button"
            role="menuitem"
            onClick={handleExport}
          >
            Download backup
          </button>
          <button
            className="profile-menu-item"
            type="button"
            role="menuitem"
            onClick={() => fileRef.current?.click()}
          >
            Restore backup
          </button>
          <button
            className="profile-menu-item danger"
            type="button"
            role="menuitem"
            onClick={handleReset}
          >
            Reset local data
          </button>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => void handleImportFile(event)}
      />

      {editOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEditOpen(false);
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-title"
          >
            <p className="eyebrow">Local profile</p>
            <h2 id="rename-title" className="modal-title">
              Edit callsign
            </h2>
            <p className="modal-copy">
              This name appears on your rooms and messages. It never leaves this browser.
            </p>
            <form className="modal-form" onSubmit={submitRename}>
              <label className="field" htmlFor="rename-input">
                <span>Display name</span>
                <input
                  ref={inputRef}
                  id="rename-input"
                  value={name}
                  maxLength={24}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="off"
                  required
                />
              </label>
              <div className="modal-actions">
                <button
                  className="btn-ghost btn-ghost-sm"
                  type="button"
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </button>
                <button className="btn-solid btn-sm" type="submit" disabled={!name.trim()}>
                  Save callsign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
