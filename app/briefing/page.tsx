import type { Metadata } from "next";
import Link from "next/link";
import styles from "./briefing.module.css";

export const metadata: Metadata = {
  title: "Country Briefing | Counter Culture News",
  description: "A one-page country briefing layout with sample content.",
};

const countries = [
  { code: "br", name: "Brazil", region: "South America" },
  { code: "ke", name: "Kenya", region: "East Africa" },
  { code: "jp", name: "Japan", region: "East Asia" },
  { code: "de", name: "Germany", region: "Central Europe" },
];

const topics = [
  { label: "Power", prompt: "Who holds it, and what changed this week." },
  { label: "Money", prompt: "Prices, jobs and currency in plain language." },
  { label: "Streets", prompt: "Protests, strikes and community organizing." },
  { label: "Culture", prompt: "Music, art and media worth your attention." },
];

const timeline = [
  { day: "Today", note: "Lead development goes here." },
  { day: "Yesterday", note: "Follow-up or official response goes here." },
  { day: "Earlier", note: "Background a new reader needs goes here." },
];

export default async function BriefingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { country } = await searchParams;
  const selected =
    countries.find((item) => item.code === country) ?? countries[0];

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <Link href="/" className={styles.brand}>
          Counter Culture
        </Link>
        <Link href="/world-monitor">Monitor</Link>
      </header>

      <main className={styles.main}>
        <nav aria-label="Choose a country" className={styles.picker}>
          {countries.map((item) => (
            <Link
              key={item.code}
              href={`/briefing?country=${item.code}`}
              aria-current={item.code === selected.code ? "page" : undefined}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <p className={styles.kicker}>
          {selected.region} · Sample layout, not live reporting
        </p>
        <h1>{selected.name}, briefly.</h1>
        <p className={styles.standfirst}>
          A two-sentence summary of where things stand in {selected.name} goes
          here. Write it for someone who has not followed the story.
        </p>

        <div className={styles.columns}>
          <section aria-labelledby="topics-heading">
            <h2 id="topics-heading">What to watch</h2>
            {topics.map((topic) => (
              <article key={topic.label} className={styles.topic}>
                <h3>{topic.label}</h3>
                <p>{topic.prompt}</p>
              </article>
            ))}
          </section>

          <aside aria-labelledby="timeline-heading">
            <h2 id="timeline-heading">How we got here</h2>
            <ol className={styles.timeline}>
              {timeline.map((entry) => (
                <li key={entry.day}>
                  <strong>{entry.day}</strong>
                  <span>{entry.note}</span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </main>
    </div>
  );
}
