// Run with `npm test` (node --test). Node imports the .ts files directly, so these need no build and no test library.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BAYS, BLOCKS, BLOCK_GB, DROP_MS, FINAL, INTRO, INTRO_END, STAGES, TOTAL_GB, bayOfBlock, mapLabel, movedOutGb } from "./yard.ts";
import { formatBytes, versionLabel } from "./utils.ts";

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

test("there are four bays and a stage for the start plus each of the five steps", () => {
  assert.deepEqual(BAYS.map((b) => b.key), ["inuse", "mod", "standby", "free"]);
  assert.equal(STAGES.length, 6);
  assert.equal(FINAL, 5);
});

test("every stage holds all 32 blocks: a clean moves memory, it never makes or loses any", () => {
  assert.equal(BLOCKS * BLOCK_GB, TOTAL_GB);
  STAGES.forEach((s, i) => assert.equal(sum(s.blocks), BLOCKS, `stage ${i}`));
});

test("every stage's gigabyte figures add up to the 16 GB of the example PC", () => {
  STAGES.forEach((s, i) => assert.equal(sum(s.gb).toFixed(1), TOTAL_GB.toFixed(1), `stage ${i}`));
});

test("each bay's blocks agree with its figure to within one block", () => {
  STAGES.forEach((s, i) =>
    s.blocks.forEach((n, bay) =>
      assert.ok(Math.abs(n * BLOCK_GB - s.gb[bay]) < BLOCK_GB, `stage ${i} ${BAYS[bay].key}: ${n} blocks for ${s.gb[bay]} GB`),
    ),
  );
});

test("in use never rises and free never falls as the clean goes on", () => {
  for (let i = 1; i < STAGES.length; i++) {
    assert.ok(STAGES[i].gb[0] <= STAGES[i - 1].gb[0], `in use rose at stage ${i}`);
    assert.ok(STAGES[i].gb[3] >= STAGES[i - 1].gb[3], `free fell at stage ${i}`);
  }
});

test("bayOfBlock fills the bays in order with exactly the stage's counts", () => {
  STAGES.forEach((s, i) => {
    const counts = [0, 0, 0, 0];
    let last = 0;
    for (let b = 0; b < BLOCKS; b++) {
      const bay = bayOfBlock(i, b);
      assert.ok(bay >= last, `stage ${i}: block ${b} went back a bay`);
      last = bay;
      counts[bay]++;
    }
    assert.deepEqual(counts, [...s.blocks], `stage ${i}`);
  });
  assert.throws(() => bayOfBlock(0, BLOCKS), RangeError);
  assert.throws(() => bayOfBlock(STAGES.length, 0), RangeError);
});

test("the map's accessible name states every bay's figure", () => {
  assert.equal(mapLabel(0), "Memory map: In use 13.6 GB, Modified 1.0 GB, Standby 0.9 GB, Free 0.5 GB");
  assert.equal(mapLabel(FINAL), "Memory map: In use 10.9 GB, Modified 0.2 GB, Standby 3.5 GB, Free 1.4 GB");
});

test("the headline figure is the drop in memory in use, 2.7 GB", () => {
  assert.equal(movedOutGb.toFixed(1), "2.7");
});

test("the intro starts after the blocks have landed, runs forward, ends on the finished clean inside four seconds", () => {
  assert.ok(INTRO[0].at >= DROP_MS, "the first step would start while blocks are still dropping");
  for (let i = 1; i < INTRO.length; i++) {
    assert.ok(INTRO[i].at > INTRO[i - 1].at, "step times must rise");
    assert.ok(INTRO[i].stage > INTRO[i - 1].stage, "stages must rise");
  }
  assert.equal(INTRO[INTRO.length - 1].stage, FINAL);
  assert.ok(INTRO[INTRO.length - 1].at < INTRO_END);
  assert.ok(INTRO_END <= 4000);
  INTRO.forEach((s) => assert.ok(s.label.length > 0));
});

test("release facts are formatted the way the page prints them", () => {
  assert.equal(formatBytes(135559), "132 KB");
  assert.equal(formatBytes(3 * 1024 * 1024), "3.0 MB");
  assert.equal(versionLabel("v2026.11.11"), "2026.11.11");
  assert.equal(versionLabel("2026.11.11"), "2026.11.11");
});
