import Link from "next/link";

export default function NotFound() {
  return (
    <main className="room-missing">
      <p className="eyebrow">404 / Off course</p>
      <h1 className="display-xxl">Page not found.</h1>
      <p className="lead">
        This page isn’t part of the flight plan. Head back to mission control or return to
        the launchpad.
      </p>
      <div className="room-missing-actions">
        <Link className="btn-ghost" href="/dashboard">
          Enter mission control
        </Link>
        <Link className="btn-ghost" href="/">
          Return home
        </Link>
      </div>
    </main>
  );
}
