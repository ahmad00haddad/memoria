import { useEffect, useRef } from "react";

/** The room's light over everything in its (relative) parent: see lib/room-light.ts. Loaded after the page, so nothing waits for it. */
export function RoomLight({ aim, opening = false, night = false }: { aim?: string; opening?: boolean; night?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop = () => {}, gone = false;
    void import("@/lib/room-light").then(({ roomLight }) => {
      const c = ref.current;
      if (gone || !c) return;
      stop = roomLight(c, { anchor: aim ? c.parentElement?.querySelector(aim) : null, opening, night });
    }).catch(() => {});
    return () => { gone = true; stop(); };
  }, [aim, opening, night]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 ${night ? "mix-blend-screen" : "mix-blend-multiply dark:mix-blend-screen"}`} />;
}
