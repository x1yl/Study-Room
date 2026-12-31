import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "~/styles/globals.css";

const dDin = localFont({
  src: "./fonts/D-DIN.woff",
  variable: "--font-d-din",
  weight: "400",
  style: "normal",
  display: "swap",
});

const dDinBold = localFont({
  src: "./fonts/D-DIN-Bold.woff",
  variable: "--font-d-din-bold",
  weight: "700",
  style: "normal",
  display: "swap",
});

const themeScript = `(function(){try{var t=localStorage.getItem("sr-theme");var d=t?t==="dark":!window.matchMedia("(prefers-color-scheme: light)").matches;document.documentElement.dataset.theme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export const metadata: Metadata = {
  metadataBase: new URL("https://study-room-sooty.vercel.app"),
  title: {
    default: "Study Room — Focus, in formation.",
    template: "%s — Study Room",
  },
  description:
    "A local-first study console: shared focus timers, tasks, a seven-day schedule, notes, and crew comms. No account, no server — everything stays in your browser.",
  applicationName: "Study Room",
  openGraph: {
    title: "Study Room — Focus, in formation.",
    description:
      "A quiet mission control for study sessions: shared focus cycles, a finite task list, a seven-day schedule, and one channel for your crew.",
    type: "website",
    siteName: "Study Room",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "Study Room — Focus, in formation.",
    description:
      "A local-first study console with shared focus timers, tasks, schedule, notes, and crew comms.",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${dDin.variable} ${dDinBold.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
