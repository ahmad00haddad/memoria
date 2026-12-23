const sharp=require('C:/Users/ahmad/memoria/node_modules/sharp'),fs=require('fs');
const W=1200,rows=[['الحالي','../../../public/brand/mark.svg','../../../public/brand/mark.svg',null],['أ','a-light.svg','a-dark.svg','a-mono.svg'],['ب','b-light.svg','b-dark.svg','b-mono.svg'],['ج','c-light.svg','c-dark.svg','c-mono.svg']];
(async()=>{const comp=[];let bg='';const H=310*rows.length+20;
const add=async(f,s,x,y)=>comp.push({input:await sharp(f,{density:300}).resize(s,s).png().toBuffer(),left:Math.round(x),top:Math.round(y)});
for(let i=0;i<rows.length;i++){const y=20+i*310,[t,l,d,m]=rows[i];
bg+=`<text x="1135" y="${y+155}" font-size="34" text-anchor="middle" font-family="Segoe UI" fill="#1C1613">${t}</text>`;
[['#F8F4EC',20],['#1C1613',300],['#F8F4EC',580]].forEach(([c,x])=>bg+=`<rect x="${x}" y="${y}" width="265" height="290" rx="14" fill="${c}"/>`);
bg+=`<rect x="860" y="${y}" width="210" height="140" rx="14" fill="#F8F4EC"/><rect x="860" y="${y+150}" width="210" height="140" rx="14" fill="#1C1613"/>`;
await add(l,220,42,y+35);await add(d,220,322,y+35);if(m)await add(m,140,642,y+75);
for(const [f,yy] of [[l,y+70],[d,y+220]]){await add(f,64,880,yy-32);await add(f,32,968,yy-16);await add(f,16,1025,yy-8);}}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#E9E1D4"/>${bg}</svg>`)).composite(comp).png().toFile('board.png');})();
