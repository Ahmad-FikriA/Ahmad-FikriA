// Every card on the profile. Each tile:
//   { key, slot, href?, alt, themed, draw(theme) -> { w, h, bg, stroke?, body, title, desc? } }
// themed tiles render twice (light/dark); loud tiles once.
import { COLOR, INSET, LOUD, THEMES, WIDTH } from "./theme.mjs";
import { icon } from "./icons.mjs";
import { esc, fmt, label, lines, pill, pills, rect, text, textWidth, wrap } from "./svg.mjs";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const plural = (n, word) => `${fmt(n)} ${word}${n === 1 ? "" : "s"}`;
const I = INSET;

const arrowBadge = (cx, cy, fill, stroke) =>
  `<circle cx="${cx}" cy="${cy}" r="15" fill="${fill}"/>` +
  `<path d="M ${cx - 4.5} ${cy + 4.5} L ${cx + 4.5} ${cy - 4.5} M ${cx - 3} ${cy - 4.5} L ${cx + 4.5} ${cy - 4.5} L ${cx + 4.5} ${cy + 3}" stroke="${stroke}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

const sparkle = (cx, cy, r, fill, cls = "") =>
  `<path class="${cls}" d="M ${cx} ${cy - r} C ${cx + r * 0.12} ${cy - r * 0.12} ${cx + r * 0.12} ${cy - r * 0.12} ${cx + r} ${cy} C ${cx + r * 0.12} ${cy + r * 0.12} ${cx + r * 0.12} ${cy + r * 0.12} ${cx} ${cy + r} C ${cx - r * 0.12} ${cy + r * 0.12} ${cx - r * 0.12} ${cy + r * 0.12} ${cx - r} ${cy} C ${cx - r * 0.12} ${cy - r * 0.12} ${cx - r * 0.12} ${cy - r * 0.12} ${cx} ${cy - r} Z" fill="${fill}"/>`;

// ─── Hero ────────────────────────────────────────────────────────────────

function hero({ profile }) {
  const c = LOUD.night;
  const w = WIDTH.full;
  const tagLines = wrap(profile.tagline, 540, 15, "sans4", 2);
  const tagY = 272;
  const chipsY = tagY + (tagLines.length - 1) * 21 + 20;
  const h = chipsY + 28 + 34;

  const status = profile.status.toUpperCase();
  const statusW = Math.round(textWidth(status, 11, "mono5", 1.5) + 44);

  const chips = pills(I + 8, chipsY, profile.chips, 560, { fill: c.tile, color: c.ink, stroke: c.border, size: 12 });

  const body = [
    // decor
    `<circle class="pop" cx="${w - 128}" cy="128" r="104" fill="${c.accent}"/>`,
    `<g transform="rotate(-14 ${w - 244} 244)"><rect class="pop" style="animation-delay:.15s" x="${w - 292}" y="196" width="96" height="96" rx="20" fill="${COLOR.violet}"/></g>`,
    `<circle cx="${w}" cy="${h}" r="96" fill="${COLOR.pink}"/>`,
    sparkle(w - 128, 128, 26, c.bg, "pop"),
    // status pill
    rect(w - I - 8 - statusW, 30, statusW, 30, c.ink, { r: 15 }),
    `<circle class="dot" cx="${w - I - 8 - statusW + 17}" cy="45" r="4.5" fill="${COLOR.violet}"/>`,
    label(w - I - 8 - statusW + 30, 49, status, COLOR.ink),
    // text
    `<g class="fade">`,
    label(I + 8, 52, `github.com/${profile.login} · ${profile.location}`, c.accent),
    text(I + 4, 132, profile.name.first, { f: "serif", size: 76, fill: c.ink }),
    text(I + 4, 206, profile.name.last, { f: "serif-i", size: 76, fill: c.accent }),
    text(I + 8, 246, profile.role, { f: "sans7", size: 19, fill: c.ink }),
    lines(I + 8, tagY, tagLines, 21, { f: "sans4", size: 15, fill: c.text }),
    chips.svg,
    `</g>`,
  ].join("");

  return {
    key: "hero",
    slot: "full",
    href: profile.links.website,
    alt: `${profile.name.first} ${profile.name.last}, ${profile.role}`,
    themed: false,
    draw: () => ({ w, h, bg: c.bg, body, title: `${profile.name.first} ${profile.name.last}`, desc: `${profile.role}. ${profile.tagline}` }),
  };
}

// ─── Stats & activity (a pair, same height) ──────────────────────────────

const PAIR_H = 476;

function stats({ profile, stats: s }) {
  const c = LOUD.violet;
  const w = WIDTH.half;
  const h = PAIR_H;
  const area = { x: I, y: 196, w: w - I * 2, h: 74 };
  const max = Math.max(...s.months, 1);
  const bw = (area.w - 11 * 7) / 12;
  const bars = s.months
    .map((v, i) => {
      const bh = Math.max(3, (v / max) * area.h);
      const x = area.x + i * (bw + 7);
      return (
        rect(x.toFixed(1), (area.y + area.h - bh).toFixed(1), bw.toFixed(1), bh.toFixed(1), i === s.bestMonth ? c.accent : c.ink, { r: 3, cls: "grow", delay: 0.2 + i * 0.04 }) +
        text((x + bw / 2).toFixed(1), area.y + area.h + 17, MONTHS[i][0], { f: "mono", size: 10, fill: c.text, anchor: "middle" })
      );
    })
    .join("");

  const tiles = [
    ["Pull requests", s.pullRequests],
    ["Issues", s.issues],
    ["Public repos", s.publicRepos],
    ["Stars", s.stars],
    ["Followers", s.followers],
    ["Active days", s.activeDays],
  ];
  const tw = (w - I * 2 - 16) / 3;
  const tileSvg = tiles
    .map(([name, v], i) => {
      const x = I + (i % 3) * (tw + 8);
      const y = 318 + Math.floor(i / 3) * 72;
      return rect(x.toFixed(1), y, tw.toFixed(1), 64, c.tile, { r: 14 }) + label(x + 14, y + 22, name, c.text, { size: 9.5, ls: 1.2 }) + text(x + 13, y + 52, fmt(v), { f: "serif", size: 26, fill: c.ink });
    })
    .join("");

  const body = [
    `<circle cx="${w - 40}" cy="54" r="70" fill="none" stroke="${c.ink}" stroke-opacity=".12" stroke-width="1.5"/>`,
    `<circle cx="${w - 40}" cy="54" r="46" fill="none" stroke="${c.ink}" stroke-opacity=".12" stroke-width="1.5"/>`,
    sparkle(w - 64, 156, 15, c.accent, "pop"),
    `<g class="fade">`,
    label(I, 48, `GitHub · ${s.year}`, c.text),
    text(I - 3, 140, fmt(s.total), { f: "serif", size: 96, fill: c.ink }),
    text(I, 170, `commits this year, most in ${MONTHS[s.bestMonth]}`, { f: "sans7", size: 15, fill: c.ink }),
    `</g>`,
    bars,
    tileSvg,
  ].join("");

  return {
    key: "stats",
    slot: "half",
    href: profile.links.github,
    alt: `${fmt(s.total)} commits in ${s.year}`,
    themed: false,
    draw: () => ({ w, h, bg: c.bg, body, title: `${fmt(s.total)} commits in ${s.year}`, desc: `Most commits in ${MONTHS[s.bestMonth]}. ${s.pullRequests} pull requests, ${s.publicRepos} public repos, ${s.stars} stars.` }),
  };
}

function activity({ profile, stats: s }) {
  const c = LOUD.lime;
  const w = WIDTH.half;
  const h = PAIR_H;
  const pct = s.days.length ? s.activeDays / s.days.length : 0;

  // Ring: share of days with at least one commit.
  const rc = { x: w - I - 46, y: 96, r: 40 };
  const circ = 2 * Math.PI * rc.r;
  const ring = [
    `<circle cx="${rc.x}" cy="${rc.y}" r="${rc.r}" fill="none" stroke="${c.tile}" stroke-width="9"/>`,
    `<circle class="ring" cx="${rc.x}" cy="${rc.y}" r="${rc.r}" fill="none" stroke="${c.ink}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(circ * pct).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 ${rc.x} ${rc.y})"/>`,
    text(rc.x, rc.y + 8, `${Math.round(pct * 100)}%`, { f: "serif", size: 24, fill: c.ink, anchor: "middle" }),
    label(rc.x, rc.y + rc.r + 26, "Days active", c.muted, { anchor: "middle", size: 9.5 }),
  ].join("");

  // Heatmap: one column per week, Sunday on top.
  const cell = 5.8;
  const step = 7.2;
  const hy = 236;
  const max = Math.max(...s.days.map((d) => d.count), 1);
  const firstWeekday = s.days[0]?.weekday ?? 0;
  const heat = s.days
    .map((d, i) => {
      const col = Math.floor((i + firstWeekday) / 7);
      const x = I + col * step;
      const y = hy + d.weekday * step;
      if (!d.count) return rect(x.toFixed(1), y.toFixed(1), cell, cell, c.tile, { r: 1.5 });
      const level = Math.min(1, 0.3 + (d.count / max) * 0.9);
      return rect(x.toFixed(1), y.toFixed(1), cell, cell, c.ink, { r: 1.5, opacity: level.toFixed(2) });
    })
    .join("");

  // Weekday bars.
  const area = { x: I, y: 312, w: w - I * 2, h: 116 };
  const wmax = Math.max(...s.weekdays, 1);
  const bw = (area.w - 6 * 10) / 7;
  const bars = s.weekdays
    .map((v, i) => {
      const bh = Math.max(4, (v / wmax) * area.h);
      const x = area.x + i * (bw + 10);
      return (
        rect(x.toFixed(1), (area.y + area.h - bh).toFixed(1), bw.toFixed(1), bh.toFixed(1), i === s.bestDay ? c.ink : c.barMuted, { r: 6, cls: "grow", delay: 0.2 + i * 0.05 }) +
        text((x + bw / 2).toFixed(1), area.y + area.h + 18, DAYS[i].slice(0, 3), { f: "mono", size: 10, fill: c.muted, anchor: "middle" })
      );
    })
    .join("");

  const big = fmt(s.longest);
  const bigW = textWidth(big, 96, "serif");
  const best = pill(I, 176, `Best day: ${DAYS[s.bestDay]}`, { fill: c.ink, color: c.bg, f: "sans7", size: 15, h: 38, padX: 16 });

  const body = [
    `<path d="M ${w - 150} 30 q 8 -8 16 0 t 16 0 t 16 0 t 16 0 t 16 0 t 16 0" stroke="${c.ink}" stroke-opacity=".25" stroke-width="2" fill="none"/>`,
    `<g class="fade">`,
    label(I, 48, `Streak · ${s.year}`, c.muted),
    text(I - 3, 140, big, { f: "serif", size: 96, fill: c.ink }),
    text(I + bigW + 6, 104, "days", { f: "sans8", size: 24, fill: c.ink }),
    text(I + bigW + 6, 130, "in a row.", { f: "sans4", size: 16, fill: c.text }),
    best.svg,
    label(I + best.width + 14, 191, "Current streak", c.muted, { size: 9.5 }),
    text(I + best.width + 14, 208, plural(s.current, "day"), { f: "sans7", size: 13, fill: c.ink }),
    `</g>`,
    ring,
    heat,
    bars,
  ].join("");

  return {
    key: "activity",
    slot: "half",
    href: profile.links.github,
    alt: `${s.longest}-day longest commit streak in ${s.year}`,
    themed: false,
    draw: () => ({ w, h, bg: c.bg, body, title: `${s.longest}-day longest streak`, desc: `Active on ${s.activeDays} of ${s.days.length} days. Best day: ${DAYS[s.bestDay]}.` }),
  };
}

// ─── Languages ───────────────────────────────────────────────────────────

function languages({ profile, stats: s }) {
  const w = WIDTH.full;
  const h = 214;
  const top = s.languages[0] ?? { name: "—", share: 0 };
  return {
    key: "languages",
    slot: "full",
    href: `${profile.links.github}?tab=repositories`,
    alt: `Top language: ${top.name}`,
    themed: true,
    draw: (t) => {
      const colors = [COLOR.violet, COLOR.lime, COLOR.pink, t.ink, t.muted, t.faint];
      const bar = { x: I, y: 142, w: w - I * 2, h: 14 };
      let x = bar.x;
      const segs = s.languages
        .map((l, i) => {
          const sw = l.share * bar.w;
          const r = rect(x.toFixed(1), bar.y, Math.max(sw - 3, 1).toFixed(1), bar.h, colors[i], { cls: "sweep", delay: 0.2 + i * 0.08 });
          x += sw;
          return r;
        })
        .join("");
      let lx = I;
      const legend = s.languages
        .map((l, i) => {
          const str = `${l.name}`;
          const pctStr = `${Math.round(l.share * 100)}%`;
          const out =
            rect(lx, 177, 10, 10, colors[i], { r: 3, stroke: t.border }) +
            text(lx + 17, 187, str, { f: "sans6", size: 13, fill: t.ink }) +
            text(lx + 21 + textWidth(str, 13, "sans6"), 187, pctStr, { f: "mono", size: 11, fill: t.muted });
          lx += 36 + textWidth(str, 13, "sans6") + textWidth(pctStr, 11, "mono");
          return out;
        })
        .join("");
      const nameW = textWidth(top.name, 68, "serif");
      const dots = Array.from({ length: 18 }, (_, i) => `<circle cx="${w - 250 + (i % 6) * 14}" cy="${34 + Math.floor(i / 6) * 14}" r="2" fill="${t.faint}"/>`).join("");
      const body = [
        `<circle class="pop" cx="${w - 64}" cy="18" r="92" fill="${t.deco}"/>`,
        dots,
        `<g class="fade">`,
        label(I, 46, "Top languages · public repos, by code size", t.muted),
        text(I - 2, 114, top.name, { f: "serif", size: 68, fill: t.ink }),
        text(I + nameW + 14, 114, `${Math.round(top.share * 100)}%`, { f: "sans8", size: 30, fill: t.accent }),
        `</g>`,
        `<clipPath id="lb"><rect x="${bar.x}" y="${bar.y}" width="${bar.w}" height="${bar.h}" rx="7"/></clipPath>`,
        `<g clip-path="url(#lb)">${rect(bar.x, bar.y, bar.w, bar.h, t.card)}${segs}</g>`,
        legend,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: `Top language: ${top.name}`, desc: s.languages.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(", ") };
    },
  };
}

// ─── Now ─────────────────────────────────────────────────────────────────

function now({ profile }) {
  const w = WIDTH.full;
  const titleLines = wrap(profile.now.title, 600, 32, "serif", 2);
  return {
    key: "now",
    slot: "full",
    href: profile.links.website,
    alt: `Now: ${profile.now.title}`,
    themed: true,
    draw: (t) => {
      const ty = 98;
      const py = ty + (titleLines.length - 1) * 38 + 26;
      const tp = pills(I, py, profile.now.topics, 640, { fill: t.card, color: t.ink, stroke: t.border, size: 12.5, f: "sans6", h: 30, padX: 14 });
      const h = py + tp.height + 34;
      const body = [
        `<g transform="rotate(10 ${w - 102} ${h / 2 - 14})"><rect class="pop" x="${w - 150}" y="${h / 2 - 62}" width="96" height="96" rx="22" fill="${t.fill}"/></g>`,
        `<g transform="rotate(-8 ${w - 160} ${h / 2 + 26})"><rect class="pop" style="animation-delay:.12s" x="${w - 196}" y="${h / 2 - 10}" width="72" height="72" rx="18" fill="${t.ink}"/></g>`,
        `<circle class="pop" style="animation-delay:.24s" cx="${w - 74}" cy="${h / 2 + 52}" r="20" fill="${COLOR.pink}"/>`,
        `<circle class="dot" cx="${I + 5}" cy="44" r="5" fill="${t.accent}"/>`,
        `<g class="fade">`,
        label(I + 18, 48, "Now", t.accent),
        lines(I, ty, titleLines, 38, { f: "serif", size: 32, fill: t.ink }),
        tp.svg,
        `</g>`,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: "What I'm doing now", desc: `${profile.now.title}: ${profile.now.topics.join(", ")}.` };
    },
  };
}

// ─── Experience & education (a pair, same height) ────────────────────────

function experienceLayout(jobs) {
  const width = WIDTH.half - I * 2 - 28;
  return jobs.map((j) => {
    const desc = wrap(j.achievements[0], width, 12.5, "sans4", 2);
    return { ...j, desc, height: 76 + desc.length * 18 + 18 };
  });
}

function educationHeight(ed, certs) {
  const nameLines = wrap(ed.institution, WIDTH.half - I * 2, 28, "serif", 2);
  const courses = pills(0, 0, ed.courses, WIDTH.half - I * 2, { size: 11, f: "sans6", h: 24, padX: 10 }, 6);
  const certH = certs.reduce((a, cft) => a + wrap(cft.title, WIDTH.half - I * 2, 13, "sans6", 2).length * 18 + 30, 0);
  return { nameLines, coursesH: courses.height, total: 70 + nameLines.length * 32 + 74 + courses.height + 58 + certH + 10 };
}

function experience({ profile, portfolio }) {
  const w = WIDTH.half;
  const jobs = experienceLayout(portfolio.workExperience);
  const expH = 100 + jobs.reduce((a, j) => a + j.height, 0);
  const ed = portfolio.education[0];
  const edu = educationHeight(ed, portfolio.certifications);
  const h = Math.ceil(Math.max(expH, edu.total));

  const types = {};
  for (const j of portfolio.workExperience) types[j.employmentType] = (types[j.employmentType] ?? 0) + 1;
  const typeLine = Object.entries(types).map(([k, v]) => `${v} ${k.toLowerCase()}${v > 1 && !k.endsWith("ce") ? "s" : ""}`).join(" · ");

  const expTile = {
    key: "experience",
    slot: "half",
    href: profile.links.linkedin,
    alt: `Experience: ${portfolio.workExperience[0].role} at ${portfolio.workExperience[0].company}`,
    themed: true,
    draw: (t) => {
      let y = 102;
      const items = jobs
        .map((j, i) => {
          const top = y;
          y += j.height;
          const dot = i === 0
            ? `<circle cx="${I + 6}" cy="${top - 5}" r="6" fill="${t.accent}"/>`
            : `<circle cx="${I + 6}" cy="${top - 5}" r="5" fill="${t.bg}" stroke="${t.faint}" stroke-width="2"/>`;
          return (
            dot +
            text(I + 28, top, j.role, { f: "sans7", size: 16, fill: t.ink }) +
            text(I + 28, top + 21, j.company, { f: "sans4", size: 13, fill: t.text }) +
            label(I + 28, top + 41, `${j.employmentType} · ${j.period}`, t.accent, { size: 9.5, ls: 1.1 }) +
            lines(I + 28, top + 63, j.desc, 18, { f: "sans4", size: 12.5, fill: t.muted })
          );
        })
        .join("");
      const lineEnd = 102 + jobs.slice(0, -1).reduce((a, j) => a + j.height, 0) - 5;
      const body = [
        `<circle cx="${w}" cy="${h}" r="70" fill="${t.deco}"/>`,
        sparkle(w - 30, h - 30, 9, t.ink),
        label(I, 46, "Experience", t.muted),
        text(w - I, 58, String(portfolio.workExperience.length), { f: "serif", size: 44, fill: t.accent, anchor: "end" }),
        label(w - I - 34, 52, typeLine, t.muted, { anchor: "end", size: 9.5, ls: 1.1 }),
        `<line x1="${I + 6}" y1="97" x2="${I + 6}" y2="${lineEnd}" stroke="${t.border}" stroke-width="2"/>`,
        `<g class="fade">${items}</g>`,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: "Experience", desc: portfolio.workExperience.map((j) => `${j.role} at ${j.company} (${j.period})`).join("; ") };
    },
  };

  const eduTile = {
    key: "education",
    slot: "half",
    href: profile.links.linkedin,
    alt: `Education: ${ed.program}, ${ed.institution}`,
    themed: true,
    draw: (t) => {
      const nameY = 92;
      const afterName = nameY + (edu.nameLines.length - 1) * 32;
      const gpa = pill(I, afterName + 44, ed.detail, { fill: t.fill, color: t.onFill, f: "sans7", size: 12, h: 26 });
      const coursesY = afterName + 104;
      const courses = pills(I, coursesY, ed.courses, w - I * 2, { fill: t.card, color: t.text, stroke: t.border, size: 11, f: "sans6", h: 24, padX: 10 }, 6);
      let cy = coursesY + courses.height + 58;
      const certs = portfolio.certifications
        .map((cft) => {
          const tl = wrap(cft.title, w - I * 2, 13, "sans6", 2);
          const top = cy;
          cy += tl.length * 18 + 30;
          return (
            lines(I, top, tl, 18, { f: "sans6", size: 13, fill: t.ink }) +
            label(I, top + (tl.length - 1) * 18 + 18, `${cft.provider} · ${cft.year}`, t.muted, { size: 9.5, ls: 1.1 })
          );
        })
        .join("");
      const body = [
        label(I, 46, "Education", t.muted),
        label(w - I, 46, ed.period, t.accent, { anchor: "end", size: 9.5, ls: 1.1 }),
        `<g class="fade">`,
        `<rect x="${I}" y="${nameY - 26}" width="3" height="${afterName - nameY + 34}" rx="1.5" fill="${t.accent}"/>`,
        lines(I + 14, nameY, edu.nameLines, 32, { f: "serif", size: 28, fill: t.ink }),
        text(I, afterName + 30, ed.program, { f: "sans6", size: 14, fill: t.text }),
        gpa.svg,
        label(I, coursesY - 12, "Relevant coursework", t.muted, { size: 9.5, ls: 1.1 }),
        courses.svg,
        `<line x1="${I}" y1="${coursesY + courses.height + 20}" x2="${w - I}" y2="${coursesY + courses.height + 20}" stroke="${t.border}"/>`,
        label(I, coursesY + courses.height + 40, `Certifications · ${portfolio.certifications.length}`, t.muted),
        certs,
        `</g>`,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: "Education and certifications", desc: `${ed.program}, ${ed.institution}, ${ed.detail}. Certifications: ${portfolio.certifications.map((c) => c.title).join("; ")}.` };
    },
  };

  return [expTile, eduTile];
}

// ─── Projects ────────────────────────────────────────────────────────────

function sectionHeader(key, eyebrow, title, right, href) {
  const w = WIDTH.full;
  const h = 92;
  return {
    key,
    slot: "full",
    href,
    alt: title,
    themed: true,
    draw: (t) => ({
      w, h, bg: t.bg, stroke: t.border, title,
      body: [
        label(I, 40, eyebrow, t.accent),
        text(I - 1, 74, title, { f: "serif", size: 32, fill: t.ink }),
        label(w - I, 66, right, t.muted, { anchor: "end" }),
      ].join(""),
    }),
  };
}

function projects({ profile }) {
  const w = WIDTH.half;
  const h = 262;
  const bands = [
    () => ({ bg: COLOR.violet, fg: "#f7f5ff", badge: COLOR.lime, arrow: COLOR.ink }),
    (t) => ({ bg: t.ink, fg: t.bg, badge: t.bg, arrow: t.ink }),
    () => ({ bg: COLOR.lime, fg: COLOR.ink, badge: COLOR.ink, arrow: COLOR.lime }),
  ];
  // Each group gets its own header; a group's cards should come in pairs to fill the row.
  const groups = [
    { id: "ml", key: "h-projects-ml", eyebrow: "Featured work", title: "AI & machine learning" },
    { id: "software", key: "h-projects-software", eyebrow: "More featured work", title: "Web & mobile" },
  ];
  const tile = (p, idx) => ({
    key: `project-${p.key}`,
    slot: "half",
    href: p.href,
    alt: `${p.title}: ${p.description}`,
    themed: true,
    draw: (t) => {
      const band = bands[idx % 3](t);
      const desc = wrap(p.description, w - I * 2, 13, "sans4", 3);
      const live = /live|production/i.test(p.badge);
      const badge = p.badge.toUpperCase();
      const bw = Math.round(textWidth(badge, 10, "mono5", 1.2) + 24);
      const body = [
        rect(10, 10, w - 20, 92, band.bg, { r: 18 }),
        `<circle cx="${w - 64}" cy="102" r="48" fill="none" stroke="${band.fg}" stroke-opacity=".18" stroke-width="1.5"/>`,
        `<circle cx="${w - 64}" cy="102" r="28" fill="none" stroke="${band.fg}" stroke-opacity=".18" stroke-width="1.5"/>`,
        text(I + 2, 84, p.title[0], { f: "serif", size: 66, fill: band.fg }),
        p.metric ? text(I + 74, 62, p.metric.value, { f: "sans8", size: 30, fill: band.fg }) + text(I + 75, 83, p.metric.label, { f: "mono5", size: 11, fill: band.fg }) : "",
        arrowBadge(w - 40, 40, band.badge, band.arrow),
        `<g class="fade">`,
        text(I, 138, p.title, { f: "sans8", size: 20, fill: t.ink }),
        lines(I, 162, desc, 19, { f: "sans4", size: 13, fill: t.text }),
        label(I, h - 26, p.tags.join(" · "), t.muted, { size: 9.5, ls: 1 }),
        rect(w - I - bw, h - 44, bw, 24, live ? t.fill : "none", { r: 12, stroke: live ? undefined : t.border }),
        label(w - I - bw + 12, h - 28, badge, live ? t.onFill : t.muted, { size: 10, ls: 1.2 }),
        `</g>`,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: p.title, desc: p.description };
    },
  });
  return groups.flatMap((g) => {
    const items = profile.projects.filter((p) => p.group === g.id);
    const count = `${String(items.length).padStart(2, "0")} projects`;
    return [sectionHeader(g.key, g.eyebrow, g.title, count, profile.links.website), ...items.map((p) => tile(p, profile.projects.indexOf(p)))];
  });
}

// ─── Stack ───────────────────────────────────────────────────────────────

function stack({ profile }) {
  const w = WIDTH.full;
  const gap = 24;
  const colW = (w - I * 2 - gap * 2) / 3;
  const perRow = 3;
  const tileGap = 10;
  const tileW = (colW - tileGap * (perRow - 1)) / perRow;
  const tileH = 88;
  const names = profile.stack.flatMap((g) => g.items.map((it) => it.name));
  return {
    key: "stack",
    slot: "full",
    alt: `Tech stack: ${names.join(", ")}`,
    themed: true,
    draw: (t) => {
      const variant = t === THEMES.dark ? "dark" : "light";
      let maxRows = 0;
      let n = 0;
      const cols = profile.stack
        .map((g, ci) => {
          const x0 = I + ci * (colW + gap);
          maxRows = Math.max(maxRows, Math.ceil(g.items.length / perRow));
          const tiles = g.items
            .map((it, i) => {
              const x = x0 + (i % perRow) * (tileW + tileGap);
              const y = 96 + Math.floor(i / perRow) * (tileH + tileGap);
              const delay = (0.1 + n++ * 0.04).toFixed(2);
              return (
                `<g class="fade" style="animation-delay:${delay}s">` +
                rect(x.toFixed(1), y, tileW.toFixed(1), tileH, t.card, { r: 16, stroke: t.border }) +
                icon(it.icon, variant, (x + tileW / 2 - 17).toFixed(1), y + 15, 34, variant === "dark" ? it.darkRecolor : undefined) +
                text((x + tileW / 2).toFixed(1), y + 72, it.name, { f: "sans6", size: 11.5, fill: t.ink, anchor: "middle" }) +
                `</g>`
              );
            })
            .join("");
          return label(x0, 80, g.category, ci === 0 ? t.accent : t.muted) + tiles;
        })
        .join("");
      const h = 96 + maxRows * (tileH + tileGap) - tileGap + 30;
      const body = [
        label(I, 46, "Stack", t.muted),
        label(w - I, 46, "Icons: tech-stack-icons.com", t.faint, { anchor: "end", size: 9.5, ls: 1.1 }),
        `<line x1="${I}" y1="60" x2="${w - I}" y2="60" stroke="${t.border}"/>`,
        cols,
      ].join("");
      return { w, h, bg: t.bg, stroke: t.border, body, title: "Tech stack", desc: profile.stack.map((g) => `${g.category}: ${g.items.map((it) => it.name).join(", ")}`).join(". ") };
    },
  };
}

// ─── Connect & footer ────────────────────────────────────────────────────

function connect({ profile }) {
  const w = WIDTH.quarter;
  const h = 112;
  const L = profile.links;
  const items = [
    { key: "website", name: "Website", value: L.website.replace(/^https?:\/\//, ""), href: L.website, loud: true },
    { key: "linkedin", name: "LinkedIn", value: "in/amdfikriasq", href: L.linkedin },
    { key: "github", name: "GitHub", value: `@${profile.login}`, href: L.github },
    { key: "email", name: "Email", value: L.email, href: `mailto:${L.email}` },
  ];
  return items.map((it) => ({
    key: `social-${it.key}`,
    slot: "quarter",
    href: it.href,
    alt: it.name,
    themed: !it.loud,
    draw: (t) => {
      const bg = it.loud ? COLOR.violet : t.bg;
      const ink = it.loud ? "#f7f5ff" : t.ink;
      const size = textWidth(it.value, 14, "sans7") > w - 44 ? 12 : 14;
      const body = [
        label(22, 40, it.name, it.loud ? "#e2dbff" : t.muted),
        arrowBadge(w - 34, 34, it.loud ? COLOR.lime : t.card, it.loud ? COLOR.ink : t.ink),
        text(22, 84, it.value, { f: "sans7", size, fill: ink }),
      ].join("");
      return { w, h, bg, stroke: it.loud ? undefined : t.border, body, title: it.name, desc: it.value };
    },
  }));
}

function footer({ profile, stats: s }) {
  const c = LOUD.night;
  const w = WIDTH.full;
  const h = 170;
  const body = [
    `<circle class="pop" cx="${w - 90}" cy="${h + 10}" r="120" fill="${COLOR.violet}"/>`,
    `<g transform="rotate(12 ${w - 164} 62)"><rect class="pop" style="animation-delay:.15s" x="${w - 196}" y="30" width="64" height="64" rx="16" fill="${COLOR.lime}"/></g>`,
    `<g class="fade">`,
    label(I + 8, 50, "Get in touch", c.accent),
    `<text class="f-serif" x="${I + 6}" y="104" font-size="44" fill="${c.ink}">Let&#39;s build something <tspan class="f-serif-i" fill="${c.accent}">together.</tspan></text>`,
    label(I + 8, 140, `${profile.links.email} · cards refreshed daily · ${s.asOf}`, c.muted, { size: 10 }),
    `</g>`,
  ].join("");
  return {
    key: "footer",
    slot: "full",
    href: `mailto:${profile.links.email}`,
    alt: "Let's build something together",
    themed: false,
    draw: () => ({ w, h, bg: c.bg, body, title: "Let's build something together", desc: `Email ${profile.links.email}` }),
  };
}

// Order here is the order on the profile.
export function buildTiles(ctx) {
  return [
    hero(ctx),
    stats(ctx),
    activity(ctx),
    languages(ctx),
    now(ctx),
    ...experience(ctx),
    ...projects(ctx),
    stack(ctx),
    ...connect(ctx),
    footer(ctx),
  ];
}

export { esc };
