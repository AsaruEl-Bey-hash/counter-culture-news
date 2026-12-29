import type { Metadata } from "next";
import Link from "next/link";
import { loadFeeds } from "./feeds";
import MonitorBoard from "./MonitorBoard";
import styles from "./monitor.module.css";

export const metadata: Metadata = {
  title: "Signal Desk | Counter Culture News",
  description: "Recent earthquakes and natural events around the world.",
};

export default async function MonitorPage() {
  const feeds = await loadFeeds();

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <h1>Signal Desk</h1>
        <nav>
          <Link href="/">Newsroom</Link>
          <Link href="/briefing">Briefings</Link>
        </nav>
      </header>
      <main>
        <MonitorBoard feeds={feeds} />
        <p className={styles.credit}>
          Data: USGS Earthquake Hazards Program and NASA EONET.
        </p>
      </main>
    </div>
  );
}
