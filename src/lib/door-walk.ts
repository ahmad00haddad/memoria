// Walking through a photographer's door: her photo's arch grows until the visitor is inside, and closes behind them on the way back.
// It is only a layer over the page: neither the search page nor her own page changes, and links work the same without it.
const EASE = "cubic-bezier(0.7, 0, 0.2, 1)";
type Door = { username: string; src: string };
let last: Door | null = null;
let layer: HTMLElement | null = null;
let returned = 0;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(find: () => T | null | undefined | false, ms: number) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(40)) {
    const hit = find();
    if (hit) return hit;
  }
  return null;
}

const doorOf = (username: string) => document.querySelector<HTMLElement>(`[data-door="${CSS.escape(username)}"]`);

type Box = { x: number; y: number; w: number; h: number };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The door on its way from the card (0) to an arch so wide that the screen sits inside its curve (1). */
function doorAt(card: Box, t: number) {
  const W = innerWidth, H = innerHeight;
  const x = mix(card.x, -W / 4, t), y = mix(card.y, -W / 5, t);
  const w = mix(card.w, W * 1.5, t), h = mix(card.h, H + W / 5, t);
  // the photo always fills the door
  const s = Math.max(w / W, h / H);
  return {
    clip: `inset(${y}px ${W - x - w}px ${H - y - h}px ${x}px round ${w / 2}px ${w / 2}px 0px 0px)`,
    photo: `translate(${x + w / 2 - W / 2}px, ${y + h / 2 - H / 2}px) scale(${s})`,
  };
}

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

function cover(src: string) {
  layer?.remove();
  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = "position:fixed;inset:0;z-index:9000;pointer-events:none;overflow:hidden;background:#EBDDD1";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
  const light = document.createElement("div");
  light.style.cssText = "position:absolute;inset:0;background:linear-gradient(#FAF7F2,#EBDDD1);opacity:0";
  el.append(img, light);
  document.body.append(el);
  layer = el;
  return { el, img, light };
}

async function leave(el: HTMLElement, ms: number) {
  await el.animate({ opacity: [1, 0] }, { duration: ms, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
  el.remove();
  if (layer === el) layer = null;
}

/** Call from the link's click; the navigation itself is not touched. */
export function walkIn(username: string, src: string | null | undefined) {
  const at = doorOf(username);
  const shown = at?.querySelector("img");
  if (!src || !at || !shown?.complete || !shown.naturalWidth || calm()) return;
  last = { username, src: shown.currentSrc || src };
  const from = doorAt(boxOf(at), 0), to = doorAt(boxOf(at), 1);
  const { el, img, light } = cover(last.src);
  const go = { duration: 720, easing: EASE, fill: "both" } as const;
  img.animate({ transform: [from.photo, to.photo] }, go);
  light.animate({ opacity: [0, 0, 0.45] }, { duration: 820, easing: "ease-in", fill: "both" });
  const opened = el.animate({ clipPath: [from.clip, to.clip] }, go).finished.catch(() => {});
  void (async () => {
    // her page itself, not its loading shape and not the search page still standing behind the light
    await Promise.all([opened, until(() => !document.querySelector("[data-door]") && document.querySelector("#top[data-pf-page]"), 2500)]);
    // her photo stays in sight until there is a page to walk into
    light.animate({ opacity: [0.45, 1] }, { duration: 240, easing: "ease-in", fill: "both" });
    await wait(220);
    await leave(el, 420);
  })();
}

/** True while the search page is being drawn for someone who just came back out of a door. */
export const comingBack = () => (!!last || Date.now() - returned < 2500) && !calm();

/** Going back to the search page: the room is covered at once, then its door closes around her photo. */
export async function walkOut(from: string) {
  const door = last;
  last = null;
  if (!door || calm() || !from.endsWith(`/${door.username}`)) return;
  returned = Date.now();
  const { el, img, light } = cover(door.src);
  img.style.transform = doorAt({ x: 0, y: 0, w: 0, h: 0 }, 1).photo;
  light.animate({ opacity: [1, 0] }, { duration: 420, easing: "ease-out", fill: "both" });
  // the list has to be there, scrolled to where it was, and still for a moment
  let seen = "", since = 0;
  const card = await until(() => {
    const c = doorOf(door.username);
    if (!c) return null;
    const b = boxOf(c), now = `${Math.round(b.y)},${Math.round(b.w)}`;
    if (now !== seen) { seen = now; since = Date.now(); }
    return b.w > 0 && Date.now() - since > 160 ? c : null;
  }, 1400);
  const b = card && boxOf(card);
  if (!b || b.y + b.h < 40 || b.y > innerHeight - 40) return leave(el, 260);
  // follows the card, because the list can still settle while the door closes
  await new Promise<void>((done) => {
    const t0 = performance.now();
    const step = (now: number) => {
      const c = doorOf(door.username);
      const p = Math.min(1, Math.max(0, (now - t0) / 620));
      if (!c || layer !== el) return done();
      const d = doorAt(boxOf(c), 1 - (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2));
      el.style.clipPath = d.clip;
      img.style.transform = d.photo;
      if (p < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
  await leave(el, 160);
}
