import Link from "next/link";
import { HeroSky } from "~/components/HeroSky";
import {
  CommsMock,
  ScheduleMock,
  Showcase,
  TasksMock,
  TimerMock,
} from "~/components/LandingVisuals";
import { SiteFooter } from "~/components/SiteFooter";
import { SiteHeader } from "~/components/SiteHeader";

const TICKER = [
  { value: "25:00", label: "Default focus cycle" },
  { value: "04", label: "Cycles before long break" },
  { value: "30d", label: "Calendar lookahead" },
  { value: "01", label: "Shared room channel" },
];

const STEPS = [
  {
    index: "01",
    title: "Sign in",
    copy: "Continue with Discord or Google. Google also connects Calendar and Tasks; Discord users can link Google later from any room.",
  },
  {
    index: "02",
    title: "Create or join a room",
    copy: "Name it, give it an objective, and share the six-character code or invite link. Members can join from any device.",
  },
  {
    index: "03",
    title: "Run the clock",
    copy: "Start the shared focus timer and check in on comms when the cycle lands. Every member sees the same clock, tasks, notes, and channel.",
  },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <section className="hero" aria-labelledby="hero-title">
          <HeroSky variant="hero" />
          <div className="hero-content">
            <h1 id="hero-title">Focus, in formation.</h1>
            <p className="lead">
              A quiet mission control for study sessions: shared focus cycles, a finite
              task list, a seven-day schedule, and one channel for your crew. Sign in,
              open a room, and study together from anywhere — with Google Calendar and
              Tasks along for the ride.
            </p>
            <Link className="btn-ghost" href="/dashboard">
              Enter mission control
            </Link>
          </div>
          <div className="hero-foot" aria-hidden="true">
            <span className="micro">SR—01 / Study console</span>
            <span className="hero-scroll-cue">
              <span className="scroll-line" />
              Scroll
            </span>
            <span className="micro">Cloud-synced · Google Calendar + Tasks</span>
          </div>
        </section>

        <section className="ticker-band" aria-label="System facts">
          <div className="ticker-inner">
            {TICKER.map((item) => (
              <div className="ticker-cell" key={item.label}>
                <span className="ticker-value">{item.value}</span>
                <span className="micro">{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="band band-soft" id="systems" aria-labelledby="systems-title">
          <div className="w">
            <div className="band-head">
              <div>
                <h2 id="systems-title" className="display-xl">
                  Everything a session needs.
                  <br />
                  Nothing it doesn’t.
                </h2>
              </div>
              <p className="band-lead">
                Study Room started as a collaborative Pomodoro app. It’s now a complete
                study console: shared rooms backed by a database, a focus clock, tasks,
                notes, crew chat, and Google Calendar + Tasks synced into one place.
                Close the noise, open a room, and do the work.
              </p>
            </div>
            <div className="spec-grid">
              <div className="spec-cell">
                <span className="spec-num">01</span>
                <h3>Shared clock</h3>
                <p>Everyone in the room sees the same countdown, cycle count, and next mode.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">02</span>
                <h3>Finite manifest</h3>
                <p>Tasks, due dates, and a progress line that syncs across the whole crew.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">03</span>
                <h3>One room channel</h3>
                <p>Real messages on the server, with crew roles and member management.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">04</span>
                <h3>Google sync</h3>
                <p>Upcoming Calendar events and due Tasks appear next to the room schedule.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="band" id="consoles" aria-labelledby="consoles-title">
          <div className="w">
            <div className="band-head band-head-center">
              <div>
                <h2 id="consoles-title" className="display-xl">
                  Four consoles. One quiet room.
                </h2>
              </div>
            </div>

            <div className="showcase-list">
              <Showcase
                title="A countdown you can actually see."
                copy="A shared Pomodoro clock with custom focus, short-break, and long-break lengths. Everyone in the room sees the same timer, the same cycle count, and the same next move."
                points={[
                  "Synced across every member in real time",
                  "Auto-advances from focus to break",
                  "Chime and elapsed-time log when a cycle lands",
                ]}
                visual={<TimerMock />}
              />
              <Showcase
                title="Turn “I should study” into a finite list."
                copy="Capture what matters, give it a due date if it deserves one, and watch the progress bar move. Finished work leaves the active list with a single click."
                points={[
                  "Open, done, and due-soon states at a glance",
                  "Today / Tomorrow labels that update themselves",
                  "Shared manifest for everyone in the room",
                ]}
                visual={<TasksMock />}
                reverse
              />
              <Showcase
                title="One channel. Everyone in the same room."
                copy="The room channel keeps quick check-ins, handoffs, and the occasional “starting now” in one place. Hosts can add members by display name or remove them as the crew changes."
                points={[
                  "Real room chat stored on the server",
                  "Fast-send chips for common check-ins",
                  "Host controls for adding and removing members",
                ]}
                visual={<CommsMock />}
              />
              <Showcase
                title="The next seven days, plus Google."
                copy="Put study blocks and deadlines on a seven-day agenda, then keep formulas, questions, and reminders in a shared notes pad that saves as you type. Google Calendar events and due Google Tasks show up in the same room."
                points={[
                  "Seven-day strip with event counts",
                  "Upcoming Google Calendar events and Tasks",
                  "Shared room notes that save as you type",
                ]}
                visual={<ScheduleMock />}
                reverse
              />
            </div>
          </div>
        </section>

        <section className="band band-soft" aria-labelledby="protocol-title">
          <div className="w">
            <div className="band-head">
              <div>
                <h2 id="protocol-title" className="display-xl">
                  Three steps.
                  <br />
                  Then quiet.
                </h2>
              </div>
              <p className="band-lead">
                Sign in with Discord or Google, then create or join a room in about
                fifteen seconds. No tour to skip, no empty dashboard.
              </p>
            </div>
            <div className="steps">
              {STEPS.map((step) => (
                <div className="step" key={step.index}>
                  <span className="step-index">{step.index}</span>
                  <h3>{step.title}</h3>
                  <p>{step.copy}</p>
                </div>
              ))}
            </div>
            <p className="protocol-note micro">
              Tip / Open a room in another tab or on another device — the timer, chat,
              tasks, and notes stay in sync.
            </p>
          </div>
        </section>
        <section className="cta-band" aria-labelledby="cta-title">
          <HeroSky variant="cta" />
          <div className="cta-content">
            <h2 id="cta-title" className="display-xxl">
              The room is open.
            </h2>
            <p className="lead">
              Bring a task list and a deadline. Study Room brings the clock, the crew,
              and the quiet — synced from any device.
            </p>
            <Link className="btn-ghost" href="/dashboard">
              Enter mission control
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
