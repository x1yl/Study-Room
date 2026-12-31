# Study Room

**Focus, in formation.** A quiet mission control for study sessions: shared focus cycles, a finite task list, a seven-day schedule, notes, crew chat, and Google Calendar + Tasks — restyled to match the monochrome design system used across [kevinzheng.fyi](https://kevinzheng.fyi), `sat`, and `college`.

The app is backed by the original T3-style stack: Next.js 15 App Router, React 19, tRPC v11, Prisma + MySQL, NextAuth (Discord + Google OAuth), Google Calendar/Tasks APIs, and Nodemailer + Cloudflare Turnstile for the contact form.

## What's inside

### Accounts and rooms
- Sign in with **Discord** or **Google** via NextAuth; accounts are stored in MySQL through the Prisma adapter.
- Create a room with a name, subject, and objective. Each room gets a six-character code and an invite link.
- Join by six-character code, invite link, or just open a room link — signed-in visitors are added automatically.
- Hosts can add members by display name, remove members, or delete the room. Members can leave and rejoin with the code.
- Rooms and membership are stored in the database, so they work across devices and browsers.

### Focus console
- Shared Pomodoro timer with focus / short break / long break modes and configurable durations.
- Timer state lives in the room's shared database state; every member sees the same countdown, cycle count, and next mode.
- Completing a focus cycle logs it to the shared focus history and advances the next mode.

### Task manifest and room notes
- Shared task list with optional due dates, completion toggles, and clear-completed.
- Shared scratchpad with debounced autosave.

### Room channel and crew
- Real chat messages stored in the `Message` table and synced by polling the room.
- Host controls for adding and removing members right in the crew list.
- Cross-tab presence and focus status use `BroadcastChannel`, so open tabs on the same browser can show who is focusing, on a break, or on standby.

### Schedule + Google integration
- Seven-day room schedule for study blocks and deadlines.
- Google Calendar events (all calendars, read-only) and incomplete Google Tasks (read-only) are shown in a dedicated panel. You can hide individual calendars and toggle tasks on/off.
- Google sign-in requests the calendar and tasks read-only scopes; Discord users can connect Google later from a room.

### Other pages
- Monochrome landing page, `/auth/signin`, `/contact` (Turnstile + SMTP), `/privacy`, `/tos`.
- Light/dark themes and a per-browser chime preference are stored in `localStorage`; everything else lives in the database.

## Getting started

Requires Node.js 18.18 or newer and a MySQL database.

```bash
cp .env.example .env      # fill in the values below
npm install
npm run db:migrate        # or: npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If port 3000 is in use, run `npm run dev -- -p 3100`.

### Environment variables

| Variable | What it's for |
| --- | --- |
| `DATABASE_URL` | MySQL connection string, e.g. `mysql://user:password@host:3306/study_room` |
| `AUTH_SECRET` | NextAuth session secret — generate with `npx auth secret` |
| `AUTH_DISCORD_ID` | Discord OAuth client ID |
| `AUTH_DISCORD_SECRET` | Discord OAuth client secret |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SMTP_HOST` | SMTP host for the contact form |
| `SMTP_PORT` | SMTP port (`587` or `465`) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `TO_EMAIL` | Where contact messages are delivered |
| `FROM_EMAIL` | Plain sender address, e.g. `no-reply@example.com` |
| `NEXT_PUBLIC_CLOUDFLARE_SITE_KEY` | Cloudflare Turnstile site key (contact form) |
| `CLOUDFLARE_SECRET_KEY` | Cloudflare Turnstile secret key (contact form) |

`AUTH_URL` is optional; set it to your canonical origin (for example `https://study-room-sooty.vercel.app`) if you use a custom domain.

### OAuth setup

- **Discord** — in the Discord Developer Portal → OAuth2, add redirect `https://study-room-sooty.vercel.app/api/auth/callback/discord` (plus `http://localhost:3000/api/auth/callback/discord` for local dev).
- **Google** — in Google Cloud Console → Credentials, add redirect `https://study-room-sooty.vercel.app/api/auth/callback/google` (plus localhost). Enable **Google Calendar API** and **Google Tasks API** for the project. The OAuth consent screen needs the read-only calendar/tasks scopes requested in `src/server/auth/config.ts`.

### Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with Turbopack |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run TypeScript in strict mode |
| `npm run db:migrate` | Apply Prisma migrations (`prisma migrate deploy`) |
| `npm run db:push` | Push the Prisma schema without a migration |
| `npm run db:generate` | Create/apply a dev migration |
| `npm run db:studio` | Open Prisma Studio |

To build locally without setting all environment variables, run with `SKIP_ENV_VALIDATION=1 npm run build`. Production builds should have the variables set.

## Database

The Prisma schema lives in `prisma/schema.prisma` (MySQL provider):

- NextAuth models: `Account`, `Session`, `User`, `VerificationToken`
- `Room`: id (six-character code), name, subject, goal, `state` JSON (tasks, events, notes, timer, focus log), timestamps
- `Message`: room chat content with `userId` / `roomId`

Migrations are in `prisma/migrations`. The original auth migrations are included, plus `20260601000000_room_state` which adds room metadata/state and widens `Message.content` to `TEXT`.

## Project structure

```
prisma/
  schema.prisma          Users, accounts, rooms, messages
  migrations/            Migration history
src/
  app/
    layout.tsx           Root layout, fonts, metadata, theme bootstrap, tRPC provider
    page.tsx             Marketing landing page
    dashboard/page.tsx   Server-gated Mission Control
    room/[id]/page.tsx   Server-gated room workspace
    auth/signin/         Sign-in page
    contact/             Contact page
    privacy/, tos/       Legal pages
    api/auth/            NextAuth route handlers
    api/trpc/            tRPC fetch handler
    api/contact/         SMTP + Turnstile contact route
  components/
    room/                FocusConsole, TaskManifest, CommsPanel, SchedulePanel, NotesPanel, GoogleAgendaPanel, RoomWorkspace
    Dashboard.tsx        Greeting clock, telemetry, room create/join, room cards
    ProfileMenu.tsx      Display name, sign out, delete account
    SignInView.tsx       Discord/Google sign in
    ContactForm.tsx      Turnstile contact form
    HeroSky.tsx, LandingVisuals.tsx, SiteHeader.tsx, SiteFooter.tsx, AppNav.tsx, ThemeToggle.tsx, Icons.tsx
  server/
    auth/                NextAuth config + Discord/Google token handling
    api/routers/         room, user, calendar, tasks tRPC routers
    api/trpc.ts, root.ts tRPC initialization
    db.ts                Prisma client singleton
    presenters.ts        Room record → client `Room` shape
    room-state.ts        Zod schemas for shared room state
  lib/
    types.ts             Data model + defaults
    format.ts            Date/time/countdown helpers
    stats.ts             Focus minutes, streak, task progress
    room-code.ts         Six-character code normalization
    profile.ts           Session user → UI profile
    sound-store.ts       Per-browser chime preference
    usePresence.ts       BroadcastChannel cross-tab presence
  styles/globals.css     Full design system
```

## Deployment

1. Create a MySQL database (for example on PlanetScale, Railway, Aiven, or a VPS) and set `DATABASE_URL`.
2. Run migrations against that database: `DATABASE_URL="..." npm run db:migrate`.
3. Add all environment variables from `.env.example` to Vercel.
4. Add the production OAuth callback URLs in Discord and Google.
5. Deploy. `npm install` runs `prisma generate` via `postinstall`; the app is otherwise a standard Next.js build.

If you prefer automatic migrations on deploy, set the Vercel build command to `prisma migrate deploy && next build`.

The production URL referenced in metadata and the footer is `https://study-room-sooty.vercel.app`.

## License

Original repository: [x1yl/Study-Room](https://github.com/x1yl/Study-Room). See `LICENSE`.
