// Run with `npm run test:build` after `npm run build`. Serves dist/, opens it in a local Chrome, Edge or Chromium
// (set CHROME_PATH to pick one) over the DevTools protocol, and presses Tab through the hero at phone, tablet and
// desktop widths: keyboard focus must meet the hero's controls in the order they appear on screen, top to bottom
// and, on one line, left to right (WCAG 2.4.3). No test library and no browser package, like the other tests.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { preview } from "vite";

const WIDTHS = [390, 768, 1023, 1024, 1440];
const HERO = "#top";

function findBrowser() {
  const env = process.env;
  const pw = [env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), ".cache/ms-playwright"), "/opt/pw-browsers"]
    .filter((d) => d && existsSync(d))
    .flatMap((d) => readdirSync(d).filter((n) => /^chromium-\d+$/.test(n)).map((n) => join(d, n, "chrome-linux64/chrome")));
  const onPath = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"]
    .map((n) => spawnSync("which", [n], { encoding: "utf8" }).stdout?.trim())
    .filter(Boolean);
  const win = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA]
    .filter(Boolean)
    .flatMap((d) => [join(d, "Google/Chrome/Application/chrome.exe"), join(d, "Microsoft/Edge/Application/msedge.exe")]);
  const mac = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"];
  return [env.CHROME_PATH, ...onPath, ...pw, ...win, ...mac].find((p) => p && existsSync(p));
}

// The smallest DevTools-protocol client that does the job: one browser socket, one flattened page session.
async function launch(exe) {
  const profile = mkdtempSync(join(tmpdir(), "focus-order-"));
  const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--no-sandbox", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let err = "";
    const t = setTimeout(() => reject(new Error(`browser did not start:\n${err}`)), 20000);
    proc.stderr.on("data", (d) => {
      err += d;
      const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) clearTimeout(t), resolve(m[1]);
    });
    proc.on("exit", () => reject(new Error(`browser exited:\n${err}`)));
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
  };
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  return {
    send,
    close() {
      ws.close();
      proc.kill();
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch {}
    },
  };
}

let server, browser, url;
before(async () => {
  const exe = findBrowser();
  assert.ok(exe, "no Chrome, Edge or Chromium found: install one or set CHROME_PATH");
  server = await preview({ logLevel: "silent", preview: { host: "127.0.0.1", port: 0, strictPort: false } });
  url = server.resolvedUrls.local[0];
  browser = await launch(exe);
});
after(async () => {
  browser?.close();
  await server?.close();
});

// Tab from the top of the page until focus leaves the hero; returns what it met there and what the screen shows.
async function heroAt(width) {
  const { send } = browser;
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId);
  const js = async (expression) => (await s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  try {
    await s("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await s("Page.enable");
    await s("Page.navigate", { url });
    for (let i = 0; i < 100 && !(await js(`document.readyState === "complete" && !!document.querySelector("${HERO} button")`)); i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    await js("document.fonts.ready.then(() => true)");

    // Every control in the hero, in the order the screen shows it.
    const visual = await js(`[...document.querySelectorAll("${HERO} a[href], ${HERO} button")]
      .filter((e) => e.getClientRects().length)
      .map((e) => ({ name: e.textContent.trim(), r: e.getBoundingClientRect() }))
      .sort((a, b) => (Math.abs(a.r.top - b.r.top) > 8 ? a.r.top - b.r.top : a.r.left - b.r.left))
      .map((c) => c.name)`);

    const tabbed = [];
    for (let i = 0; i < 40; i++) {
      for (const type of ["keyDown", "keyUp"]) {
        await s("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      }
      const at = await js(`(() => { const e = document.activeElement;
        return e && e !== document.body ? { inHero: !!e.closest("${HERO}"), name: e.textContent.trim() } : null })()`);
      if (!at) break;
      if (at.inHero) tabbed.push(at.name);
      else if (tabbed.length) break;
    }
    return { visual, tabbed };
  } finally {
    await send("Target.closeTarget", { targetId });
  }
}

for (const width of WIDTHS) {
  test(`at ${width}px, Tab meets the hero's controls in the order they appear on screen`, async () => {
    const { visual, tabbed } = await heroAt(width);
    assert.ok(visual.length >= 3, `expected the hero's controls, found ${JSON.stringify(visual)}`);
    assert.deepEqual(tabbed, visual);
  });
}
