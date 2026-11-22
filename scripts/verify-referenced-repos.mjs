import { appendFileSync } from "node:fs";

const repositories = [
  { name: "R3ALITY CHECK", slug: "AsaruEl-Bey-hash/Reality-Check-Fact-Verification-" },
  { name: "REBEL RELAY", slug: "AsaruEl-Bey-hash/REBEL-RELAY" },
  { name: "World Monitor", slug: "koala73/worldmonitor" },
];

const headers = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "Counter-Culture-News-Repository-Check",
};
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function githubJson(path) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status} for ${path}`);
  return response.json();
}

const results = await Promise.all(repositories.map(async (repository) => {
  const metadata = await githubJson(`/repos/${repository.slug}`);
  if (metadata.archived || metadata.disabled) {
    throw new Error(`${repository.name} is archived or disabled (${metadata.html_url})`);
  }
  const [latestCommit] = await githubJson(`/repos/${repository.slug}/commits?per_page=1`);
  if (!latestCommit?.sha) throw new Error(`No latest commit found for ${repository.name}`);
  return {
    name: repository.name,
    slug: metadata.full_name,
    branch: metadata.default_branch,
    pushedAt: metadata.pushed_at,
    license: metadata.license?.spdx_id ?? "Not declared",
    latestCommit: latestCommit.sha.slice(0, 7),
    url: metadata.html_url,
  };
}));

const lines = [
  "| Referenced project | Default branch | Latest push (UTC) | License | Latest commit | Status |",
  "| --- | --- | --- | --- | --- | --- |",
  ...results.map((result) => `| [${result.slug}](${result.url}) | ${result.branch} | ${result.pushedAt} | ${result.license} | ${result.latestCommit} | Reachable |`),
];
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Referenced repository check\n\n${lines.join("\n")}\n\nThis check reads GitHub metadata and latest commit IDs. It does not clone or execute upstream code.\n`);
}
