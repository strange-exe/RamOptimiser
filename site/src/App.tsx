import { Check, ShieldCheck, Warning, X } from "@phosphor-icons/react";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { CopyHash } from "./components/CopyHash";
import { DownloadButton, PortableZipLink } from "./components/DownloadButton";
import { HeroYard } from "./components/HeroYard";
import { Yard, type YardMove } from "./components/Yard";
import { primary, release } from "./lib/release";
import { formatBytes, versionLabel } from "./lib/utils";

const wrap = "mx-auto max-w-[1200px] px-6";
const section = "border-t-2 border-ink py-[60px] md:py-24";
const h2 = "max-w-[14ch] text-[clamp(2.6rem,6vw,4.4rem)]";
const h3 = "font-display leading-none font-extrabold";
const kind = release.setup ? "installer" : "zip";

// Step n shows stage n of lib/yard.ts in the yard beside it.
const steps = [
  {
    title: "Merge identical pages",
    body: "Windows 10 and 11 can keep one copy of pages that hold the same bytes. This runs first so the passes after it start from less.",
    cost: "Costs a moment of CPU",
  },
  {
    title: "Trim what programs hold",
    body: "Every process gives back the pages it isn't touching. In use drops sharply; those pages move to the modified and standby lists.",
    cost: "Costs: programs page memory back in as they use it",
  },
  {
    title: "Write the modified list",
    body: "Changed pages are written to disk so they become plain cache. Writing them can refill the compression store, so the trim repeats.",
    cost: "Costs a burst of disk writes",
  },
  {
    title: "Repeat only while it pays",
    body: "Another pass runs only if the last one freed at least 256 MB or 2% of RAM, up to three passes. Then it stops.",
    cost: "Costs about five seconds more than one pass",
  },
  {
    title: "Drop the lowest-priority cache",
    body: "Only the cache Windows values least is released. The full standby purge is off by default, because that cache makes apps open fast.",
    cost: "Costs little",
  },
];

// The launch fact, stated once, as data.
function ReleaseBand() {
  const facts = [
    ["Out now", `Version ${versionLabel(release.tag)}`],
    ["Size", `${formatBytes(primary.size)} ${kind}`],
    ["Runs on", "Windows 10 and 11, 64-bit"],
  ];
  return (
    <div className="bg-accent text-sm font-semibold text-on-accent min-[481px]:text-[15px]">
      <dl className={`${wrap} flex flex-wrap gap-x-7 gap-y-1 py-[9px]`}>
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-2 last:max-[480px]:hidden">
            <dt className="font-normal">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Nav() {
  const link = "inline-flex min-h-11 items-center hover:underline";
  return (
    <div className={`${wrap} flex items-center justify-between gap-4 py-3.5`}>
      <a href="#top" className="font-display text-[26px] leading-none font-extrabold">
        RamOptimiser
      </a>
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex flex-wrap gap-x-[22px] gap-y-1">
          <li><a href="#how" className={link}>How it works</a></li>
          <li><a href="#when" className={link}>When it helps</a></li>
          <li><a href="#features" className={link}>Features</a></li>
        </ul>
      </nav>
      <a
        href="#download"
        className="inline-flex min-h-11 items-center rounded-sm bg-ink px-4 font-semibold text-ground hover:bg-accent hover:text-on-accent active:scale-[0.97]"
      >
        Download
      </a>
    </div>
  );
}

// Tailwind's lg breakpoint, where the hero splits into two columns.
const LG = "(min-width: 64rem)";
let focusedBeforeSwitch: Element | null = null;
const onLgChange = (cb: () => void) => {
  const mq = window.matchMedia(LG);
  const on = () => {
    focusedBeforeSwitch = document.activeElement;
    cb();
  };
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
};

// Whether the page is at least lg wide. Moving nodes across the breakpoint can drop focus, so it is put back.
function useWide() {
  const wide = useSyncExternalStore(onLgChange, () => window.matchMedia(LG).matches, () => false);
  useLayoutEffect(() => {
    const el = focusedBeforeSwitch;
    focusedBeforeSwitch = null;
    if (el instanceof HTMLElement && el.isConnected && el !== document.activeElement) el.focus({ preventScroll: true });
  }, [wide]);
  return wide;
}

// On phones the yard sits directly under the headline, so the intro plays in the first screen; from lg it is a
// column beside the text. Grid placement draws both layouts, and the source order follows the one on screen
// (yard before the text on phones, after it beside the text), so Tab and screen readers meet things in the order
// they are seen. The children are keyed, so crossing the breakpoint moves the yard rather than restarting it.
function Hero() {
  const wide = useWide();
  const yard = (
    <div key="yard" className="mt-6 lg:col-start-2 lg:row-span-full lg:mt-0">
      <HeroYard />
    </div>
  );
  return (
    <div id="top" className={`${wrap} grid grid-cols-[minmax(0,1fr)] pt-3 pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-rows-[1fr_auto_auto_auto_auto] lg:items-end lg:gap-x-12 lg:pt-10 lg:pb-[88px]`}>
      <h1 key="h1" className="max-w-[11ch] text-[clamp(3.4rem,8.6vw,6rem)] lg:col-start-1 lg:row-start-2">Free memory when Windows is short of it</h1>
      {!wide && yard}
      <p key="intro" className="mt-[30px] max-w-[40ch] text-[19px] font-semibold lg:col-start-1 lg:row-start-3 lg:mt-[22px]">
        A small memory cleaner for Windows. It trims what programs hold, flushes the cache it can, and tells you
        plainly what each clean costs and when it won't help.
      </p>
      <div key="actions" className="mt-[26px] flex flex-wrap items-center gap-x-[22px] gap-y-2.5 lg:col-start-1 lg:row-start-4">
        <DownloadButton />
        <a href="#how" className="inline-flex min-h-11 items-center underline hover:decoration-2">
          How a clean works
        </a>
      </div>
      <div key="meta" className="mt-3.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted lg:col-start-1 lg:row-start-5">
        <p>
          Windows 10 and 11, 64-bit. {formatBytes(primary.size)} {kind}. Built {release.built}.
        </p>
        <PortableZipLink className="text-sm text-ink" />
      </div>
      {wide && yard}
    </div>
  );
}

// One yard stays in view and moves to the step being read.
function How() {
  const list = useRef<HTMLOListElement>(null);
  const [view, setView] = useState<{ stage: number; move: YardMove }>({ stage: 1, move: "none" });

  useEffect(() => {
    const items = list.current?.querySelectorAll("li");
    if (!items) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) setView({ stage: Number((en.target as HTMLElement).dataset.stage), move: "move" });
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((li) => io.observe(li));
    return () => io.disconnect();
  }, []);

  return (
    <section id="how" aria-labelledby="how-title" className={section}>
      <div className={wrap}>
        <h2 id="how-title" className={h2}>What a clean does, step by step, and what each step costs</h2>
        <p className="mt-[18px] max-w-[56ch] text-[19px]">
          Windows doesn't waste RAM. Most "used" memory is live data or cache it hands back instantly. Cleaning moves
          memory between lists, so every step has a price.
        </p>
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2 lg:items-start lg:gap-14">
          {/* Beside the steps the yard holds at mid-screen, level with the step being read (the observer below
              switches steps at the same line). On phones it is a bar pinned above the steps. */}
          <div className="sticky top-0 z-10 bg-ground pt-2.5 pb-3 lg:top-[calc(50vh-160px)] lg:p-0">
            <Yard stage={view.stage} move={view.move} className="[--plot:120px] lg:[--plot:260px]" />
          </div>
          <ol ref={list}>
            {steps.map((s, i) => (
              <li key={s.title} data-stage={i + 1} className="pt-2 pb-9 lg:flex lg:min-h-[52vh] lg:flex-col lg:items-start lg:justify-center lg:py-5">
                <span aria-hidden="true" className={`${h3} block text-[44px] lg:text-[64px]`}>{i + 1}</span>
                <h3 className={`${h3} mt-1.5 text-[34px]`}>{s.title}</h3>
                <p className="mt-2.5 max-w-[44ch]">{s.body}</p>
                <p className="mt-3.5 inline-block border-2 border-ink px-[9px] py-[3px] text-[15px] font-semibold">{s.cost}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function When() {
  const helps = [
    "Memory load stays high and Windows is paging to disk",
    "One big app, a game or a VM, needs room right now",
    "A leaky driver or app has bloated the standby list",
  ];
  const doesnt = [
    "A healthy PC: the numbers look better and the next minutes run slightly slower",
    "Memory that's really in use: it comes back within a minute, and the app tells you so",
    "Speeding up a slow disk or CPU: cleaning can't",
  ];
  const title = `${h3} flex items-center gap-2.5 text-[34px]`;
  const item = "border-t-2 border-current py-3.5";
  return (
    <section id="when" aria-labelledby="when-title" className={section}>
      <div className={wrap}>
        <h2 id="when-title" className={h2}>When it helps, and when it won't</h2>
        <p className="mt-[18px] max-w-[56ch] text-[19px]">Most cleaners promise speed. This one tells you when to leave memory alone.</p>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] border-2 border-ink md:grid-cols-2">
          <div className="p-7">
            <h3 className={title}>
              <Check aria-hidden="true" weight="bold" className="size-[26px] shrink-0" />
              It helps
            </h3>
            <ul className="mt-[18px]">
              {helps.map((t) => (
                <li key={t} className={item}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="inverted bg-inv p-7 text-inv-ink">
            <h3 className={title}>
              <X aria-hidden="true" weight="bold" className="size-[26px] shrink-0" />
              It won't help
            </h3>
            <ul className="mt-[18px]">
              {doesnt.map((t) => (
                <li key={t} className={item}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function StartupRows() {
  const rows = [
    { name: "Microsoft Edge (auto-launch)", verdict: "Safe to turn off", icon: Check, color: "text-ok" },
    { name: "Xbox Gaming Services", verdict: "Turn off with care", icon: Warning, color: "text-care" },
    { name: "Windows Defender", verdict: "Keep on", icon: ShieldCheck, color: "" },
  ];
  return (
    <ul className="mt-[18px]">
      {rows.map((r) => (
        <li key={r.name} className="flex justify-between gap-3.5 border-t border-ink py-[11px] text-[15px]">
          <span>{r.name}</span>
          <span className={`flex items-center gap-1.5 text-right font-semibold ${r.color}`}>
            <r.icon aria-hidden="true" weight="bold" className="size-4 shrink-0" />
            {r.verdict}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Four ruled panels of unequal width: the two wide ones carry a real sample of what they describe.
function Features() {
  const panel = "min-w-0 border-ink p-7";
  const title = `${h3} text-3xl`;
  return (
    <section id="features" aria-labelledby="features-title" className={section}>
      <div className={wrap}>
        <h2 id="features-title" className={h2}>Everything else it does, quietly</h2>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] border-2 border-ink md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className={`${panel} md:border-r-2`}>
            <h3 className={title}>Startup apps and services, with a verdict</h3>
            <p className="mt-2.5 max-w-[52ch]">
              Every row says what it's for and what breaks if it's off. Protected rows say so instead of showing a switch.
            </p>
            <StartupRows />
          </div>
          <div className={`${panel} border-t-2 md:border-t-0`}>
            <h3 className={title}>Cleans on its own, sparingly</h3>
            <p className="mt-2.5">At a load you choose, from 50 to 99%. If memory stays full, the wait between cleans doubles.</p>
            <div aria-hidden="true" className="mt-[22px] flex justify-between text-sm font-semibold tabular-nums">
              <span>50%</span>
              <span>Set to 85%</span>
              <span>99%</span>
            </div>
            <div role="img" aria-label="Threshold set to 85 percent, on a scale from 50 to 99" className="relative mt-2 h-3.5 border-2 border-ink">
              <span className="absolute inset-y-0 left-0 w-[71%] bg-ink" />
            </div>
          </div>
          <div className={`${panel} border-t-2 md:border-r-2`}>
            <h3 className={title}>A command line too</h3>
            <p className="mt-2.5 max-w-[52ch]">
              <code className="font-mono text-[0.92em]">ramopt.exe</code> cleans, reports and watches from a script. Exit
              codes say what failed.
            </p>
            <pre tabIndex={0} className="inverted mt-[18px] overflow-x-auto bg-inv p-4 font-mono text-sm leading-[1.6] text-inv-ink">
              <code>
                {"ramopt status\n"}
                {"ramopt clean                  "}
                <span className="text-inv-muted"># default areas</span>
                {"\nramopt watch --threshold 85   "}
                <span className="text-inv-muted"># clean at 85%</span>
              </code>
            </pre>
          </div>
          <div className={`${panel} border-t-2`}>
            <h3 className={title}>Load in the tray</h3>
            <p className="mt-2.5">The tray icon shows the current load. Hidden there, the app gives back the memory its own window used.</p>
            <span role="img" aria-label="Tray icon showing 71 percent" className="mt-[18px] inline-grid size-[52px] place-items-center bg-ink font-display text-[26px] leading-none font-extrabold text-ground">
              71
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Download() {
  const facts = [
    ["Needs", "Windows 10 or 11, 64-bit, with .NET Framework 4.8 (built into Windows 10 May 2019 Update and later)"],
    ["To clean", "administrator rights; without them it shows status only"],
    ["File", `${primary.file}, ${formatBytes(primary.size)}`],
    ...(release.setup ? [["Portable", `${release.file}, ${formatBytes(release.size)}`]] : []),
  ];
  const label = "mt-6 text-[15px] font-semibold";
  return (
    <section id="download" aria-labelledby="download-title" className="inverted bg-inv py-[60px] text-inv-ink md:py-24">
      <div className={`${wrap} grid grid-cols-[minmax(0,1fr)] gap-9 lg:grid-cols-2 lg:items-start lg:gap-14`}>
        <div>
          <h2 id="download-title" className="max-w-[9ch] text-[clamp(3.2rem,9vw,6rem)]">Download RamOptimiser</h2>
          <p className="mt-[18px] max-w-[56ch] text-[19px]">
            {release.setup
              ? "One installer with the desktop app, the command line and the README. It goes into Program Files with a Start menu entry and an uninstaller. Nothing to unzip, nothing to sign up for."
              : "One zip with the desktop app, the command line and the README. No installer, nothing to sign up for."}
          </p>
          <div className="mt-7 flex flex-col items-start gap-4">
            <DownloadButton tone="inverted" />
            <PortableZipLink />
          </div>
          <dl className="mt-8">
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3.5 border-t border-inv-muted py-3 text-[15px]">
                <dt className="text-inv-muted">{k}</dt>
                <dd className="break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="border-2 border-inv-ink p-[26px]">
          <h3 className={`${h3} text-3xl`}>Check the file before you run it</h3>
          <p className="mt-2.5 text-inv-muted">
            The app isn't code-signed yet, so Windows SmartScreen may warn the first time
            {release.setup ? " and the installer's admin prompt says Unknown publisher" : ""}. Compare the hash below with
            the one PowerShell prints, then choose More info and Run anyway.
          </p>
          <h4 className={label}>SHA-256{release.setup ? " of the installer" : ""}</h4>
          <div className="mt-2">
            <CopyHash hash={primary.sha256} />
          </div>
          <pre className="border border-inv-muted p-3 font-mono text-sm break-all whitespace-pre-wrap">
            <code>Get-FileHash .\{primary.file}</code>
          </pre>
          {release.setup && (
            <>
              <h4 className={label}>SHA-256 of the portable zip</h4>
              <div className="mt-2">
                <CopyHash hash={release.sha256} label="Copy the portable zip's SHA-256" />
              </div>
            </>
          )}
          {release.setup ? (
            <p className="mt-6 text-inv-muted">
              The installer puts the app in C:\Program Files\RAM Optimiser, which only administrators can change, so Start
              with Windows is safe to turn on. With the portable zip, copy the two exes to such a folder first: the
              start-up task runs the app as administrator, so it shouldn't run from Downloads.
            </p>
          ) : (
            <p className="mt-6 text-inv-muted">
              Before you turn on Start with Windows, copy the two exes to a folder only administrators can change, such as
              C:\Program Files\RamOptimiser. The start-up task runs the app as administrator, so it shouldn't run from
              Downloads.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-ink px-3.5 py-2.5 text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <header>
        <ReleaseBand />
        <Nav />
      </header>
      <main id="main">
        <Hero />
        <How />
        <When />
        <Features />
        <Download />
      </main>
      <footer className="py-7 text-sm text-muted">
        <div className={`${wrap} flex flex-wrap justify-between gap-2`}>
          <p>RamOptimiser. An independent tool; its cleaning areas follow Mem Reduct's, with none of its code.</p>
          <p>Built {release.built}</p>
        </div>
      </footer>
    </>
  );
}
