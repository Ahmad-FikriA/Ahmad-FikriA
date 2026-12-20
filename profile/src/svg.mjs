// Small SVG helpers shared by every card.
import { fontCss } from "./fonts.mjs";
import { PAD, RADIUS } from "./theme.mjs";

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const fmt = (n) => Number(n).toLocaleString("en-US");

// Rough advance width per character, as a fraction of font size. Good enough
// for wrapping and placing things after a run of text.
const WIDTH_FACTOR = { serif: 0.47, "serif-i": 0.45, sans4: 0.56, sans6: 0.58, sans7: 0.6, sans8: 0.62, mono: 0.6, mono5: 0.6 };
export const textWidth = (str, size, f = "sans4", ls = 0) => String(str).length * (size * WIDTH_FACTOR[f] + ls);

export function text(x, y, str, { f = "sans4", size = 14, fill, anchor, ls, cls = "", opacity, delay } = {}) {
  const attrs = [
    `class="f-${f}${cls ? ` ${cls}` : ""}"`,
    `x="${x}"`,
    `y="${y}"`,
    `font-size="${size}"`,
    fill && `fill="${fill}"`,
    anchor && `text-anchor="${anchor}"`,
    ls && `letter-spacing="${ls}"`,
    opacity != null && `opacity="${opacity}"`,
    delay != null && `style="animation-delay:${delay}s"`,
  ].filter(Boolean);
  return `<text ${attrs.join(" ")}>${esc(str)}</text>`;
}

// Mono uppercase label, the small "eyebrow" used across cards.
export const label = (x, y, str, fill, opts = {}) =>
  text(x, y, String(str).toUpperCase(), { f: "mono5", size: 11, ls: 1.5, fill, ...opts });

// Splits text into lines that fit `maxWidth`, at most `maxLines` (last one gets an ellipsis).
export function wrap(str, maxWidth, size, f = "sans4", maxLines = 3) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (textWidth(next, size, f) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[\s,.;:]*\S*$/, "") + "…";
    return kept;
  }
  return lines;
}

export const lines = (x, y, arr, lineHeight, opts) => arr.map((l, i) => text(x, y + i * lineHeight, l, opts)).join("");

export const rect = (x, y, w, h, fill, { r = 0, stroke, cls = "", delay, opacity } = {}) =>
  `<rect${cls ? ` class="${cls}"` : ""} x="${x}" y="${y}" width="${w}" height="${h}"${r ? ` rx="${r}"` : ""} fill="${fill}"${stroke ? ` stroke="${stroke}"` : ""}${opacity != null ? ` opacity="${opacity}"` : ""}${delay != null ? ` style="animation-delay:${delay}s"` : ""}/>`;

// Rounded pill with a label inside; returns { svg, width }.
export function pill(x, y, str, { fill, color, f = "sans6", size = 12, h = 28, padX = 13, stroke } = {}) {
  const w = Math.round(textWidth(str, size, f) + padX * 2);
  return {
    width: w,
    svg: rect(x, y, w, h, fill, { r: h / 2, stroke }) + text(x + padX, y + h / 2 + size * 0.36, str, { f, size, fill: color }),
  };
}

// Lays pills out left to right, wrapping to new rows. Returns { svg, height }.
export function pills(x, y, items, maxWidth, opts = {}, gap = 8) {
  const h = opts.h ?? 28;
  let cx = x;
  let cy = y;
  const out = [];
  for (const item of items) {
    const w = Math.round(textWidth(item, opts.size ?? 12, opts.f ?? "sans6") + (opts.padX ?? 13) * 2);
    if (cx + w > x + maxWidth && cx > x) {
      cx = x;
      cy += h + gap;
    }
    out.push(pill(cx, cy, item, opts).svg);
    cx += w + gap;
  }
  return { svg: out.join(""), height: cy - y + h };
}

const MOTION = `
.fade{animation:fade .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.grow{transform-box:fill-box;transform-origin:bottom;animation:grow .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.sweep{transform-box:fill-box;transform-origin:left;animation:sweep 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes sweep{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .6s cubic-bezier(.3,1.4,.5,1) both}
@keyframes pop{from{transform:scale(0)}to{transform:scale(1)}}
.dot{animation:dot 2.4s ease-in-out infinite}
@keyframes dot{0%,100%{opacity:1}50%{opacity:.35}}
.ring{animation:ring 1.4s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.fade,.grow,.sweep,.pop,.dot,.ring{animation:none!important}}`;

// Wraps a card body in a full SVG document with padding, background and fonts.
export async function card({ w, h, bg, stroke, body, title, desc = "" }) {
  const css = await fontCss(body);
  const W = w + PAD * 2;
  const H = h + PAD * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>
<style>${css}${MOTION}</style>
<defs><clipPath id="c"><rect x="${PAD}" y="${PAD}" width="${w}" height="${h}" rx="${RADIUS}"/></clipPath></defs>
<g clip-path="url(#c)">
<rect x="${PAD}" y="${PAD}" width="${w}" height="${h}" fill="${bg}"/>
<g transform="translate(${PAD} ${PAD})">${body}</g>
</g>
${stroke ? `<rect x="${PAD + 0.5}" y="${PAD + 0.5}" width="${w - 1}" height="${h - 1}" rx="${RADIUS - 0.5}" fill="none" stroke="${stroke}"/>` : ""}
</svg>
`;
}
