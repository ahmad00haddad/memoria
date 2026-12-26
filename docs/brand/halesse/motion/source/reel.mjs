// Draws the reel opening and ending frame by frame: node docs/brand/halesse/motion/source/reel.mjs
// Three things stand apart in a sunlit room; from one spot only they line up into the mark.
// opening-see-through.mov then opens the door onto the footage below it; the mp4 files stand alone.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const dir = new URL("../", import.meta.url);
const file = (n) => decodeURIComponent(new URL(n, dir).pathname).replace(/^\/(\w:)/, "$1");
const word = readFileSync(new URL("../logo/wordmark-ar-light.svg", dir), "utf8").replace(/<\?xml[^>]*>/, "");
const light = stripTypeScriptTypes(readFileSync(new URL("../../../../src/lib/room-light.ts", dir), "utf8")).replace(/export /g, "");
const FPS = 30, W = 1080, H = 1920, M = 760, TOP = 520;
const svg = (id, body) => `<svg id="${id}" viewBox="14.75 0 512 512">${body}</svg>`;

const html = `<style>*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;overflow:hidden}
#room{position:absolute;inset:0;background:#FAF7F2;transform-origin:0 0}
canvas{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply}
#mark{position:absolute;left:${(W - M) / 2}px;top:${TOP}px;width:${M}px;height:${M}px;perspective:2000px}
#walk{position:absolute;inset:0;transform-style:preserve-3d}#walk svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#w{position:absolute;left:0;right:0;top:${TOP + M + 60}px;display:grid;place-items:center}#w svg{height:150px;width:auto}</style>
<div id="room"><div id="mark"><div id="walk">
${svg("s3", `<clipPath id="k"><circle id="c" cx="198" cy="440" r="0"/></clipPath><path fill="#EAD2BA" d="M140 262a58 58 0 0 1 116 0V462H140z"/><path clip-path="url(#k)" fill="#EAD2BA" d="M255 262V270C256 372 330 440 470 462H255z"/>`)}
${svg("s2", `<path fill="none" stroke="#2E2622" stroke-width="17" stroke-linecap="round" d="M80 262a118 118 0 0 1 236 0V292"/>`)}
${svg("s1", `<path fill="none" stroke="#2E2622" stroke-width="17" stroke-linecap="round" d="M80 453.5V58.5"/>`)}
</div></div><div id="w">${word}</div><canvas id="light"></canvas></div>
<script>
let queue=[];window.requestAnimationFrame=(f)=>queue.push(f);window.cancelAnimationFrame=()=>{};
${light}
const $=(i)=>document.getElementById(i), cl=(x)=>Math.min(1,Math.max(0,x)), sm=(x)=>{x=cl(x);return x*x*(3-2*x)};
const io=(x)=>{x=cl(x);return x*x*x*(x*(6*x-15)+10)}, out=(x)=>1-(1-cl(x))**4;
let hour=16.2;
roomLight($("light"),{anchor:null,opening:true,wall:.62,hour:()=>hour});
const Z={s1:620,s2:-110,s3:-760};
window.draw=(t,mode)=>{
  const q=queue;queue=[];q.forEach((f)=>f(1+t*1000));
  hour=16.2+t*.32;                                      // the sun moves while we walk
  const e=out((t-.1)/2.5)*.35+io((t-.1)/2.3)*.65, off=1-e;
  $("walk").style.transform="rotateX("+-13*off+"deg) rotateY("+-78*off+"deg)";
  for(const id in Z){const s=$(id);s.style.transform="translateZ("+Z[id]+"px) scale("+(2000-Z[id])/2000+")";
    s.style.filter="blur("+(id==="s2"?0:off*(id==="s1"?9:14))+"px)";s.style.opacity=cl(t/.4)}
  $("c").setAttribute("r",560*out((t-2.05)/1));
  const end=mode==="end", w=end?out((t-2.5)/1):0;
  $("w").style.opacity=w;$("w").style.transform="translateY("+(1-w)*20+"px)";
  if(end)return;
  // through the door: it opens from a slit, then the whole wall comes past
  const u=${M}/512, x0=${(W - M) / 2}+(140-14.75)*u, x1=${(W - M) / 2}+(256-14.75)*u, yt=${TOP}+204*u, yb=${TOP}+462*u, cx=(x0+x1)/2, cy=yt+(yb-yt)*.55;
  const g=io((t-2.95)/.95), s=Math.pow(18,g);
  $("room").style.transform="translate("+(cx+(${W}/2-cx)*g-cx*s)+"px,"+(cy+(${H}/2-cy)*g-cy*s)+"px) scale("+s+")";
  if(mode==="clear"&&t>2.6){const h=(x1-x0)/2*sm((t-2.6)/.45), y=yt+(x1-x0)/2;
    $("room").style.clipPath=h<.5?"none":"path(evenodd,'M0 0H${W}V${H}H0Z M"+(cx-h)+" "+yb+"V"+y+"A"+h+" "+(x1-x0)/2+" 0 0 1 "+(cx+h)+" "+y+"V"+yb+"Z')"}
};
</script>`;

async function film(name, mode, seconds, codec) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on("pageerror", (e) => console.log(name, e.message));
  await page.setContent(html);
  await page.waitForTimeout(400);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", mode === "clear" ? "png" : "mjpeg", "-i", "-", ...codec, file(name)], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < seconds * FPS; i++) {
    await page.evaluate(([t, m]) => window.draw(t, m), [i / FPS, mode]);
    if (!ff.stdin.write(await page.screenshot(mode === "clear" ? { omitBackground: true } : { type: "jpeg", quality: 97 }))) await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  await once(ff, "close");
  await page.close();
}

const mp4 = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "15", "-preset", "slow", "-movflags", "+faststart"];
const browser = await chromium.launch({ channel: "msedge" });
await Promise.all([
  film("opening.mp4", "open", 3.9, mp4),
  film("opening-see-through.mov", "clear", 3.9, ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "8", "-q:v", "14"]),
  film("ending.mp4", "end", 5, mp4),
]);
await browser.close();
