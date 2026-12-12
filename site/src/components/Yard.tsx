// The yard: four bays and 32 blocks (lib/yard.ts holds the numbers). React renders the bays, labels and figures.
// The blocks are plain elements this component creates once and moves between bays itself, because a block has
// to stay the same element as it changes bay: that is what lets it travel from its old place (FLIP) and not
// pop in at the new one. Movement is transform only, and is skipped under prefers-reduced-motion.
import { useLayoutEffect, useRef } from "react";
import { BAYS, BLOCKS, DROP, STAGES, bayOfBlock, gbText, mapLabel } from "../lib/yard";

export type YardMove = "none" | "drop" | "move";

const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
// A slight overshoot: the blocks are objects being set down.
const SET_DOWN = "cubic-bezier(0.22, 1.16, 0.36, 1)";

export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Yard({
  stage,
  move,
  run = 0,
  className = "",
}: {
  stage: number;
  move: YardMove;
  // Bump to play the same stage again (the hero's replay).
  run?: number;
  className?: string;
}) {
  const plots = useRef<(HTMLDivElement | null)[]>([]);
  const blocks = useRef<HTMLSpanElement[]>([]);

  useLayoutEffect(() => {
    if (blocks.current.length === 0) {
      for (let i = 0; i < BLOCKS; i++) {
        const b = document.createElement("span");
        b.className = "yard-blk";
        blocks.current.push(b);
      }
    }
    const els = blocks.current;
    // A background tab keeps timers running but freezes animations. Drop any still pending, so a block can never
    // be left invisible behind its own entrance.
    els.forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
    const first = els.map((b) => (b.isConnected ? b.getBoundingClientRect() : null));
    els.forEach((b, i) => plots.current[bayOfBlock(stage, i)]?.appendChild(b));
    if (move === "none" || prefersReducedMotion()) return;

    els.forEach((b, i) => {
      const last = b.getBoundingClientRect();
      if (move === "drop") {
        b.animate(
          [{ transform: `translateY(-${last.height * 9}px)`, opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: DROP.duration, delay: i * DROP.stagger, easing: EASE_OUT, fill: "backwards" },
        );
        return;
      }
      const from = first[i];
      if (!from || (Math.abs(from.left - last.left) < 1 && Math.abs(from.top - last.top) < 1)) return;
      b.animate(
        [{ transform: `translate(${from.left - last.left}px, ${from.top - last.top}px)` }, { transform: "none" }],
        { duration: 460, delay: Math.min(i * 6, 140), easing: SET_DOWN, fill: "backwards" },
      );
    });
  }, [stage, move, run]);

  return (
    <div className={`yard ${className}`} role="img" aria-label={mapLabel(stage)} data-stage={stage}>
      {BAYS.map((bay, i) => (
        <div key={bay.key}>
          <div
            className="yard-plot"
            data-bay={bay.key}
            ref={(el) => {
              plots.current[i] = el;
            }}
          />
          <span className="yard-name">{bay.label}</span>
          <span className="yard-val">{gbText(STAGES[stage].gb[i])}</span>
        </div>
      ))}
    </div>
  );
}
