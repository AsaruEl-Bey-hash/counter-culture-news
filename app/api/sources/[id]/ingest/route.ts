import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { ingestSource } from "@/lib/feeds/rss-fetcher";

// POST /api/sources/[id]/ingest — manually trigger ingestion for one source
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });
  if (!membership)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const source = await db.source.findFirst({
    where: { id, organizationId: membership.organizationId },
    select: { id: true, name: true, feedUrl: true, isEnabled: true },
  });
  if (!source)
    return NextResponse.json({ error: "Source not found" }, { status: 404 });

  if (!source.feedUrl)
    return NextResponse.json({ error: "Source has no feedUrl" }, { status: 400 });

  const result = await ingestSource(id);

  return NextResponse.json({ result });
}
