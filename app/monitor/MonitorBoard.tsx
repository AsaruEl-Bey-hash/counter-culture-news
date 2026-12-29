"use client";

import { useState } from "react";
import type { Feed, Layer } from "./feeds";
import styles from "./monitor.module.css";

const layerNames: Record<Layer, string> = {
  quake: "Earthquakes",
  natural: "Natural events",
};

export default function MonitorBoard({ feeds }: { feeds: Feed[] }) {
  const [hidden, setHidden] = useState<Layer[]>([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const signals = feeds
    .flatMap((feed) => feed.signals)
    .filter(
      (signal) =>
        !hidden.includes(signal.layer) &&
        `${signal.title} ${signal.detail}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  const selected = signals.find((signal) => signal.id === selectedId);

  function toggle(layer: Layer) {
    setHidden((current) =>
      current.includes(layer)
        ? current.filter((item) => item !== layer)
        : [...current, layer],
    );
  }

  return (
    <>
      <div className={styles.toolbar}>
        {feeds.map((feed) => (
          <button
            key={feed.layer}
            type="button"
            className={styles.toggle}
            data-layer={feed.layer}
            aria-pressed={!hidden.includes(feed.layer)}
            onClick={() => toggle(feed.layer)}
          >
            {layerNames[feed.layer]}{" "}
            {feed.ok ? feed.signals.length : "(unavailable)"}
          </button>
        ))}
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search place or event"
          aria-label="Search signals"
        />
      </div>

      <svg
        className={styles.map}
        viewBox="-180 -90 360 180"
        role="group"
        aria-label="World position grid of current signals"
      >
        {[-120, -60, 0, 60, 120].map((x) => (
          <line key={x} x1={x} x2={x} y1={-90} y2={90} />
        ))}
        {[-60, -30, 0, 30, 60].map((y) => (
          <line key={y} x1={-180} x2={180} y1={y} y2={y} />
        ))}
        {signals.map((signal) => (
          <circle
            key={signal.id}
            cx={signal.lon}
            cy={-signal.lat}
            r={signal.id === selectedId ? 4 : 1.8}
            data-layer={signal.layer}
            onClick={() => setSelectedId(signal.id)}
          >
            <title>{signal.title}</title>
          </circle>
        ))}
      </svg>

      <p className={styles.selected} aria-live="polite">
        {selected ? (
          <>
            {selected.title} · {selected.detail} ·{" "}
            <a href={selected.url} target="_blank" rel="noreferrer">
              Source
            </a>
          </>
        ) : (
          "Select a dot or a list item for details."
        )}
      </p>

      <ul className={styles.list}>
        {signals.map((signal) => (
          <li key={signal.id} data-layer={signal.layer}>
            <button
              type="button"
              aria-pressed={signal.id === selectedId}
              onClick={() => setSelectedId(signal.id)}
            >
              <strong>{signal.title}</strong>
              <span>
                {signal.detail} · {signal.time.slice(0, 16).replace("T", " ")}{" "}
                UTC
              </span>
            </button>
          </li>
        ))}
      </ul>
      {signals.length === 0 && <p>No signals to show.</p>}
    </>
  );
}
