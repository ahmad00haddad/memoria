# Halesse brand kit. Run: python brand.py && node render.cjs && python pack.py
import json,pathlib
from text import *
from lettering import word_en,word_ar
OUT=pathlib.Path(__file__).resolve().parents[1]
INK,CLAY,CH,BL,IV='#2E2622','#8A6A54','#C9AC92','#EBDDD1','#FAF7F2'
EM5=EM.replace('400','500'); EML=EM.replace('arabic','latin')
CA='@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2'; CL=CA.replace('arabic','latin')
from fontTools.ttLib import TTFont
_cm={}
def has(p,c):
    if p not in _cm: _cm[p]=set(TTFont(ROOT/p).getBestCmap())
    return ord(c) in _cm[p]
def isar(c): return '\u0600'<=c<='\u06ff'
def en(s,size,x,y,fill,p=CG,w=500,track=.02,anchor='start',light=None):
    if s=='halesse': return word_en(size,x,y,fill,light,anchor) # custom lettering
    r=[text(q,p,size,w=w,track=track,fill=fill) for q in s.split(' ')]; sp=size*.27
    W=sum(q[1] for q in r)+sp*(len(r)-1); cur=x-(W if anchor=='end' else W/2 if anchor=='middle' else 0); o=''
    for g,ww in r: o+=f'<g transform="translate({cur:.2f} {y})">{g}</g>'; cur+=ww+sp
    return o
def ar(s,size,x,y,fill,head=True,anchor='end',w=400,light=None):
    if s=='هالِس': return word_ar(size,x,y,fill,light,anchor)
    """Right-to-left line. Latin words are set in the Latin face, punctuation falls back to it too."""
    ws=[]
    for word in s.split(' '):
        runs=[]
        for c in word:
            k=isar(c)
            if runs and runs[-1][0]==k: runs[-1][1]+=c
            else: runs.append([k,c])
        ws.append([text(t,(EM if head else CA) if k else (EML if head and not t[0].isascii() else CG if head and t[0].isalpha() else CL),size,w=None if head and k else (500 if head and t[0].isalpha() else w),fill=fill) if not(head and not k and not t[0].isalpha()) else text(t,EML,size,fill=fill) for k,t in runs])
    sp=size*.27; W=sum(q[1] for r in ws for q in r)+sp*(len(ws)-1); cur=x if anchor=='end' else x+W/2 if anchor=='middle' else x+W; o=''
    for r in ws:
        for g,ww in r: cur-=ww; o+=f'<g transform="translate({cur:.2f} {y})">{g}</g>'
        cur-=sp
    return o
def lines(L,size,x,y,fill,lead=1.75,**k): return ''.join(ar(l,size,x,y+i*size*lead,fill,**k) for i,l in enumerate(L))
LIGHT='M140 262a58 58 0 0 1 116 0V270C256 372 330 440 470 462H140z'
SMALL='M138 270a50 50 0 0 1 100 0V296C238 390 330 440 480 470H138z'
def mark(a,b,small=False):
    if small: return f'<path fill="{b}" d="{SMALL}"/><path fill="none" stroke="{a}" stroke-width="44" stroke-linecap="round" d="M70 60V448M70 268a118 118 0 0 1 236 0V296"/>'
    return f'<path fill="{b}" d="{LIGHT}"/><path fill="none" stroke="{a}" stroke-width="17" stroke-linecap="round" d="M80 58.5V453.5M80 262a118 118 0 0 1 236 0V292"/>'
# ink bounds: x 71.5..470, y 50..462. at() places the mark by its visual box, height h
def at(a,b,x,y,h,small=False): k=h/412; return f'<g transform="translate({x-71.5*k:.2f} {y-50*k:.2f}) scale({k:.4f})">{mark(a,b,small)}</g>'
def mid(a,b,cx,cy,h,small=False): return at(a,b,cx-h*.4836-h*.0,cy-h/2,h,small)
R=lambda x,y,w,h,f,r=0,e='':f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def door(x,y,w,h,f,tail=0):
    r=w/2; t=f'C{x+w} {y+h*.72} {x+w+tail*.45} {y+h*.95} {x+w+tail} {y+h}' if tail else f'V{y+h}'
    return f'<path fill="{f}" d="M{x} {y+r}a{r} {r} 0 0 1 {w} 0{"V"+str(y+h*.42) if tail else ""}{t}H{x}z"/>'
def grad(i,a,b,s=1): return f'<defs><linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="{s}" stop-color="{b}"/></linearGradient></defs>'
def save(rel,w,h,b):
    p=OUT/rel; p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}</svg>',encoding='utf-8')
THEMES={'light':(INK,CH,INK,CLAY),'dark':(IV,CH,IV,CH),'black':('#000','#000','#000','#000'),'white':('#fff','#fff','#fff','#fff')}
def lock_en(a,b,t,x,y,h): return at(a,b,x,y,h)+en('halesse',h*.86,x+h*1.13,y+h*.985,t,track=.03)
def lock_ar(a,b,t,x,y,h): return at(a,b,x-h*.97,y,h)+ar('هالِس',h*.72,x-h*1.24,y+h*.97,t)
def stack(a,b,t,s,cx,y,h): return mid(a,b,cx,y+h/2,h)+en('halesse',h*.62,cx,y+h*1.62,t,track=.04,anchor='middle')+ar('هالِس',h*.36,cx,y+h*2.12,s,anchor='middle')
for n,(a,b,t,s) in THEMES.items():
    save(f'logo/mark-{n}.svg',512,512,mid(a,b,256,256,412)); save(f'logo/horizontal-en-{n}.svg',810,280,lock_en(a,b,t,40,40,200))
    save(f'logo/horizontal-ar-{n}.svg',740,300,lock_ar(a,b,t,700,40,200)); save(f'logo/stacked-{n}.svg',640,600,stack(a,b,t,s,320,40,230))
    g=CLAY if n=='light' else b
    save(f'logo/wordmark-en-{n}.svg',900,360,en('halesse',300,450,270,t,light=b,anchor='middle')); save(f'logo/wordmark-en-plain-{n}.svg',900,320,en('halesse',300,450,270,t,anchor='middle')); save(f'logo/wordmark-ar-{n}.svg',960,360,ar('هالِس',300,480,235,t,light=g,anchor='middle')); save(f'logo/wordmark-ar-small-{n}.svg',960,360,word_ar(300,480,235,t,g,'middle',True))
save('icon/favicon.svg',512,512,mid(INK,CLAY,256,256,440,True)); save('icon/favicon-dark.svg',512,512,mid(IV,CH,256,256,440,True))
save('icon/app-icon.svg',1024,1024,R(0,0,1024,1024,INK)+mid(IV,CH,512,512,560)); save('icon/maskable.svg',1024,1024,R(0,0,1024,1024,INK)+mid(IV,CH,512,512,470))
# photographers' badge and watermark
def badge(l,x,y,k=1): return f'<g transform="translate({x} {y}) scale({k})">{R(0,0,350,110,IV,55)}{at(INK,CLAY,265,28,54,True)}{ar(l,36,242,68,INK,head=False,w=600)}</g>'
save('badge/verified.svg',350,110,badge('مصوّرة موثّقة',0,0)); save('badge/watermark-white.svg',320,120,f'<g opacity=".85">{lock_en("#fff","#fff","#fff",20,20,80)}</g>')
def pattern(w,h,bg,cols,s=120):
    o=R(0,0,w,h,bg); i=0
    for r in range(int(h/s/1.5)+2):
        for c in range(int(w/s)+2): o+=door(c*s-(s/2 if r%2 else 0)+s*.14,r*s*1.5+s*.16,s*.72,s*1.24,cols[(c*2+r*3)%len(cols)])
    return o
save('pattern/doors-light.svg',1600,1200,pattern(1600,1200,IV,[BL,'#F3EAE1',BL,CH])); save('pattern/doors-dark.svg',1600,1200,pattern(1600,1200,INK,['#382F2A','#40362F','#382F2A',CLAY]))
# social
S={}
def post1(): # pronunciation launch
    return R(0,0,1080,1350,IV)+en('halesse',320,540,520,INK,light=CH,anchor='middle')+ar('ها · لِسّ',130,540,790,CLAY,anchor='middle')+ar('اسم جديد، وضوّ جديد ليومك',50,540,960,INK,anchor='middle')+mid(INK,CH,540,1190,80)
def post2():
    return R(0,0,1080,1350,CH)+grad('g2',IV,BL)+door(190,250,420,1100,'url(#g2)',560)+ar('ضوّ يومك بيضلّ',96,985,175,INK)+at(INK,CLAY,235,1235,62,True)
def post3():
    return R(0,0,1080,1350,INK)+grad('g3',CH,INK)+door(560,330,400,1020,'url(#g3)',330)+ar('افتحي بابك',120,985,180,IV)+ar('على عرايس جداد',64,985,280,CH)+lines(['ملفّك ومواعيدك','وحجوزاتك','بمكان واحد'],42,480,1080,IV,anchor='end',head=False)+at(IV,CH,75,95,80)
def story():
    return R(0,0,1080,1920,IV)+grad('g4',CH,BL)+door(230,520,460,960,'url(#g4)',390)+ar('يومك إله ضوّ',128,540,330,INK,anchor='middle')+R(270,1590,540,130,INK,65)+ar('لاقي مصوّرتك',50,540,1672,IV,head=False,anchor='middle',w=600)
def og(): return R(0,0,1200,630,INK)+grad('g5',CH,INK)+door(110,110,250,520,'url(#g5)',330)+en('halesse',150,1110,330,IV,track=.03,anchor='end')+ar('احجزي مصوّرة يومك',54,1110,450,CH)
def cover(): return R(0,0,1640,624,BL)+grad('g6',CH,BL)+door(180,120,270,504,'url(#g6)',420)+stack(INK,CH,INK,CLAY,1180,120,175)
for n,w,h,f in (('post-1-name',1080,1350,post1),('post-2-brides',1080,1350,post2),('post-3-photographers',1080,1350,post3),('story',1080,1920,story),('og-image',1200,630,og),('facebook-cover',1640,624,cover)): S[n]=(w,h,f); save(f'social/{n}.svg',w,h,f())
save('social/avatar.svg',1080,1080,R(0,0,1080,1080,INK)+mid(IV,CH,540,540,500))
# print card 85x55mm plus 3mm bleed at 20 units/mm
save('print/card-front.svg',1820,1220,R(0,0,1820,1220,IV)+mid(INK,CH,910,610,430))
save('print/card-back.svg',1820,1220,R(0,0,1820,1220,INK)+en('halesse',300,910,600,IV,light=CH,anchor='middle')+ar('هالِس',130,910,890,CH,anchor='middle'))
# animated logo: the arch draws, then the light pours out of the door
(OUT/'motion').mkdir(exist_ok=True)
(OUT/'motion/logo-animated.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Halesse"><style>
.s{{stroke-dasharray:1;animation:d 1.1s cubic-bezier(.6,0,.2,1) both}}.a{{animation-delay:.35s}}.c{{r:420px;animation:l 1.2s 1.05s cubic-bezier(.2,.7,.2,1) both}}
@keyframes d{{from{{stroke-dashoffset:1;opacity:0}}5%{{opacity:1}}to{{stroke-dashoffset:0}}}}@keyframes l{{from{{r:0px}}to{{r:420px}}}}
@media (prefers-reduced-motion:reduce){{.s,.c{{animation:none}}}}</style><g transform="translate(-14.75 0)"><clipPath id="k"><circle class="c" cx="198" cy="262" r="420"/></clipPath><path clip-path="url(#k)" fill="{CH}" d="{LIGHT}"/><g fill="none" stroke="{INK}" stroke-width="17" stroke-linecap="round"><path class="s" pathLength="1" d="M80 453.5V58.5"/><path class="s a" pathLength="1" d="M80 262a118 118 0 0 1 236 0V292"/></g></g></svg>''',encoding='utf-8')
(OUT/'tokens').mkdir(exist_ok=True)
C={'ivory':IV,'blush':BL,'champagne':CH,'clay':CLAY,'espresso':INK}
(OUT/'tokens/tokens.css').write_text(':root{\n'+''.join(f'  --h-{k}:{v};\n' for k,v in C.items())+"  --h-text:var(--h-espresso);\n  --h-text-soft:var(--h-clay); /* on ivory only */\n  --h-font-display:'Cormorant Garamond','El Messiri',serif;\n  --h-font-display-ar:'El Messiri','Cormorant Garamond',serif;\n  --h-font-body:'Cairo',sans-serif;\n  --h-radius-door:999px 999px 0 0;\n}\n",encoding='utf-8')
(OUT/'tokens/tokens.json').write_text(json.dumps({'color':C,'font':{'display':'Cormorant Garamond','displayAr':'El Messiri','body':'Cairo'}},indent=2))
