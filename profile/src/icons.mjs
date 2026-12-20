// Tech logos from tech-stack-icons (MIT, https://tech-stack-icons.com), inlined
// into the card. Each icon's internal ids are prefixed so several icons can
// share one SVG without clashing.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ICONS = require("tech-stack-icons/icons.json");

let counter = 0;

// Returns the icon as a nested <svg> placed at (x, y), size × size.
// `recolor` swaps colours, e.g. { "#00546b": "#5fb0c8" }.
export function icon(id, variant, x, y, size, recolor = {}) {
  const entry = ICONS[id];
  if (!entry) throw new Error(`Unknown tech-stack-icons id: ${id}`);
  let src = entry.svg[variant] ?? entry.svg.light;
  // Some icons have no real dark variant; recolor maps "#old" -> "#new".
  for (const [from, to] of Object.entries(recolor)) src = src.replaceAll(from, to);
  const prefix = `i${++counter}`;
  const scoped = src
    .replace(/\bid="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`)
    .replace(/(xlink:)?href="#([^"]+)"/g, (_, xl = "", ref) => `${xl}href="#${prefix}-${ref}"`);
  const viewBox = scoped.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 100";
  const inner = scoped.replace(/^\s*<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${viewBox}">${inner}</svg>`;
}

export const hasIcon = (id) => Boolean(ICONS[id]);
