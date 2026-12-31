"use client";

import { Turnstile } from "@marsidev/react-turnstile";
import { useState } from "react";

type Status = "idle" | "loading" | "success" | "error";

export function ContactForm() {
  const siteKey = process.env.NEXT_PUBLIC_CLOUDFLARE_SITE_KEY;
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [token, setToken] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!siteKey) {
      setError("The contact form is not configured yet.");
      setStatus("error");
      return;
    }
    if (!token) {
      setError("Complete the security check first.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setError("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, token }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Failed to send message");
      }
      setStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Failed to send message");
    }
  }

  return (
    <div className="contact-card">
      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="contact-row">
          <label className="field" htmlFor="contact-name">
            <span>Name</span>
            <input
              id="contact-name"
              value={formData.name}
              onChange={(event) => setFormData({ ...formData, name: event.target.value })}
              placeholder="Your name"
              required
              maxLength={100}
            />
          </label>
          <label className="field" htmlFor="contact-email">
            <span>Email</span>
            <input
              id="contact-email"
              type="email"
              value={formData.email}
              onChange={(event) => setFormData({ ...formData, email: event.target.value })}
              placeholder="you@example.com"
              required
              maxLength={200}
            />
          </label>
        </div>
        <label className="field" htmlFor="contact-subject">
          <span>Subject</span>
          <input
            id="contact-subject"
            value={formData.subject}
            onChange={(event) => setFormData({ ...formData, subject: event.target.value })}
            placeholder="What’s this about?"
            required
            maxLength={160}
          />
        </label>
        <label className="field" htmlFor="contact-message">
          <span>Message</span>
          <textarea
            id="contact-message"
            value={formData.message}
            onChange={(event) => setFormData({ ...formData, message: event.target.value })}
            placeholder="Tell us more…"
            rows={6}
            required
            maxLength={5000}
          />
        </label>

        {siteKey ? (
          <Turnstile
            siteKey={siteKey}
            onSuccess={(value) => {
              setToken(value);
              if (error) setError("");
            }}
            options={{ theme: "auto" }}
          />
        ) : (
          <p className="field-hint">
            Contact form security is not configured in this environment (set
            NEXT_PUBLIC_CLOUDFLARE_SITE_KEY and CLOUDFLARE_SECRET_KEY).
          </p>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {status === "success" && (
          <p className="form-success" role="status">
            Message sent. We’ll get back to you soon.
          </p>
        )}

        <div className="contact-foot">
          <button
            className="btn-solid"
            type="submit"
            disabled={status === "loading" || !siteKey}
          >
            {status === "loading" ? "Sending…" : "Send message"}
          </button>
        </div>
      </form>
    </div>
  );
}
