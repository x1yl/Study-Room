import type { Metadata } from "next";
import { RoomWorkspace } from "~/components/room/RoomWorkspace";

export const metadata: Metadata = {
  title: "Study Room",
  description: "A focused study room with a shared timer, task manifest, schedule, notes, and comms.",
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
  return <RoomWorkspace roomId={decoded.toUpperCase()} />;
}
