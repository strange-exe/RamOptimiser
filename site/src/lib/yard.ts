// The yard's numbers: a 16 GB example PC drawn as 32 blocks of half a gigabyte, in four bays. A clean only moves
// blocks between bays, so every stage holds all 32. Stage 0 is before the clean; stages 1 to 5 follow the five
// steps the page describes. No imports and only erasable types, so `npm test` can load this file as it is.

export const BAYS = [
  { key: "inuse", label: "In use" },
  { key: "mod", label: "Modified" },
  { key: "standby", label: "Standby" },
  { key: "free", label: "Free" },
] as const;

export const BLOCKS = 32;
export const BLOCK_GB = 0.5;
export const TOTAL_GB = 16;

type Four = readonly [number, number, number, number];
export type Stage = { blocks: Four; gb: Four };

export const STAGES: readonly Stage[] = [
  { blocks: [27, 2, 2, 1], gb: [13.6, 1.0, 0.9, 0.5] },
  { blocks: [25, 2, 3, 2], gb: [12.4, 1.2, 1.4, 1.0] },
  { blocks: [22, 3, 5, 2], gb: [11.2, 1.6, 2.2, 1.0] },
  { blocks: [22, 1, 7, 2], gb: [11.0, 0.3, 3.6, 1.1] },
  { blocks: [22, 1, 7, 2], gb: [10.9, 0.2, 3.6, 1.3] },
  { blocks: [22, 0, 7, 3], gb: [10.9, 0.2, 3.5, 1.4] },
];
export const FINAL = STAGES.length - 1;

// Which bay a block sits in at a stage. Blocks fill the bays in order, so a block only ever moves to a later bay
// or stays put between two stages that hold the same counts.
export function bayOfBlock(stage: number, block: number): number {
  const s = STAGES[stage];
  if (!s || block < 0 || block >= BLOCKS) throw new RangeError(`no block ${block} at stage ${stage}`);
  let end = 0;
  for (let bay = 0; bay < s.blocks.length; bay++) {
    end += s.blocks[bay];
    if (block < end) return bay;
  }
  throw new RangeError(`stage ${stage} holds fewer than ${BLOCKS} blocks`);
}

export const gbText = (gb: number) => `${gb.toFixed(1)} GB`;

export function mapLabel(stage: number): string {
  const s = STAGES[stage];
  return "Memory map: " + BAYS.map((b, i) => `${b.label} ${gbText(s.gb[i])}`).join(", ");
}

// The figure the hero lands on: how much left "in use" over the whole clean.
export const movedOutGb = STAGES[0].gb[0] - STAGES[FINAL].gb[0];

// The hero intro. Blocks drop in one after another, then four steps run by themselves and the result lands.
export const DROP = { duration: 480, stagger: 22 } as const;
export const DROP_MS = DROP.duration + (BLOCKS - 1) * DROP.stagger;
export const INTRO: readonly { at: number; stage: number; label: string }[] = [
  { at: 1700, stage: 1, label: "1. Merge identical pages" },
  { at: 2250, stage: 2, label: "2. Trim what programs hold" },
  { at: 2800, stage: 3, label: "3. Write the modified list" },
  { at: 3350, stage: 5, label: "4. Drop the lowest-priority cache" },
];
export const INTRO_END = 4000;
