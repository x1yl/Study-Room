import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Dashboard } from "~/components/Dashboard";
import { profileFromUser } from "~/lib/profile";
import { auth } from "~/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mission Control",
  description: "Your study rooms, focus telemetry, and active sessions.",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=/dashboard");
  }
  return <Dashboard profile={profileFromUser(session.user)} />;
}
