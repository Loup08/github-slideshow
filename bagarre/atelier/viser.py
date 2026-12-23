"""viser.py : cherche l'angle de poignet qui oriente l'outil de la main droite dans une direction voulue"""
import glob, importlib; from kit import *; from base import REG
for m in sorted(glob.glob('persos*.py')): importlib.import_module(m[:-3])
def vise(c, pose, S, d, lim=60):
    d=nrm(v3(*d)); M,p,sg=c.hframe(S); a=M@(v3(0,-1,0)); best=[]
    for x in range(-lim,lim+1,6):
        for y in range(-24,25,12):
            for z in range(-90,91,15):
                W,X,_,_=c.solve({**pose,'w'+S:(x,y,z)}); v=W['hand'+S]@a; best.append((float(v@d)-.0008*(abs(x)+abs(y)*2+abs(z)*.5),(x,y,z),v.round(2)))
    return max(best,key=lambda b:b[0])
if __name__=='__main__':
    reset()
    c=REG['mousquetaire'](); P=c.pose0
    print('idle',vise(c,P,'R',(-.35,-.75,.45)))
    hit={**P,'fL':(.10,-.44,0,0,8),'fR':(-.12,.22,0,26,-20),'hipsp':(0,-.18,-.15),'hR':(-.10,-.52,-.02),'chest':(16,0,26),'head':(-8,0,-20)}
    print('hit',vise(c,hit,'R',(.0,-1,.0)))
    arm={**P,'hipsp':(0,.06,-.07),'hR':(-.40,.0,-.02),'chest':(-4,0,-30)}; print('arm',vise(c,arm,'R',(0,-1,.12)))
    spin={**P,'fL':(.10,-.44,.05,0,8),'fR':(-.10,.40,.10,46,-10),'hipsp':(0,-.10,-.13),'hR':(-.10,-.52,-.02),'chest':(24,0,22)}; print('spin',vise(c,spin,'R',(0,-1,0)))
    win={**P,'hR':(-.34,-.05,.42)}; print('win',vise(c,win,'R',(-.2,0,1)))
    c=REG['jardinier'](); P=c.pose0; print('jidle',vise(c,{**P,'hR':(-.46,-.20,-.16)},'R',(-.12,-.18,1))); print('jwin',vise(c,{**P,'hR':(-.42,-.1,.30)},'R',(-.3,0,1)))
