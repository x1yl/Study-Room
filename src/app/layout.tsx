import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "~/components/Providers";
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
    "A quiet mission control for study sessions: shared focus cycles, tasks, a seven-day schedule, notes, crew chat, and Google Calendar + Tasks sync.",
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
      "A shared study console with focus timers, tasks, schedule, notes, crew chat, and Google Calendar + Tasks sync.",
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
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
