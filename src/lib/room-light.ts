// Real light instead of a drawn one: the sun comes through a window shaped like Halesse's door and lies across the
// whole scene, photo and words included, with an olive branch moving in it. It is one soft canvas multiplied over the page.
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `precision highp float;
uniform vec2 R; uniform float T,K,S,O,D,W,E; uniform vec2 C,P; uniform vec3 lit,shade; uniform sampler2D B;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
// the door: a half circle over a tall opening, in door halves
float door(vec2 q){ float d=q.y<0.?length(q)-1.:abs(q.x)-1.; return max(d,q.y-3.3); }
// the thin line of the mark, standing in the window
float line(vec2 q){
  float a=abs(q.x+.66)+max(0.,-q.y-1.4)*9.;
  vec2 c=q-vec2(0.,.62); float b=c.y<0.?abs(length(c)-.66):(c.x>0.&&c.y<.55?abs(c.x-.66):9.);
  return min(a,b);
}
float leaf(vec2 u,float blur){
  float s=0.;
  for(int i=0;i<9;i++){ float a=float(i)*2.4; s+=texture2D(B,u+vec2(cos(a),sin(a))*sqrt(float(i)/9.)*blur,1.+blur*60.).r; }
  return s/9.;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  vec2 w=(p-C-P)/W;
  vec2 q=vec2(w.x-K*w.y,w.y/S);
  float far=clamp((q.y+1.)/4.3,0.,1.);
  vec2 o=vec2(q.x/max(O,.015),q.y);
  float d=door(o)*mix(1.,O,.7);
  float soft=mix(.035,.2,far);
  float L=1.-smoothstep(-soft,soft,d);
  L*=mix(1.,smoothstep(.0,.05+soft*.55,line(o)),.62*(1.-far*.45));
  // two depths of the same tree: one near the glass, one further out and softer, each on its own wind
  float g=sin(T*.5)+.5*sin(T*1.13+1.7);
  vec2 u=q*vec2(.27,.27); float r=.035*g; 
  vec2 n=u+vec2(.62,.42); n=mat2(cos(r),-sin(r),sin(r),cos(r))*(n-vec2(1.,0.))+vec2(1.,0.)+vec2(.006*sin(T*1.9+q.y*3.),.005*sin(T*1.4+q.x*4.));
  float r2=-.045*sin(T*.37+.8);
  vec2 m=u*.62+vec2(.44,.5); m=mat2(cos(r2),-sin(r2),sin(r2),cos(r2))*(m-vec2(1.,0.))+vec2(1.,0.);
  L*=1.-.86*leaf(n,mix(.003,.014,far));
  L*=1.-.5*leaf(m,.03);
  // light that has bounced around the room
  float bounce=exp(-max(d,0.)*1.1)*.3*O;
  float V=clamp(L+bounce*(1.-L),0.,1.);
  vec3 col=mix(shade,lit,V);
  col+=vec3(.04,.004,-.036)*4.*L*(1.-L);            // the warm edge every real shadow has
  float fade=(D>1.5?1.:smoothstep(0.,.15,p.y/R.y))*(1.-smoothstep(D>1.5?.8:.72,1.,p.y/R.y));
  fade=max(fade,E);
  float dust=(hash(gl_FragCoord.xy)-.5)*.012*(1.-E*.7);
  if(D>.5) gl_FragColor=vec4(max(vec3(1.,.8,.62)*V*V*.4+dust*.5,0.)*fade,1.);
  else gl_FragColor=vec4(mix(vec3(1.),min(col,1.)+dust,fade),1.);
}`;

/** An olive branch in ink: long narrow leaves in pairs, off a few thin twigs. */
function olive() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = g.strokeStyle = "#fff";
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const twig = (x: number, y: number, a: number, len: number, depth: number) => {
    const steps = Math.round(len / 26);
    for (let i = 0; i < steps; i++) {
      const nx = x + Math.cos(a) * 26, ny = y + Math.sin(a) * 26;
      g.lineWidth = Math.max(2, (depth ? 4 : 8) * (1 - i / steps));
      g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
      x = nx; y = ny; a += (rnd() - 0.47) * 0.16;
      if (!depth && i > 3 && i % 6 === 2) twig(x, y, a + (i % 12 === 2 ? 0.75 : -0.7), len * (0.34 + rnd() * 0.2), 1);
      if (i > 1 || depth) for (const side of [-1, 1]) {
        if (rnd() < 0.18) continue;
        const b = a + side * (0.55 + rnd() * 0.5), l = 62 + rnd() * 44, w = 7 + rnd() * 6;
        g.save(); g.translate(x, y); g.rotate(b); g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(l * 0.45, -w * 1.7, l, 0); g.quadraticCurveTo(l * 0.5, w * 1.5, 0, 0); g.fill(); g.restore();
      }
    }
  };
  twig(1030, 60, 2.75, 820, 0);
  twig(1040, 330, 2.95, 560, 0);
  twig(800, -20, 2.2, 470, 0);
  return c;
}

type Tone = { lit: number[]; shade: number[] };
const TONES: [number, Tone][] = [
  [4, { lit: [1, 0.93, 0.84], shade: [0.86, 0.805, 0.775] }],
  [6.5, { lit: [1, 0.955, 0.915], shade: [0.885, 0.828, 0.805] }],
  [12, { lit: [1, 0.99, 0.965], shade: [0.9, 0.855, 0.81] }],
  [17.3, { lit: [1, 0.925, 0.815], shade: [0.87, 0.785, 0.73] }],
  [20, { lit: [1, 0.93, 0.84], shade: [0.86, 0.805, 0.775] }],
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the light falls and what colour it is, at an hour in Amman (0 to 24). */
export function sunAt(hour: number) {
  const i = TONES.findIndex(([h]) => h > hour);
  const [a, b] = i <= 0 ? [TONES[TONES.length - 1], TONES[TONES.length - 1]] : [TONES[i - 1], TONES[i]];
  const t = a === b ? 0 : (hour - a[0]) / (b[0] - a[0]);
  const at = (k: keyof Tone) => a[1][k].map((v, j) => mix(v, b[1][k][j], t));
  const up = hour > 5 && hour < 19 ? (hour - 5) / 14 : 0.36; // after dark it is a lamp, and a lamp stays put
  return { lit: at("lit"), shade: at("shade"), lean: mix(0.62, -0.62, up), long: 1 + Math.abs(up - 0.5) * 0.55, across: mix(0.1, -0.1, up) };
}

const HELD: Record<string, number> = { dawn: 6.5, day: 12, dusk: 17.3, night: 21 };
export function hourNow() {
  const held = new URLSearchParams(location.search).get("light");
  if (held) return HELD[held] ?? (Number(held) || 12);
  return (Date.now() / 3.6e6 + 3) % 24;
}

/** Lights the element the canvas fills. `anchor` is the element the light is aimed at; `opening` swings the door open first; `wall` lights a whole wall, with a window that wide. */
export function roomLight(canvas: HTMLCanvasElement, { anchor, opening = false, night = false, wall, hour = hourNow }: { anchor?: Element | null; opening?: boolean; night?: boolean; wall?: number; hour?: () => number } = {}) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return () => {};
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return () => {};
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, olive());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { R: u("R"), T: u("T"), K: u("K"), S: u("S"), O: u("O"), D: u("D"), W: u("W"), E: u("E"), C: u("C"), P: u("P"), lit: u("lit"), shade: u("shade") };

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // everything here is soft, so a quarter of the pixels is enough
  const scale = 0.5;
  const to = { x: 0, y: 0 }, at = { x: 0, y: 0 };
  let raf = 0, seen = true, start = 0, box = { w: 0, h: 0, cx: 0, cy: 0, half: 0 };
  const size = () => {
    const r = canvas.getBoundingClientRect(), a = anchor?.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * scale));
    canvas.height = Math.max(1, Math.round(r.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    const wide = r.width > 900;
    const half = wall ? r.width * wall : wide ? Math.min(r.height * 0.36, r.width * 0.2) : r.width * 0.46;
    box = {
      w: r.width, h: r.height, half,
      cx: a ? a.left - r.left + a.width * (wide ? 1.25 : 0.95) : r.width / 2,
      cy: a ? a.top - r.top + a.height * (wide ? 0.3 : 0.22) : r.height * 0.4,
    };
  };
  const draw = (now: number) => {
    start ||= now;
    const sec = (now - start) / 1000, s = sunAt(night ? 21 : hour());
    const p = opening && !still ? Math.min(1, sec / 2.6) : 1;
    at.x += (to.x - at.x) * 0.05;
    at.y += (to.y - at.y) * 0.05;
    gl.uniform2f(U.R, canvas.width, canvas.height);
    gl.uniform1f(U.T, still ? 2 : sec + 2);
    gl.uniform1f(U.K, s.lean);
    gl.uniform1f(U.S, s.long);
    gl.uniform1f(U.O, 1 - (1 - p) ** 3);
    gl.uniform1f(U.D, night ? 2 : document.documentElement.classList.contains("dark") ? 1 : 0);
    gl.uniform1f(U.W, box.half * scale);
    gl.uniform1f(U.E, wall ? 1 : 0);
    gl.uniform2f(U.C, (box.cx + s.across * box.w) * scale, box.cy * scale);
    gl.uniform2f(U.P, at.x * scale, at.y * scale);
    gl.uniform3fv(U.lit, s.lit);
    gl.uniform3fv(U.shade, s.shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
    raf = seen && !still ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { to.x = (e.clientX / innerWidth - 0.5) * -46; to.y = (e.clientY / innerHeight - 0.5) * -26; } };
  const ro = new ResizeObserver(() => { size(); wake(); });
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
  ro.observe(canvas);
  io.observe(canvas);
  if (!still) addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    removeEventListener("pointermove", move);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
