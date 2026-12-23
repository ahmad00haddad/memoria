# Round 17: the calm upright letters developed; the alef and lam become the door. Run: python build.py
import sys,pathlib; sys.dont_write_bytecode=True
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[2]/'brand/halesse/source'))
from text import text,JO; from lettering import stroke,word_en,UNDER
INK,CLAY,CH,IV='#2E2622','#8A6A54','#C9AC92','#FAF7F2'
def word(a,b,mode,n=8,k=17.5):
    R=k*.6; g=0 if mode=='beam' else 26; top=122 if mode=='beam' else 104; h=k/2; x=-586-g; s=lambda v:v-g
    bowl=f'M{x+h} 262V304C{x+h} 356 {x-42} 384 {x-106} 384C{x-184} 384 {x-240} 356 {x-256} 296C{x-228} 340 {x-182} {384-n*3.2} {x-126} {384-n*3.2}C{x-60} {384-n*3.2} {x-h} 338 {x-h} 296V262Z'
    st=[f'M-66 176C-20 176 10 204 10 240C10 276 -18 300 -60 300H-146C-168 300 -180 288 -180 266V{top}','M-66 176C-94 176 -110 206 -110 240C-110 274 -98 300 -76 300C-54 300 -44 274 -44 246C-44 214 -50 176 -66 176',
     f'M{s(-262)} {top}V262C{s(-262)} 286 {s(-274)} 300 {s(-298)} 300H{s(-346)}C{s(-366)} 300 {s(-378)} 288 {s(-378)} 266V206',
     f'M{s(-378)} 266C{s(-378)} 288 {s(-390)} 300 {s(-412)} 300H{s(-436)}C{s(-456)} 300 {s(-466)} 288 {s(-466)} 268V214',
     f'M{s(-466)} 268C{s(-466)} 288 {s(-478)} 300 {s(-496)} 300C{s(-514)} 300 {s(-526)} 288 {s(-526)} 268V214',f'M{s(-526)} 268C{s(-526)} 288 {s(-538)} 300 {s(-556)} 300C{s(-574)} 300 {s(-586)} 288 {s(-586)} 268V214']
    if mode=='arch': # alef and lam share one arch, exactly like the mark
        st[0]=f'M-66 176C-20 176 10 204 10 240C10 276 -18 300 -60 300H-146C-168 300 -180 288 -180 266V158A54 54 0 0 0 -288 158V262C-288 286 -300 300 -324 300H-372C-392 300 -404 288 -404 266V206'; st.pop(2)
    if mode=='beam': light='M-262 330C-300 344 -360 352 -452 358H-300C-268 358 -250 346 -250 334Q-252 326 -262 330Z'
    else: t=190 if mode=='arch' else 208; light=f'M-212 {t}a22 22 0 0 0 -44 0V262C-256 322 -330 339 -560 346H-212z'
    return f'<path fill="{b}" d="{light}"/><path fill="{a}" d="{bowl}"/><path fill="{a}" d="'+''.join(stroke(q,n,k) for q in st)+(''.join(f'M{c-R} 376a{R} {R} 0 1 0 {2*R} 0a{R} {R} 0 1 0 {-2*R} 0Z' for c in (-388,-420)) if mode=='dots' else '')+'"/>',(x-256,20)
V=['beam','door','dots','arch']
def put(i,cx,base,w,a,b,**kw):
    g,(l,r)=word(a,b,V[i],**kw); k=w/(r-l); return f'<g transform="translate({cx-(l+r)/2*k:.1f} {base-300*k:.1f}) scale({k:.4f})">{g}</g>'
o=''
for i in range(4):
    y=20+i*330; o+=f'<rect x="20" y="{y}" width="820" height="315" rx="16" fill="{IV}"/>'+put(i,430,y+195,540,INK,CLAY)+text('ABCD'[i],JO,30,50,y+48,500,fill=CLAY)[0]+put(i,770,y+75,90,INK,CLAY)+put(i,770,y+255,90,INK,CLAY,n=14,k=25)
    o+=f'<rect x="855" y="{y}" width="625" height="315" rx="16" fill="{INK}"/>'+word_en(125,1167,y+135,IV,CH,'middle')+put(i,1167,y+245,310,IV,CH)
open('board.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1355"><rect width="100%" height="100%" fill="#DED6CC"/>{o}</svg>')
