import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for using Study Room.",
};

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="legal-page" id="top">
        <div className="legal-shell">
          <h1 className="display-xxl">Terms of Service</h1>
          <p className="legal-updated micro">Last updated: 2026</p>

          <h2>Using Study Room</h2>
          <p>
            Study Room is a collaborative study workspace. You need a Discord or Google
            account to sign in. You are responsible for activity under your account and
            for keeping access to your sign-in provider secure.
          </p>

          <h2>Rooms and content</h2>
          <p>
            You can create study rooms and invite other signed-in members. Rooms you host
            can be managed from the room header: add or remove members, or delete the
            room. Content you add to a room — messages, tasks, schedule blocks, notes, and
            focus history — is visible to that room’s members.
          </p>

          <h2>Acceptable use</h2>
          <p>
            Do not use Study Room to harass others, share unlawful content, distribute
            malware, attempt to access rooms or accounts you are not authorized to use,
            or disrupt the service. Use the service in line with your school’s academic
            integrity rules.
          </p>

          <h2>Google Calendar and Tasks</h2>
          <p>
            If you connect Google, Study Room reads your Google Calendar events and Tasks
            on a read-only basis to show them in your room. Study Room does not create,
            edit, or delete anything in your Google account. You can disconnect Google by
            revoking access in your Google account settings.
          </p>

          <h2>Availability and termination</h2>
          <p>
            Study Room is provided as-is, without warranties. Features may change or be
            unavailable from time to time. You can delete your account at any time from
            the profile menu; we may suspend accounts that violate these terms or abuse
            the service.
          </p>

          <h2>Liability</h2>
          <p>
            To the fullest extent permitted by law, Study Room and its maintainer are not
            liable for indirect or consequential damages arising from your use of the
            service, including lost study data or missed deadlines.
          </p>

          <h2>Changes</h2>
          <p>
            We may update these terms as the service evolves. Continued use after changes
            means you accept the updated terms.
          </p>

          <h2>Contact</h2>
          <p>
            Questions about these terms? <Link href="/contact">Contact us</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
