import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { useIntro } from "@/lib/intro";
import { EASE_DRAW, EASE_OUT, useSeen } from "@/components/site/Reveal";

// The brand mark at room size: a door, the thin "h" around it, and the light that runs out of it.
// Units: the door is 300 x 640. Always drawn the same way round (it is a letter), in Arabic and in English.
const LINE = "M-32 -96V640M-32 150A182 182 0 0 1 332 150V214";
const LIGHT = "M298 176C300 360 480 520 900 640H0V600Z";

/** The mark with a photo in the door. Its width is the door's width; the light and the line reach outside it. */
export function LivingMark({
  drawn,
  className = "",
  children,
}: {
  drawn: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div dir="ltr" className={`relative aspect-[300/640] ${className}`}>
      <svg
        aria-hidden
        viewBox="0 0 300 640"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient
            id="door-light"
            gradientUnits="userSpaceOnUse"
            x1="280"
            y1="0"
            x2="880"
            y2="0"
          >
            <stop offset="0" stopColor="var(--gold)" stopOpacity="0.62" />
            <stop offset="0.45" stopColor="var(--gold)" stopOpacity="0.26" />
            <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g className="dark:opacity-50">
          <motion.path
            d={LIGHT}
            fill="url(#door-light)"
            initial={false}
            animate={{ opacity: drawn ? 1 : 0, scaleX: drawn ? 1 : 0.35 }}
            style={{ originX: 0, originY: 1 }}
            transition={{ duration: 2.2, delay: drawn ? 0.9 : 0, ease: EASE_OUT }}
          />
        </g>
        <motion.path
          d={LINE}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="text-foreground/70"
          initial={false}
          animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
          transition={{ duration: 2.4, delay: drawn ? 0.5 : 0, ease: EASE_DRAW }}
        />
      </svg>
      <div className="absolute inset-0 overflow-hidden rounded-t-full">{children}</div>
    </div>
  );
}

/** A choice you walk through: a photo in a door, with its light on the floor. */
export function DoorLink({
  to,
  img,
  eyebrow,
  title,
  desc,
  cta,
}: {
  to: string;
  img: string;
  eyebrow: string;
  title: string;
  desc: string;
  cta: string;
}) {
  return (
    <Link to={to} className="group block">
      <div className="relative">
        <div className="relative aspect-[3/4.5] overflow-hidden rounded-t-full bg-muted">
          <img
            src={img}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
          />
        </div>
        {/* the light under the door: a thin line that widens on hover */}
        <span
          aria-hidden
          className="absolute inset-x-0 -bottom-px h-[3px] origin-center scale-x-50 bg-gold transition-transform duration-700 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
      </div>
      <div className="pt-4 sm:pt-6">
        <div className="text-xs text-muted-foreground">{eyebrow}</div>
        <h3 className="mt-1 font-serif text-xl leading-snug sm:text-3xl">{title}</h3>
        <p className="mt-3 hidden max-w-xs text-sm leading-loose text-muted-foreground sm:block">
          {desc}
        </p>
        <span className="mt-3 inline-flex items-center gap-1.5 text-xs text-gold transition-all duration-300 group-hover:gap-3 sm:mt-5 sm:text-sm">
          {cta} <ArrowLeft className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

/** Numbered steps joined by one thread of light that follows the scroll. */
export function LightSteps({ steps }: { steps: { title: string; desc: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.65"] });
  const grow = useSpring(scrollYProgress, { stiffness: 90, damping: 26 });
  return (
    <ol ref={ref} className="relative space-y-8 sm:space-y-14">
      <span
        aria-hidden
        className="absolute bottom-8 start-[21px] top-8 w-px bg-border sm:start-[27px]"
      />
      <motion.span
        aria-hidden
        style={{ scaleY: grow }}
        className="absolute bottom-8 start-[20px] top-8 w-[3px] origin-top bg-gold sm:start-[26px]"
      />
      {steps.map((s, i) => (
        <LightStep key={s.title} n={i + 1} {...s} />
      ))}
    </ol>
  );
}

function LightStep({ n, title, desc }: { n: number; title: string; desc: string }) {
  const [ref, on] = useSeen<HTMLLIElement>(0.7);
  return (
    <li ref={ref} className="relative flex items-center gap-5 sm:items-start sm:gap-8">
      <span className="relative grid h-[60px] w-[43px] shrink-0 place-items-center overflow-hidden rounded-t-full border border-gold bg-background sm:h-[76px] sm:w-[55px]">
        <motion.span
          aria-hidden
          className="absolute inset-0 origin-bottom bg-gold/45"
          initial={false}
          animate={{ scaleY: on ? 1 : 0 }}
          transition={{ duration: 1.1, delay: 0.15, ease: EASE_OUT }}
        />
        <span className="relative pt-2 font-serif text-xl tabular-nums sm:text-2xl" dir="ltr">
          {n}
        </span>
      </span>
      <div className="sm:pt-3">
        <h3 className="font-serif text-xl sm:text-3xl">{title}</h3>
        <p className="mt-1 max-w-md text-sm leading-loose text-muted-foreground sm:mt-3 sm:text-base sm:leading-loose">
          {desc}
        </p>
      </div>
    </li>
  );
}

/** The last scene: night, one open door, and the light reaching the words. */
export function OpenDoor({ title, children }: { title: string; children: ReactNode }) {
  const [ref, on] = useSeen<HTMLElement>(0.35);
  const intro = useIntro();
  return (
    <section ref={ref} className="relative overflow-hidden bg-charcoal text-ivory">
      <div className="container-editorial relative flex min-h-[580px] flex-col py-14 sm:min-h-[560px] sm:justify-center sm:py-16">
        <div
          dir="ltr"
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-[13%] h-[50%] sm:left-[10%] sm:h-[74%]"
        >
          <svg viewBox="0 0 300 640" className="h-full w-auto overflow-visible">
            <defs>
              <linearGradient id="night-door" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#EBDDD1" />
                <stop offset="1" stopColor="#C9AC92" />
              </linearGradient>
              <linearGradient
                id="night-light"
                gradientUnits="userSpaceOnUse"
                x1="280"
                y1="0"
                x2="1500"
                y2="0"
              >
                <stop offset="0" stopColor="#C9AC92" />
                <stop offset="0.5" stopColor="#C9AC92" stopOpacity="0.28" />
                <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d="M298 176C300 420 560 596 1560 640H0V600Z"
              fill="url(#night-light)"
              initial={false}
              animate={{ opacity: on ? 1 : 0, scaleX: on ? 1 : 0.2 }}
              style={{ originX: 0, originY: 1 }}
              transition={{ duration: intro ? 2 : 0, delay: intro ? 0.5 : 0, ease: EASE_OUT }}
            />
            <path d="M0 640V150A150 150 0 0 1 300 150V640Z" fill="url(#night-door)" />
            <path
              d={LINE}
              fill="none"
              stroke="#FAF7F2"
              strokeOpacity="0.75"
              strokeWidth="1.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <div className="relative sm:w-[50%] ltr:sm:ms-auto">
          <h2 className="font-serif text-4xl !leading-[1.4] text-ivory sm:text-6xl">{title}</h2>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  );
}
