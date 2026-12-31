"use client";

import { useState } from "react";
import { saveProfile } from "~/lib/store";

export function Onboarding({ roomContext = false }: { roomContext?: boolean }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function submit(value: string) {
    const trimmed = value.replace(/\s+/g, " ").trim();
    if (!trimmed) {
      setError("Enter a callsign to continue.");
      return;
    }
    setError("");
    saveProfile(trimmed);
  }

  return (
    <div className="onboard" role="dialog" aria-modal="true" aria-labelledby="onboard-title">
      <div className="onboard-orbit" aria-hidden="true">
        <span className="onboard-ring onboard-ring-a" />
        <span className="onboard-ring onboard-ring-b" />
        <span className="onboard-dot" />
      </div>
      <div className="onboard-inner">
        <p className="eyebrow">Crew check-in · First entry</p>
        <h1 id="onboard-title" className="onboard-title">
          What should we call you?
        </h1>
        <p className="lead onboard-lead">
          {roomContext
            ? "Pick a callsign and you’re in. No account, no email, no server — this room lives in your browser."
            : "No account, no email, no server. Pick a callsign and your rooms stay right here in this browser."}
        </p>
        <form
          className="onboard-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit(name);
          }}
        >
          <label className="sr-only" htmlFor="callsign">
            Callsign
          </label>
          <input
            id="callsign"
            className="onboard-input"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
            placeholder="YOUR CALLSIGN"
            maxLength={24}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
          <button className="btn-solid" type="submit">
            Report for study <span aria-hidden="true">→</span>
          </button>
        </form>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="onboard-alt">
          <span className="micro">Local-first · Zero servers · Your data stays here</span>
          <button className="text-link" type="button" onClick={() => submit("Guest")}>
            Continue as guest
          </button>
        </div>
      </div>
    </div>
  );
}
