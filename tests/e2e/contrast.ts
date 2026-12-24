import type { Page } from "@playwright/test";

export type Weak = Record<string, number>; // «النص» ← نسبة التباين، للنصوص تحت الحد فقط

/** نصوص الصفحة الظاهرة التي تباينها أقل من WCAG AA (4.5، أو 3 للكبير). فوق صورة أو تدرّج لا تُحسب. */
export function weakText(page: Page): Promise<Weak> {
  return page.evaluate(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    const cache = new Map<string, number[]>();
    const rgba = (c: string) => {
      let v = cache.get(c);
      if (!v) { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255]; cache.set(c, v); }
      return v;
    };
    const over = (f: number[], b: number[]) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
    const lum = (c: number[]) => { const [r, g, b] = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const out: Record<string, number> = {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const raw = walker.currentNode.textContent!.replace(/\s+/g, " ").trim();
      const el = walker.currentNode.parentElement!;
      if (raw.length < 2 || el.closest("script,style,noscript,svg,[aria-hidden=true]")) continue;
      const box = el.getBoundingClientRect(), cs = getComputedStyle(el);
      if (box.width < 2 || box.height < 2 || cs.visibility !== "visible" || cs.clipPath === "inset(50%)") continue;
      const layers: number[][] = [];
      let alpha = 1, skip = false;
      for (let n: Element | null = el; n; n = n.parentElement) {
        const s = getComputedStyle(n);
        alpha *= Number(s.opacity);
        if (s.backgroundImage !== "none") { skip = true; break; }
        const bg = rgba(s.backgroundColor);
        if (bg[3] > 0) layers.push(bg);
        if (bg[3] >= 0.999) break;
        // طبقة صورة مطلقة وراء النص
        if (n.parentElement && [...n.parentElement.children].some((k) => k !== n && getComputedStyle(k).position === "absolute" && (k.matches("img,video,picture") || k.querySelector(":scope > img, :scope > video")))) { skip = true; break; }
      }
      if (skip || alpha < 0.05) continue;
      const bg = layers.reverse().reduce((b, l) => over(l, b), [255, 255, 255, 1]);
      const c = rgba(cs.color), fg = over([c[0], c[1], c[2], c[3] * alpha], bg);
      const [a, b] = [lum(fg), lum(bg)];
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const px = parseFloat(cs.fontSize), need = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5;
      if (ratio >= need) continue;
      const key = raw.replace(/Memoria|Halesse|ميموريا|هالِس/gi, "§").replace(/e2e[abc]-/g, "e2e-").replace(/[\d٠-٩]+/g, "#").slice(0, 60);
      out[key] = Math.min(out[key] ?? 99, Math.round(ratio * 100) / 100);
    }
    return out;
  });
}

/** نص ضعيف جديد، أو صار أضعف مما كان. */
export const worse = (before: Weak, now: Weak) =>
  Object.entries(now).filter(([k, r]) => before[k] === undefined || r < before[k] - 0.05).map(([k, r]) => `${r} (was ${before[k] ?? "ok"}): ${k}`);
