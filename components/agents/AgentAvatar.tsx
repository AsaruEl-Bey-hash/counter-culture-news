"use client";

import Image from "next/image";
import { useState } from "react";
import {
  AGENT_STATUS_META,
  getAgentConfig,
  type AgentStatus,
} from "@/lib/ai/agentConfig";

const SIZE_CLASSES = {
  xs: "h-6 w-6 text-[9px]",
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-sm",
  xl: "h-28 w-28 text-2xl",
} as const;

const DOT_CLASSES = {
  xs: "h-1.5 w-1.5 -bottom-0.5 -right-0.5",
  sm: "h-2 w-2 bottom-0 right-0",
  md: "h-2.5 w-2.5 bottom-0 right-0",
  lg: "h-3 w-3 bottom-0.5 right-0.5",
  xl: "h-4 w-4 bottom-1.5 right-1.5",
} as const;

export type AgentAvatarSize = keyof typeof SIZE_CLASSES;

interface AgentAvatarProps {
  slug: string;
  size?: AgentAvatarSize;
  status?: AgentStatus;
  shape?: "circle" | "rounded";
  /** Show a small live-status dot in the corner. */
  showStatus?: boolean;
  className?: string;
}

const ACTIVE_STATUSES: AgentStatus[] = [
  "listening",
  "thinking",
  "responding",
  "speaking",
  "working",
];

export function AgentAvatar({
  slug,
  size = "md",
  status = "idle",
  showStatus = false,
  shape = "circle",
  className = "",
}: AgentAvatarProps) {
  const agent = getAgentConfig(slug);
  const [portraitFailed, setPortraitFailed] = useState(false);
  if (!agent) return null;

  const isActive = ACTIVE_STATUSES.includes(status);
  const statusMeta = AGENT_STATUS_META[status];

  return (
    <span
      className={`relative inline-flex flex-shrink-0 items-center justify-center overflow-hidden ${shape === "circle" ? "rounded-full" : "rounded-2xl"} border ${agent.accent.border} ${agent.accent.bg} font-black tracking-wider ${agent.accent.text} ${SIZE_CLASSES[size]} ${className}`}
      title={`${agent.name} — ${agent.role}`}
    >
      {agent.portrait && !portraitFailed ? (
        <Image
          src={agent.portrait}
          alt={agent.name}
          width={160}
          height={160}
          className="h-full w-full object-cover"
          onError={() => setPortraitFailed(true)}
        />
      ) : (
        <span aria-hidden>{agent.initials}</span>
      )}

      {showStatus && (
        <span
          className={`absolute rounded-full border-2 border-gray-950 ${DOT_CLASSES[size]} ${statusMeta.dot} ${
            isActive ? "animate-pulse" : ""
          }`}
          aria-label={`Status: ${status}`}
        />
      )}
    </span>
  );
}
