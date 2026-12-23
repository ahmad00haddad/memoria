# Brand guide pages (1920x1080, Arabic)
from brand import *
P=[]; W,H=1920,1080
def page(title,body,bg=IV,fg=INK):
    n=len(P)+1; f=''
    if title: f=ar(title,72,1800,170,fg)+at(fg,CH if bg!=BL else CLAY,110,110,56)+en(f'{n:02d}',24,110,1015,CLAY if fg==INK else CH,CL,400,.02)
    P.append(R(0,0,W,H,bg)+body+f)
B=lambda L,x,y,size=32,fill=INK,anchor='end',lead=1.75,w=400: lines(L,size,x,y,fill,lead,head=False,anchor=anchor,w=w)
import re
def img(svgfn,x,y,w,h,W0,H0,r=16,i=[0]):
    i[0]+=1; k=w/W0; b=svgfn if isinstance(svgfn,str) else svgfn()
    b=re.sub(r'(id="|url\(#)(g\d)',lambda m:f'{m[1]}{m[2]}_{i[0]}',b)
    return f'<defs><clipPath id="c{i[0]}"><rect width="{W0}" height="{H0}" rx="{r/k}"/></clipPath></defs><g transform="translate({x} {y}) scale({k:.5f})"><g clip-path="url(#c{i[0]})">{b}</g></g>'
# 1 cover
page('',grad('gc',CH,INK)+door(190,170,520,910,'url(#gc)',760)+en('halesse',300,1800,480,IV,light=CH,anchor='end')+ar('هاليس',170,1800,720,CH)+ar('دليل الهوية البصرية',44,1800,960,IV),INK)
# 2 idea
def step(x,b,h,l): return R(x,300,540,440,'#fff',20)+b+ar(h,46,x+540,830,INK)+B(l,x+540,890,28,CLAY)
sc=lambda x,b:f'<g transform="translate({x+270-198*.8:.1f} {520-256*.8:.1f}) scale(.8)">{b}</g>'
line='<path fill="none" stroke="%s" stroke-width="17" stroke-linecap="round" d="M80 58.5V453.5M80 262a118 118 0 0 1 236 0V%s"/>'
page('ضوّ طالع من باب',step(1260,sc(1260,line%(INK,'453.5')),'حرف h',['أول حرف من الاسم'])+step(690,sc(690,line%(INK,'453.5')+f'<path fill="{BL}" d="M140 262a58 58 0 0 1 116 0V462H140z"/>'),'باب',['بداية يوم جديد'])+step(120,mid(INK,CH,390,520,412*.8),'ضوّ بيطلع منه',['الهالة، وذيل فستان العروس']))
# 3 logo versions
def cell(x,y,w,h,bg,b): return R(x,y,w,h,bg,20)+b
page('اللوجو',cell(1240,260,560,680,'#fff',stack(INK,CH,INK,CLAY,1520,395,205))+cell(680,260,540,330,BL,lock_ar(INK,CLAY,INK,1140,350,130))+cell(680,610,540,330,INK,lock_en(IV,CH,IV,725,710,125))+cell(120,260,540,330,'#fff',mid('#000','#000',390,425,190))+cell(120,610,540,330,CLAY,mid('#fff','#fff',390,775,190)))
page('الاسم مرسوم إلنا',R(120,260,820,560,'#fff',20)+en('halesse',245,530,620,INK,light=CH,anchor='middle')+R(980,260,820,560,INK,20)+ar('هاليس',250,1390,610,IV,light=CH,anchor='middle')
 +B(['الضو بيطلع من باب حرف h وبيمشي تحت الاسم'],940,890,30)+B(['نقطتين الياء صاروا شحطة ضو وحدة'],1800,890,30)+B(['تحت عرض 160 بكسل: الإنجليزي بدون ضو، والعربي بخط أسمك'],1800,960,28,CLAY))
# 4 clear space, sizes
page('المساحة والحجم',R(960,260,840,520,'#fff',20)+f'<rect x="1096" y="386" width="568" height="268" fill="none" stroke="{CH}" stroke-width="2" stroke-dasharray="8 8"/>'+lock_en(INK,CH,INK,1165,455,120)+B(['اترك حوالين اللوجو فراغ','قدّ عرض الباب، من كل الجهات'],1800,850,30)
 +R(120,260,800,520,'#fff',20)+''.join(mid(INK,CLAY if s<=48 else CH,cx,500,s,s<=48)+en(str(s),24,cx,700,CLAY,CL,400,0,'middle') for cx,s in ((760,160),(530,80),(360,48),(240,24)))+B(['من 48 بكسل ونزول، استعمل النسخة الصغيرة','خطها أسمك، وضوّها أغمق'],920,850,30))
# 5 colour
o='';x=1800
for n,l,c,w,t in (('عاجي','60%',IV,560,INK),('وردي ترابي','15%',BL,340,INK),('شامبين','10%',CH,280,INK),('طيني','5%',CLAY,220,IV),('إسبريسو','10%',INK,280,IV)):
    x-=w; o+=f'<rect x="{x}" y="260" width="{w}" height="420" fill="{c}" stroke="{BL}"/>'+ar(n,38,x+w-28,560,t)+en(c,24,x+w-28,605,t,CL,400,0,'end')+en(l,24,x+w-28,645,t,CL,400,0,'end')
page('الألوان',o+B(['الكتابة: إسبريسو على الفاتح، وعاجي على الغامق','الطيني للنصوص الثانوية على العاجي بس','الشامبين للأشكال، مش للكتابة على خلفية فاتحة'],1800,780,32))
# 6 type
page('الخطوط',R(980,260,820,640,'#fff',20)+en('El Messiri',26,1750,330,CLAY,CL,400,0,'end')+ar('ضوّ يومك بيضلّ',96,1750,500,INK)+ar('Cairo',26,1750,640,CLAY,head=False)+B(['اختاري التاريخ، شوفي شغل المصوّرات،','واحجزي يومك بخطوات بسيطة'],1750,710,34)
 +R(120,260,820,640,'#fff',20)+en('Cormorant Garamond',26,170,330,CLAY,CL,400,0)+en('The light stays',110,170,500,INK)+en('Cairo',26,170,640,CLAY,CL,400,0)+en('Choose the date, see the work,',34,170,710,INK,CL,400,0)+en('and book your day.',34,170,770,INK,CL,400,0))
# 7 door system
page('الباب بكل مكان',grad('g7a',CH,BL)+grad('g7b',CLAY,CH)+door(1330,270,300,520,'url(#g7a)',170)+R(880,270,390,520,BL,16)+door(935,350,130,240,IV)+door(1085,350,130,240,CH)+door(1010,540,130,250,CLAY)+img(pattern(1600,1200,INK,['#382F2A','#40362F','#382F2A',CLAY]),120,270,693,520,1600,1200)
 +B(['إطار للصور'],1630,860,30)+B(['بطاقات المصوّرات'],1270,860,30)+B(['نقشة للخلفيات والتغليف'],813,860,30)+B(['الذيل الطويل مرة وحدة بكل تصميم'],1800,960,30,CLAY),IV)
# 8 social
page('السوشال ميديا',''.join(img(f,x,280,400,500,1080,1350) for f,x in ((post1,1400),(post2,975),(post3,550)))+img(story,120,220,405,720,1080,1920)+B(['إعلان الاسم'],1800,840,28,CLAY)+B(['العرايس'],1375,840,28,CLAY)+B(['المصوّرات'],950,840,28,CLAY)+B(['ستوري'],525,1000,28,CLAY),BL)
# 9 applications
def phone(x,y):
    cards=''.join(door(x+30+c*155,y+250,140,190,f)+R(x+30+c*155,y+455,90,12,BL,6) for c,f in ((0,BL),(1,CH)))
    return R(x-8,y-8,366,716,CLAY,52)+R(x,y,350,700,IV,44)+mid(INK,CH,x+175,y+75,50)+ar('لاقي مصوّرتك',40,x+175,y+170,INK,anchor='middle')+cards+badge('مصوّرة موثّقة',x+88,y+500,.5)+R(x+30,y+600,290,64,INK,32)+ar('احجزي يومك',26,x+175,y+641,IV,head=False,anchor='middle',w=600)
page('التطبيقات',phone(1430,240)+R(890,240,440,285,IV,10)+mid(INK,CH,1110,382,130)+R(890,560,440,285,CLAY,10)+en('halesse',90,1110,700,IV,track=.03,anchor='middle')+ar('هاليس',46,1110,775,CH if False else IV,anchor='middle')+R(520,240,280,280,'#3A302B',62)+mid(IV,CH,660,380,150)+R(120,240,300,605,'#3A302B',16)+door(170,330,200,440,CH)+f'<g opacity=".9">{lock_en(IV,IV,IV,205,700,30)}</g>'+R(520,560,280,285,BL,16)+badge('مصوّرة موثّقة',555,678,.6)
 +''.join(B([t],x,905,26,CH) for t,x in (('كرت',1330),('أيقونة وشارة',800),('علامة على الصور',420))),INK,IV)
# 10 say it
page('كيف بينلفظ',ar('ها · لِسّ',300,960,570,INK,anchor='middle')+en('ha · LESS',90,960,775,CLAY,anchor='middle')+B(['اللفظ بيطلع مع اللوجو بأول 3 إعلانات، وبأول ثانية من كل فيديو','بالكتابة العادية: هاليس، بدون حركات'],960,890,32,INK,'middle'),BL)
# 11 don'ts
D=[('لا تمطّه',f'<g transform="translate(-130 0) scale(1.45 1)">{mid(INK,CH,290,130,150)}</g>'),('لا تغيّر ألوانه',mid('#2B6CB0','#E53E3E',290,130,150)),('لا تقلبه',f'<g transform="translate(580 0) scale(-1 1)">{mid(INK,CH,290,130,150)}</g>'),('لا تحطه على لون قريب',R(60,20,460,220,CH,12)+mid(IV,CH,290,130,150)),('لا تميّله',f'<g transform="rotate(-18 290 130)">{mid(INK,CH,290,130,150)}</g>'),('لا تكمّل رجل الباب',f'<g transform="translate(218 36) scale(.366)"><path fill="{CH}" d="{LIGHT}"/>{line%(INK,453.5)}</g>')]
o=''
for i,(t,b) in enumerate(D):
    x=1260-(i%3)*570; y=250+(i//3)*370; o+=R(x,y,540,350,'#fff',18)+f'<g transform="translate({x-20} {y})">{b}</g>'+B([t],x+270,y+305,28,INK,'middle')
page('شو ما نعمل',o)
for f in (OUT/'guide').glob('*') if (OUT/'guide').exists() else []: f.unlink()
for i,b in enumerate(P,1): save(f'guide/{i:02d}.svg',W,H,b)
