"use client";

import { useEffect, useRef, useState } from "react";
import type { Room } from "~/lib/types";
import { api } from "~/trpc/react";

export function NotesPanel({ room }: { room: Room }) {
  const [value, setValue] = useState(room.notes);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const valueRef = useRef(room.notes);
  const utils = api.useUtils();

  const updateState = api.room.updateState.useMutation({
    onSuccess: (_result, variables) => {
      setError("");
      const saved = variables.notes ?? "";
      if (valueRef.current === saved) setDirty(false);
      void utils.room.getRoom.invalidate({ roomId: room.id });
    },
    onError: (mutationError) => {
      setError(mutationError.message);
    },
  });
  const mutateRef = useRef(updateState.mutate);
  mutateRef.current = updateState.mutate;

  useEffect(() => {
    valueRef.current = room.notes;
    setValue(room.notes);
    setDirty(false);
    setError("");
  }, [room.id]);

  // Pull remote edits while the local field is clean.
  useEffect(() => {
    if (dirty) return;
    if (room.notes !== valueRef.current) {
      valueRef.current = room.notes;
      setValue(room.notes);
    }
  }, [room.notes, dirty]);

  // Debounced autosave to the shared room state.
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => {
      mutateRef.current({ roomId: room.id, notes: valueRef.current });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [value, dirty, room.id]);

  function handleChange(next: string) {
    valueRef.current = next;
    setValue(next);
    setDirty(true);
  }

  return (
    <section className="panel notes-panel" aria-labelledby="notes-heading">
      <div className="panel-head">
        <div>
          <h2 id="notes-heading" className="panel-title display-md">
            Scratchpad
          </h2>
        </div>
        <span className="micro">{dirty ? "Saving…" : "Shared with the room"}</span>
      </div>
      <label className="sr-only" htmlFor="room-notes">
        Room notes
      </label>
      <textarea
        id="room-notes"
        className="notes-area"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        placeholder={
          "Formulas, questions for office hours, reminders for the next session…\n\nEverything here saves as you type."
        }
        spellCheck={false}
      />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="notes-foot">
        <span className="micro notes-saved">
          <i className="live-dot" aria-hidden="true" />{" "}
          {error ? "Save failed" : dirty ? "Autosaving…" : "Autosaved"}
        </span>
        <span className="micro">{value.length.toLocaleString("en-US")} characters</span>
      </div>
    </section>
  );
}
