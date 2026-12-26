import { useEffect, useState } from "react";
import { t as tr } from "@/i18n";

/**
 * The one-time opening: three things standing apart in a room, a post, a thin arch and a lit
 * door. They mean nothing from the side. The camera walks round them until, from one spot only,
 * they line up into the mark, and then the light comes out of the door.
 * Shown on a browser's first visit only (see lib/intro), under 3s, skippable.
 *
 * Rendered on the server for first visits and animated with CSS alone, so it
 * starts with the first paint and the page never flashes first.
 */
const REVEAL_AT = 2350;
const DONE_AT = 2950;

// Each piece has its own depth and is scaled by (1100 - depth) / 1100, so from straight ahead the three agree.
const CSS = `.hl-o{perspective:1100px}.hl-r{position:absolute;inset:0;transform-style:preserve-3d;animation:hl-walk 1.95s cubic-bezier(.62,0,.12,1) both}
.hl-r svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.hl-1{transform:translateZ(340px) scale(.6909);animation:hl-near 1.95s ease-in both}.hl-2{transform:translateZ(-60px) scale(1.0545);animation:hl-in .5s both}.hl-3{transform:translateZ(-420px) scale(1.3818);animation:hl-far 1.95s ease-in both}
.hl-c{r:520px;animation:hl-l .8s 1.6s cubic-bezier(.2,.7,.2,1) both}.hl-g{animation:hl-in 1s 1.5s both}
@keyframes hl-walk{from{transform:rotateX(-15deg) rotateY(-76deg)}to{transform:none}}
@keyframes hl-near{from{filter:blur(5px);opacity:0}25%{opacity:1}to{filter:blur(0)}}@keyframes hl-far{from{filter:blur(9px);opacity:0}25%{opacity:1}to{filter:blur(0)}}
@keyframes hl-in{from{opacity:0}}@keyframes hl-l{from{r:0px}to{r:520px}}
@media (prefers-reduced-motion:reduce){.hl-r,.hl-r svg,.hl-c,.hl-g{animation:none}}`;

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
      className={`fixed inset-0 z-[9999] grid cursor-pointer select-none place-items-center overflow-hidden bg-[#FAF7F2] text-[#2E2622] transition-[opacity,background-color,color] duration-500 dark:bg-[#2E2622] dark:text-[#FAF7F2] ${revealing ? "opacity-0" : ""}`}
    >
      <style>{CSS}</style>
      <div className="hl-g absolute inset-0 bg-[radial-gradient(60vmin_60vmin_at_50%_50%,rgb(201_172_146/0.28),transparent)]" />
      <div dir="ltr" className="hl-o relative h-[34vmin] min-h-36 w-[34vmin] min-w-36">
        <div className="hl-r">
          <svg viewBox="14.75 0 512 512" className="hl-3">
            <clipPath id="hl-k"><circle className="hl-c" cx="198" cy="440" r="520" /></clipPath>
            <path fill="#C9AC92" d="M140 262a58 58 0 0 1 116 0V462H140z" />
            <path clipPath="url(#hl-k)" fill="#C9AC92" d="M255 262V270C256 372 330 440 470 462H255z" />
          </svg>
          <svg viewBox="14.75 0 512 512" className="hl-2" fill="none" stroke="currentColor" strokeWidth="17" strokeLinecap="round"><path d="M80 262a118 118 0 0 1 236 0V292" /></svg>
          <svg viewBox="14.75 0 512 512" className="hl-1" fill="none" stroke="currentColor" strokeWidth="17" strokeLinecap="round"><path d="M80 453.5V58.5" /></svg>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-6 text-center text-xs opacity-60">{tr("انقري للتخطّي")}</div>
    </div>
  );
}
