# Calligraphic pen: a smooth curve through (x, y, width) points, drawn as one closed outline.
import math
def _cr(P,i,t):
    p=[P[max(0,min(len(P)-1,i+k))] for k in (-1,0,1,2)]
    if i==0: p[0]=tuple(2*a-b for a,b in zip(P[0],P[1]))
    if i==len(P)-2: p[3]=tuple(2*a-b for a,b in zip(P[-1],P[-2]))
    T=[0]
    for a,b in zip(p,p[1:]): T.append(T[-1]+max(1e-3,math.dist(a[:2],b[:2]))**.5)
    u=T[1]+(T[2]-T[1])*t; L=lambda a,b,s,e:tuple(x*(e-u)/(e-s)+y*(u-s)/(e-s) for x,y in zip(a,b))
    A,B,C=L(p[0],p[1],T[0],T[1]),L(p[1],p[2],T[1],T[2]),L(p[2],p[3],T[2],T[3]); D,E=L(A,B,T[0],T[2]),L(B,C,T[1],T[3]); q=L(D,E,T[1],T[2])
    s=t*t*(3-2*t); return q[0],q[1],p[1][2]+(p[2][2]-p[1][2])*s
def smooth(P,sig=13):
    """Sample the curve evenly, then relax it so the hand looks steady. Ends stay put."""
    Q=[_cr(P,i,k/24) for i in range(len(P)-1) for k in range(24)]+[tuple(P[-1])]
    S=[0]
    for a,b in zip(Q,Q[1:]): S.append(S[-1]+math.dist(a[:2],b[:2]))
    n=max(8,int(S[-1]/3)); R=[];j=0
    for k in range(n+1):
        s=S[-1]*k/n
        while j<len(S)-2 and S[j+1]<s: j+=1
        f=(s-S[j])/((S[j+1]-S[j]) or 1); R.append(tuple(x+(y-x)*f for x,y in zip(Q[j],Q[j+1])))
    h=S[-1]/n; m=int(3*sig/h); G=[math.exp(-(d*h/sig)**2/2) for d in range(m+1)]; o=[]
    get=lambda i:R[i] if 0<=i<=n else tuple(2*a-b for a,b in zip(R[0],R[min(n,-i)])) if i<0 else tuple(2*a-b for a,b in zip(R[n],R[max(0,2*n-i)]))
    for i in range(n+1):
        W=0;v=[0,0,0]
        for d in range(-m,m+1):
            g=G[abs(d)];W+=g;p=get(i+d); v=[a+g*b for a,b in zip(v,p)]
        o.append(tuple(a/W for a in v))
    return o
def pen(P,sig=13):
    Q=smooth(P,sig); n=len(Q)-1
    T=[]
    for i in range(n+1):
        a,b=Q[max(0,i-1)],Q[min(n,i+1)]; d=math.dist(a[:2],b[:2]) or 1; T.append(((b[0]-a[0])/d,(b[1]-a[1])/d))
    L=[(q[0]-t[1]*max(.5,q[2])/2,q[1]+t[0]*max(.5,q[2])/2) for q,t in zip(Q,T)]; R=[(q[0]+t[1]*max(.5,q[2])/2,q[1]-t[0]*max(.5,q[2])/2) for q,t in zip(Q,T)]
    def fit(A): # every third point becomes a node, tangents come from its neighbours
        I=list(range(0,len(A)-1,3))+[len(A)-1]; o=''
        tg=lambda i:(lambda a,b:((b[0]-a[0])/((min(len(A)-1,i+1)-max(0,i-1)) or 1),(b[1]-a[1])/((min(len(A)-1,i+1)-max(0,i-1)) or 1)))(A[max(0,i-1)],A[min(len(A)-1,i+1)])
        for i,j in zip(I,I[1:]):
            u,v=tg(i),tg(j); k=(j-i)/3; o+=f'C{A[i][0]+u[0]*k:.2f} {A[i][1]+u[1]*k:.2f} {A[j][0]-v[0]*k:.2f} {A[j][1]-v[1]*k:.2f} {A[j][0]:.2f} {A[j][1]:.2f}'
        return o
    B=R[::-1]; r1,r0=max(.25,Q[-1][2]/2),max(.25,Q[0][2]/2)
    return f'M{L[0][0]:.2f} {L[0][1]:.2f}'+fit(L)+f'A{r1:.2f} {r1:.2f} 0 0 0 {B[0][0]:.2f} {B[0][1]:.2f}'+fit(B)+f'A{r0:.2f} {r0:.2f} 0 0 0 {L[0][0]:.2f} {L[0][1]:.2f}Z'
dot=lambda x,y,r:f'M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0Z'
