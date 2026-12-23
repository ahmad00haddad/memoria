# Builds the final marks, lockups and the identity board. Run: python identity.py, then node render.cjs
from text import *
INK,CLAY,CH,BL,IV='#2E2622','#8A6A54','#C9AC92','#EBDDD1','#FAF7F2'
EM5=EM.replace('400','500')
def ar(s,size,x,y,fill,p=EM,anchor='end'):
    ws=s.split(' '); r=[text(w,p,size,fill=fill) for w in ws]; sp=size*.27
    W=sum(q[1] for q in r)+sp*(len(r)-1); cur=x if anchor=='end' else x+W/2 if anchor=='middle' else x+W; o=''
    for (g,w) in r: cur-=w; o+=f'<g transform="translate({cur:.2f} {y})">{g}</g>'; cur-=sp
    return o,W
def en(s,size,x,y,fill,p=CG,w=400,track=.04,anchor='start'):
    if ' ' in s and True:
        ws=s.split(' '); r=[text(q,p,size,w=w,track=track,fill=fill) for q in ws]; sp=size*.27
        W=sum(q[1] for q in r)+sp*(len(r)-1); cur=x-(W if anchor=='end' else W/2 if anchor=='middle' else 0); o=''
        for g,ww in r: o+=f'<g transform="translate({cur:.2f} {y})">{g}</g>'; cur+=ww+sp
        return o,W
    return text(s,p,size,x,y,w,track,anchor,fill)
def mark(a,b,small=False):
    if small: # sturdier drawing for 32px and below
        return f'<path fill="{b}" d="M196 268a52 52 0 0 1 104 0V300C300 392 366 452 470 470H196z"/><path fill="none" stroke="{a}" stroke-width="36" stroke-linecap="round" d="M132 60V452M132 268a116 116 0 0 1 232 0V304"/>'
    return f'<path fill="{b}" d="M182 262a62 62 0 0 1 124 0V300C306 392 360 448 448 462H182z"/><path fill="none" stroke="{a}" stroke-width="15" stroke-linecap="round" d="M126 57.500V454.500M126 262a118 118 0 0 1 236 0V318"/>'
def put(a,b,x,y,s,small=False): return f'<svg x="{x}" y="{y}" width="{s}" height="{s}" viewBox="0 0 512 512">{mark(a,b,small)}</svg>'
def save(n,w,h,b): open(n+'.svg','w',encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{b}</svg>')
save('mark',512,512,mark(INK,CH)); save('mark-dark',512,512,mark(IV,CH)); save('mark-mono',512,512,mark(INK,INK)); save('mark-small',512,512,mark(INK,CH,True))
save('app-icon',512,512,f'<rect width="512" height="512" fill="{INK}"/>'+put(IV,CH,86,76,350))
def lock(a,b,x,y,lang,k=1):
    t=en('halesse',112*k,x+150*k,y+112*k,a) if lang=='en' else ar('هاليس',100*k,x-150*k,y+112*k,a)
    return put(a,b,x-20*k if lang=='en' else x-140*k,y-8*k,160*k)+t[0]
save('lockup-en',540,170,lock(INK,CH,10,10,'en')); save('lockup-ar',490,190,lock(INK,CH,470,10,'ar'))
W,H=1600,2060; o=''
R=lambda x,y,w,h,f,r=18:f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}"/>'
# 1 hero
o+=R(30,30,760,600,IV)+put(INK,CH,190,110,440)+R(810,30,760,600,INK)+put(IV,CH,1120,95,150)
o+=en('halesse',120,1190,390,IV,anchor='middle')[0]+ar('هاليس',84,1190,500,CH,anchor='middle')[0]
# 2 lockups
o+=R(30,650,500,230,IV)+lock(INK,CH,70,690,'en',.8)+R(550,650,500,230,BL)+lock(INK,CLAY,985,697,'ar',.8)
o+=R(1070,650,500,230,IV)+put(INK,CH,1110,725,80)+put(INK,CH,1240,745,48)+put(INK,CH,1340,749,32,True)+put(INK,CH,1430,757,16,True)
o+=en('80',20,1150,850,CLAY,JO,400,.02,'middle')[0]+en('48',20,1264,850,CLAY,JO,400,.02,'middle')[0]+en('32',20,1356,850,CLAY,JO,400,.02,'middle')[0]+en('16',20,1438,850,CLAY,JO,400,.02,'middle')[0]
# 3 palette
x=30
for n,c,w,t in (('Ivory',IV,440,INK),('Blush',BL,320,INK),('Champagne',CH,280,INK),('Clay',CLAY,220,IV),('Espresso',INK,280,IV)):
    o+=f'<rect x="{x}" y="900" width="{w}" height="200" fill="{c}"/>'+en(n,30,x+24,1040,t)[0]+en(c,20,x+24,1072,t,JO,400,.04)[0]; x+=w
# 4 type
o+=R(30,1120,760,260,IV)+en('The light stays.',84,70,1240,INK)[0]+en('Cormorant Garamond',22,70,1335,CLAY,JO,400,.04)[0]
o+=R(810,1120,760,260,IV)+ar('ضوّ يومك بيضلّ',76,1530,1240,INK)[0]+en('El Messiri',22,1530,1335,CLAY,JO,400,.04,'end')[0]
# 5 applications: app icon, post, phone, card
Y=1400
o+=R(30,Y,370,630,BL)+R(105,Y+205,220,220,INK,50)+put(IV,CH,138,Y+235,154)
o+=f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{IV}"/><stop offset="1" stop-color="{CH}"/></linearGradient><clipPath id="p"><rect x="420" y="{Y}" width="370" height="630" rx="18"/></clipPath></defs>'
o+=f'<g clip-path="url(#p)">{R(420,Y,370,630,CH,0)}<path fill="url(#g)" d="M500 {Y+280}a105 105 0 0 1 210 0V{Y+350}C710 {Y+500} 760 {Y+590} 860 {Y+630}H500z"/></g>'+ar('يومك إله ضوّ',46,605,Y+95,INK,EM5,'middle')[0]
o+=R(810,Y,370,630,INK)+R(865,Y+50,260,530,IV,30)+put(INK,CH,975,Y+75,40)
o+=ar('لاقي مصوّرتك',34,995,Y+175,INK,EM5,'middle')[0]
o+=f'<path fill="{BL}" d="M890 {Y+420}V{Y+260}a50 50 0 0 1 100 0V{Y+420}z"/><path fill="{CH}" d="M1000 {Y+420}V{Y+260}a50 50 0 0 1 100 0V{Y+420}z"/>'+R(890,Y+470,210,56,INK,28)+ar('احجزي يومك',22,995,Y+505,IV,EM5,'middle')[0]
o+=R(1200,Y,370,630,CLAY)+R(1235,Y+110,300,180,IV,6)+put(INK,CH,1345,Y+150,82)+R(1235,Y+330,300,180,INK,6)+en('halesse',44,1385,Y+425,IV,anchor='middle')[0]+ar('هاليس',26,1385,Y+468,CH,anchor='middle')[0]
open('identity.svg','w',encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="100%" height="100%" fill="#DED6CC"/>{o}</svg>')
def L(c):
    v=[int(c[i:i+2],16)/255 for i in (1,3,5)]; v=[q/12.92 if q<=.03928 else ((q+.055)/1.055)**2.4 for q in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
def cr(a,b): a,b=sorted((L(a),L(b)),reverse=True); return round((a+.05)/(b+.05),2)
print('ink/ivory',cr(INK,IV),'clay/ivory',cr(CLAY,IV),'champagne/ivory',cr(CH,IV),'champagne/ink',cr(CH,INK),'ink/blush',cr(INK,BL),'clay/blush',cr(CLAY,BL))
