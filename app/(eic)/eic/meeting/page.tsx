import { requireEIC } from "@/lib/eic/auth";
import { MeetingRoom } from "@/components/eic/MeetingRoom";

export const dynamic = "force-dynamic";

export default async function MeetingRoomPage() {
  await requireEIC();
  return <MeetingRoom />;
}
