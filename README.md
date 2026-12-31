# Study Room

**Focus, in formation.** A local-first study space for running a focus session, tracking what counts today, and staying in sync with the people in your room — restyled from the ground up to match the monochrome design system used across [kevinzheng.fyi](https://kevinzheng.fyi), `sat`, and `college`.

The original T3 stack (tRPC, Prisma, NextAuth, Google Calendar, SMTP, Turnstile) has been replaced with a lean Next.js 15 + React 19 app that runs instantly with no database, no accounts, and no environment variables.

## What's inside

### Focus console
- Shared Pomodoro timer with **focus / short break / long break** modes and configurable durations
- Drift-free countdown backed by an absolute `endsAt` timestamp; keeps running across reloads and stays in lockstep in every open tab
- Cycle counter, daily/7-day focus telemetry, automatic mode advance, and an optional WebAudio chime on completion

### Task manifest
- Add tasks with optional due dates, check them off, delete, or clear completed in one click
- Progress bar, overdue/today/tomorrow labels, and creator attribution
- Shared across every tab in the room

### Crew comms
- Room channel with system events (room created, focus blocks started, tasks completed)
- Live presence: see who is online and whether the room is in focus or on standby
- Quick message chips for the usual check-ins

### Schedule
- Seven-day strip with per-day event list, live "Now / Ended / upcoming" states, and countdowns
- Add and remove study blocks with time and duration

### Room notes
- Autosaving shared scratchpad that syncs across tabs

### Local-first + sync
- Everything persists in `localStorage` (`sr-rooms-v1`, `sr-profile-v1`, `sr-sound-v1`, `sr-seeded-v1`) and theme in `sr-theme`
- Open the same room in a second tab — timer, chat, tasks, schedule, and notes all stay in sync via storage events
- Presence heartbeats travel over a `BroadcastChannel("study-room-presence")`
- Backup and restore your data as JSON, or reset everything, from the profile menu

### Design
- Monochrome SpaceX-inspired system: pure black/white canvas, D-DIN display type, uppercase eyebrows, hairlines, ghost-outlined pill CTAs
- Full light and dark themes (system-aware, toggleable, persisted)
- Generative canvas hero with starfield, planet limb, and orbital paths — reduced-motion aware
- Responsive from small mobile through wide desktop

## Getting started

Requires Node.js 18.18 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If port 3000 is already in use, run `npm run dev -- -p 3100` instead.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with Turbopack |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript in strict mode |

There are no environment variables to configure. Fonts (D-DIN and D-DIN Bold) are bundled locally in `src/app/fonts`.

## How rooms work

Study Room is deliberately **local-first**: there is no backend, so rooms, messages, tasks, and focus history live in your browser's storage for this site's origin.

- On first launch a clearly labelled **sample room ("Final Exam Sprint")** is seeded so there is something to explore right away. Its timers, tasks, notes, and chat are yours to edit or delete.
- **Create a room** to get a six-character code you can copy or share as an invite link.
- **Join by code** finds a room that exists in this browser profile.
- Opening an invite link in the same browser adds you to the room automatically; opening the room in a second tab demonstrates the live cross-tab sync. Rooms and codes do not travel to other devices or browsers.
- The room owner can delete a room; members can leave. Deleting the last room leaves an empty dashboard.

## Project structure

```
src/
  app/
    layout.tsx           Root layout, fonts, metadata, theme bootstrap script
    page.tsx             Marketing landing page
    dashboard/page.tsx   Mission Control dashboard
    room/[id]/page.tsx   Room workspace route
    not-found.tsx        404 page
    icon.svg             Favicon
    fonts/               D-DIN.woff + D-DIN-Bold.woff
  components/
    room/                FocusConsole, TaskManifest, CommsPanel, SchedulePanel, NotesPanel, RoomWorkspace
    Dashboard.tsx        Greeting clock, telemetry, room create/join, room cards
    Onboarding.tsx       First-run callsign entry
    HeroSky.tsx          Generative canvas hero
    LandingVisuals.tsx   Showcase mock UIs for the landing page
    SiteHeader.tsx, SiteFooter.tsx, AppNav.tsx, ProfileMenu.tsx, ThemeToggle.tsx, Icons.tsx
  lib/
    store.ts             localStorage store, actions, cross-tab sync, sample room
    types.ts             Data model and defaults
    format.ts            Date/time/countdown helpers
    stats.ts             Focus minutes, streak, task progress
    usePresence.ts       BroadcastChannel presence
    sound.ts             WebAudio chime
    useNow.ts            Hydration-safe ticking clock
  styles/globals.css     Full design system (tokens, landing, dashboard, room, responsive)
```

## Deployment

Deploy to Vercel with zero configuration — the build is a standard Next.js app and needs no environment variables or database. The production URL referenced in metadata and the footer is `https://study-room-sooty.vercel.app`.

```bash
npm run build
npm run start
```

## License

Original repository: [x1yl/Study-Room](https://github.com/x1yl/Study-Room). See `LICENSE`.
