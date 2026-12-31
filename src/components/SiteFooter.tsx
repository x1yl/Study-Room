import type { ReactNode } from "react";
import Link from "next/link";

export function SiteFooter({ cta }: { cta?: ReactNode }) {
  return (
    <footer className={cta ? "site-footer site-footer--cta" : "site-footer"}>
      {cta}
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <Link className="footer-brand-link" href="/">
              Study Room
            </Link>
            <p className="footer-tagline">
              Focus, in formation. A local-first study console built for deep work.
            </p>
          </div>
          <nav className="footer-links" aria-label="Footer">
            <Link href="/">Home</Link>
            <Link href="/dashboard">Mission Control</Link>
            <a href="https://kevinzheng.fyi" target="_blank" rel="noopener noreferrer">
              Portfolio
            </a>
            <a
              href="https://github.com/x1yl/Study-Room"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </nav>
        </div>
        <div className="footer-legal">
          <span>© 2026 Study Room · study-room-sooty.vercel.app</span>
          <span>Local-first · No accounts · Your data stays in this browser</span>
        </div>
      </div>
    </footer>
  );
}
