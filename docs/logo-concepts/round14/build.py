# Round 14: directions for the Arabic word only. Run: python build.py
import sys,pathlib; sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'brand/halesse/source')); sys.dont_write_bytecode=True
from lettering import *
from text import text,JO
INK,CLAY,CH,IV='#2E2622','#8A6A54','#C9AC92','#FAF7F2'
def build(st,bowl,dots,a,b,n=TN,k=TK,light=''): return f'<path fill="{b}" d="{bowl}{light}"/><path fill="{a}" d="'+''.join(stroke(s,n,k) for s in st)+''.join(circle(*q) for q in dots)+'"/>'
HE=ARABIC[:2]
def bowl(x,y=262,w=1): # bowl hanging from the vertical at x
    f=lambda dx:x+dx*w; return f'M{x+8.75} {y}V304C{x+8.75} 356 {f(-42)} 384 {f(-106)} 384C{f(-184)} 384 {f(-246)} 356 {f(-266)} 300C{f(-236)} 340 {f(-188)} 358 {f(-126)} 358C{f(-60)} 358 {x-8.75} 338 {x-8.75} 296V{y}Z'
V={}
V[0]=lambda a,b:build(ARABIC,BOWL,[(-306,346,10.5),(-338,346,10.5)],a,b)
# 1 lower and rounder: short uprights, open spacing, arched teeth
V[1]=lambda a,b:build(['M-66 176C-20 176 10 204 10 240C10 276 -18 300 -60 300H-146C-168 300 -180 288 -180 266V122','M-66 176C-94 176 -110 206 -110 240C-110 274 -98 300 -76 300C-54 300 -44 274 -44 246C-44 214 -50 176 -66 176',
 'M-262 122V262C-262 286 -274 300 -298 300H-346C-366 300 -378 288 -378 266V206','M-378 266C-378 288 -390 300 -412 300H-436C-456 300 -466 288 -466 268V214','M-466 268C-466 288 -478 300 -496 300C-514 300 -526 288 -526 268V214','M-526 268C-526 288 -538 300 -556 300C-574 300 -586 288 -586 268V214'],bowl(-586),[(-360,350,12),(-396,350,12)],a,b)
# 2 the heh is the door: same arch as the mark, light standing inside
V[2]=lambda a,b:build(['M8 280V234A59 59 0 0 0 -110 234V295','M8 280C8 293 0 300 -14 300H-152C-170 300 -180 290 -180 272V72','M-244 72V272C-244 290 -254 300 -272 300H-322C-336 300 -344 290 -344 272V206','M-344 272C-344 290 -354 300 -372 300H-410C-424 300 -432 291 -432 274V220','M-432 274C-432 291 -440 300 -455 300C-470 300 -480 291 -480 274V220','M-480 274C-480 291 -488 300 -503 300C-518 300 -528 291 -528 274V220'],bowl(-528),[(-328,346,10.5),(-360,346,10.5)],a,b,light='M-78 300V236a27 27 0 0 1 54 0V300z')
# 3 calligraphic: more contrast, leaning curved uprights, longer light
V[3]=lambda a,b:build(['M-58 190C-18 188 10 210 10 244C10 278 -18 300 -56 300H-132C-150 300 -160 288 -161 268C-164 200 -168 130 -182 62','M-58 190C-88 192 -104 220 -102 250C-100 280 -88 300 -70 300C-50 300 -42 276 -44 250C-46 216 -48 190 -60 190',
 'M-246 62C-232 130 -228 200 -228 262C-228 288 -240 300 -262 300H-306C-322 300 -330 290 -332 272C-333 250 -335 228 -342 200','M-332 272C-332 290 -344 300 -362 300H-396C-412 300 -421 291 -422 274C-423 256 -425 238 -431 216','M-422 274C-422 291 -432 300 -447 300C-462 300 -471 291 -472 274C-473 256 -475 238 -481 216','M-472 274C-472 291 -482 300 -497 300C-512 300 -520 291 -521 274C-522 256 -524 238 -530 216'],bowl(-521,268,1.32),[(-312,348,11.5),(-348,348,11.5)],a,b,5.5,21)
W,H=1500,1130; o=''
def cell(i,x,y):
    s=.7*(.9 if i in (1,3) else 1); dx=(385+(30 if i==1 else 45 if i==3 else 10 if i==2 else 0))*s
    return f'<rect x="{x}" y="{y}" width="720" height="355" rx="16" fill="{IV}"/><g transform="translate({x+360+dx:.1f} {y+22}) scale({s:.3f})">{V[i](INK,CLAY)}</g><g transform="translate({x+690} {y+288}) scale(.13)">{V[i](INK,CLAY)}</g>'+text(str(i) if i else 'now',JO,30,x+30,y+48,500,fill=CLAY)[0]
for i,x,y in ((0,20,20),(1,760,20),(2,20,390),(3,760,390)): o+=cell(i,x,y)
o+=f'<rect x="20" y="760" width="1460" height="350" rx="16" fill="{INK}"/>'
for i,x in ((1,60),(2,540),(3,1020)): o+=word_en(135,x+20,905,IV,CH)+f'<g transform="translate({x+370} {935}) scale(.34)">{V[i](IV,CH)}</g>'+text(str(i),JO,24,x+20,1080,500,fill=CH)[0]
open('board.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><rect width="100%" height="100%" fill="#DED6CC"/>{o}</svg>')
for i in (1,2,3):
    for n,a,b in (('light',INK,CLAY),('dark',IV,CH)): open(f'ar-{i}-{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-900 30 940 390">{V[i](a,b)}</svg>')
