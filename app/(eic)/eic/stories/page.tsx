import { requireEIC } from "@/lib/eic/auth";
import { EICStoryEditor } from "@/components/eic/EICStoryEditor";

export const dynamic = "force-dynamic";

export default async function EICStoriesPage() {
  await requireEIC();
  return <EICStoryEditor />;
}
