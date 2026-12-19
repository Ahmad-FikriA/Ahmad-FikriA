// Builds the "GitHub Wrapped" card for the profile README.
// Writes assets/wrapped-light.svg and assets/wrapped-dark.svg.
//
// Usage: GITHUB_TOKEN=... node scripts/wrapped.mjs
// Env:
//   GITHUB_TOKEN   required. A personal token also counts private contributions.
//   WRAPPED_USER   GitHub login (default: Ahmad-FikriA)
//   WRAPPED_NAME   name on the card (default: Fikri)
//   WRAPPED_YEAR   year to summarize (default: current year)
import { mkdir, writeFile } from "node:fs/promises";

const TOKEN = process.env.GITHUB_TOKEN;
const LOGIN = process.env.WRAPPED_USER || "Ahmad-FikriA";
const NAME = process.env.WRAPPED_NAME || "Fikri";
const YEAR = Number(process.env.WRAPPED_YEAR || new Date().getUTCFullYear());
const SUBTITLE = "Full-Stack Developer · AI / ML · Indonesia";

if (!TOKEN) {
  console.error("GITHUB_TOKEN is not set.");
  process.exit(1);
}

const THEMES = {
  light: {
    bg: "#faf8f3", card: "#f2ede3", border: "#d5d2c8", faint: "#bbb9b0",
    muted: "#6f6c66", ink: "#1a1a1a", inverse: "#faf8f3", accent: "#ff4d1c",
  },
  dark: {
    bg: "#0e0c0a", card: "#1a1714", border: "#2a2620", faint: "#4a453e",
    muted: "#8a857e", ink: "#f0ece4", inverse: "#0e0c0a", accent: "#ff4d1c",
  },
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

async function gql(query, variables) {
  let res;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-wrapped" },
        body: JSON.stringify({ query, variables }),
      });
      if (res.status < 500) break;
    } catch (err) {
      if (attempt >= 3) throw err;
    }
    if (attempt >= 3) break;
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}

// Commit dates for YEAR, read from the default-branch history of every repo the
// user owns or has committed to, filtered by the user's account ID. Which repos
// count depends on the token: the Actions token sees public repos only, a
// personal token with repo scope also sees private ones (only totals are shown).
// (The commit search API isn't used: with the Actions token it ignores the
// author filter and is heavily rate-limited.)
async function fetchCommitDays(from, to) {
  const { user } = await gql(
    `query($login: String!) {
      user(login: $login) {
        id
        owned: repositories(first: 100, ownerAffiliations: OWNER, isFork: false) { nodes { nameWithOwner } }
        contributed: repositoriesContributedTo(first: 100, contributionTypes: [COMMIT], includeUserRepositories: false) { nodes { nameWithOwner } }
      }
    }`,
    { login: LOGIN },
  );
  const repoNames = new Set([
    ...user.owned.nodes.map((r) => r.nameWithOwner),
    ...user.contributed.nodes.map((r) => r.nameWithOwner),
  ]);

  const perDay = new Map();
  const seen = new Set();
  for (const nameWithOwner of repoNames) {
    const [owner, name] = nameWithOwner.split("/");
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
        const date = c.authoredDate.slice(0, 10);
        perDay.set(date, (perDay.get(date) ?? 0) + 1);
      }
      cursor = history.pageInfo.hasNextPage ? history.pageInfo.endCursor : null;
    } while (cursor);
  }
  return perDay;
}

async function fetchStats() {
  const from = new Date(Date.UTC(YEAR, 0, 1));
  const endOfYear = new Date(Date.UTC(YEAR, 11, 31, 23, 59, 59));
  const to = endOfYear < new Date() ? endOfYear : new Date();

  const { user } = await gql(
    `query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount weekday } }
          }
        }
      }
    }`,
    { login: LOGIN, from: from.toISOString(), to: to.toISOString() },
  );

  const repos = [];
  let cursor = null;
  do {
    const data = await gql(
      `query($login: String!, $cursor: String) {
        user(login: $login) {
          repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
            pageInfo { hasNextPage endCursor }
            nodes {
              stargazerCount
              languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
            }
          }
        }
      }`,
      { login: LOGIN, cursor },
    );
    const page = data.user.repositories;
    repos.push(...page.nodes);
    cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (cursor);

  const calendar = user.contributionsCollection.contributionCalendar;
  let source = "contributions";
  let total = calendar.totalContributions;
  let days = calendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date.startsWith(String(YEAR)))
    .sort((a, b) => a.date.localeCompare(b.date));

  // GitHub can report 0 on the contribution graph even when commits exist
  // (e.g. the graph is hidden for the account). Fall back to counting commits.
  if (total === 0) {
    const perDay = await fetchCommitDays(from, to);
    days = [];
    for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
      const date = d.toISOString().slice(0, 10);
      days.push({ date, contributionCount: perDay.get(date) ?? 0, weekday: d.getUTCDay() });
    }
    total = days.reduce((a, d) => a + d.contributionCount, 0);
    if (total > 0) source = "commits";
  }

  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  let longest = 0;
  let run = 0;
  for (const d of days) {
    months[Number(d.date.slice(5, 7)) - 1] += d.contributionCount;
    weekdays[d.weekday] += d.contributionCount;
    run = d.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  // Current streak: count back from today; an empty today doesn't break it yet.
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }

  const langTotals = new Map();
  for (const r of repos) {
    for (const e of r.languages.edges) langTotals.set(e.node.name, (langTotals.get(e.node.name) ?? 0) + e.size);
  }
  const langSum = [...langTotals.values()].reduce((a, b) => a + b, 0) || 1;
  const sortedLangs = [...langTotals.entries()].sort((a, b) => b[1] - a[1]);
  const languages = sortedLangs.slice(0, 5).map(([name, size]) => ({ name, share: size / langSum }));
  const otherShare = sortedLangs.slice(5).reduce((a, [, s]) => a + s, 0) / langSum;
  if (otherShare > 0.005) languages.push({ name: "Other", share: otherShare });

  const bestMonth = months.indexOf(Math.max(...months));
  const bestDay = weekdays.indexOf(Math.max(...weekdays));

  return {
    source,
    total,
    months,
    bestMonth,
    bestMonthCount: months[bestMonth],
    bestDay,
    bestDayCount: weekdays[bestDay],
    longest,
    current,
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    publicRepos: repos.length,
    languages,
  };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => n.toLocaleString("en-US");
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? "" : word === word.toUpperCase() ? "S" : "s"}`;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function render(s, t) {
  const W = 960;
  const H = 610;
  const label = (x, y, text, fill = t.muted) =>
    `<text x="${x}" y="${y}" font-family="${MONO}" font-size="11" letter-spacing="1.4" fill="${fill}">${esc(text.toUpperCase())}</text>`;

  // Progress segments, like story slides.
  const segW = (W - 80 - 4 * 8) / 5;
  const segments = Array.from({ length: 5 }, (_, i) => {
    const x = 40 + i * (segW + 8);
    return `<rect x="${x}" y="28" width="${segW}" height="3" rx="1.5" fill="${t.border}"/>
      <rect class="seg" style="animation-delay:${i * 1.2}s" x="${x}" y="28" width="${segW}" height="3" rx="1.5" fill="${t.ink}"/>`;
  }).join("");

  // Contributions card with monthly bars.
  const A = { x: 40, y: 262, w: 420, h: 236 };
  const maxMonth = Math.max(...s.months, 1);
  const barArea = { x: A.x + 24, y: A.y + 128, w: A.w - 48, h: 72 };
  const barW = (barArea.w - 11 * 8) / 12;
  const bars = s.months
    .map((v, i) => {
      const h = Math.max(3, (v / maxMonth) * barArea.h);
      const x = barArea.x + i * (barW + 8);
      const y = barArea.y + barArea.h - h;
      const fill = i === s.bestMonth ? t.accent : t.ink;
      return `<rect class="bar" style="animation-delay:${0.3 + i * 0.05}s" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}"/>
        <text x="${(x + barW / 2).toFixed(1)}" y="${barArea.y + barArea.h + 16}" text-anchor="middle" font-family="${MONO}" font-size="9" fill="${t.muted}">${MONTHS[i][0]}</text>`;
    })
    .join("");

  // Four small cards.
  const B = { x: 476, y: 262, w: 214, h: 110 };
  const C = { x: 706, y: 262, w: 214, h: 110 };
  const D = { x: 476, y: 388, w: 214, h: 110 };
  const E = { x: 706, y: 388, w: 214, h: 110 };
  const rect = (r, fill, stroke) =>
    `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="14" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ""}/>`;

  // Languages bar.
  const L = { x: 40, y: 530, w: W - 80, h: 12 };
  const langColors = [t.accent, t.ink, t.muted, t.faint, t.border, t.card];
  let lx = L.x;
  const langBar = s.languages
    .map((l, i) => {
      const w = l.share * L.w;
      const r = `<rect x="${lx.toFixed(1)}" y="${L.y}" width="${Math.max(w - 2, 1).toFixed(1)}" height="${L.h}" fill="${langColors[i]}"/>`;
      lx += w;
      return r;
    })
    .join("");
  let tx = L.x;
  const langLabels = s.languages
    .map((l, i) => {
      const text = `${l.name} ${Math.round(l.share * 100)}%`;
      const out = `<rect x="${tx}" y="${L.y + 24}" width="8" height="8" rx="2" fill="${langColors[i]}" stroke="${t.border}"/>
        <text x="${tx + 14}" y="${L.y + 32}" font-family="${SANS}" font-size="12" fill="${t.ink}">${esc(text)}</text>`;
      tx += 24 + text.length * 7;
      return out;
    })
    .join("");

  const updated = new Date().toISOString().slice(0, 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(`${NAME}'s ${YEAR} GitHub Wrapped`)}</title>
  <desc id="desc">${esc(`${fmt(s.total)} ${s.source} in ${YEAR}. Longest streak ${s.longest} days. Best month ${MONTHS[s.bestMonth]}. Best day ${DAYS[s.bestDay]}. ${s.stars} stars across ${s.publicRepos} public repos.`)}</desc>
  <style>
    .seg { transform-box: fill-box; transform-origin: left; transform: scaleX(0); animation: seg 6s linear infinite; }
    @keyframes seg { 0% { transform: scaleX(0); } 20% { transform: scaleX(1); } 100% { transform: scaleX(1); } }
    .bar { transform-box: fill-box; transform-origin: bottom; animation: grow .7s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    .fade { animation: fade .8s ease-out both; }
    @keyframes fade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .seg, .bar, .fade { animation: none; transform: none; } }
  </style>

  <rect width="${W}" height="${H}" rx="22" fill="${t.bg}" stroke="${t.border}"/>
  ${segments}

  <!-- Header -->
  <g class="fade">
    ${label(40, 72, `GitHub Wrapped · @${LOGIN}`, t.accent)}
    <text x="40" y="132" font-family="${SERIF}" font-size="58" fill="${t.ink}">${esc(NAME)}’s</text>
    <text x="40" y="192" font-family="${SERIF}" font-size="58" fill="${t.ink}"><tspan font-style="italic" fill="${t.accent}">${YEAR}</tspan> Wrapped</text>
    <text x="40" y="228" font-family="${SANS}" font-size="15" fill="${t.muted}">${esc(SUBTITLE)}</text>
  </g>

  <!-- Shapes -->
  <circle cx="820" cy="128" r="84" fill="${t.accent}"/>
  <rect x="660" y="150" width="78" height="78" rx="12" fill="${t.ink}" transform="rotate(-12 699 189)"/>
  <path d="M 872 230 L 920 230 L 920 182 A 48 48 0 0 0 872 230 Z" fill="${t.ink}"/>

  <!-- Contributions -->
  ${rect(A, t.card, t.border)}
  ${label(A.x + 24, A.y + 32, `${s.source === "commits" ? "Commits" : "Contributions"} in ${YEAR}`)}
  <text x="${A.x + 22}" y="${A.y + 100}" font-family="${SERIF}" font-size="64" fill="${t.ink}">${fmt(s.total)}</text>
  ${bars}

  <!-- Longest streak (accent card) -->
  ${rect(B, t.accent)}
  ${label(B.x + 18, B.y + 28, "Longest streak", "#1a1a1a")}
  <text x="${B.x + 18}" y="${B.y + 76}" font-family="${SERIF}" font-size="44" fill="#1a1a1a">${fmt(s.longest)}</text>
  <text x="${B.x + 18 + String(fmt(s.longest)).length * 24 + 8}" y="${B.y + 76}" font-family="${SANS}" font-size="14" fill="#1a1a1a">days in a row</text>
  <text x="${B.x + 18}" y="${B.y + 96}" font-family="${MONO}" font-size="10" letter-spacing="1" fill="#1a1a1a">CURRENT: ${esc(plural(s.current, "DAY"))}</text>

  <!-- Best month (inverted card) -->
  ${rect(C, t.ink)}
  ${label(C.x + 18, C.y + 28, "Best month", t.faint)}
  <text x="${C.x + 18}" y="${C.y + 76}" font-family="${SERIF}" font-size="40" fill="${t.inverse}">${MONTHS[s.bestMonth]}</text>
  <text x="${C.x + 18}" y="${C.y + 96}" font-family="${MONO}" font-size="10" letter-spacing="1" fill="${t.faint}">${esc(plural(s.bestMonthCount, s.source === "commits" ? "COMMIT" : "CONTRIBUTION"))}</text>

  <!-- Best day -->
  ${rect(D, t.card, t.border)}
  ${label(D.x + 18, D.y + 28, "Best day")}
  <text x="${D.x + 18}" y="${D.y + 76}" font-family="${SERIF}" font-size="40" fill="${t.ink}">${DAYS[s.bestDay]}</text>
  <text x="${D.x + 18}" y="${D.y + 96}" font-family="${MONO}" font-size="10" letter-spacing="1" fill="${t.muted}">${esc(`${fmt(s.bestDayCount)} ON ${DAYS[s.bestDay].toUpperCase()}S`)}</text>

  <!-- Stars -->
  ${rect(E, t.card, t.border)}
  ${label(E.x + 18, E.y + 28, "Stars")}
  <text x="${E.x + 18}" y="${E.y + 76}" font-family="${SERIF}" font-size="44" fill="${t.ink}">${fmt(s.stars)}</text>
  <path d="M ${E.x + 186} ${E.y + 18} l 4 9 l 9 4 l -9 4 l -4 9 l -4 -9 l -9 -4 l 9 -4 Z" fill="${t.accent}"/>
  <text x="${E.x + 18}" y="${E.y + 96}" font-family="${MONO}" font-size="10" letter-spacing="1" fill="${t.muted}">${esc(`ACROSS ${plural(s.publicRepos, "PUBLIC REPO")}`)}</text>

  <!-- Languages -->
  ${label(L.x, L.y - 10, "Top languages")}
  ${label(W - 40 - 150, L.y - 10, `Updated ${updated}`)}
  <clipPath id="lang"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="6"/></clipPath>
  <g clip-path="url(#lang)">${langBar}</g>
  ${langLabels}
</svg>
`;
}

const stats = await fetchStats();
await mkdir("assets", { recursive: true });
for (const [name, theme] of Object.entries(THEMES)) {
  await writeFile(`assets/wrapped-${name}.svg`, render(stats, theme));
}
console.log(JSON.stringify(stats));
