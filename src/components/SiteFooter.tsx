import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span className="footer-copy">
          © 2026 Study Room · study-room-sooty.vercel.app
        </span>
        <nav className="footer-links" aria-label="Footer">
          <Link href="/">Home</Link>
          <Link href="/dashboard">Mission Control</Link>
          <Link href="/contact">Contact</Link>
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
    </footer>
  );
}
