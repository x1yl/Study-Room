"use client";

import Link from "next/link";
import type { Profile } from "~/lib/types";
import { ProfileMenu } from "./ProfileMenu";
import { ThemeToggle } from "./ThemeToggle";

export function AppNav({ profile }: { profile: Profile | null | undefined }) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="app-header-left">
          <Link className="nav-brand" href="/">
            Study Room
          </Link>
          <span className="app-header-sep" aria-hidden="true">
            /
          </span>
          <Link className="app-crumb" href="/dashboard" aria-current="page">
            Mission Control
          </Link>
        </div>
        <div className="app-header-right">
          <a className="nav-link app-hide-sm" href="/#systems">
            Systems
          </a>
          <ThemeToggle />
          {profile && <ProfileMenu profile={profile} />}
        </div>
      </div>
    </header>
  );
}
