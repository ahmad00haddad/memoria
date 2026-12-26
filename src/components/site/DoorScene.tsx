import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, type LucideIcon } from "lucide-react";
import { motion, useScroll, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { useIntro } from "@/lib/intro";
import { EASE_DRAW, EASE_OUT, RevealWords, useSeen } from "@/components/site/Reveal";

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

/** The mark with nobody in the door, only light. For pages that need no photo. */
export function LightDoor({ className = "" }: { className?: string }) {
  const [ref, on] = useSeen<HTMLDivElement>(0.2, true);
  return (
    <div ref={ref} aria-hidden>
      <LivingMark drawn={on} className={className}>
        <div className="h-full w-full bg-gradient-to-b from-[#EBDDD1] to-[#C9AC92]" />
      </LivingMark>
    </div>
  );
}

/** Opening scene of a main page: words on one side, the mark on the other. Without `img` the door holds light. */
export function DoorHero({
  eyebrow,
  lines,
  text,
  img,
  alt = "",
  aside,
  children,
}: {
  eyebrow: string;
  lines: string[];
  text: string;
  img?: string;
  alt?: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const [ref, on] = useSeen<HTMLElement>(0.1, true);
  return (
    <section ref={ref} className="relative overflow-hidden">
      <div className="container-editorial grid items-end gap-12 pb-12 pt-10 sm:pb-20 sm:pt-16 lg:grid-cols-12 lg:items-start lg:pt-12">
        <div className="relative z-10 lg:col-span-7 lg:pt-20">
          <div className="mb-4 text-xs uppercase text-gold ltr:tracking-[0.3em]">{eyebrow}</div>
          <h1 className="font-serif text-4xl !leading-[1.35] sm:text-6xl">
            <RevealWords lines={lines} />
          </h1>
          <p className="mt-6 max-w-lg text-base leading-loose text-muted-foreground sm:text-lg sm:leading-loose">
            {text}
          </p>
          {children && <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
        <div className="flex items-end gap-7 pt-14 sm:gap-10 lg:col-span-5 lg:pt-12 rtl:flex-row-reverse">
          <LivingMark
            drawn={on}
            className="ml-5 w-[52%] max-w-[210px] shrink-0 sm:ml-7 sm:max-w-[240px]"
          >
            {img ? (
              <img
                src={img}
                alt={alt}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-b from-[#EBDDD1] to-[#C9AC92]" />
            )}
          </LivingMark>
          {aside && <div className="relative max-w-[170px] pb-5 sm:pb-8">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/** Opening of a quieter page: the title stands in the light of a small door. */
export function DoorHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative mb-8 flex items-end justify-between gap-6 overflow-x-clip sm:mb-14">
      <div className="relative z-10 min-w-0 flex-1 pb-1">
        {eyebrow && (
          <div className="mb-2 text-xs uppercase text-gold ltr:tracking-[0.3em]">{eyebrow}</div>
        )}
        <h1 className="font-serif text-4xl !leading-[1.35] sm:text-5xl">
          <RevealWords lines={[title]} />
        </h1>
        {children && (
          <div className="mt-3 max-w-xl leading-loose text-muted-foreground">{children}</div>
        )}
      </div>
      <div className="shrink-0 pt-7">
        <LightDoor className="ml-2 w-[46px] sm:ml-3 sm:w-[92px] ltr:mr-6 ltr:sm:mr-24" />
      </div>
    </div>
  );
}

/** The door and its light, low behind a dark card's words. The parent is `relative overflow-hidden`. */
export function CardLight() {
  return (
    <svg viewBox="0 0 520 200" preserveAspectRatio="xMinYMax slice" aria-hidden className="pointer-events-none absolute bottom-0 left-0 h-full w-[78%] max-w-[520px] ltr:left-auto ltr:right-0 ltr:-scale-x-100">
      <defs>
        <linearGradient id="card-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C9AC92" stopOpacity="0.26" />
          <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M78 96C80 150 210 192 520 200H78Z" fill="url(#card-light)" />
      <path d="M22 200V84a28 28 0 0 1 56 0V200Z" fill="#C9AC92" fillOpacity="0.2" />
      {/* the outline would cross the words on a phone: only the light stays there */}
      <path className="max-sm:hidden" d="M12 0V200M12 84a38 38 0 0 1 76 0v14" fill="none" stroke="#C9AC92" strokeOpacity="0.45" strokeWidth="1" />
    </svg>
  );
}

/** An icon in a small doorway: the one frame for icons across the site's own pages. */
export function DoorIcon({ icon: Icon, className = "" }: { icon: LucideIcon; className?: string }) {
  return (
    <span
      className={`grid h-14 w-10 shrink-0 place-items-center rounded-t-full bg-secondary pt-2 ${className}`}
    >
      <Icon className="h-[18px] w-[18px] text-gold" strokeWidth={1.5} />
    </span>
  );
}

/** One line of a list: its number in a small door that stands on the line and fills with light. */
export function DoorRow({ n, title, children }: { n: number; title: string; children?: ReactNode }) {
  return (
    <span className="flex items-end gap-5 sm:gap-7">
      <span className="relative grid h-[68px] w-12 shrink-0 place-items-center overflow-hidden rounded-t-full bg-secondary sm:h-[84px] sm:w-[60px]">
        <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 bg-gold/50 transition-transform duration-700 ease-out group-hover:scale-y-100 group-focus-visible:scale-y-100" />
        <span dir="ltr" className="relative pt-3 font-serif text-xl tabular-nums sm:text-2xl">{n}</span>
      </span>
      <span className="min-w-0 flex-1 py-5 sm:py-7">
        <span className="block font-serif text-xl !leading-[1.5] sm:text-2xl">{title}</span>
        {children && <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">{children}</span>}
      </span>
    </span>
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

type Step = { title: string; desc: string; bullets?: string[] };

/** Numbered steps joined by one thread of light that follows the scroll. */
export function LightSteps({ steps }: { steps: Step[] }) {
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

function LightStep({ n, title, desc, bullets }: Step & { n: number }) {
  const [ref, on] = useSeen<HTMLLIElement>(0.7);
  return (
    <li
      ref={ref}
      className={`relative flex gap-5 sm:items-start sm:gap-8 ${bullets ? "items-start" : "items-center"}`}
    >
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
        {bullets && (
          <ul className="mt-2 space-y-1.5">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-2 text-sm text-foreground/80">
                <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-gold" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/** The last scene: night, one open door, and the light reaching the words. */
export function OpenDoor({ title, children }: { title: string; children: ReactNode }) {
  const [ref, on] = useSeen<HTMLElement>(0.35);
  const intro = useIntro();
  return (
    <section ref={ref} data-night className="relative overflow-hidden bg-charcoal text-ivory">
      <div className="container-editorial relative flex min-h-[580px] flex-col pb-[330px] pt-14 sm:min-h-[560px] sm:justify-center sm:py-16">
        <div
          dir="ltr"
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-[13%] h-[290px] sm:left-[10%] sm:h-[74%]"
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
