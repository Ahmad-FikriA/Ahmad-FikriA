// Design tokens. Matches the portfolio site (amdfikriasq.vercel.app):
// cream / ink surfaces, one vermillion accent, DM Serif Display headings.

export const ACCENT = "#ff4d1c";

// Neutral cards follow the viewer's GitHub theme (rendered twice: -light / -dark).
export const THEMES = {
  light: {
    bg: "#faf8f3", card: "#f2ede3", sand: "#e5e1d6", border: "#d5d2c8",
    faint: "#bbb9b0", muted: "#6f6c66", text: "#3a3834", ink: "#1a1a1a", accent: ACCENT,
  },
  dark: {
    bg: "#100e0c", card: "#191613", sand: "#2a251f", border: "#2e2a24",
    faint: "#4a453e", muted: "#8f8a82", text: "#cfc9bf", ink: "#f0ece4", accent: ACCENT,
  },
};

// Loud cards look the same in both themes.
export const LOUD = {
  night: { bg: "#141210", border: "#2a2620", ink: "#f0ece4", text: "#cfc9bf", muted: "#8f8a82", tile: "#1e1b17", accent: ACCENT },
  vermillion: { bg: ACCENT, border: "#e8441a", ink: "#1a1a1a", text: "#2a0d04", muted: "#5c1a07", tile: "rgba(26,26,26,0.1)", accent: "#faf8f3" },
  cream: { bg: "#f2ede3", border: "#d5d2c8", ink: "#1a1a1a", text: "#3a3834", muted: "#6f6c66", tile: "#e5e1d6", accent: ACCENT },
};

// Layout: README rows are 900 units wide. Every SVG carries 8 units of
// transparent padding, so neighbouring cards meet with a 16-unit gap.
export const ROW = 900;
export const PAD = 8;
export const WIDTH = { full: ROW - PAD * 2, half: ROW / 2 - PAD * 2, third: ROW / 3 - PAD * 2, quarter: ROW / 4 - PAD * 2 };
export const SLOT = { full: "100%", half: "50%", third: "33.33%", quarter: "25%" };
export const RADIUS = 26;
export const INSET = 26; // inner padding of a card
