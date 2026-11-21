const palettes: Record<string, { start: string; end: string; ink: string }> = {
  terra: { start: "#163b31", end: "#091b19", ink: "#a7d7a8" },
  ghost: { start: "#453128", end: "#1d1717", ink: "#f1a17f" },
  root: { start: "#163c53", end: "#0b1925", ink: "#8ed8f4" },
  echo: { start: "#17474b", end: "#0b2025", ink: "#94e3dc" },
  oracle: { start: "#39274c", end: "#191425", ink: "#d0aaf4" },
  nyx: { start: "#463d29", end: "#1d1b19", ink: "#f0d995" },
};

export function AgentPortrait({ slug, size = "large" }: { slug: string; size?: "small" | "large" }) {
  const palette = palettes[slug] ?? palettes.terra;
  const id = `portrait-${slug}`;
  const dimension = size === "large" ? "h-24 w-24 sm:h-28 sm:w-28" : "h-12 w-12";

  return (
    <div className={`relative ${dimension} shrink-0 overflow-hidden rounded-[1.35rem] border border-white/10 shadow-2xl`}>
      <svg viewBox="0 0 120 120" role="img" aria-label={`${slug} abstract agent portrait`} className="h-full w-full">
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor={palette.start} />
            <stop offset="1" stopColor={palette.end} />
          </linearGradient>
          <radialGradient id={`${id}-light`} cx=".5" cy=".42" r=".62">
            <stop stopColor={palette.ink} stopOpacity=".24" />
            <stop offset="1" stopColor={palette.ink} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" rx="22" fill={`url(#${id}-bg)`} />
        <circle cx="60" cy="52" r="48" fill={`url(#${id}-light)`} />
        <path d="M0 91 24 78l15 9 20-23 17 17 18-13 26 18v34H0Z" fill="#070b0e" fillOpacity=".42" />
        <path d="M0 104 29 89l19 12 19-20 17 15 19-12 17 9v27H0Z" fill="#070b0e" fillOpacity=".56" />
        {slug === "terra" && <g fill="none" stroke={palette.ink} strokeWidth="1.5" opacity=".9"><circle cx="61" cy="47" r="22"/><path d="m39 55 13-10 7 6 8-11 15 17M42 67h40"/><circle cx="83" cy="30" r="3" fill={palette.ink}/></g>}
        {slug === "ghost" && <g fill="none" stroke={palette.ink} strokeWidth="1.4" opacity=".88"><path d="M60 26 85 37v18c0 17-10 29-25 39-15-10-25-22-25-39V37Z"/><circle cx="60" cy="55" r="12"/><circle cx="60" cy="55" r="4" fill={palette.ink}/><path d="M60 43v24M48 55h24"/></g>}
        {slug === "root" && <g fill="none" stroke={palette.ink} strokeWidth="1.6" opacity=".9"><rect x="39" y="34" width="42" height="42" rx="10"/><path d="M49 48h22M49 57h10m8 0h4M49 66h22M33 44h6m42 0h6M33 65h6m42 0h6M49 27v7m22-7v7M49 76v7m22-7v7"/><circle cx="60" cy="57" r="3" fill={palette.ink}/></g>}
        {slug === "echo" && <g fill="none" stroke={palette.ink} strokeWidth="1.7" opacity=".9"><path d="M30 58h12l6-13 9 29 8-36 9 40 7-20h10" strokeLinecap="round" strokeLinejoin="round"/><circle cx="60" cy="58" r="34" opacity=".24"/><circle cx="60" cy="58" r="43" opacity=".15"/></g>}
        {slug === "oracle" && <g fill="none" stroke={palette.ink} strokeWidth="1.4" opacity=".9"><path d="m39 70 17-29 16 14 14-22M39 70l30 4 17-21M56 41l16 14"/><circle cx="39" cy="70" r="3" fill={palette.ink}/><circle cx="56" cy="41" r="3" fill={palette.ink}/><circle cx="72" cy="55" r="3" fill={palette.ink}/><circle cx="86" cy="33" r="3" fill={palette.ink}/><circle cx="86" cy="54" r="3" fill={palette.ink}/><circle cx="69" cy="74" r="3" fill={palette.ink}/></g>}
        {slug === "nyx" && <g fill="none" stroke={palette.ink} strokeWidth="1.5" opacity=".9"><path d="M72 30a27 27 0 1 0 19 45A30 30 0 0 1 72 30Z"/><path d="M39 80h43M45 87h31"/><path d="m51 51 3 3 5-8 6 12 4-7 4 3" strokeLinecap="round" strokeLinejoin="round"/><circle cx="89" cy="31" r="2" fill={palette.ink}/></g>}
        <circle cx="99" cy="99" r="3" fill={palette.ink} opacity=".7" />
      </svg>
    </div>
  );
}
