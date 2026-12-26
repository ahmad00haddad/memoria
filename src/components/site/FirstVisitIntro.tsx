import { useEffect, useState } from "react";
import { t as tr } from "@/i18n";

/**
 * The one-time opening: the calm logo motion from docs/brand/halesse/motion.
 * The h draws itself, the light comes out of its door, then the visitor walks
 * through it: the door grows past the screen as the overlay fades
 * and the page's own entrance replays through onReveal.
 * Shown on a browser's first visit only (see lib/intro), under 2.5s, skippable.
 *
 * Rendered on the server for first visits and animated with CSS alone, so it
 * starts with the first paint and the page never flashes first.
 */
const REVEAL_AT = 1600;
const DONE_AT = 2250;

// logo-animated.svg as it is; the line takes the mark-dark colour on the dark ground
const CSS = `.hl-s{stroke-dasharray:1;animation:hl-d .8s cubic-bezier(.6,0,.2,1) both}.hl-a{animation-delay:.25s}.hl-c{r:420px;animation:hl-l .85s .7s cubic-bezier(.2,.7,.2,1) both}
@keyframes hl-d{from{stroke-dashoffset:1;opacity:0}5%{opacity:1}to{stroke-dashoffset:0}}@keyframes hl-l{from{r:0px}to{r:420px}}
.hl-in{transform:scale(11);transition:transform .65s cubic-bezier(.7,0,.3,1)}
@media (prefers-reduced-motion:reduce){.hl-s,.hl-c{animation:none}.hl-in{transform:none}}`;

export function FirstVisitIntro({ onReveal }: { onReveal: () => void }) {
  const [phase, setPhase] = useState<"play" | "reveal" | "done">("play");

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    const reveal = () => setPhase((p) => (p === "play" ? "reveal" : p));
    const t1 = window.setTimeout(reveal, reduce ? 300 : REVEAL_AT);
    const t2 = window.setTimeout(() => setPhase("done"), reduce ? 700 : DONE_AT);
    const skip = () => reveal();
    window.addEventListener("keydown", skip);
    window.addEventListener("wheel", skip, { passive: true });
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("wheel", skip);
      html.style.overflow = prevOverflow;
    };
  }, []);

  useEffect(() => {
    if (phase === "reveal") {
      onReveal();
      // a skip can land early; make sure the overlay still leaves
      const t = window.setTimeout(() => setPhase("done"), 600);
      return () => window.clearTimeout(t);
    }
    if (phase === "done") document.documentElement.style.overflow = "";
  }, [phase, onReveal]);

  if (phase === "done") return null;
  const revealing = phase === "reveal";

  return (
    <div
      aria-hidden
      onClick={() => setPhase((p) => (p === "play" ? "reveal" : p))}
      className={`fixed inset-0 z-[9999] grid cursor-pointer select-none place-items-center overflow-hidden bg-[#FAF7F2] text-[#2E2622] transition-[opacity,background-color,color] duration-500 ${revealing ? "delay-150" : ""} dark:bg-[#2E2622] dark:text-[#FAF7F2] ${revealing ? "opacity-0" : ""}`}
    >
      <style>{CSS}</style>
      <svg viewBox="0 0 512 512" className={`h-[34vmin] min-h-36 w-[34vmin] min-w-36 origin-[36%_66%] ${revealing ? "hl-in" : ""}`}>
        <g transform="translate(-14.75 0)">
          <clipPath id="hl-k"><circle className="hl-c" cx="198" cy="262" r="420" /></clipPath>
          <path clipPath="url(#hl-k)" fill="#C9AC92" d="M140 262a58 58 0 0 1 116 0V270C256 372 330 440 470 462H140z" />
          <g fill="none" stroke="currentColor" strokeWidth="17" strokeLinecap="round">
            <path className="hl-s" pathLength="1" d="M80 453.5V58.5" />
            <path className="hl-s hl-a" pathLength="1" d="M80 262a118 118 0 0 1 236 0V292" />
          </g>
        </g>
      </svg>
      <div className="absolute inset-x-0 bottom-6 text-center text-xs opacity-60">{tr("انقري للتخطّي")}</div>
    </div>
  );
}
