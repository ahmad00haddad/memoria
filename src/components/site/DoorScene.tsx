import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// The mark's original coordinates. Reserve the full h in layout and let only the light
// extend into the caption. Photographs use PhotoDoor below.
export function LivingMark({
  className = "",
  night = false,
}: {
  className?: string;
  night?: boolean;
}) {
  const light = night ? "night-light" : "door-light";
  return (
    <div dir="ltr" className={`relative aspect-[256/412] shrink-0 ${className}`}>
      <svg
        aria-hidden
        viewBox="70 50 256 412"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={light} gradientUnits="userSpaceOnUse" x1="256" y1="0" x2="470" y2="0">
            <stop stopColor="#C9AC92" stopOpacity={night ? 1 : 0.65} />
            <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
          </linearGradient>
          {night && (
            <linearGradient id="night-door" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#EBDDD1" />
              <stop offset="1" stopColor="#C9AC92" />
            </linearGradient>
          )}
        </defs>
        <path d="M255 270C256 372 330 440 470 462H255Z" fill={`url(#${light})`} />
        <path d="M140 462V262a58 58 0 0 1 116 0V462Z" fill={night ? "url(#night-door)" : "#C9AC92"} />
        <path
          d="M80 58.5V453.5M80 262a118 118 0 0 1 236 0V292"
          fill="none"
          stroke="currentColor"
          strokeWidth={night ? 9 : 5}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** A photograph standing in the door. The door is wider than in the mark so the person stays large;
 *  its width is the photo's width, and the line and the light reach outside it. */
export function PhotoDoor({ children }: { children: ReactNode }) {
  return (
    <div dir="ltr" className="relative ml-5 aspect-[300/640] w-[52%] max-w-[210px] shrink-0 sm:ml-7 sm:max-w-[250px] lg:max-w-[272px]">
      <svg aria-hidden viewBox="0 0 300 640" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id="photo-light" gradientUnits="userSpaceOnUse" x1="280" y1="0" x2="880" y2="0">
            <stop offset="0" stopColor="#C9AC92" stopOpacity="0.62" />
            <stop offset="0.45" stopColor="#C9AC92" stopOpacity="0.26" />
            <stop offset="1" stopColor="#C9AC92" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M298 176C300 360 480 520 900 640H0V600Z" fill="url(#photo-light)" className="dark:opacity-50" />
        <path
          d="M-32 -96V640M-32 150A182 182 0 0 1 332 150V214"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="text-foreground/70"
        />
      </svg>
      <div className="absolute inset-0 overflow-hidden rounded-t-full">{children}</div>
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
  return (
    <section className="relative overflow-hidden">
      <div className="container-editorial grid items-end gap-12 pb-12 pt-10 sm:pb-20 sm:pt-16 lg:grid-cols-12 lg:items-start lg:pt-12">
        <div className="relative z-10 min-w-0 lg:col-span-7 lg:pt-10">
          <div className="site-meta mb-3 text-muted-foreground">{eyebrow}</div>
          <h1 className="site-headline">
            {lines.map((line, i) => <span key={line} className="sm:block">{i > 0 && " "}{line}</span>)}
          </h1>
          <p className="site-copy mt-5 max-w-lg">
            {text}
          </p>
          {children && <div className="mt-8 flex flex-wrap items-center gap-3">{children}</div>}
        </div>
        <div className={`flex items-end lg:col-span-5 rtl:flex-row-reverse ${img ? "gap-7 pt-14 sm:gap-10 lg:pt-12" : "gap-4 sm:gap-6"}`}>
          {img ? (
            <PhotoDoor>
              <img
                src={img}
                alt={alt}
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </PhotoDoor>
          ) : (
            <LivingMark className="w-[62%] max-w-[320px]" />
          )}
          {aside && <div className="relative min-w-0 max-w-[170px] pb-5 [overflow-wrap:anywhere] sm:pb-8">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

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
    <div className="mb-8 w-full border-b border-border pb-6 sm:mb-10 sm:pb-8">
      {eyebrow && <div className="site-meta mb-2 text-muted-foreground">{eyebrow}</div>}
      <h1 className="site-headline">{title}</h1>
      {children && <div className="site-copy mt-3 max-w-2xl text-muted-foreground">{children}</div>}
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

export function FeatureIcon({ icon: Icon, className = "" }: { icon: LucideIcon; className?: string }) {
  return <Icon className={`mt-1 size-6 shrink-0 text-muted-foreground ${className}`} strokeWidth={1.5} />;
}

export function ArticleRow({ n, title, children }: { n: number; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-baseline gap-5 py-6">
      <span className="w-8 shrink-0 text-end font-serif text-2xl tabular-nums text-muted-foreground">{n}</span>
      <div className="min-w-0 flex-1">
        <div className="site-title group-hover:underline group-hover:underline-offset-4">{title}</div>
        {children && <span className="site-copy mt-2 block text-muted-foreground">{children}</span>}
      </div>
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
            className="h-full w-full object-cover"
          />
        </div>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-px bg-border"
        />
      </div>
      <div className="pt-4 sm:pt-6">
        <div className="site-meta text-muted-foreground">{eyebrow}</div>
        <h3 className="site-title mt-1">{title}</h3>
        <p className="site-copy mt-3 hidden max-w-xs sm:block">
          {desc}
        </p>
        <span className="site-action mt-3 inline-flex items-center gap-1.5 sm:mt-5">
          {cta} <ArrowLeft className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}

type Step = { title: string; desc: string; bullets?: string[] };

/** Only chronological lists connect the numbers. Each rule stops before the next numeral. */
export function LightSteps({ steps }: { steps: Step[] }) {
  return (
    <ol>
      {steps.map((s, i) => (
        <LightStep key={s.title} n={i + 1} {...s} />
      ))}
    </ol>
  );
}

function LightStep({ n, title, desc, bullets }: Step & { n: number }) {
  return (
    <li className="group/step relative flex items-baseline gap-5 pb-10 last:pb-0 sm:gap-7">
      <span aria-hidden className="absolute start-4 top-11 bottom-2 w-px bg-border group-last/step:hidden" />
      <span className="w-8 shrink-0 text-center font-serif text-2xl tabular-nums text-muted-foreground" dir="ltr">
        {n}
      </span>
      <div className="min-w-0">
        <h3 className="site-title">{title}</h3>
        <p className="site-copy mt-1.5 max-w-prose">{desc}</p>
        {bullets && (
          <ul className="mt-2 space-y-1.5">
            {bullets.map((b) => (
              <li key={b} className="site-copy flex items-start gap-3">
                <Check className="mt-2 size-4 shrink-0 text-muted-foreground" />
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
  return (
    <section className="relative overflow-hidden bg-charcoal text-ivory">
      <div className="container-editorial flex flex-col gap-8 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pt-14 ltr:sm:flex-row-reverse">
        <div className="relative z-10 sm:w-3/5 sm:pb-12">
          <h2 className="site-section">{title}</h2>
          <div className="mt-5">{children}</div>
        </div>
        <div aria-hidden className="self-start rtl:self-end sm:self-end">
          <LivingMark night className="w-20 text-ivory/80 sm:w-40" />
        </div>
      </div>
    </section>
  );
}
