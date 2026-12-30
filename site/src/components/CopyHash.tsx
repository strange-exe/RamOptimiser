import { Check, Copy } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

// The full SHA-256, selectable, with a copy button that confirms in words (announced politely). It sits inside
// the inverted download block, so it uses the inverted tokens.
export function CopyHash({ hash, label = "Copy SHA-256" }: { hash: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  // One pending reset at a time: copying again restarts it, so a second "Copied" isn't cleared by the first's timer.
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);
  async function copy() {
    window.clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(hash);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setState("idle"), 2400);
  }
  return (
    <div>
      <div className="flex items-start gap-3">
        <code className="min-w-0 flex-1 border border-inv-muted p-3 font-mono text-sm break-all select-all">{hash}</code>
        <button
          type="button"
          onClick={copy}
          aria-label={label}
          data-copy-state={state}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-sm border-2 border-inv-ink hover:bg-inv-ink hover:text-inv active:scale-[0.97]"
        >
          {state === "copied" ? <Check weight="bold" className="size-5" /> : <Copy weight="bold" className="size-5" />}
        </button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-6 text-sm text-inv-muted">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy. Select the hash and copy it yourself." : ""}
      </p>
    </div>
  );
}
