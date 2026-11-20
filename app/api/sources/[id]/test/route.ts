import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// POST /api/sources/[id]/test — test the connection for a source
// Attempts to fetch from feedUrl (or url as fallback), returns result without
// writing any feed items. Updates source status and lastFetchedAt.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Verify ownership
  const membership = await db.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: { organizationId: true },
  });
  if (!membership)
    return NextResponse.json({ error: "No organization" }, { status: 404 });

  const source = await db.source.findFirst({
    where: { id, organizationId: membership.organizationId },
  });
  if (!source)
    return NextResponse.json({ error: "Source not found" }, { status: 404 });

  const targetUrl = source.feedUrl ?? source.url;
  const startMs = Date.now();

  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "REBEL RELAY Feed Tester/1.0 (+https://github.com/rebel-relay)",
        Accept: "application/rss+xml, application/atom+xml, text/xml, */*",
      },
      signal: AbortSignal.timeout(10_000), // 10s timeout
    });

    const latencyMs = Date.now() - startMs;
    const contentType = response.headers.get("content-type") ?? "";
    const bodyText = await response.text();
    const byteSize = Buffer.byteLength(bodyText, "utf8");

    const success = response.ok;
    const newStatus = success ? "CONNECTED" : "DEGRADED";

    // Update source with test result
    await db.source.update({
      where: { id },
      data: {
        status: newStatus,
        lastFetchedAt: new Date(),
        ...(success
          ? {
              lastSuccessAt: new Date(),
              consecutiveErrors: 0,
              lastErrorMsg: null,
            }
          : {
              lastErrorAt: new Date(),
              lastErrorMsg: `HTTP ${response.status} ${response.statusText}`,
              consecutiveErrors: { increment: 1 },
            }),
      },
    });

    return NextResponse.json({
      success,
      status: newStatus,
      httpStatus: response.status,
      latencyMs,
      contentType,
      byteSize,
      preview: bodyText.slice(0, 500), // first 500 chars for inspection
    });
  } catch (err) {
    const latencyMs = Date.now() - startMs;
    const message = err instanceof Error ? err.message : "Unknown error";

    await db.source.update({
      where: { id },
      data: {
        status: "DISCONNECTED",
        lastFetchedAt: new Date(),
        lastErrorAt: new Date(),
        lastErrorMsg: message,
        consecutiveErrors: { increment: 1 },
      },
    });

    return NextResponse.json({
      success: false,
      status: "DISCONNECTED",
      latencyMs,
      error: message,
    });
  }
}
