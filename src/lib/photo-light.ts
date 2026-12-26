// A photograph that turns into light, and light that turns into a page.
// burn 0 to 1: her bright parts go first, spill out of the door in rays, and fill the screen.
// develop 0 to 1: the light clears the way a print comes up in the tray, dark parts first.
const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `precision highp float;
uniform vec2 R; uniform vec4 X; uniform float A,b,v,T; uniform sampler2D I;
const vec3 IV=vec3(.98,.968,.949);
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 cover(vec2 u,float a){ float k=a/A; u-=.5; if(k>1.)u.y/=k; else u.x*=k; return texture2D(I,u+.5).rgb; }
vec3 photo(vec2 p){ return cover((p-X.xy)/X.zw,X.z/X.w); }
float door(vec2 p){ float r=X.z*.5; vec2 c=p-X.xy-vec2(r); float d=c.y<0.?length(c)-r:abs(c.x)-r; return max(d,p.y-X.y-X.w); }
float luma(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);
  float diag=length(R), d=door(p), in_=1.-smoothstep(-.75,.75,d);
  float n=noise(p/R.y*3.+T*.25);
  if(v>0.){
    vec3 g=cover(p/R,R.x/R.y); float m=luma(g)*.62+n*.38;
    float a=smoothstep(v*1.4-.4,v*1.4,m+.0001);
    vec3 ghost=mix(IV,luma(g)*vec3(.86,.66,.50)+vec3(.19,.135,.10),.5*sin(3.1416*min(v*1.25,1.)));
    gl_FragColor=vec4(ghost*a,a); return;
  }
  float th=mix(.8,-.12,b);
  vec2 src=X.xy+X.zw*vec2(.5,.34);
  vec3 ray=vec3(0.); float w=1.,sum=0.; float j=hash(gl_FragCoord.xy);
  for(int i=0;i<30;i++){
    vec2 q=mix(p,src,(float(i)+j)/30.*.94);
    if(door(q)<0.){ vec3 c=photo(q); ray+=c*smoothstep(th,th+.22,luma(c))*w; }
    sum+=w; w*=.965;
  }
  ray=ray/sum*vec3(1.12,1.,.86)*b*(3.4+5.*b);
  float hot=smoothstep(0.,1.,b);
  vec3 im=photo(p); float h=smoothstep(th,th+.35,luma(im));
  im=mix(im,1.-exp(-im*(1.+9.*hot)),hot); im=mix(im,IV,h*hot);
  float flood=smoothstep(0.,1.,(b-.42)*2.6-max(d,0.)/diag*1.15+(n-.5)*.22);
  float beam=1.-exp(-luma(ray)*1.5);
  // the room goes dim round her photo first, so its light can be seen leaving
  float dim=smoothstep(0.,.05,b);
  vec3 room=mix(vec3(.74,.645,.575),vec3(.63,.53,.465),smoothstep(0.,.8,max(d,0.)/diag));
  float a=max(max(in_,dim),flood);
  vec3 c=mix(mix(mix(room,vec3(1.,.955,.89),beam),im+ray*.35,in_),IV,flood);
  gl_FragColor=vec4(min(c,1.)*a,a);
}`;

export type Box = { x: number; y: number; w: number; h: number };

/** Loads the photo so the graphics card may read it; null when it can't be, and then the page simply changes as usual. */
export function readable(src: string, ms: number) {
  return new Promise<HTMLImageElement | null>((done) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => done(img);
    img.onerror = () => done(null);
    setTimeout(() => done(null), ms);
    img.src = src;
  });
}

export function photoLight(img: HTMLImageElement) {
  const el = document.createElement("canvas");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:9000;pointer-events:none";
  const W = innerWidth, H = innerHeight;
  const scale = Math.min(devicePixelRatio, 2, Math.sqrt(1.3e6 / (W * H)));
  el.width = Math.round(W * scale);
  el.height = Math.round(H * scale);
  const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  } catch {
    return null; // the photo's host does not allow it
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = { X: u("X"), b: u("b"), v: u("v"), T: u("T") };
  gl.uniform2f(u("R"), el.width, el.height);
  gl.uniform1f(u("A"), img.naturalWidth / img.naturalHeight);
  return {
    el,
    draw(box: Box, burn: number, develop: number, t: number) {
      gl.uniform4f(U.X, box.x * scale, box.y * scale, box.w * scale, box.h * scale);
      gl.uniform1f(U.b, burn);
      gl.uniform1f(U.v, develop);
      gl.uniform1f(U.T, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    end() {
      el.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
