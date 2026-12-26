// From a photographer's photo to her page: the photo burns into light, and her page comes up out of it like a print.
// It is only a layer over the page: neither the search page nor her own page changes, and links work the same without it.
import type { Box } from "./photo-light";

type Door = { username: string; img: HTMLImageElement };
let last: Door | null = null;
let current = 0; // the newest walk; an older one stops drawing
let returned = 0;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const doorOf = (username: string) => document.querySelector<HTMLElement>(`[data-door="${CSS.escape(username)}"]`);
const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const soft = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const herPage = () => !document.querySelector("[data-door]") && !!document.querySelector("#top[data-pf-page]");

/** Call from the link's click; the navigation itself is not touched. */
export async function walkIn(username: string) {
  const at = doorOf(username);
  const shown = at?.querySelector("img");
  if (!at || !shown?.complete || !shown.naturalWidth || calm()) return;
  const box = boxOf(at), id = ++current;
  const { photoLight, readable } = await import("./photo-light");
  const img = await readable(shown.currentSrc || shown.src, 250);
  if (!img || id !== current) return;
  const light = photoLight(img);
  if (!light) return;
  last = { username, img };
  document.body.append(light.el);
  const t0 = performance.now();
  let clear = 0;
  const step = (now: number) => {
    const t = Math.max(0, now - t0);
    if (id !== current) return light.end();
    // the light waits for her page, not for its loading shape, but never for long
    if (!clear && t > 900 && (herPage() || t > 3200)) clear = now;
    const v = clear ? (now - clear) / 1000 : 0;
    if (v >= 1) return light.end();
    light.draw(box, soft(t / 900), v ? Math.max(0.001, v * v * (3 - 2 * v)) : 0, t / 1000);
    requestAnimationFrame(step);
  };
  step(t0);
}

/** True while the search page is being drawn for someone who just came back from her page. */
export const comingBack = () => (!!last || Date.now() - returned < 2500) && !calm();

/** Back on the search page: the light gathers into her photo again. */
export async function walkOut(from: string) {
  const door = last;
  last = null;
  if (!door || calm() || !from.endsWith(`/${door.username}`)) return;
  returned = Date.now();
  const id = ++current;
  const { photoLight } = await import("./photo-light");
  const light = photoLight(door.img);
  if (!light) return;
  document.body.append(light.el);
  const t0 = performance.now();
  let from0 = 0, seen = "", since = t0;
  let box: Box = { x: innerWidth * 0.25, y: innerHeight * 0.3, w: innerWidth * 0.5, h: innerWidth * 0.66 };
  const step = (now: number) => {
    if (id !== current) return light.end();
    const card = doorOf(door.username);
    if (card) {
      box = boxOf(card);
      const place = `${Math.round(box.y)},${Math.round(box.w)}`;
      if (place !== seen) { seen = place; since = now; }
    }
    // the list has to be there and still for a moment
    if (!from0 && ((card && box.w > 0 && now - since > 140) || now - t0 > 1400)) from0 = now;
    const p = from0 ? (now - from0) / 850 : 0;
    if (p >= 1 || (from0 && (!card || box.y + box.h < 40 || box.y > innerHeight - 40) && p > 0.35)) return light.end();
    light.draw(box, 1 - soft(p), 0, (now - t0) / 1000);
    requestAnimationFrame(step);
  };
  step(t0);
}
