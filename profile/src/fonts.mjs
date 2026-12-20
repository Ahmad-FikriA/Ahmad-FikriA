// Embeds subsetted web fonts into each SVG. SVGs shown through <img> can't load
// external fonts, so each card carries only the glyphs it actually uses.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import subsetFont from "subset-font";

const require = createRequire(import.meta.url);
const file = (pkg, name) => require.resolve(`@fontsource/${pkg}/files/${name}`);

// class name -> font face
export const FACES = {
  serif: { family: "DM Serif Display", weight: 400, style: "normal", src: file("dm-serif-display", "dm-serif-display-latin-400-normal.woff2") },
  "serif-i": { family: "DM Serif Display", weight: 400, style: "italic", src: file("dm-serif-display", "dm-serif-display-latin-400-italic.woff2") },
  sans4: { family: "Plus Jakarta Sans", weight: 400, style: "normal", src: file("plus-jakarta-sans", "plus-jakarta-sans-latin-400-normal.woff2") },
  sans6: { family: "Plus Jakarta Sans", weight: 600, style: "normal", src: file("plus-jakarta-sans", "plus-jakarta-sans-latin-600-normal.woff2") },
  sans7: { family: "Plus Jakarta Sans", weight: 700, style: "normal", src: file("plus-jakarta-sans", "plus-jakarta-sans-latin-700-normal.woff2") },
  sans8: { family: "Plus Jakarta Sans", weight: 800, style: "normal", src: file("plus-jakarta-sans", "plus-jakarta-sans-latin-800-normal.woff2") },
  mono: { family: "Geist Mono", weight: 400, style: "normal", src: file("geist-mono", "geist-mono-latin-400-normal.woff2") },
  mono5: { family: "Geist Mono", weight: 500, style: "normal", src: file("geist-mono", "geist-mono-latin-500-normal.woff2") },
};

const STACK = {
  "DM Serif Display": "Georgia, 'Times New Roman', serif",
  "Plus Jakarta Sans": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
  "Geist Mono": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

const sources = new Map();
async function source(key) {
  if (!sources.has(key)) sources.set(key, await readFile(FACES[key].src));
  return sources.get(key);
}

const decode = (s) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// Returns a <style> block with @font-face rules + one class per face used in `body`.
export async function fontCss(body) {
  const used = Object.keys(FACES).filter((k) => body.includes(`class="f-${k}`) || body.includes(` f-${k}`));
  // Glyphs: text content per face would be ideal; the whole card's text is close enough.
  const chars = [...new Set(decode(body.replace(/<[^>]*>/g, "")) + "0123456789")].join("");
  const rules = [];
  for (const key of used) {
    const face = FACES[key];
    const subset = await subsetFont(await source(key), chars, { targetFormat: "woff2" });
    const fam = `${face.family} ${key}`;
    rules.push(
      `@font-face{font-family:'${fam}';font-weight:${face.weight};font-style:${face.style};src:url(data:font/woff2;base64,${subset.toString("base64")}) format('woff2')}`,
      `.f-${key}{font-family:'${fam}',${STACK[face.family]};font-weight:${face.weight};font-style:${face.style}}`,
    );
  }
  return rules.join("\n");
}
