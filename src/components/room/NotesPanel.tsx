"use client";

import { useEffect, useRef, useState } from "react";
import { setRoomNotes } from "~/lib/store";
import type { Room } from "~/lib/types";

export function NotesPanel({ room }: { room: Room }) {
  const [value, setValue] = useState(room.notes);
  const lastLocal = useRef(room.notes);

  useEffect(() => {
    lastLocal.current = room.notes;
    setValue(room.notes);
  }, [room.id]);

  useEffect(() => {
    if (room.notes !== lastLocal.current) {
      lastLocal.current = room.notes;
      setValue(room.notes);
    }
  }, [room.notes]);

  function handleChange(next: string) {
    setValue(next);
    lastLocal.current = next;
    setRoomNotes(room.id, next);
  }

  return (
    <section className="panel notes-panel" aria-labelledby="notes-heading">
      <div className="panel-head">
        <div>
          <p className="eyebrow">05 / Room notes</p>
          <h2 id="notes-heading" className="panel-title display-md">
            Scratchpad
          </h2>
        </div>
        <span className="micro">Shared across tabs</span>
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
      <div className="notes-foot">
        <span className="micro notes-saved">
          <i className="live-dot" aria-hidden="true" /> Autosaved locally
        </span>
        <span className="micro">{value.length.toLocaleString("en-US")} characters</span>
      </div>
    </section>
  );
}
