"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header ${scrolled ? "scrolled" : ""}`}>
      <Link className="nav-brand" href="/">
        Study Room
      </Link>
      <div className="nav-right">
        <nav className="nav-links" aria-label="Primary">
          <a className="nav-link landing-only" href="/#systems">
            Systems
          </a>
          <a className="nav-link landing-only" href="/#consoles">
            Consoles
          </a>
        </nav>
        <ThemeToggle />
        <Link className="btn-ghost btn-ghost-sm nav-launch" href="/dashboard">
          Launch
        </Link>
      </div>
    </header>
  );
}
