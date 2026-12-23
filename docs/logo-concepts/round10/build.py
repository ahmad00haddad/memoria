import math, pathlib, sys
out=pathlib.Path(sys.argv[1]); C=256; S=2*math.pi/7
INK='#1C1613'; IV='#F8F4EC'; BR='#9E6B55'; RO='#D8B49E'; DK='#5A3829'; LT='#F1DCCD'
def P(r,a): return (C+r*math.sin(a), C-r*math.cos(a))
def rnd(pts,rs):
    n=len(pts); d=''
    for i,p in enumerate(pts):
        a,b=pts[i-1],pts[(i+1)%n]; r=rs[i]
        def t(q):
            L=math.dist(p,q); k=min(r,L*.45)/L
            return (p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k)
        s,e=t(a),t(b)
        d+=f"{'L' if d else 'M'}{s[0]:.1f} {s[1]:.1f}Q{p[0]:.1f} {p[1]:.1f} {e[0]:.1f} {e[1]:.1f}"
    return d+'Z'
def mv(p,a,g): return (p[0]+g*math.sin(a),p[1]-g*math.cos(a))
def svg(b): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{b}</svg>'
def path(d,f): return f'<path d="{d}" fill="{f}"/>'
# A: same star-in-heptagon, flat facets
def A(tones):
    l,m,d,x=tones; b=''; R=222; r=100
    hep=[P(R,k*S) for k in range(7)]
    b+=path(rnd(hep,[14]*7),x)
    for k in range(7):
        a=k*S; tip=P(R-16,a)
        L=P(r,a-S/2); Q=P(r,a+S/2); c=(C,C)
        b+=path('M'+'L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in (c,L,tip))+'Z',l)
        b+=path('M'+'L'.join(f'{p[0]:.1f} {p[1]:.1f}' for p in (c,tip,Q))+'Z',m)
    return svg(b)
# B/C: seven facets with even gaps, one lit. q = side reach / tip reach
def facets(base,lit,R,q,g,rs):
    b=''
    for k in range(7):
        a=k*S; r=R*q
        pts=[mv(p,a,g) for p in ((C,C),P(r,a-S/2),P(R,a),P(r,a+S/2))]
        b+=path(rnd(pts,rs),base if k else lit)
    return svg(b)
def B(base,lit): return facets(base,lit,206,.62,14,[3,16,10,16])
def Cc(base,lit): return facets(base,lit,206,math.cos(S/2),15,[3,14,34,14])
V={'a':dict(light=A((RO,BR,DK,DK)),dark=A((LT,RO,BR,BR)),mono=B(INK,INK)),
   'b':dict(light=B(INK,BR),dark=B(IV,RO),mono=B(INK,INK)),
   'c':dict(light=Cc(INK,BR),dark=Cc(IV,RO),mono=Cc(INK,INK))}
# honest one-colour A: heptagon with star knocked out
R=222; star=[P(R-26 if j%2==0 else 98,j*S/2) for j in range(14)]
V['a']['mono']=svg(f'<path fill-rule="evenodd" fill="{INK}" d="{rnd([P(R,k*S) for k in range(7)],[14]*7)}{rnd(star,[3]*14)}"/>')
for n,v in V.items():
    for m,s in v.items(): (out/f'{n}-{m}.svg').write_text(s,encoding='utf-8')
