// Design tokens. Matches the portfolio site (amdfikriasq.vercel.app):
// cream / ink surfaces, one vermillion accent, DM Serif Display headings.

// Cool, low-glare palette: violet + lime accents, soft pink for decoration,
// on warm-neutral surfaces.
export const COLOR = { violet: "#5b3ff0", lime: "#d4f26e", pink: "#f490b4", ink: "#141414", cream: "#f5f2eb" };

// Neutral cards follow the viewer's GitHub theme (rendered twice: -light / -dark).
//   accent: small text, dots, lines    fill / onFill: solid accent shapes and the text on them
//   deco: large decorative shapes
export const THEMES = {
  light: {
    bg: "#f7f5f0", card: "#efece5", sand: "#e6e2d9", border: "#dedad1",
    faint: "#b9b6ae", muted: "#6c6a64", text: "#3d3b37", ink: COLOR.ink,
    accent: COLOR.violet, fill: COLOR.violet, onFill: COLOR.cream, deco: COLOR.lime,
  },
  dark: {
    bg: "#121212", card: "#1b1b1b", sand: "#262626", border: "#2a2a2a",
    faint: "#4a4a4a", muted: "#8e8b85", text: "#cfccc5", ink: "#f4f1ea",
    accent: COLOR.lime, fill: COLOR.lime, onFill: COLOR.ink, deco: COLOR.violet,
  },
};

// Loud cards look the same in both themes.
export const LOUD = {
  night: { bg: COLOR.ink, border: "#262626", ink: "#f4f1ea", text: "#cbc8c1", muted: "#8e8b85", tile: "#1f1f1f", accent: COLOR.lime },
  violet: { bg: COLOR.violet, ink: "#f7f5ff", text: "#e2dbff", muted: "#c3b7ff", tile: "rgba(255,255,255,0.12)", accent: COLOR.lime },
  lime: { bg: COLOR.lime, ink: COLOR.ink, text: "#2d3511", muted: "#56622b", tile: "rgba(20,20,20,0.08)", accent: COLOR.violet, barMuted: "rgba(20,20,20,0.16)" },
};

// Layout: README rows are 900 units wide. Every SVG carries 8 units of
// transparent padding, so neighbouring cards meet with a 16-unit gap.
export const ROW = 900;
export const PAD = 8;
export const WIDTH = { full: ROW - PAD * 2, half: ROW / 2 - PAD * 2, third: ROW / 3 - PAD * 2, quarter: ROW / 4 - PAD * 2 };
export const SLOT = { full: "100%", half: "50%", third: "33.33%", quarter: "25%" };
export const RADIUS = 26;
export const INSET = 26; // inner padding of a card
