import { AgentAvatar } from "@/components/agents/AgentAvatar";
import type { AgentStatus } from "@/lib/ai/agentConfig";

export function AgentPortrait({ slug, size = "large", status = "idle" }: { slug: string; size?: "small" | "large"; status?: AgentStatus }) {
  return (
    <AgentAvatar
      slug={slug}
      size={size === "large" ? "xl" : "md"}
      shape="rounded"
      status={status}
      showStatus={status !== "idle"}
      className={size === "large" ? "h-24 w-24 sm:h-28 sm:w-28" : "h-12 w-12"}
    />
  );
}
