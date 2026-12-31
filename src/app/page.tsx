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
  { value: "00", label: "Accounts required" },
  { value: "100%", label: "Stored in this browser" },
];

const STEPS = [
  {
    index: "01",
    title: "Create a room",
    copy: "Name it, give it an objective, and you’re in. No sign-up screen, no inbox verification, no empty dashboard.",
  },
  {
    index: "02",
    title: "Set the manifest",
    copy: "Add the three things that would make today count. Put a session and a deadline on the seven-day schedule.",
  },
  {
    index: "03",
    title: "Run the clock",
    copy: "Start the shared focus timer and check in on comms when the cycle lands. Open a second tab to watch it sync.",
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
            <p className="eyebrow">Collaborative study console</p>
            <h1 id="hero-title">Focus, in formation.</h1>
            <p className="lead">
              A quiet mission control for study sessions: shared focus cycles, a finite
              task list, a seven-day schedule, and one channel for your crew. No account.
              No noise. Everything stays on this device.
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
            <span className="micro">Local-first · Zero servers</span>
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
                <p className="eyebrow">Flight plan / 01</p>
                <h2 id="systems-title" className="display-xl">
                  Everything a session needs.
                  <br />
                  Nothing it doesn’t.
                </h2>
              </div>
              <p className="band-lead">
                Study Room started as a collaborative Pomodoro app. It’s now a complete
                local-first console: four instruments, one shared clock, and zero setup.
                Close the noise, open a room, and do the work.
              </p>
            </div>
            <div className="spec-grid">
              <div className="spec-cell">
                <span className="spec-num">01</span>
                <h3>Shared clock</h3>
                <p>Every tab sees the same countdown, cycle count, and next mode.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">02</span>
                <h3>Finite manifest</h3>
                <p>Tasks, due dates, and a progress line that only moves when you do.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">03</span>
                <h3>Crew presence</h3>
                <p>Know who is online, who is heads-down, and who is on a break.</p>
              </div>
              <div className="spec-cell">
                <span className="spec-num">04</span>
                <h3>Zero friction</h3>
                <p>No account, no database, no environment file. Just open and study.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="band" id="consoles" aria-labelledby="consoles-title">
          <div className="w">
            <div className="band-head band-head-center">
              <div>
                <p className="eyebrow">Instrument bay / 02</p>
                <h2 id="consoles-title" className="display-xl">
                  Four consoles. One quiet room.
                </h2>
              </div>
            </div>

            <div className="showcase-list">
              <Showcase
                index="01"
                label="Focus console"
                title="A countdown you can actually see."
                copy="A shared Pomodoro clock with custom focus, short-break, and long-break lengths. Every tab in the room sees the same timer, the same cycle count, and the same next move."
                points={[
                  "Shared across tabs in real time",
                  "Auto-advances from focus to break",
                  "Chime and elapsed-time log when a cycle lands",
                ]}
                visual={<TimerMock />}
              />
              <Showcase
                index="02"
                label="Task manifest"
                title="Turn “I should study” into a finite list."
                copy="Capture what matters, give it a due date if it deserves one, and watch the progress bar move. Finished work leaves the active list with a single click."
                points={[
                  "Open, done, and due-soon states at a glance",
                  "Today / Tomorrow labels that update themselves",
                  "Clear completed in one action",
                ]}
                visual={<TasksMock />}
                reverse
              />
              <Showcase
                index="03"
                label="Crew comms"
                title="One channel. Everyone in the same room."
                copy="A compact crew panel shows who is online, who is heads-down, and who is on a break. The room channel handles quick check-ins, handoffs, and the occasional “starting now.”"
                points={[
                  "Live cross-tab presence with focus status",
                  "Fast-send chips for common check-ins",
                  "System log records every completed cycle",
                ]}
                visual={<CommsMock />}
              />
              <Showcase
                index="04"
                label="Schedule + notes"
                title="The next seven days, on one strip."
                copy="Put study blocks and deadlines on a seven-day agenda, then keep formulas, questions, and reminders in a shared notes pad that saves as you type."
                points={[
                  "Seven-day strip with event counts",
                  "Add events by day, time, and duration",
                  "Autosaved room notes — no submit button",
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
                <p className="eyebrow">Protocol / 03</p>
                <h2 id="protocol-title" className="display-xl">
                  Three steps.
                  <br />
                  Then quiet.
                </h2>
              </div>
              <p className="band-lead">
                There is no onboarding funnel, no verification email, and no tour to skip.
                Your first room takes about fifteen seconds to set up.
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
              Tip / Open any room in a second tab — the timer, chat, tasks, and notes stay
              in sync.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter
        cta={
          <section className="cta-band footer-cta" aria-labelledby="cta-title">
            <HeroSky variant="cta" />
            <div className="cta-content">
              <p className="eyebrow">Mission control is open</p>
              <h2 id="cta-title" className="display-xxl">
                The room is open.
              </h2>
              <p className="lead">
                Bring a task list and a deadline. Study Room brings the clock, the crew,
                and the quiet.
              </p>
              <Link className="btn-ghost" href="/dashboard">
                Enter mission control
              </Link>
            </div>
          </section>
        }
      />
    </>
  );
}
