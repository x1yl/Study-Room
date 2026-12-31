"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { initials } from "~/lib/format";
import type { Profile } from "~/lib/types";
import { api } from "~/trpc/react";

export function ProfileMenu({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(profile.name);
  const [notice, setNotice] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const noticeTimer = useRef<number | null>(null);

  const updateName = api.user.updateName.useMutation({
    onSuccess: () => {
      setEditOpen(false);
      setOpen(false);
      setNotice("Display name updated.");
      router.refresh();
    },
    onError: (error) => setNotice(error.message),
  });

  const deleteAccount = api.user.deleteAccount.useMutation({
    onSuccess: () => {
      void signOut({ callbackUrl: "/" });
    },
    onError: (error) => setNotice(error.message),
  });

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

  useEffect(() => {
    if (!notice) return;
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3200);
    return undefined;
  }, [notice]);

  function handleDeleteAccount() {
    const confirmed = window.confirm(
      "Delete your Study Room account? Rooms you host and every message you sent will be permanently removed.",
    );
    if (!confirmed) return;
    setOpen(false);
    deleteAccount.mutate();
  }

  function submitRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    updateName.mutate({ name: trimmed });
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
        <div className="profile-menu" role="menu" aria-label="Profile and settings">
          <div className="profile-menu-head">
            <span className="profile-menu-avatar" aria-hidden="true">
              {initials(profile.name)}
            </span>
            <div>
              <strong>{profile.name}</strong>
              <span>{profile.email ? profile.email : "Signed in"}</span>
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
            Edit display name
          </button>
          <button
            className="profile-menu-item"
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void signOut({ callbackUrl: "/" });
            }}
          >
            Sign out
          </button>
          <button
            className="profile-menu-item danger"
            type="button"
            role="menuitem"
            disabled={deleteAccount.isPending}
            onClick={handleDeleteAccount}
          >
            {deleteAccount.isPending ? "Deleting account…" : "Delete account"}
          </button>
        </div>
      )}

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
            <h2 id="rename-title" className="modal-title">
              Edit display name
            </h2>
            <p className="modal-copy">
              This name appears on the rooms you host and the messages you send.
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
                <button
                  className="btn-solid btn-sm"
                  type="submit"
                  disabled={!name.trim() || updateName.isPending}
                >
                  {updateName.isPending ? "Saving…" : "Save name"}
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
