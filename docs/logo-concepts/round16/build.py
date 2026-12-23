# Round 16: the earlier upright style, spelled with a kasra that is the light. Run: python build.py
import sys,pathlib; sys.dont_write_bytecode=True
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'brand/halesse/source'))
from text import text,EM,JO; from lettering import *
INK,CLAY,CH,IV='#2E2622','#8A6A54','#C9AC92','#FAF7F2'
def beam(x,y,L,d,w): # a kasra that starts full at the door and thins out to the left
    return f'M{x} {y}C{x-L*.3} {y+d*.32} {x-L*.65} {y+d*.72} {x-L} {y+d}C{x-L*.6} {y+d*.98+w*.35} {x-L*.25} {y+d*.62+w*.8} {x-w*.18} {y+w}Q{x+w*.35} {y+w*.35} {x} {y}Z'
import re
from fontTools.svgLib.path import parse_path
from fontTools.pens.boundsPen import BoundsPen
from lettering import _d
def nodots(g):
    """Drop the contours that sit fully below the baseline (the yeh dots) and return their centre."""
    c=[]
    def one(m):
        x0,k=float(m[1]),float(m[2]); keep=''
        for s in re.findall('M[^M]*',m[3]):
            p=BoundsPen(None); parse_path(s,p); l,bt,r,tp=p.bounds
            if tp<0: c.append((x0+(l+r)/2*k,-(bt+tp)/2*k))
            else: keep+=s
        return m[0].replace(m[3],keep)
    g=re.sub(r'<path transform="translate\((\S+) \S+\) scale\((\S+) \S+\)" d="([^"]+)"/>',one,g)
    return g,(sum(q[0] for q in c)/len(c),sum(q[1] for q in c)/len(c))
def kasra(a,b): # the spelling he asked about, for comparison
    g,W=text('هالس',EM,300,fill=a); ls=text('لس',EM,300)[1]
    return g+f'<path fill="{b}" d="{beam(ls-8,48,150,50,24)}"/>',(0,W)
def yeh(L,d,w):
    def f(a,b):
        g,W=text('هاليس',EM,300,fill=a); g,(x,y)=nodots(g)
        return g+f'<path fill="{b}" d="{beam(x+L*.56,y-d*.42+15,L,d,w)}"/>',(0,W)
    return f
def custom(a,b):
    x=-586; bowl=f'M{x+8.75} 262V304C{x+8.75} 356 {x-42} 384 {x-106} 384C{x-184} 384 {x-240} 356 {x-256} 296C{x-228} 340 {x-182} 358 {x-126} 358C{x-60} 358 {x-8.75} 338 {x-8.75} 296V262Z'
    st=['M-66 176C-20 176 10 204 10 240C10 276 -18 300 -60 300H-146C-168 300 -180 288 -180 266V122','M-66 176C-94 176 -110 206 -110 240C-110 274 -98 300 -76 300C-54 300 -44 274 -44 246C-44 214 -50 176 -66 176',
     'M-262 122V262C-262 286 -274 300 -298 300H-346C-366 300 -378 288 -378 266V206','M-378 266C-378 288 -390 300 -412 300H-436C-456 300 -466 288 -466 268V214','M-466 268C-466 288 -478 300 -496 300C-514 300 -526 288 -526 268V214','M-526 268C-526 288 -538 300 -556 300C-574 300 -586 288 -586 268V214']
    return f'<g transform="translate(0 -300)"><path fill="{a}" d="{bowl}"/><path fill="{a}" d="{_d(st)}"/><path fill="{b}" d="{beam(-300,328,170,52,24)}"/></g>',(-844,20)
V=[kasra,yeh(110,38,22),yeh(190,56,25),custom]
def put(i,cx,base,w,a,b):
    g,(l,r)=V[i](a,b); k=w/(r-l); return f'<g transform="translate({cx-(l+r)/2*k:.1f} {base}) scale({k:.4f})">{g}</g>'
if __name__=='__main__':
    o=''
    for i in range(4):
        x,y=20+i%2*740,20+i//2*350
        o+=f'<rect x="{x}" y="{y}" width="720" height="335" rx="16" fill="{IV}"/>'+put(i,x+360,y+195,440,INK,CLAY)+put(i,x+640,y+290,90,INK,CLAY)+text('?' if i==0 else str(i),JO,30,x+30,y+48,500,fill=CLAY)[0]
        X=20+i*367; o+=f'<rect x="{X}" y="720" width="359" height="360" rx="16" fill="{INK}"/>'+word_en(105,X+179,860,IV,CH,'middle')+put(i,X+179,985,200,IV,CH)
    open('board.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1100"><rect width="100%" height="100%" fill="#DED6CC"/>{o}</svg>')
