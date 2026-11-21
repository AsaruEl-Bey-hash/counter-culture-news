"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export type VerifiedMapPin = {
  id: string;
  label: string;
  x: number;
  y: number;
  status: "CONFIRMED";
  humanReviewed: true;
  sourceUrl: string;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function WorldSignalMap({ sourceCount, pins = [] }: { sourceCount: number; pins?: VerifiedMapPin[] }) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const verifiedPins = pins.filter((pin) => pin.status === "CONFIRMED" && pin.humanReviewed && Number.isFinite(pin.x) && Number.isFinite(pin.y) && pin.x >= 0 && pin.x <= 900 && pin.y >= 0 && pin.y <= 390 && /^https:\/\//.test(pin.sourceUrl));

  function startDrag(event: React.PointerEvent<SVGSVGElement>) {
    if ((event.target as HTMLElement).closest("a")) return;
    drag.current = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: React.PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = 1 / zoom;
    setOffset({
      x: clamp(drag.current.offsetX - (event.clientX - drag.current.x) * 900 / bounds.width * scale, -500, 500),
      y: clamp(drag.current.offsetY - (event.clientY - drag.current.y) * 390 / bounds.height * scale, -250, 250),
    });
  }

  return (
    <section className="relative overflow-hidden border border-cyan-300/20 bg-[#07111a] p-4 sm:p-6" aria-labelledby="world-signal-title">
      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-cyan-300">WORLD MONITOR · REBEL RELAY</p><h2 id="world-signal-title" className="mt-1 text-xl font-black uppercase sm:text-2xl">The world, in the crosshairs.</h2></div>
          <span className="border border-white/15 bg-black/40 px-2 py-1 font-mono text-[9px] uppercase text-white/60">{sourceCount} live sources</span>
        </div>
        <p className="mt-2 max-w-xl text-xs leading-5 text-white/55">A global situation view for the signals we follow. Pins require a human-reviewed classification and a cited source.</p>
        <div className="relative mt-4 overflow-hidden border border-cyan-300/15 bg-[#050b12]" aria-label="Interactive world signal map">
          <svg viewBox="0 0 900 390" className="h-48 w-full touch-none cursor-grab sm:h-64" role="img" aria-label="World map. Drag to pan and use zoom controls.">
            <defs>
              <pattern id="world-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M 32 0 L 0 0 0 32" fill="none" stroke="#20cde8" strokeOpacity=".19" strokeWidth=".6" /></pattern>
              <linearGradient id="scan-line" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#26d9ef" stopOpacity="0"/><stop offset=".5" stopColor="#26d9ef" stopOpacity=".18"/><stop offset="1" stopColor="#26d9ef" stopOpacity="0"/></linearGradient>
            </defs>
            <rect width="900" height="390" fill="#07111a" />
            <g transform={`translate(${offset.x} ${offset.y}) translate(450 195) scale(${zoom}) translate(-450 -195)`} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
              <rect x="0" y="0" width="900" height="390" fill="url(#world-grid)" />
              <g fill="#0b4252" stroke="#27d7ee" strokeOpacity=".55" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
                <path d="m85 84 42-25 34 8 18 20 38 8 11 20-24 16-8 31-18 12-14 37-22 9-21-32-22-9-7-31-26-16 7-26z"/><path d="m228 210 31 12 16 32-5 40-18 42-21 23-16-40-13-31 8-35z"/><path d="m385 82 25-17 29 6 19-15 35 9 19-12 36 8 18 19 32 4 17 24-19 18-32-7-16 13-27-7-14 23-25 7-21-14-21 9-19-19-23 2-20-21-26-8z"/><path d="m442 177 37-12 33 15 9 28-17 29-4 37-22 33-26-17-16-45-19-31z"/><path d="m613 100 35-12 31 8 14 19-22 13-40-3-25-11z"/><path d="m716 202 29-18 31 8 18 22-14 22-32-2-20-12z"/>
              </g>
              {verifiedPins.map((pin) => (
                <a key={pin.id} href={pin.sourceUrl} target="_blank" rel="noreferrer" aria-label={`${pin.label} — cited source`}>
                  <circle cx={pin.x} cy={pin.y} r="13" fill="#ef252c" opacity=".18"><animate attributeName="r" values="7;20;7" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".48;0;.48" dur="2.4s" repeatCount="indefinite"/></circle>
                  <circle cx={pin.x} cy={pin.y} r="4.5" fill="#ff343a" stroke="#ffe4e5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  <title>{pin.label}</title>
                </a>
              ))}
            </g>
            <rect x="0" y="0" width="900" height="390" fill="url(#scan-line)" className="pointer-events-none"><animate attributeName="y" values="-390;390" dur="8s" repeatCount="indefinite" /></rect>
          </svg>
          <div className="absolute right-2 top-2 flex gap-1" aria-label="Map zoom controls">
            <button type="button" onClick={() => setZoom((value) => clamp(value * 1.25, 1, 3))} className="h-8 w-8 border border-cyan-300/30 bg-[#061019]/90 font-mono text-lg text-cyan-200 hover:bg-cyan-300/10" aria-label="Zoom in">+</button>
            <button type="button" onClick={() => setZoom((value) => clamp(value / 1.25, 1, 3))} className="h-8 w-8 border border-cyan-300/30 bg-[#061019]/90 font-mono text-lg text-cyan-200 hover:bg-cyan-300/10" aria-label="Zoom out">−</button>
            <button type="button" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }} className="border border-cyan-300/30 bg-[#061019]/90 px-2 font-mono text-[9px] uppercase text-cyan-200 hover:bg-cyan-300/10">Reset</button>
          </div>
          <span className="absolute bottom-2 left-2 font-mono text-[8px] uppercase tracking-widest text-cyan-100/60">Drag to pan · verified data only</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {verifiedPins.length ? <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase text-red-200"><span className="h-2 w-2 animate-pulse rounded-full bg-red-400" /> {verifiedPins.length} human-reviewed signal{verifiedPins.length === 1 ? "" : "s"}</span> : <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase text-amber-200"><span className="h-2 w-2 rounded-full border border-amber-300" /> No verified event coordinates yet</span>}
          <Link href="/news?category=WORLD" className="ml-auto border border-cyan-300/40 px-3 py-2 text-[10px] font-bold uppercase text-cyan-200 hover:bg-cyan-300/10">Explore world coverage ↗</Link>
        </div>
      </div>
    </section>
  );
}
