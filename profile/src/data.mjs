// Live data: GitHub stats and the portfolio's lib/profile.ts.
// Both are cached in data/*.json; if a source fails, the last snapshot is used.
import { readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";

const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const API = "https://api.github.com";
const headers = () => ({ Authorization: `bearer ${TOKEN}`, "User-Agent": "profile-cards", Accept: "application/vnd.github+json" });

async function request(url, init = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { ...headers(), ...init.headers } });
      if (res.status < 500 || attempt >= 3) return res;
    } catch (err) {
      if (attempt >= 3) throw err;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

async function gql(query, variables) {
  const res = await request(`${API}/graphql`, { method: "POST", body: JSON.stringify({ query, variables }), headers: { "Content-Type": "application/json" } });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const writeJson = (path, data) => writeFile(new URL(path, import.meta.url), JSON.stringify(data, null, 2) + "\n");

// ─── GitHub ──────────────────────────────────────────────────────────────

async function fetchGitHub(login, year) {
  const from = new Date(Date.UTC(year, 0, 1));
  const endOfYear = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const to = endOfYear < new Date() ? endOfYear : new Date();

  const { user } = await gql(
    `query($login: String!) {
      user(login: $login) {
        id
        followers { totalCount }
        pullRequests { totalCount }
        issues { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
          nodes {
            nameWithOwner isPrivate stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
          }
        }
        repositoriesContributedTo(first: 100, contributionTypes: [COMMIT], includeUserRepositories: false) { nodes { nameWithOwner } }
      }
    }`,
    { login },
  );

  // Commits: default-branch history of every repo the token can see, filtered by
  // account ID. The Actions token sees public repos; a personal token sees private
  // ones too (only totals are shown, never names).
  // Repos the token can't open come back as null entries; skip them.
  const repoNames = new Set([
    ...user.repositories.nodes.filter(Boolean).map((r) => r.nameWithOwner),
    ...user.repositoriesContributedTo.nodes.filter(Boolean).map((r) => r.nameWithOwner),
  ]);
  const perDay = {};
  const seen = new Set();
  for (const full of repoNames) {
    const [owner, name] = full.split("/");
    let cursor = null;
    do {
      const data = await gql(
        `query($owner: String!, $name: String!, $author: ID!, $since: GitTimestamp!, $until: GitTimestamp!, $cursor: String) {
          repository(owner: $owner, name: $name) {
            defaultBranchRef { target { ... on Commit {
              history(first: 100, after: $cursor, author: { id: $author }, since: $since, until: $until) {
                pageInfo { hasNextPage endCursor }
                nodes { oid authoredDate }
              }
            } } }
          }
        }`,
        { owner, name, author: user.id, since: from.toISOString(), until: to.toISOString(), cursor },
      );
      const history = data.repository?.defaultBranchRef?.target?.history;
      if (!history) break;
      for (const c of history.nodes) {
        if (seen.has(c.oid)) continue;
        seen.add(c.oid);
        const day = c.authoredDate.slice(0, 10);
        perDay[day] = (perDay[day] ?? 0) + 1;
      }
      cursor = history.pageInfo.hasNextPage ? history.pageInfo.endCursor : null;
    } while (cursor);
  }

  const publicRepos = user.repositories.nodes.filter((r) => r && !r.isPrivate);
  const langTotals = {};
  for (const r of publicRepos) {
    for (const e of r.languages.edges) langTotals[e.node.name] = (langTotals[e.node.name] ?? 0) + e.size;
  }

  return {
    year,
    asOf: to.toISOString().slice(0, 10),
    perDay,
    followers: user.followers.totalCount,
    pullRequests: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    publicRepos: publicRepos.length,
    stars: publicRepos.reduce((a, r) => a + r.stargazerCount, 0),
    langTotals,
  };
}

// Derived numbers for the cards.
export function summarize(gh) {
  const days = [];
  const start = new Date(Date.UTC(gh.year, 0, 1));
  const end = new Date(`${gh.asOf}T00:00:00Z`);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    days.push({ date, count: gh.perDay[date] ?? 0, weekday: d.getUTCDay() });
  }
  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  let longest = 0;
  let run = 0;
  for (const d of days) {
    months[Number(d.date.slice(5, 7)) - 1] += d.count;
    weekdays[d.weekday] += d.count;
    run = d.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) current++;
    else if (i === days.length - 1) continue; // today isn't over yet
    else break;
  }
  const langSum = Object.values(gh.langTotals).reduce((a, b) => a + b, 0) || 1;
  const sorted = Object.entries(gh.langTotals).sort((a, b) => b[1] - a[1]);
  const languages = sorted.slice(0, 5).map(([name, size]) => ({ name, share: size / langSum }));
  const other = sorted.slice(5).reduce((a, [, s]) => a + s, 0) / langSum;
  if (other > 0.005) languages.push({ name: "Other", share: other });

  return {
    ...gh,
    days,
    total: days.reduce((a, d) => a + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
    months,
    weekdays,
    bestMonth: months.indexOf(Math.max(...months)),
    bestDay: weekdays.indexOf(Math.max(...weekdays)),
    longest,
    current,
    languages,
  };
}

// ─── Portfolio (lib/profile.ts in the private portfolio-nextjs repo) ─────

async function fetchPortfolioProfile(repo, path) {
  const res = await request(`${API}/repos/${repo}/contents/${path}`, { headers: { Accept: "application/vnd.github.raw+json" } });
  if (!res.ok) throw new Error(`${repo}/${path}: HTTP ${res.status}`);
  const js = stripTypeScriptTypes(await res.text());
  const mod = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
  return {
    education: mod.education,
    workExperience: mod.workExperience,
    skillGroups: mod.skillGroups,
    certifications: mod.certifications,
  };
}

// ─── Entry ───────────────────────────────────────────────────────────────

export async function loadData({ offline }) {
  const profile = await readJson("../data/profile.json");
  const year = new Date().getUTCFullYear();

  let gh = await readJson("../data/stats.json").catch(() => null);
  let portfolio = await readJson("../data/portfolio.json").catch(() => null);

  if (!offline) {
    if (!TOKEN) throw new Error("Set GH_TOKEN (or run with --offline).");
    try {
      gh = await fetchGitHub(profile.login, year);
      await writeJson("../data/stats.json", gh);
    } catch (err) {
      if (!gh) throw err;
      console.warn(`GitHub fetch failed, using cached stats: ${err.message}`);
    }
    try {
      portfolio = await fetchPortfolioProfile(profile.portfolio.repo, profile.portfolio.path);
      await writeJson("../data/portfolio.json", portfolio);
    } catch (err) {
      if (!portfolio) throw err;
      console.warn(`Portfolio fetch failed, using cached snapshot: ${err.message}`);
    }
  }
  if (!gh || !portfolio) throw new Error("No cached data; run once with a token.");
  return { profile, stats: summarize(gh), portfolio };
}
