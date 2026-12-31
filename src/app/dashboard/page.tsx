import type { Metadata } from "next";
import { Dashboard } from "~/components/Dashboard";

export const metadata: Metadata = {
  title: "Mission Control",
  description: "Your study rooms, focus telemetry, and active sessions.",
};

export default function DashboardPage() {
  return <Dashboard />;
}
