// Run with `npm run test:build` after `npm run build`. Checks what dist/ ships: minified HTML, hashed and
// minified JS/CSS with every reference resolving, and no source maps. No test library, like the other tests.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";

const dist = new URL("../dist/", import.meta.url).pathname;
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = existsSync(dist) ? walk(dist) : [];
const rel = (f) => relative(dist, f);
const isText = (f) => /\.(html|js|mjs|css|json|txt|svg|webmanifest)$/.test(f) || rel(f) === "_headers";
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const read = (f) => readFileSync(f, "utf8");

// A hashed asset name ends in a Vite content hash: name-XXXXXXXX.ext or XXXXXXXX.ext.
const HASHED = /(^|[-.])[A-Za-z0-9_-]{8,}\.[a-z0-9]+$/;
// Minified code has few, long lines; readable code has many short ones. (Indentation alone is no sign:
// minified JS keeps the whitespace inside template literals.)
const looksMinified = (src) => src.split("\n").filter((l) => l.trim()).length <= Math.max(5, src.length / 2000);

test("dist/ exists and has at least one HTML page", () => {
  assert.ok(files.length, "run `npm run build` first");
  assert.ok(htmlFiles.length);
});

test("every HTML page is minified: no comments, no indentation or blank lines between tags", () => {
  for (const f of htmlFiles) {
    const html = read(f);
    assert.ok(!html.includes("<!--"), `${rel(f)} has an HTML comment`);
    assert.ok(!/>\s*\n\s*</.test(html), `${rel(f)} has whitespace-only lines between tags`);
    assert.ok(!/\n[ \t]+/.test(html), `${rel(f)} has indented lines`);
  }
});

test("pages carry no inline scripts or styles that a CSP hash would have to cover", () => {
  // The CSP (index.html meta, public/_headers) allows scripts from 'self' only and has no hashes, so an
  // inline <script> body would be blocked; an inline <style> is allowed by 'unsafe-inline'.
  for (const f of htmlFiles) {
    for (const m of read(f).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      assert.ok(/\bsrc=/.test(m[1]) && !m[2].trim(), `${rel(f)} has an inline <script>`);
    }
  }
});

test("every same-origin script and stylesheet a page loads exists, is content-hashed and minified", () => {
  for (const f of htmlFiles) {
    const html = read(f);
    const refs = [
      ...[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1]),
      ...[...html.matchAll(/<link\b[^>]*\brel="(?:stylesheet|modulepreload)"[^>]*\bhref="([^"]+)"/gi)].map((m) => m[1]),
      ...[...html.matchAll(/<link\b[^>]*\bhref="([^"]+)"[^>]*\brel="(?:stylesheet|modulepreload)"/gi)].map((m) => m[1]),
    ].filter((u) => !/^(https?:)?\/\//.test(u));
    assert.ok(refs.length, `${rel(f)} loads no same-origin JS/CSS`);
    for (const u of new Set(refs)) {
      const p = join(dist, u.replace(/^\//, ""));
      assert.ok(existsSync(p), `${rel(f)} references missing ${u}`);
      assert.match(u, HASHED, `${u} is not content-hashed`);
      assert.ok(looksMinified(read(p)), `${u} does not look minified`);
    }
  }
});

test("every JS and CSS file in dist is hashed and minified, and every url() in CSS resolves", () => {
  for (const f of files.filter((f) => /\.(js|mjs|css)$/.test(f))) {
    assert.match(rel(f), HASHED, `${rel(f)} is not content-hashed`);
    assert.ok(looksMinified(read(f)), `${rel(f)} does not look minified`);
    if (f.endsWith(".css")) {
      for (const m of read(f).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
        if (/^(data:|https?:|#)/.test(m[1])) continue;
        const p = m[1].startsWith("/") ? join(dist, m[1]) : join(f, "..", m[1]);
        assert.ok(existsSync(p.split(/[?#]/)[0]), `${rel(f)} references missing ${m[1]}`);
      }
    }
  }
});

test("no source maps: no .map files and no sourceMappingURL anywhere", () => {
  assert.deepEqual(files.filter((f) => f.endsWith(".map")).map(rel), []);
  for (const f of files.filter(isText)) assert.ok(!/sourceMappingURL/.test(read(f)), `${rel(f)} has a sourceMappingURL`);
});
