// Round 12: star + arch developed into marks with one memorable twist. Run: node build.cjs
const sharp=require('../../../node_modules/sharp'),fs=require('fs');
const S=2*Math.PI/7,f=p=>p.map(v=>v.toFixed(1)).join(' ');
const P=(c,r,a)=>[c[0]+r*Math.sin(a),c[1]-r*Math.cos(a)],mv=(p,a,g)=>[p[0]+g*Math.sin(a),p[1]-g*Math.cos(a)];
function rnd(pts,rs){let d='';pts.forEach((p,i)=>{const n=pts.length,a=pts[(i+n-1)%n],b=pts[(i+1)%n];
 const t=q=>{const L=Math.hypot(p[0]-q[0],p[1]-q[1]),k=Math.min(rs[i],L*.45)/L;return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]};
 d+=(d?'L':'M')+f(t(a))+'Q'+f(p)+' '+f(t(b))});return d+'Z'}
const M={
 // seven stones make one arch; the keystone is lit and stands taller
 keystone:(a,b)=>{const c=[256,290],h=Math.PI/14,G=6.5;let o='';for(let k=-3;k<=3;k++){const t=k*Math.PI/7,R=k?200:246,r=k?92:74,e=x=>G/x;
  const p=(x,s)=>f(P(c,x,t+s*(h-e(x))));let d;
  if(Math.abs(k)===3){const s=Math.sign(k),X=v=>256+s*v,sw=s>0?1:0;d=`M${p(r,-s)}L${p(R,-s)}A${R} ${R} 0 0 ${sw} ${X(R)} 290V420H${X(r)}V290A${r} ${r} 0 0 ${1-sw} ${p(r,-s)}Z`}
  else d=`M${p(r,-1)}L${p(R,-1)}A${R} ${R} 0 0 1 ${p(R,1)}L${p(r,1)}A${r} ${r} 0 0 0 ${p(r,-1)}Z`;
  o+=`<path fill="${k?a:b}" d="${d}"/>`}return o},
 // seven-point star; one facet has left it
 escape:(a,b)=>{const c=[222,290];let o='';for(let k=0;k<7;k++){const t=(k+.5)*S+.14,lit=k===0,g=lit?100:13;
  o+=`<path fill="${lit?b:a}" d="${rnd([c,P(c,112,t-S/2),P(c,186,t),P(c,112,t+S/2)].map(p=>mv(p,t,g)),[3,18,7,18])}"/>`}return o},
 // open arch, light falling out of the door
 light:(a,b)=>`<path fill="${a}" d="M96 372V200a160 160 0 0 1 320 0V372H380V244a78 78 0 0 0-156 0V372z"/><path fill="${b}" d="M240 244a62 62 0 0 1 124 0V372L250 488H56L240 372z"/>`};
const rows=[['keystone','1','#3A1024','#FF8A66','#FBF3EC'],['escape','2','#1E2A78','#FF7A59','#F3F1FB'],['light','3','#0E3B2E','#F2C94C','#F3F1E4']];
const wrap=(n,a,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${M[n](a,b)}</svg>`;
const H=340,h=20+rows.length*(H+20);let o='<filter id="bl"><feGaussianBlur stdDeviation="7"/></filter>';
const put=(n,a,b,x,y,s,e='')=>`<g ${e}><svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 512 512">${M[n](a,b)}</svg></g>`;
rows.forEach(([n,t,c,l,p],i)=>{const y=20+i*(H+20),r=(x,w,q)=>`<rect x="${x}" y="${y}" width="${w}" height="${H}" rx="16" fill="${q}"/>`;
 o+=r(20,340,p)+put(n,c,l,60,y+40,260)+r(380,340,c)+put(n,p,l,420,y+40,260)+r(740,220,'#fff')+put(n,'#111','#111',770,y+90,160)
 +r(980,220,p)+put(n,c,l,1010,y+90,160,'filter="url(#bl)"')+r(1220,130,p)+put(n,c,l,1253,y+40,64)+put(n,c,l,1269,y+160,32)+put(n,c,l,1277,y+260,16)
 +`<text x="1400" y="${y+185}" font-size="44" font-weight="700" text-anchor="middle" font-family="Segoe UI" fill="#222">${t}</text>`;
 for(const [m,a,b] of [['light',c,l],['color',p,l],['mono','#111','#111']])fs.writeFileSync(`${n}-${m}.svg`,wrap(n,a,b))});
sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1450" height="${h}"><rect width="100%" height="100%" fill="#DCDAD6"/>${o}</svg>`)).png().toFile('board.png').then(()=>console.log('ok'));
