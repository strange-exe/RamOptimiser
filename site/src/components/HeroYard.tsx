// The launch moment. On load the blocks drop into the yard, one clean runs by itself and the result lands, in
// about four seconds. It never covers the headline or the download button, any input skips to the result, and it
// plays once (so it needs no pause control under WCAG 2.2.2) with a replay button. Under reduced motion the
// finished clean is shown at once.
import { useCallback, useEffect, useRef, useState } from "react";
import { FINAL, INTRO, INTRO_END, gbText, movedOutGb } from "../lib/yard";
import { Yard, prefersReducedMotion, type YardMove } from "./Yard";

type Phase = "ready" | "running" | "done";
const BEFORE = "Before a clean";
const SKIP_ON = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

export function HeroYard() {
  const [view, setView] = useState<{ stage: number; move: YardMove; run: number }>({ stage: 0, move: "none", run: 0 });
  const [phase, setPhase] = useState<Phase>("ready");
  const [step, setStep] = useState(BEFORE);
  const [pop, setPop] = useState(false);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const show = (stage: number, move: YardMove) => setView((v) => ({ stage, move, run: v.run + 1 }));

  const finish = useCallback((landed: boolean) => {
    clear();
    show(FINAL, "none");
    setPop(landed);
    setPhase("done");
  }, []);

  const play = useCallback(() => {
    clear();
    setPhase("running");
    setStep(BEFORE);
    show(0, "drop");
    INTRO.forEach((s) => {
      timers.current.push(
        window.setTimeout(() => {
          show(s.stage, "move");
          setStep(s.label);
        }, s.at),
      );
    });
    timers.current.push(window.setTimeout(() => finish(true), INTRO_END));
  }, [finish]);

  // Start once the fonts are in (the labels would shift under moving blocks) and the tab can be seen.
  useEffect(() => {
    if (prefersReducedMotion()) {
      finish(false);
      return;
    }
    let live = true;
    const onVisible = () => {
      if (document.hidden) return;
      document.removeEventListener("visibilitychange", onVisible);
      if (live) play();
    };
    document.fonts.ready.then(() => {
      if (!live) return;
      if (document.hidden) document.addEventListener("visibilitychange", onVisible);
      else play();
    });
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      clear();
    };
  }, [finish, play]);

  // Any input while it plays means the visitor is getting on with it: jump to the result.
  useEffect(() => {
    if (phase !== "running") return;
    const skip = () => finish(false);
    SKIP_ON.forEach((ev) => window.addEventListener(ev, skip, { passive: true }));
    return () => SKIP_ON.forEach((ev) => window.removeEventListener(ev, skip));
  }, [phase, finish]);

  return (
    <div data-intro={phase}>
      <Yard stage={view.stage} move={view.move} run={view.run} className="[--plot:150px] lg:[--plot:260px]" />
      {/* The status line keeps one height in every phase, so the result landing never moves the yard or the page. */}
      <p className="mt-3 flex min-h-[4.75rem] items-center font-semibold sm:min-h-[52px]">
        {phase === "done" ? (
          // The figure and its sentence sit side by side, so on a phone the sentence wraps beside the tag and
          // not under it. The space between them is for screen readers and copied text.
          <span className="inline-flex items-center gap-3">
            <span
              className={`shrink-0 bg-accent px-2.5 py-0.5 font-display text-[34px] leading-[1.1] font-extrabold text-on-accent ${pop ? "freed-pop" : ""}`}
            >
              {gbText(movedOutGb)}
            </span>{" "}
            <span>moved out of use. Nothing was created.</span>
          </span>
        ) : (
          <span>{step}</span>
        )}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={() => (prefersReducedMotion() ? finish(false) : play())}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-sm border-2 border-ink px-4 font-semibold hover:bg-ink hover:text-ground active:scale-[0.97]"
        >
          Replay the clean
        </button>
        <p className="max-w-[30ch] text-sm text-muted">An example on a 16 GB PC, not yours. One block is half a gigabyte.</p>
      </div>
    </div>
  );
}
