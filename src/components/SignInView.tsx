"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const ERROR_COPY: Record<string, string> = {
  OAuthAccountNotLinked:
    "That email is already linked with another sign-in method. Use the provider you signed up with.",
  AccessDenied: "Sign-in was cancelled or that account could not be verified.",
  OAuthCallback: "Could not complete sign-in. Please try again.",
  Configuration: "Sign-in is not configured correctly yet.",
};

export function SignInView({
  callbackUrl,
  authError,
}: {
  callbackUrl: string;
  authError: string | null;
}) {
  const [loading, setLoading] = useState<"discord" | "google" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn(provider: "discord" | "google") {
    setLoading(provider);
    setError(null);
    try {
      await signIn(provider, { callbackUrl, redirect: true });
    } catch {
      setLoading(null);
      setError("Sign-in failed. Please try again.");
    }
  }

  const initialError = authError
    ? (ERROR_COPY[authError] ?? "Sign-in failed. Please try again.")
    : null;

  return (
    <>
      <SiteHeader />
      <main className="auth-page" id="top">
        <div className="auth-grid">
          <div className="auth-intro">
            <h1 className="display-xxl">Report for study.</h1>
            <p className="lead">
              Sign in once to create rooms, join your crew, and keep the shared clock,
              tasks, notes, and channel in sync across devices.
            </p>
            <ul className="auth-points">
              <li>
                <strong>Shared rooms</strong>
                <span>One code or invite link brings your crew into the same workspace.</span>
              </li>
              <li>
                <strong>Google Calendar + Tasks</strong>
                <span>
                  Sign in with Google to read your next 30 days of events and due tasks
                  right inside the room.
                </span>
              </li>
              <li>
                <strong>One account, any device</strong>
                <span>Rooms and messages follow you instead of staying in one browser.</span>
              </li>
            </ul>
          </div>

          <div className="auth-card">
            <h2 className="display-md">Enter mission control</h2>
            <p className="auth-card-lead">
              Choose a provider. New accounts are created automatically.
            </p>

            {(error ?? initialError) && (
              <p className="form-error" role="alert">
                {error ?? initialError}
              </p>
            )}

            <div className="auth-providers">
              <button
                className="btn-ghost auth-provider"
                type="button"
                disabled={loading !== null}
                onClick={() => void handleSignIn("discord")}
              >
                {loading === "discord" ? "Connecting to Discord…" : "Continue with Discord"}
              </button>
              <button
                className="btn-ghost auth-provider"
                type="button"
                disabled={loading !== null}
                onClick={() => void handleSignIn("google")}
              >
                {loading === "google" ? "Connecting to Google…" : "Continue with Google"}
              </button>
            </div>

            <p className="auth-note micro">
              Google sign-in requests read-only access to Calendar and Tasks so events and
              due tasks can appear in your room. Discord users can connect Google later
              from any room.
            </p>
            <p className="auth-fine">
              By signing in, you agree to our{" "}
              <Link href="/tos">Terms of Service</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
            <Link className="text-link auth-back" href="/">
              ← Back to home
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
