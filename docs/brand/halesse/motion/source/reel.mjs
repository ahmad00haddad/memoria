// Draws the reel opening and ending frame by frame: node docs/brand/halesse/motion/source/reel.mjs
// opening.mov has a see-through door, so the footage below it shows through; opening.mp4 and ending.mp4 stand alone.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";

const dir = new URL("../", import.meta.url);
const file = (n) => decodeURIComponent(new URL(n, dir).pathname).replace(/^\/(\w:)/, "$1");
const word = readFileSync(new URL("../logo/wordmark-ar-light.svg", dir), "utf8").replace(/<\?xml[^>]*>/, "");
const FPS = 30, W = 1080, H = 1920;

const html = `<style>*{margin:0}body{width:${W}px;height:${H}px;overflow:hidden}svg#s{position:absolute;inset:0}#w{position:absolute;left:0;right:0;top:1160px;display:grid;place-items:center}#w svg{height:150px;width:auto}</style>
<svg id="s" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
 <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3DFCB"/><stop offset="1" stop-color="#C9A17F"/></linearGradient>
 <clipPath id="k"><circle id="c" cx="198" cy="400" r="0"/></clipPath>
 <mask id="hole"><rect width="${W}" height="${H}" fill="#fff"/><g id="hg"><path id="hp" fill="#000" d="M140 262a58 58 0 0 1 116 0V462H140z"/></g></mask></defs>
 <g mask="url(#hole)" id="m"><rect id="bg" width="${W}" height="${H}" fill="#FAF7F2"/>
 <g class="z"><path clip-path="url(#k)" fill="#C9AC92" d="M140 262a58 58 0 0 1 116 0V270C256 372 330 440 470 462H140z"/>
 <g fill="none" stroke="#2E2622" stroke-width="17" stroke-linecap="round"><path id="a" pathLength="1" stroke-dasharray="1 2" d="M80 453.5V58.5"/><path id="b" pathLength="1" stroke-dasharray="1 2" d="M80 262a118 118 0 0 1 236 0V292"/></g></g></g>
</svg><div id="w">${word}</div>
<script>
const $=(i)=>document.getElementById(i), cl=(x)=>Math.min(1,Math.max(0,x));
const soft=(x)=>{x=cl(x);return x<.5?4*x**3:1-(-2*x+2)**3/2}, out=(x)=>1-(1-cl(x))**4;
window.draw=(t,mode)=>{
  const end=mode==="end", clear=mode==="clear";
  // the line, then the light, then (opening only) the walk through the door
  for(const [id,at] of [["a",0],["b",.25]]){const p=soft((t-at)/.85);$(id).style.strokeDashoffset=1-p;$(id).style.opacity=p>0.002?1:0}
  $("c").setAttribute("r",420*out((t-.75)/1.1));
  const go=end?0:cl((t-1.75)/.85), e=go*go*go*(go*(6*go-15)+10), s=1.15*Math.pow(16,e);
  // the door's middle (198,380) moves to the middle of the screen while it grows
  const x=${W}/2-14, y=end?830:900, px=257+(198-257)*e, py=262+(370-262)*e;
  const tf="translate("+x+" "+y+") scale("+s+") translate("+(-px)+" "+(-py)+")";
  document.querySelector(".z").setAttribute("transform",tf);$("hg").setAttribute("transform",tf);
  $("hp").style.opacity=clear?cl((t-1.7)/.35):0;
  if(!clear&&!end){$("m").style.opacity=1;$("bg").setAttribute("fill","#FAF7F2")}
  const w=end?out((t-1.25)/1):0;$("w").style.opacity=w;$("w").style.transform="translateY("+(1-w)*18+"px)";
};
</script>`;

async function film(name, mode, seconds, codec) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", ...codec, file(name)], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < seconds * FPS; i++) {
    await page.evaluate(([t, m]) => window.draw(t, m), [i / FPS, mode]);
    if (!ff.stdin.write(await page.screenshot({ omitBackground: true }))) await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  await once(ff, "close");
  await page.close();
}

const mp4 = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-movflags", "+faststart"];
const browser = await chromium.launch({ channel: "msedge" });
await Promise.all([
  film("opening.mp4", "open", 2.7, mp4),
  film("opening-see-through.mov", "clear", 2.7, ["-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le", "-alpha_bits", "16"]),
  film("ending.mp4", "end", 3.5, mp4),
]);
await browser.close();
