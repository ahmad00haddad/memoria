// Round 11: refined star + four new marks. Run: node build.cjs
const sharp=require('../../../node_modules/sharp'),fs=require('fs');
const S=2*Math.PI/7,C=256,P=(r,a)=>[C+r*Math.sin(a),C-r*Math.cos(a)];
const mv=(p,a,g)=>[p[0]+g*Math.sin(a),p[1]-g*Math.cos(a)];
function rnd(pts,rs){let d='';pts.forEach((p,i)=>{const n=pts.length,a=pts[(i+n-1)%n],b=pts[(i+1)%n];
 const t=q=>{const L=Math.hypot(p[0]-q[0],p[1]-q[1]),k=Math.min(rs[i],L*.45)/L;return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]};
 const s=t(a),e=t(b),f=x=>x.map(v=>v.toFixed(1)).join(' ');d+=(d?'L':'M')+f(s)+'Q'+f(p)+' '+f(e)});return d+'Z'}
const M={
 star:(a,b)=>{let o='';for(let k=0;k<7;k++){const t=k*S,R=k?192:214,r=108,g=k?15:25;
  o+=`<path fill="${k?a:b}" d="${rnd([[C,C],P(r,t-S/2),P(R,t),P(r,t+S/2)].map(p=>mv(p,t,g)),[3,20,6,20])}"/>`}return `<g transform="translate(0 14)">${o}</g>`},
 halves:(a,b)=>`<g transform="translate(512 0) scale(-1 1) rotate(-45 256 256)"><path fill="${b}" d="M126 248a170 170 0 0 1 340 0z"/><path fill="${a}" d="M46 264a170 170 0 0 0 340 0z"/></g>`,
 cradle:(a,b)=>`<circle cx="256" cy="172" r="92" fill="${b}"/><path fill="${a}" d="M56 232H139.500A120 120 0 0 0 372.500 232H456A200 200 0 0 1 56 232z"/>`,
 arch:(a,b)=>`<path fill="${a}" d="M66 456V246a190 190 0 0 1 380 0V456h-32V318a106 106 0 0 0-212 0V456z"/><path fill="${b}" d="M224 456V318a84 84 0 0 1 168 0V456z"/>`,
 quarters:(a,b)=>`<path fill="${a}" d="M56 248V56A192 192 0 0 1 248 248zM264 264H456A192 192 0 0 1 264 456zM248 264V456A192 192 0 0 1 56 264z"/><path fill="${b}" d="M264 248A192 192 0 0 1 456 56V248z"/>`};
const rows=[['star','1','#3A1024','#FF9E7D','#FBF3EC'],['halves','2','#2230D6','#FF8FB8','#F4F2FF'],['cradle','3','#E4412A','#2A0F0C','#FFF1E6'],['arch','4','#0E3B2E','#F2C94C','#F3F1E4'],['quarters','5','#17151C','#B79CFF','#F4F1FA']];
const H=300,W=1500;let o='';
const put=(n,a,b,x,y,s)=>`<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 512 512">${M[n](a,b)}</svg>`;
rows.forEach(([n,t,c,l,p],i)=>{const y=20+i*(H+20),r=(x,w,f,rx=16,yy=y,h=H)=>`<rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
 // colour on colour: base must stay readable on the brand colour
 const onA=n==='cradle'?p:p,onB=n==='cradle'?'#2A0F0C':l;
 o+=r(20,300,p)+put(n,c,l,60,y+40,220);
 o+=r(340,300,c)+put(n,onA,onB,380,y+40,220);
 o+=r(660,150,'#fff')+put(n,'#111','#111',680,y+95,110);
 o+=r(830,150,p)+put(n,c,l,865,y+30,80)+put(n,c,l,889,y+150,32)+put(n,c,l,897,y+225,16);
 o+=`<clipPath id="k${i}"><rect x="1000" y="${y}" width="420" height="${H}" rx="16"/></clipPath><g clip-path="url(#k${i})">${r(1000,420,l,0)}`;
 for(let j=0;j<4;j++)for(let k=0;k<5;k++)o+=put(n,c,(j*5+k)%7===3?p:c,1000+k*88-6,y+j*88-22,78);
 o+='</g>'+`<text x="1460" y="${y+165}" font-size="44" font-weight="700" text-anchor="middle" font-family="Segoe UI" fill="#222">${t}</text>`;
 for(const [m,a,b] of [['light',c,l],['color',onA,onB],['mono','#111','#111']])fs.writeFileSync(`${n}-${m}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${M[n](a,b)}</svg>`)});
const h=20+rows.length*(H+20);
sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}"><rect width="100%" height="100%" fill="#DCDAD6"/>${o}</svg>`)).png().toFile('board.png').then(()=>console.log('ok'));
