"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import styles from "./WorldMonitorDashboard.module.css";

type Signal = {
  category: string;
  title: string;
  detail: string;
  time: string;
  tone: "red" | "amber" | "green" | "blue";
};

type Panel = {
  title: string;
  eyebrow: string;
  signals: Signal[];
};

const initialTabs = ["Global", "Military", "Economy", "Technology"];
const layers = ["Conflicts", "Infrastructure", "Events"];

const panels: Panel[] = [
  {
    title: "Critical Intelligence Insights",
    eyebrow: "GLOBAL BRIEF · UI SAMPLE",
    signals: [
      {
        category: "EUROPE",
        title: "Regional security talks enter a new phase",
        detail: "Diplomatic activity is elevated across several capitals.",
        time: "4 min ago",
        tone: "amber",
      },
      {
        category: "INDO-PACIFIC",
        title: "Maritime monitoring activity remains elevated",
        detail: "Commercial and official traffic is being closely watched.",
        time: "12 min ago",
        tone: "red",
      },
      {
        category: "ENERGY",
        title: "Markets track renewed supply-chain uncertainty",
        detail: "Analysts are watching key shipping corridors.",
        time: "21 min ago",
        tone: "blue",
      },
    ],
  },
  {
    title: "Live News",
    eyebrow: "LATEST SIGNALS",
    signals: [
      {
        category: "WORLD",
        title: "Leaders meet for a round of regional consultations",
        detail: "International Desk",
        time: "2 min ago",
        tone: "blue",
      },
      {
        category: "ECONOMY",
        title: "Investors weigh new trade and inflation outlooks",
        detail: "Markets Desk",
        time: "9 min ago",
        tone: "amber",
      },
      {
        category: "TECH",
        title: "Critical infrastructure groups issue a joint update",
        detail: "Technology Desk",
        time: "18 min ago",
        tone: "green",
      },
    ],
  },
  {
    title: "Conflict & Military Activity",
    eyebrow: "SECURITY MONITOR",
    signals: [
      {
        category: "EASTERN EUROPE",
        title: "Regional activity",
        detail: "Monitoring posture · sample indicator",
        time: "Updated now",
        tone: "red",
      },
      {
        category: "MIDDLE EAST",
        title: "Ceasefire watch",
        detail: "Diplomatic track · sample indicator",
        time: "Updated 6m ago",
        tone: "amber",
      },
    ],
  },
  {
    title: "Market Overview",
    eyebrow: "GLOBAL MARKETS",
    signals: [
      {
        category: "S&P 500",
        title: "5,842.47",
        detail: "+0.42% · sample quote",
        time: "SAMPLE",
        tone: "green",
      },
      {
        category: "BRENT CRUDE",
        title: "$78.16",
        detail: "−0.18% · sample quote",
        time: "LIVE PREVIEW",
        tone: "amber",
      },
      {
        category: "GOLD",
        title: "$2,940.30",
        detail: "+0.27% · sample quote",
        time: "LIVE PREVIEW",
        tone: "green",
      },
    ],
  },
  {
    title: "Maritime Chokepoints",
    eyebrow: "SUPPLY-CHAIN WATCH",
    signals: [
      {
        category: "STRAIT OF HORMUZ",
        title: "Traffic flowing",
        detail: "Transit conditions · sample status",
        time: "Updated 8m ago",
        tone: "green",
      },
      {
        category: "SUEZ CANAL",
        title: "Normal operations",
        detail: "Transit conditions · sample status",
        time: "Updated 15m ago",
        tone: "green",
      },
      {
        category: "PANAMA CANAL",
        title: "Capacity watch",
        detail: "Transit conditions · sample status",
        time: "Updated 27m ago",
        tone: "amber",
      },
    ],
  },
  {
    title: "Cyber & Infrastructure",
    eyebrow: "DIGITAL RISK",
    signals: [
      {
        category: "NETWORK HEALTH",
        title: "No major outage indicators",
        detail: "Regional status · sample indicator",
        time: "Updated 3m ago",
        tone: "green",
      },
      {
        category: "THREAT ACTIVITY",
        title: "Elevated monitoring",
        detail: "Critical infrastructure · sample indicator",
        time: "Updated 11m ago",
        tone: "amber",
      },
    ],
  },
];

const mapPoints = [
  { x: 23, y: 34, layer: "Conflicts", tone: "red", label: "EUROPE" },
  { x: 30, y: 55, layer: "Events", tone: "amber", label: "WEST AFRICA" },
  { x: 53, y: 43, layer: "Infrastructure", tone: "blue", label: "GULF" },
  { x: 70, y: 53, layer: "Conflicts", tone: "red", label: "EAST ASIA" },
  { x: 82, y: 61, layer: "Infrastructure", tone: "green", label: "PACIFIC" },
  { x: 44, y: 69, layer: "Events", tone: "amber", label: "INDIAN OCEAN" },
];

function WorldMap({
  visibleLayers,
  isGlobe,
}: {
  visibleLayers: Set<string>;
  isGlobe: boolean;
}) {
  return (
    <div className={`${styles.mapCanvas} ${isGlobe ? styles.globeMode : ""}`}>
      <svg
        className={styles.worldMap}
        viewBox="0 0 1000 500"
        role="img"
        aria-label="Stylized world map with sample monitoring markers"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="map-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="currentColor" strokeOpacity=".11" strokeWidth="1" />
          </pattern>
          <radialGradient id="map-glow">
            <stop offset="0%" stopColor="#0f513d" stopOpacity=".35" />
            <stop offset="100%" stopColor="#020a08" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1000" height="500" fill="#020a08" />
        <rect width="1000" height="500" fill="url(#map-grid)" />
        <ellipse cx="510" cy="248" rx="450" ry="235" fill="url(#map-glow)" />
        <g className={styles.graticule}>
          <path d="M40 250h920M500 20v460M82 120h836M82 380h836" />
          <ellipse cx="500" cy="250" rx="420" ry="205" />
          <ellipse cx="500" cy="250" rx="280" ry="205" />
        </g>
        <g className={styles.land}>
          <path d="m97 129 30-31 46-15 37 15 39-6 35 25 30 2 24 27-13 23-32 10-12 25-29 4-14 26-26 3-20-25-28-10-16-26-27-12-12-28-25-7-10-20 13-10z" />
          <path d="m302 255 31 13 17 29-9 23 16 27-10 28-20 31-12 42-17-9-10-40-24-36-9-36 13-29-7-25 20-18 21 0z" />
          <path d="m452 116 23-22 43 5 22 24-11 17-31 3-22 18-25-8-15-18 16-19z" />
          <path d="m488 170 28-18 46 7 31 30 29 0 30-23 56 9 27 26 54 5 42 30-14 21-41 4-29 23-31-10-18 18-30-9-28 16-28-13-25 5-31-26-22-2-11-28-22-13-12-31z" />
          <path d="m498 235 31-11 34 16 8 28-15 30-9 44-28 35-18-13-7-38-21-30 5-34-11-18 14-9z" />
          <path d="m775 347 34-10 42 15 13 28-28 22-44-8-26-20 9-27z" />
          <path d="m889 273 18-6 10 15-14 16-17-8 3-17z" />
        </g>
        {mapPoints
          .filter((point) => visibleLayers.has(point.layer))
          .map((point) => (
            <g
              key={point.label}
              className={`${styles.marker} ${styles[point.tone]}`}
              transform={`translate(${point.x * 10} ${point.y * 5})`}
            >
              <circle className={styles.markerPulse} r="13" />
              <circle className={styles.markerRing} r="6" />
              <circle className={styles.markerCore} r="2.5" />
            </g>
          ))}
      </svg>
      <div className={styles.mapCoordinate}>40°42&apos;N 74°00&apos;W</div>
      <div className={styles.mapScale}>
        <span />
        <small>2,000 km</small>
      </div>
      <div className={styles.mapLegend}>
        <span><i className={styles.legendRed} /> Conflict</span>
        <span><i className={styles.legendAmber} /> Event</span>
        <span><i className={styles.legendBlue} /> Infrastructure</span>
      </div>
      <div className={styles.mapCredit}>MAP LAYOUT PREVIEW · SAMPLE MARKERS</div>
    </div>
  );
}

export default function WorldMonitorDashboard() {
  const [activeTab, setActiveTab] = useState("Global");
  const [tabs, setTabs] = useState(initialTabs);
  const [isGlobe, setIsGlobe] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [visibleLayers, setVisibleLayers] = useState(() => new Set(layers));

  const visiblePanels = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return panels;
    return panels.filter((panel) =>
      `${panel.title} ${panel.eyebrow} ${panel.signals
        .map((signal) => `${signal.category} ${signal.title} ${signal.detail}`)
        .join(" ")}`
        .toLowerCase()
        .includes(query),
    );
  }, [search]);

  function toggleLayer(layer: string) {
    setVisibleLayers((current) => {
      const next = new Set(current);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
  }

  function addWorkspace() {
    const nextTab = `Workspace ${tabs.length - initialTabs.length + 1}`;
    setTabs((current) => [...current, nextTab]);
    setActiveTab(nextTab);
  }

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Link className={styles.brand} href="/" aria-label="Counter Culture News home">
            <span className={styles.brandMark}>W</span>
            <span>World Monitor</span>
          </Link>
          <span className={styles.headerDivider} />
          <span className={styles.headerKicker}>COUNTER CULTURE NEWS</span>
        </div>
        <div className={styles.headerRight}>
          {isSearchOpen ? (
            <input
              autoFocus
              className={styles.searchInput}
              aria-label="Search dashboard panels"
              placeholder="Search panels..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearch("");
                  setIsSearchOpen(false);
                }
              }}
            />
          ) : (
            <button
              className={styles.headerButton}
              onClick={() => setIsSearchOpen(true)}
              type="button"
              aria-label="Search dashboard panels"
            >
              <span aria-hidden="true">⌕</span>
              <span className={styles.searchLabel}>Search</span>
            </button>
          )}
          <span className={styles.headerChip}>Global</span>
          <span className={`${styles.headerChip} ${styles.previewChip}`}>UI preview</span>
          <details className={styles.settings}>
            <summary className={styles.headerButton}>Settings</summary>
            <div className={styles.settingsPanel}>
              <strong>Dashboard settings</strong>
              <p>Display controls will be connected as this layout is customized.</p>
            </div>
          </details>
        </div>
      </header>

      <nav className={styles.workspaceBar} aria-label="Dashboard workspaces">
        <div className={styles.workspaceTabs} role="tablist" aria-label="Workspace">
          {tabs.map((tab) => (
            <button
              key={tab}
              id={`workspace-${tab.toLowerCase().replaceAll(" ", "-")}`}
              aria-selected={activeTab === tab}
              className={`${styles.workspaceTab} ${activeTab === tab ? styles.activeTab : ""}`}
              onClick={() => setActiveTab(tab)}
              role="tab"
              type="button"
            >
              {tab}
            </button>
          ))}
          <button className={styles.addTab} onClick={addWorkspace} type="button" aria-label="Add workspace">
            +
          </button>
        </div>
        <span className={styles.workspaceNote}>SAMPLE SIGNALS · NOT LIVE DATA</span>
      </nav>

      <section className={`${styles.mapSection} ${isMapExpanded ? styles.expandedMap : ""}`} aria-label="Global map">
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitle}>
            <span className={styles.statusDot} />
            <strong>GLOBAL SITUATION MAP</strong>
            <span className={styles.sectionSubtitle}>WORLDWIDE</span>
          </div>
          <div className={styles.mapActions}>
            <div className={styles.dimensionToggle} aria-label="Map display mode">
              <button
                className={!isGlobe ? styles.selectedDimension : ""}
                onClick={() => setIsGlobe(false)}
                type="button"
                aria-pressed={!isGlobe}
              >
                2D
              </button>
              <button
                className={isGlobe ? styles.selectedDimension : ""}
                onClick={() => setIsGlobe(true)}
                type="button"
                aria-pressed={isGlobe}
              >
                3D
              </button>
            </div>
            <button
              className={styles.mapButton}
              onClick={() => setIsMapExpanded((expanded) => !expanded)}
              type="button"
              aria-pressed={isMapExpanded}
              title={isMapExpanded ? "Show dashboard panels" : "Expand map"}
            >
              {isMapExpanded ? "Panels" : "Expand"}
            </button>
          </div>
        </div>
        <WorldMap visibleLayers={visibleLayers} isGlobe={isGlobe} />
        <div className={styles.layerBar} aria-label="Map layers">
          <span className={styles.layerLabel}>LAYERS</span>
          {layers.map((layer) => (
            <button
              key={layer}
              className={`${styles.layerToggle} ${visibleLayers.has(layer) ? styles.layerActive : ""}`}
              onClick={() => toggleLayer(layer)}
              type="button"
              aria-pressed={visibleLayers.has(layer)}
            >
              <span className={styles.layerCheck}>{visibleLayers.has(layer) ? "✓" : ""}</span>
              {layer}
            </button>
          ))}
        </div>
      </section>

      {!isMapExpanded && (
        <section className={styles.panelGrid} aria-label={`${activeTab} dashboard panels`}>
          {visiblePanels.length === 0 ? (
            <div className={styles.emptyState}>No panels match “{search}”.</div>
          ) : (
            visiblePanels.map((panel, index) => (
              <article
                className={`${styles.panel} ${index === 0 ? styles.leadPanel : ""}`}
                key={panel.title}
              >
                <header className={styles.panelHeader}>
                  <h2>{panel.title}</h2>
                  <button
                    className={styles.panelMenu}
                    type="button"
                    aria-label={`Panel options for ${panel.title}`}
                  >
                    ···
                  </button>
                </header>
                <div className={styles.panelBody}>
                  <p className={styles.panelEyebrow}>{panel.eyebrow}</p>
                  <div className={styles.signalList}>
                    {panel.signals.map((signal) => (
                      <div className={styles.signal} key={`${signal.category}-${signal.title}`}>
                        <div className={styles.signalHeading}>
                          <span className={`${styles.signalDot} ${styles[signal.tone]}`} />
                          <span className={styles.signalCategory}>{signal.category}</span>
                          <time>{signal.time}</time>
                        </div>
                        <strong>{signal.title}</strong>
                        <p>{signal.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      <nav className={styles.mobileNav} aria-label="Mobile dashboard navigation">
        <button type="button" className={styles.mobileNavActive}><span>◉</span>Today</button>
        <button type="button" onClick={() => setIsMapExpanded(false)}><span>◎</span>Map</button>
        <button type="button" onClick={() => setIsSearchOpen(true)}><span>⌕</span>Search</button>
        <button type="button"><span>△</span>Alerts</button>
      </nav>
    </main>
  );
}
