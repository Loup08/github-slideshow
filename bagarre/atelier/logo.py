"""logo.py <police.woff2> : dessine le titre lettre par lettre -> ../img/logo.svg (contours repris un par un, ligne de base qui danse)"""
import sys,math
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont(sys.argv[1]); cm=f.getBestCmap(); gs=f.getGlyphSet(); U=f['head'].unitsPerEm
def contours(ch):
    p=DecomposingRecordingPen(gs); gs[cm[ord(ch)]].draw(p); R=[]; c=[]
    def pt(a): return (a[0]/U,a[1]/U)
    for op,a in p.value:
        if op=='moveTo': c=[pt(a[0])]
        elif op=='lineTo':
            x0,y0=c[-1]; x1,y1=pt(a[0]); n=max(1,int(math.hypot(x1-x0,y1-y0)/.045)); c+=[(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n) for i in range(1,n+1)]
        elif op=='qCurveTo':
            q=[pt(z) for z in a]; off,end=q[:-1],q[-1]; s=[]
            for i,o in enumerate(off): s.append((o,end if i==len(off)-1 else ((o[0]+off[i+1][0])/2,(o[1]+off[i+1][1])/2)))
            for o,e in s:
                x0,y0=c[-1]
                for i in range(1,5): t=i/4; c.append(((1-t)**2*x0+2*t*(1-t)*o[0]+t*t*e[0],(1-t)**2*y0+2*t*(1-t)*o[1]+t*t*e[1]))
        elif op=='curveTo':
            x0,y0=c[-1]; a1,a2,a3=[pt(z) for z in a]
            for i in range(1,7): t=i/6; c.append(tuple((1-t)**3*u+3*t*(1-t)**2*v+3*t*t*(1-t)*w+t**3*z for u,v,w,z in zip((x0,y0),a1,a2,a3)))
        elif op in('closePath','endPath'): R.append(c)
    return R,gs[cm[ord(ch)]].width/U
def ligne(mot,corps,x0,y0,arc,regl,serre=.0):
    L=[]; x=x0
    for i,ch in enumerate(mot):
        R,w=contours(ch); kx,ky,rot,dy=regl[i]; n=len(mot); u=(i-(n-1)/2)/((n-1)/2); by=y0+arc*u*u+dy
        cx=x+w*corps*kx/2; P=[]
        for c in R:
            o=[]
            for a,b in c:
                X=(a-w/2)*corps*kx; Y=-(b-.35)*corps*ky; X+=.012*corps*math.sin(b*9+i*2.1); Y+=.010*corps*math.sin(a*11+i*1.3); r=math.radians(rot); o.append((cx+X*math.cos(r)-Y*math.sin(r),by+X*math.sin(r)+Y*math.cos(r)))
            P.append(o)
        L.append(P); x+=w*corps*kx+serre*corps
    return L,x
def d(P): return ''.join('M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in c)+'Z' for c in P)
A,xa=ligne('BAGARRE',250,0,120,16,[(1.02,1.12,-5,2),(1,1.0,3,6),(1.04,1.08,-2,-2),(.98,1.02,4,4),(1.02,1.1,-3,0),(1,1.02,3,5),(1.04,1.14,5,2)],-.012)
B_,xb=ligne('GÉNÉRALE',170,0,292,12,[(1,1.04,-4,0),(1,1,2,3),(1.02,1.04,-2,-2),(1,1,3,3),(1,1.04,-2,0),(1,1,2,2),(1.02,1.02,-3,0),(1,1.06,4,2)],-.008)
m=(xa-xb)/2; B_=[[[(a+m,b) for a,b in c] for c in P] for P in B_]
T=[q for P in A+B_ for c in P for q in c]; x0,x1=min(a for a,_ in T)-26,max(a for a,_ in T)+26; y0,y1=min(b for _,b in T)-24,max(b for _,b in T)+40
def bloc(L,c): 
    D=''.join(d(P) for P in L); return D,c
o=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}">'
for L,c,s in ((A,'#f6e3b4',30),(B_,'#f0b62f',26)):
    D=d([c2 for P in L for c2 in P]); o+=f'<path d="{D}" fill="#1d1626" stroke="#1d1626" stroke-width="{s}" stroke-linejoin="round"/><path d="{D}" transform="translate(-3 13)" fill="#1d1626" stroke="#1d1626" stroke-width="{s-4}" stroke-linejoin="round"/>'
for L,c,s in ((A,'#f7ead0',0),(B_,'#f0b62f',0)):
    for i,P in enumerate(L): o+=f'<path d="{d(P)}" fill="{c}"/>'
open('../img/logo.svg','w').write(o+'</svg>'); print(len(o),x1-x0,y1-y0)
