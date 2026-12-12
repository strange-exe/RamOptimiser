// Computes WCAG contrast for the token pairs the site actually uses, in light and in dark, from src/index.css
// (the single source). Exits 1 if any pair is under its limit.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
const tokens = (block) => Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));

const rootAt = css.indexOf(":root {");
const darkAt = css.indexOf("@media (prefers-color-scheme: dark)");
const themeAt = css.indexOf("@theme");
if (rootAt < 0 || darkAt < rootAt || themeAt < darkAt) {
  console.error("index.css no longer has :root, then the dark block, then @theme: update this script.");
  process.exit(2);
}
const light = tokens(css.slice(rootAt, darkAt));
const modes = { light, dark: { ...light, ...tokens(css.slice(darkAt, themeAt)) } };

const lum = (hex) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);

// [foreground, background, needed, what]
const pairs = [
  ["ink", "ground", 4.5, "body text, rules, focus ring"],
  ["muted", "ground", 4.5, "secondary text"],
  ["ground", "ink", 4.5, "main button label, tray tile"],
  ["on-accent", "accent", 4.5, "release band, bay labels, freed figure, hovered button"],
  ["accent", "ground", 1, "release band against the page (the band is labelled in text; no limit applies)"],
  ["ok", "ground", 4.5, "verdict text"],
  ["care", "ground", 4.5, "verdict text"],
  ["inuse", "ground", 3, "block fill"],
  ["mod", "ground", 3, "block fill"],
  ["standby", "ground", 3, "block fill"],
  ["inv-ink", "inv", 4.5, "text in inverted blocks, their focus ring"],
  ["inv-muted", "inv", 4.5, "secondary text in inverted blocks"],
  ["inv", "inv-ink", 4.5, "hovered copy button in inverted blocks"],
  ["on-inv-action", "inv-action", 4.5, "download button label"],
  ["inv-action", "inv", 3, "download button against the inverted block"],
];

let failed = 0;
for (const [mode, tok] of Object.entries(modes)) {
  console.log(`\n${mode}`);
  for (const [fg, bg, need, what] of pairs) {
    if (!tok[fg] || !tok[bg]) {
      console.log(`FAIL  token missing: ${fg} or ${bg}`);
      failed++;
      continue;
    }
    const [x, y] = [lum(tok[fg]), lum(tok[bg])];
    const r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    const ok = r >= need;
    if (!ok) failed++;
    console.log(`${ok ? "pass" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  ${fg} on ${bg} (needs ${need}, ${what})`);
  }
}
process.exit(failed ? 1 : 0);
