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
ARABIC=['M-66 176C-20 176 10 204 10 240C10 276 -18 300 -60 300H-146C-168 300 -180 288 -180 266V122',
 'M-66 176C-94 176 -110 206 -110 240C-110 274 -98 300 -76 300C-54 300 -44 274 -44 246C-44 214 -50 176 -66 176',
 'M-262 122V262C-262 286 -274 300 -298 300H-346C-366 300 -378 288 -378 266V206','M-378 266C-378 288 -390 300 -412 300H-436C-456 300 -466 288 -466 268V214',
 'M-466 268C-466 288 -478 300 -496 300C-514 300 -526 288 -526 268V214','M-526 268C-526 288 -538 300 -556 300C-574 300 -586 288 -586 268V214']
def _bowl(k,n): # tail of the seen; k = pen width where it leaves the letter, n = fullness at the bottom
    h=k/2; b=384-n; return f'M{-586+h} 262V304C{-586+h} 356 -628 384 -692 384C-770 384 -826 356 -842 296C-814 340 -768 {b} -712 {b}C-646 {b} {-586-h} 338 {-586-h} 296V262Z'
# the two yeh dots written as one quiet dash: the light
DASH='M-262 330C-300 344 -360 352 -452 358H-300C-268 358 -250 346 -250 334Q-252 326 -262 330Z'
DASH_S='M-262 326C-300 338 -350 346 -430 352Q-444 362 -430 364H-300C-262 364 -242 348 -242 332Q-246 320 -262 326Z'
UNDER='M27 237a22 22 0 0 1 44 0V256C71 318 190 338 640 344H27z'
_d=lambda st:''.join(stroke(d,TN,TK) for d in st)
EN_PLAIN,EN_LIT=_d(_latin(295)),_d(_latin(335.3))
AR=(_bowl(TK,21),_d(ARABIC)); AR_S=(_bowl(25,27),''.join(stroke(d,14,25) for d in ARABIC))
def _put(b,l,r,base,size,x,y,anchor):
    k=size*.0033; W=(r-l)*k; x0=x-(W if anchor=='end' else W/2 if anchor=='middle' else 0)
    return f'<g transform="translate({x0-l*k:.2f} {y-base*k:.2f}) scale({k:.5f})">{b}</g>'
def word_en(size,x,y,fill,light=None,anchor='start'):
    return _put((f'<path fill="{light}" d="{UNDER}"/><path fill="{fill}" d="{EN_LIT}"/>' if light else f'<path fill="{fill}" d="{EN_PLAIN}"/>'),-8.75,805,303,size,x,y,anchor)
def word_ar(size,x,y,fill,light=None,anchor='end',small=None):
    """small=True: heavier pen for small sizes. By default it switches on under size 60."""
    s=size<60 if small is None else small
    return _put(f'<path fill="{light or fill}" d="{DASH_S if s else DASH}"/>'+''.join(f'<path fill="{fill}" d="{p}"/>' for p in (AR_S if s else AR)),-842,24 if s else 20,303,size,x,y,anchor)
