import { AgentAvatar } from "@/components/agents/AgentAvatar";
import { AGENTS } from "@/lib/ai/agentConfig";

export function AgentByline({ name, className = "" }: { name: string; className?: string }) {
  const normalized = name.trim().toLowerCase();
  const agent = AGENTS.find((candidate) =>
    normalized === candidate.slug ||
    normalized === candidate.name.toLowerCase() ||
    normalized.startsWith(`${candidate.name.toLowerCase()} `) ||
    normalized.startsWith(`${candidate.slug} `)
  );

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {agent && <AgentAvatar slug={agent.slug} size="sm" />}
      <span>Counter Culture News · {name}</span>
    </span>
  );
}
