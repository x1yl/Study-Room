import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RoomWorkspace } from "~/components/room/RoomWorkspace";
import { profileFromUser } from "~/lib/profile";
import { auth } from "~/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Study Room",
  description:
    "A focused study room with a shared timer, task manifest, schedule, notes, and comms.",
};

export default async function RoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let decoded = id;
  try {
    decoded = decodeURIComponent(id);
  } catch {
    // Keep the raw segment if it is not valid percent-encoding.
  }

  const session = await auth();
  if (!session?.user) {
    redirect(`/auth/signin?callbackUrl=${encodeURIComponent(`/room/${decoded}`)}`);
  }

  return (
    <RoomWorkspace
      roomId={decoded.toUpperCase()}
      profile={profileFromUser(session.user)}
    />
  );
}
