# Custom Halesse lettering, drawn from scratch: centre-line skeletons plus a pen that is thin on horizontals and full on verticals.
import math
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
def segs(d):
    p=RecordingPen(); parse_path(d,p); cur=None; o=[]
    for op,a in p.value:
        if op=='moveTo': cur=a[0]
        elif op=='lineTo': o.append((cur,a[0])); cur=a[0]
        elif op=='curveTo': o.append((cur,)+a); cur=a[-1]
        elif op=='qCurveTo':
            q=a[0]; o.append((cur,tuple(cur[i]+2/3*(q[i]-cur[i]) for i in (0,1)),tuple(a[1][i]+2/3*(q[i]-a[1][i]) for i in (0,1)),a[1])); cur=a[1]
    return [s for s in o if math.dist(s[0],s[-1])>.01]
def pt(s,t):
    if len(s)==2: return tuple(s[0][i]+(s[1][i]-s[0][i])*t for i in (0,1))
    u=1-t; return tuple(u**3*s[0][i]+3*u*u*t*s[1][i]+3*u*t*t*s[2][i]+t**3*s[3][i] for i in (0,1))
def tan(s,t):
    a,b=pt(s,max(0,t-1e-4)),pt(s,min(1,t+1e-4)); d=math.dist(a,b) or 1; return ((b[0]-a[0])/d,(b[1]-a[1])/d)
def stroke(d,thin,thick,taper=None):
    """Outline of one pen stroke as Bezier curves. taper=(from,to,end width) narrows it towards the end."""
    S=segs(d); L=[math.dist(s[0],s[-1]) for s in S]; T=sum(L); acc=0; left=[];right=[]
    def wid(i,t):
        x,y=tan(S[i],t); w=thin+(thick-thin)*abs(y)**1.6; u=(sum(L[:i])+L[i]*t)/T
        if taper and u>taper[0]:
            k=(u-taper[0])/(1-taper[0]); w=w*(1-k)**taper[1]+taper[2]*(1-(1-k)**taper[1])
        return w/2
    def off(i,t,s): x,y=tan(S[i],t); p=pt(S[i],t); w=wid(i,t); return (p[0]-y*w*s,p[1]+x*w*s)
    for i,sg in enumerate(S):
        n=1 if len(sg)==2 and not taper else 8
        for j in range(n):
            a,b=j/n,(j+1)/n; e=1e-3; h=(b-a)/3
            for s,acc in ((1,left),(-1,right)):
                p,q=off(i,a,s),off(i,b,s); pa,qb=off(i,min(1,a+e),s),off(i,b-e,s)
                acc.append((p,tuple(p[k]+(pa[k]-p[k])/e*h for k in (0,1)),tuple(q[k]-(q[k]-qb[k])/e*h for k in (0,1)),q))
    f=lambda p:f'{p[0]:.2f} {p[1]:.2f}'
    o=f'M{f(left[0][0])}'+''.join(f'C{f(c[1])} {f(c[2])} {f(c[3])}' for c in left)
    r=wid(len(S)-1,1); o+=f'A{r:.2f} {r:.2f} 0 0 0 {f(right[-1][3])}'+''.join(f'C{f(c[2])} {f(c[1])} {f(c[0])}' for c in reversed(right)); r=wid(0,0)
    return o+f'A{r:.2f} {r:.2f} 0 0 0 {f(left[0][0])}Z'
circle=lambda x,y,r:f'M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z'
TN,TK=8,17.5
_e=lambda c:[f'M{c-54} 241H{c+54}',f'M{c+55} 241A55 56 0 1 0 {c} 300C{c+21} 300 {c+38} 291 {c+48} 275']
_s=lambda x:[f'M{x+66} 208C{x+60} 195 {x+49} 188 {x+36} 188C{x+18} 188 {x+6} 199 {x+6} 214C{x+6} 232 {x+21} 238 {x+38} 242.500C{x+56} 247 {x+71} 253 {x+71} 272C{x+71} 289 {x+57} 300 {x+37} 300C{x+20} 300 {x+8} 292 {x+1} 279']
def _latin(down): return [f'M0 72V{down}','M0 237a49 49 0 0 1 98 0V262','M250 244A54 56 0 1 0 142 244A54 56 0 1 0 250 244','M250 194V295','M302 72V295']+_e(404)+_s(490)+_s(590)+_e(746)
ARABIC=['M-62 190C-22 190 4 212 4 246C4 280 -20 300 -56 300H-130C-148 300 -158 290 -158 272V72',
 'M-62 190C-86 190 -99 214 -99 245C-99 276 -89 300 -69 300C-49 300 -42 276 -42 250C-42 222 -46 190 -62 190',
 'M-222 72V272C-222 290 -232 300 -250 300H-300C-314 300 -322 290 -322 272V206','M-322 272C-322 290 -332 300 -350 300H-388C-402 300 -410 291 -410 274V220',
 'M-410 274C-410 291 -418 300 -433 300C-448 300 -458 291 -458 274V220','M-458 274C-458 291 -466 300 -481 300C-496 300 -506 291 -506 274V220']
BOWL='M-497.25 262V304C-497.25 356 -548 384 -612 384C-690 384 -752 356 -772 300C-742 340 -694 358 -632 358C-566 358 -514.75 338 -514.75 296V262Z'
UNDER='M27 237a22 22 0 0 1 44 0V256C71 318 190 338 640 344H27z'
_d=lambda st:''.join(stroke(d,TN,TK) for d in st)
EN_PLAIN,EN_LIT,AR=_d(_latin(295)),_d(_latin(335.3)),_d(ARABIC)+circle(-306,346,10.5)+circle(-338,346,10.5)
def _put(b,l,r,base,size,x,y,anchor):
    k=size*.0033; W=(r-l)*k; x0=x-(W if anchor=='end' else W/2 if anchor=='middle' else 0)
    return f'<g transform="translate({x0-l*k:.2f} {y-base*k:.2f}) scale({k:.5f})">{b}</g>'
def word_en(size,x,y,fill,light=None,anchor='start'):
    return _put((f'<path fill="{light}" d="{UNDER}"/><path fill="{fill}" d="{EN_LIT}"/>' if light else f'<path fill="{fill}" d="{EN_PLAIN}"/>'),-8.75,805,303,size,x,y,anchor)
def word_ar(size,x,y,fill,light=None,anchor='end'):
    return _put(f'<path fill="{light or fill}" d="{BOWL}"/><path fill="{fill}" d="{AR}"/>',-772,12.75,303,size,x,y,anchor)
