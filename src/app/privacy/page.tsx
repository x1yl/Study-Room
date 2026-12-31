import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Study Room handles your account information, rooms, and Google data.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page" id="top">
        <div className="legal-shell">
          <h1 className="display-xxl">Privacy Policy</h1>
          <p className="legal-updated micro">Last updated: 2026</p>

          <h2>What we collect</h2>
          <p>
            Study Room uses Discord or Google to sign you in. When you create an account
            we receive your name, email address, and profile image from that provider.
          </p>
          <p>
            If you create or join a study room, we store the room name, objective, room
            membership, messages you send, and the shared room state (tasks, schedule
            blocks, notes, focus timer, and focus log) in our database so your crew can
            access it from any device.
          </p>

          <h2>Google Calendar and Tasks</h2>
          <p>
            If you sign in with Google, we request read-only access to your Google
            Calendar events, calendar list, and Google Tasks. We use that access only to
            display your upcoming events and due tasks inside Study Room. Your calendar
            contents and tasks are not stored in our database; only the OAuth tokens
            needed to read them are retained with your linked Google account. You can
            revoke access at any time from your Google account permissions page.
          </p>

          <h2>How we use data</h2>
          <p>
            We use your information to operate the service: authenticate you, display
            your rooms and messages to their members, show your Google Calendar and Tasks
            inside a room, and respond to contact messages you send us. We do not sell
            your data or use it for advertising.
          </p>

          <h2>Cookies</h2>
          <p>
            We use a secure session cookie to keep you signed in. Your theme and chime
            preference are stored locally in your browser.
          </p>

          <h2>Third-party services</h2>
          <p>
            Authentication is handled by Discord and Google. Google Calendar and Tasks
            data is read through Google APIs. Contact messages are delivered by our email
            provider and protected by Cloudflare Turnstile. These providers process data
            under their own privacy policies.
          </p>

          <h2>Deletion</h2>
          <p>
            You can delete your account from the profile menu in Study Room. Deleting your
            account removes your user record, linked sign-in accounts and sessions, rooms
            you host, and messages you sent. Rooms you joined remain available to their
            other members.
          </p>

          <h2>Contact</h2>
          <p>
            Questions about this policy? <Link href="/contact">Contact us</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
