"""Pose, lumière et caméra de chaque plan. Voir plans.py pour le découpage."""
import os,json,time,math,bpy,numpy as np
from mathutils import Vector,Matrix,Quaternion,Euler
import film,decor,chose,rig
from plans import *
V=Vector
class Scene(film.Film):
    def __init__(s):
        super().__init__(); O=s.O; s.ez=1.55+s.dz; s.M=bpy.data.materials; s.coul=bpy.data.collections['Couloir']; decor.COL=bpy.data.collections['Decor']
        s.batt=O['Battant']; s.comb=O['Combine']; s.goutte=O['Larme']; s.maillons=[o for o in O if o.name.startswith('Maillon')]; s.portrait=[o for o in O if o.name.startswith('YeuxPortrait')]
        s.reels=[o for o in O if o.name.startswith('Moyeu') and o.type=='EMPTY']; s.h=s.c=None; s.voix={k:json.load(open(os.path.join(VOIX,E.DOS,'index.json'))) for k,(E,_) in PARTIES.items()}
        s.rig0={n:(O[n].location.copy(),O[n].matrix_world.to_quaternion()) for n in('Lune','Contre','Rappel','Main','Dessous','Visage')}
        s.repos=s.comb.matrix_basis.copy(); s.repos.translation=V((0,.062,.083)); s.tel=O['Telephone']; s.touche0=O['ToucheLecture'].location.copy(); s.keys={i:O[f'Touche{i}'].location.copy() for i in range(12)}
        s.em=lambda n:s.M[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; s.eau=s.M['Pluie'].node_tree.nodes['temps'].outputs[0]; s.ciel=s.M['Ciel'].node_tree.nodes['ciel'].inputs['Emission Strength']; s.jam=(O['JambeG'],O['JambeD'])
        bpy.context.view_layer.update(); A=O['Repondeur'].matrix_world; O['RougeLed'].location=A@V((.072,-.094,.036)); s.neon=s.em('Neon')
        s.paupieres()
    def paupieres(s):
        """Prépare le contact paupières / globe : l'œil ne peut plus traverser la peau (voir contact)."""
        O=s.O; s.cont=[]; arm=s.lea; h=arm.pose.bones['head']; bpy.context.view_layer.update(); M=h.bone.matrix_local@h.matrix.inverted()@arm.matrix_world.inverted()
        c=O['Corps']; K=c.data.shape_keys.key_blocks; n=len(c.data.vertices); g=lambda k:(lambda a:(k.data.foreach_get('co',a),a.reshape(-1,3).copy())[1])(np.empty(n*3,np.float32)); B=g(K[0]); no=np.empty(n*3,np.float32); c.data.vertices.foreach_get('normal',no); no=no.reshape(-1,3)
        s.kc=c.shape_key_add(name='contact',from_mix=False); s.kc.value=1; s.kB=B; D={k.name:g(k)-B for k in K[1:] if k.name!='contact'}
        L=O['Cils']; m=len(L.data.vertices); s.lB=np.empty(m*3,np.float32); L.data.shape_keys.key_blocks[0].data.foreach_get('co',s.lB); s.lB=s.lB.reshape(-1,3); s.kl=L.shape_key_add(name='contact',from_mix=False); s.kl.value=1; s.liens=[]
        for k in 'LR':
            e=O['OeilLea.'+k]; w=M@e.matrix_world; C=np.array(w.translation); R=w.to_scale()[0]; v=B-C; r=np.linalg.norm(v,axis=1); i=np.flatnonzero((r<2.1*R)&(v[:,1]<.35*R)&((no*v).sum(1)>-.35*r)); 
            j=np.flatnonzero(np.linalg.norm(s.lB-C,axis=1)<2.4*R); d=np.linalg.norm(s.lB[j,None]-B[i][None],axis=2); q=np.argsort(d,1)[:,:4]; p=1/(np.take_along_axis(d,q,1)+1e-4)**2; p/=p.sum(1,keepdims=True)
            s.cont.append((e,i,C,R,{a:b[i] for a,b in D.items() if np.abs(b[i]).max()>1e-5},j,q,p))
        for n in O['OeilLea.L'].data.materials[0].node_tree.nodes:      # iris un peu plus petit, plus sombre au bord
            if n.type=='VALTORGB':
                P=[round(q.position,3) for q in n.color_ramp.elements]
                if P in([.485,.535],[0.,.24,.40,.49,.56]):
                    for q in n.color_ramp.elements: q.position*=.93
                    if len(P)==5:                                   # brun plus profond, plus sombre autour de la pupille
                        for q,c in zip(n.color_ramp.elements,((.030,.012,.006),(.185,.085,.032),(.060,.024,.010),(.022,.009,.004),(.007,.004,.003))): q.color=(*c,1)
            if n.type=='TEX_NOISE' and abs(n.inputs['Roughness'].default_value-.7)<.01: n.inputs['Scale'].default_value=8.
            if n.type=='MATH' and n.operation=='MULTIPLY' and abs(n.inputs[1].default_value-.10)<1e-4: n.inputs[1].default_value=.55   # fibres de l'iris bien visibles
    def contact(s,vals,marge=.036):
        """Repousse la peau qui passerait sous la surface du globe, bombé de la cornée compris."""
        X=s.kB.copy(); Y=s.lB.copy(); h=s.lea.pose.bones['head']; M=h.bone.matrix_local@h.matrix.inverted()@s.lea.matrix_world.inverted()
        for e,i,C,R,D,j,q,p in s.cont:
            v=s.kB[i]-C+sum(vals.get(a,0.)*b for a,b in D.items()); r=np.linalg.norm(v,axis=1); u=v/r[:,None]; W=np.array((M@e.matrix_world).to_3x3().normalized()); l=u@W; s2=np.hypot(l[:,0],l[:,2])
            surf=1+np.where((l[:,1]<0)&(s2<.60),.075*(1-(s2/.60)**2),0)*np.abs(l[:,1]); t=R*(surf+marge); f=np.maximum(0,t-r)*np.clip((.35-u[:,1])/.35,0,1); d=u*f[:,None]; X[i]+=d; Y[j]+=(d[q]*p[...,None]).sum(1)
        s.kc.data.foreach_set('co',X.astype(np.float32).ravel()); s.kl.data.foreach_set('co',Y.astype(np.float32).ravel())
    # ------------------------------------------------ remise à zéro avant chaque image
    def base(s,E,t,lea=0,ch=0,couloir=0,**li):
        s.E=E; s.fl=0; s.show(lea,ch); s.coul.hide_render=not couloir; s.batt.rotation_euler.z=0; s.batt.location=(-.45,0,0); s.O['Porte'].location=(0,-1.55,0); s.hand.rotation_euler.y=0
        for o in s.maillons: o.hide_render=False
        for o in s.portrait: o.hide_render=True
        for o,x in zip(s.jam,(-.13,.12)): o.location=(x,-1.95,.4); o.hide_render=False
        s.goutte.hide_render=True; [setattr(q,'hide_render',True) for q in bpy.data.objects if q.name=='Filet']; s.comb.parent=s.tel; s.comb.matrix_parent_inverse=Matrix(); s.comb.matrix_basis=s.repos; s.O['ToucheLecture'].location=s.touche0
        for i,p in s.keys.items(): s.O[f'Touche{i}'].location=p
        h,c=E.heure(t),E.compte(t)
        for cur,txt,anc,hh,on in((s.h,h,'AncreHeure',.034,'Chiffres'),(s.c,c,'AncreCompteur',.015,'Compteur')):
            if cur==txt: continue
            a=s.O[anc]
            for r in list(a.children): 
                for q in list(r.children): bpy.data.objects.remove(q)
                bpy.data.objects.remove(r)
            decor.digits(txt,(0,0,0),hh,s.M[on],s.M['Noir'],a)
        s.h,s.c=h,c; s.em('Chiffres').default_value=1.1; led=E.led(t); s.em('Voyant').default_value=30*led+.02; r=int(t*8)%4*math.radians(15)
        for o in s.reels: o.rotation_euler.z=r
        s.eau.default_value=t; fl=eclair(t,E.FL); s.ciel.default_value=.5+9*fl; s.em('Neon').default_value=14; s.fl=fl; s.lp=E.lampe(t); s.ledon=led
        s.cordon(); s.lum(**li)
    def lum(s,ref=None,**k):
        """Lumières. Celles du visage suivent Léa (position, rotation)."""
        k.setdefault('RougeLed',.10*s.ledon); k.setdefault('Eclair',1400*s.fl); k.setdefault('LuneSalle',7); k['LuneSalle']+=60*s.fl*k.pop('salle',1); k['Lune']=k.get('Lune',0)*(1+5*s.fl); lp=k.pop('lampe',s.lp)
        M=ref or Matrix(); q=M.to_quaternion()
        for n,(p,r) in s.rig0.items(): o=s.O[n]; o.rotation_mode='QUATERNION'; o.location=M@(p+V((0,0,s.dz))); o.rotation_quaternion=q@r
        for n in('Lune','LuneSalle','SousPorte','RasPorte','Rappel','Contre','AppointSerrure','Fond','Main','Eclair','Palier','NeonA','NeonB','Dessous','Visage','RougeLed','Disque'):
            e=k.get(n,0); s.O[n].data.energy=e; s.O[n].hide_render=e<=1e-4
        s.lamp.energy=60*lp; s.bulb.default_value=60*lp
    def cordon(s,p1=None,sag=0.,wob=.05,tours=40):
        bpy.context.view_layer.update(); a=s.tel.matrix_world@V((.088,-.02,.016)); b=p1 or s.comb.matrix_world@V((.100,0,-.010)); decor.spirale(a,b,sag=sag,wob=wob,tours=tours,mat=s.M['Ivoire'])
    # ------------------------------------------------ Léa
    def levres(s,t):
        E=s.E; ix=s.voix['P1' if E is P1 else 'P2']
        for a,i in E.VO:
            v=ix[i]
            if a<=t<=a+v['dur']+.05:
                e=v['env']; f=(t-a)*30; j=int(f); g=lambda n:e[n] if 0<=n<len(e) else 0; return cl((mix(g(j),g(j+1),f-j)*.7+.15*g(j-1)+.15*g(j+2)))
        return 0.
    def lea_(s,t,pos=(0,0,0),rot=0,yaw=0,pitch=0,roll=0,peur=.4,bouche=0.,lid=0.,gx=0,gy=0,pup=.17,br=None,pas=None,amp=0.,penche=0,E=None,bras=None,sway=(0,0),levres=True):
        gy=gy*.6 if gy<0 else gy*.85; a=s.lea; g=rig; g.reset(a); br=math.sin(t*(1.9+2.4*peur)) if br is None else br; ph=pas or 0.; bob=.018*amp*abs(math.cos(ph)); a.location=(pos[0],pos[1],pos[2]-bob); a.rotation_euler=(0,0,math.radians(rot))
        b_=bras or {}
        for k,m in(('L',1),('R',-1)):
            sw=20*amp*math.sin(ph)*(-m if m==1 else 1)*(1 if m==1 else 1)
            c=a.pose.bones['lowerarm02.'+k].constraints['IK']; c.influence=1 if k in b_ else 0
            g.rot(a,'clavicle.'+k,y=-1.5*br*m-(4*peur*m)); g.rot(a,'upperarm01.'+k,y=45*m,x=4+(16*amp*math.sin(ph)*m)); g.rot(a,'lowerarm01.'+k,x=-10-10*amp*(1+math.sin(ph)*m)); g.curl(a,k,-24)
            th=-24*amp*math.sin(ph)*m; kn=46*amp*max(0,math.sin(ph*1.+(.9 if m==1 else math.pi+.9)))**1.5+3
            g.rot(a,'upperleg01.'+k,y=6.5*m); g.rot(a,'foot.'+k,y=-6.5*m)
            if amp: g.rot(a,'upperleg01.'+k,x=th-3); g.rot(a,'lowerleg01.'+k,x=kn); g.rot(a,'foot.'+k,x=-.45*(th+kn))
        if amp: g.rot(a,'spine03',z=5*amp*math.sin(ph))
        g.rot(a,'spine02',x=-.8*br+penche*.5); g.rot(a,'spine01',x=-.6*br+penche*.5)
        for b,f in(('neck01',.25),('neck02',.25),('head',.5)): g.rot(a,b,x=pitch*f,y=roll*f,z=yaw*f)
        L=s.levres(t) if levres else 0.; v=.5+.5*math.sin(t*9.7+2*math.sin(t*5.3)); p=peur
        e={'eyebrows-left-inner-up':1.15*p,'eyebrows-right-inner-up':1.08*p,'eyebrows-left-up':.35*max(0,p-.6),'eyebrows-right-up':.35*max(0,p-.6),'eye-left-opened-up':.30+.95*max(0,p-.45),'eye-right-opened-up':.30+.95*max(0,p-.45),
           'mouth-open':.04+.07*p+.22*max(0,p-.7)+bouche+.36*L,'mouth-parling':.10+.35*L*v,'mouth-pursing':.45*L*(1-v),'mouth-depression':.18*p,'neck-platysma':.45*max(0,p-.35),'nose-left-dilatation':.6*p,'nose-right-dilatation':.6*p,'mouth-retraction':.3*max(0,p-.5)+.25*L*v}
        e.update({k:e.get(k,0)+v for k,v in (E or {}).items()}); r0=.02+.13*cl(1-p*1.1); l=cl(r0+lid*(1.02-r0)+max(0,-gy)*.013*(1-lid),0,1.04); e['eye-left-closure']=e['eye-right-closure']=l
        if lid>.3: e['eye-left-opened-up']*=1-lid; e['eye-right-opened-up']*=1-lid
        e['eye-left-mid']=e['eye-right-mid']=0; g.express(s.face,e); g.gaze(s.eyL,gx+.8*dr(t,9,2.5)*(1-lid),gy+.5*dr(t,19,2.5)*(1-lid)-5*lid,1.); bpy.context.view_layer.update(); s.contact(e,.036+.03*min(1,lid*1.5)); s.kc.value=s.kl.value=1; s.pup.default_value=pup
        bpy.context.view_layer.update()
        for k,q in b_.items(): s.main(a,k,**q)
        s.hang('Queue',.02,.10,sway); return a.matrix_world.copy()
    def oriente(s,a,k,F_,K_):
        A=a.data.bones; w=a.pose.bones['wrist.'+k]; f=(A[f'finger3-1.{k}'].head_local-A[f'wrist.{k}'].head_local).normalized(); q=(A[f'finger2-1.{k}'].head_local-A[f'finger5-1.{k}'].head_local).normalized(); n=f.cross(q).normalized(); q=n.cross(f)
        F_=V(F_).normalized(); N_=F_.cross(V(K_)).normalized(); K_=N_.cross(F_); R=Matrix((F_,K_,N_)).transposed()@Matrix((f,q,n)); M=(a.matrix_world.inverted().to_3x3().normalized()@R).to_4x4()@w.bone.matrix_local; loc=w.matrix.translation.copy(); M=M.to_3x3().to_4x4(); M.translation=loc; w.matrix=M; bpy.context.view_layer.update()
    def main(s,a,k,but,F,K,plie=20,index=None,pouce=None,bout='finger2-3',essais=3):
        """Amène le bout d'un doigt (ou la paume) sur un point, la main orientée : F = sens des doigts, K = côté du pouce."""
        T=s.O['CibleLea.'+k]; but=V(but); T.location=but-V(F).normalized()*.15; g=rig
        for i in range(essais):
            bpy.context.view_layer.update(); s.oriente(a,k,F,K)
            if i==0:
                for f in range(2,6):
                    for q in(1,2,3): g.rot2(a,f'finger{f}-{q}.{k}',-((index if index is not None and f==2 else plie)-24)*(1.,1.15,.8)[q-1])
                for q in(1,2,3): g.rot2(a,f'finger1-{q}.{k}',12-(pouce if pouce is not None else plie*.5))
                bpy.context.view_layer.update()
            p=a.matrix_world@(a.pose.bones[f'{bout}.{k}'].tail if bout!='paume' else (a.pose.bones['wrist.'+k].head+a.pose.bones[f'finger3-1.{k}'].head)*.5); T.location+=but-p
        bpy.context.view_layer.update(); s.oriente(a,k,F,K)
    def bosse(s,t,p,at,lens,focus,f=2.8,main=1.,roll=0):
        s.camera((p[0]+.005*main*dr(t,12),p[1]+.003*main*dr(t,15),p[2]+.005*main*dr(t,13)),(at[0]+.003*main*dr(t,16),at[1],at[2]+.003*main*dr(t,17)),lens,focus,f,roll+.35*main*dr(t,14))
    def chose_(s,pos,rot=0,tete=0,spine=8,pitch=0,yaw=0,lueur=.22,bras=38,ecarte=None):
        T=s.ch; g=rig; g.reset(T); chose.stretch(T); T.location=pos; T.rotation_euler=(0,0,math.radians(rot)); T.pose.bones['lowerarm02.R'].constraints['IK'].influence=0
        for k,m in(('L',1),('R',-1)): g.rot(T,'upperarm01.'+k,y=bras*m)
        g.rot(T,'spine03',x=spine); g.rot(T,'neck01',x=10); g.rot(T,'head',y=-tete,x=pitch,z=yaw); bpy.context.view_layer.update(); g.gaze(s.eyC,*((-10,-4) if ecarte else (-4,-2))); s.hang('CheveuxChose',.05,.20,clamp=ecarte); s.eyeglow(lueur)
    def eyeglow(s,v):
        for o,_,_ in s.eyC: o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=v
    def combine_a(s,M): s.comb.parent=None; s.comb.matrix_world=M
    def oreille(s,a):
        """Le combiné contre son oreille droite, tenu par la main droite. Rend la matrice du combiné."""
        h=a.matrix_world@a.pose.bones['head'].matrix@a.data.bones['head'].matrix_local.inverted(); ez=s.ez; X=(V((.034,-.092,-.092))).normalized(); Z=V((-1,.05,-.10)); Y=Z.cross(X).normalized(); Z=X.cross(Y); c=V((-.098,-.022,ez-.066)); M=Matrix((X,Y,Z)).transposed().to_4x4(); M.translation=c; return h@M

    # ================================================================ PARTIE 1
    def entree(s,E,t):
        """La porte s'ouvre sur le couloir : une silhouette."""
        o=tr([[1.6,0],[1.75,.07,1],[2.05,.07],[3.15,1]],t); s.base(E,t,1,0,1,lampe=0,LuneSalle=22,NeonA=22,NeonB=16,Lune=0,Visage=0)
        for q in s.maillons: q.hide_render=True
        for q in s.jam: q.hide_render=True
        s.batt.rotation_euler.z=1.38*o; amp=sm(3.05,3.4,t); y=-1.95+.62*max(0,t-3.1)*amp; s.lea_(t,(0,y,0),180,peur=.15,pas=math.pi*(t-3.1)/.62,amp=.75*amp,gx=6*math.sin(t*2)); s.bosse(t,(.10,mix(1.75,1.45,t/4.35),1.38),(.0,-1.5,1.12),26,(0,-1.6,1.2),5,.6)
    def voix_entree(s,E,t):
        """« Maman ? Tu es rentrée ? »"""
        s.base(E,t,1,0,1); k=t-4.35; amp=.55*(1-sm(5.6,6.5,t)); y=-.62+.50*min(k,1.9)*.62; s.batt.rotation_euler.z=1.38
        for q in s.maillons+list(s.jam): q.hide_render=True
        L=s.lea_(t,(0,y,0),180,yaw=tr([[4.35,0],[6.6,0],[7.0,24],[7.5,24],[7.9,-10]],t),pitch=-3,peur=.30,gx=tr([[4.35,0],[6.7,0],[6.85,16,1],[7.5,16],[7.65,-12,1]],t),lid=cligne(t,[5.2,6.75,7.6]),pas=math.pi*(t-3.1)/.62,amp=amp,sway=(.02*math.sin(t*5)*amp,0))
        s.lum(L,NeonA=26,NeonB=16,Visage=4.2,Lune=3.2,LuneSalle=9,lampe=0); s.bosse(t,(-.16,y+1.02,s.ez-.02),(-.02,y,s.ez-.055),50,(0,y+.12,s.ez),2.2)
    def table_(s,t,**k):
        """Léa debout devant la table, face à nous."""
        return s.lea_(t,(1.02,1.66,0),180,**k)
    def cam_table(s,t,z0=1.,u=0.,dx=0.,dz=0.,lens=52,az=0.):
        d=mix(1.02,.80,u)/z0; s.bosse(t,(1.14+dx,1.66+d,s.ez-.045+dz),(1.035,1.66,s.ez-.062+az),lens,(1.02,1.78,s.ez),2.2)
    def lum_table(s,L,lampe=None,**k):
        lp=s.lp if lampe is None else lampe; d=dict(Visage=1.6+.8*lp,Lune=2.4,LuneSalle=6,Dessous=6.5*lp,Contre=4.5*lp+.8,lampe=.62*lp); d.update(k); s.lum(L,**d)
    def voit(s,E,t):
        """Dans le noir, un voyant rouge clignote sur son visage."""
        s.base(E,t,1); L=s.table_(t,yaw=mix(-16,0,sm(8.0,8.5,t)),pitch=6*sm(8.0,8.5,t),peur=.30,gx=mix(-14,0,out(8.0,8.15,t)),gy=-7*sm(8.0,8.4,t),lid=cligne(t,[8.2,9.4])); s.lum_table(L,0,Visage=2.6,Lune=5.5,RougeLed=.9*s.ledon); s.cam_table(t,1.02,.1)
    def bouton(s,E,t):
        """Sa main allume la lampe (hors champ) et appuie sur la touche."""
        s.base(E,t,1); p=s.O['ToucheLecture'].matrix_world.translation.copy(); d=.006*(1 if 11.2<=t<11.42 else 0); s.O['ToucheLecture'].location.z=s.touche0.z-d; bpy.context.view_layer.update()
        h=sm(10.75,11.2,t); b=p+V((0,-.004,.006-d))+V((.12,-.22,.13))*(1-h)+V((0,0,.018))*math.sin(math.pi*sm(11.42,11.6,t)); bras={'L':dict(but=b,F=(-.60,.46,-.64),K=(.64,.70,.10),plie=78,index=6,pouce=44)} if t>10.72 else None
        L=s.lea_(t,(1.42,1.93,0),180,peur=.2,penche=20,bras=bras); s.lum(L,LuneSalle=9,lampe=.55*s.lp,Visage=1.2,Lune=1.,Contre=0); s.bosse(t,(.99,1.90,1.10),(1.15,2.33,.80),38,p,4,.6)
    def ecoute(s,E,t):
        """Elle écoute. Sa propre voix. La peur monte."""
        s.base(E,t,1); p=tr([[14,.18],[17.2,.18],[17.8,.42],[20.6,.45],[24.2,.40],[27.2,.45],[28.6,.72],[30.5,.75],[33,.80],[35.4,.98]],t)
        yaw=tr([[14,0],[16.6,3],[19,0],[20.6,16],[21.6,14],[22.3,0],[33.2,0],[34.0,-26],[35.4,-28]],t); gy=tr([[14,-13],[19,-12],[20.6,-10],[22.4,-10],[22.6,0],[24,-12],[33,-10],[33.4,0,1]],t); gx=tr([[14,0],[20.6,10],[22.2,8],[22.35,0],[33.25,0],[33.4,-15,1],[35.4,-8]],t)
        L=s.table_(t,yaw=yaw+1.2*dr(t,6),pitch=tr([[14,8],[19,7],[22.3,5],[22.8,1],[24.3,4],[33,3],[33.8,-2]],t),roll=tr([[14,0],[16,3],[27,0],[29,-4],[33,0]],t)+dr(t,8),peur=p,gx=gx,gy=gy,lid=cligne(t,[14.6,16.9,17.9,21.0,22.35,23.7,27.6,29.4,33.3,34.7]),pup=mix(.17,.24,p),bouche=.05*sm(28,28.6,t))
        s.lum_table(L); k=(t-14)/5 if t<20 else (t-20.6)/3.7 if t<25 else (t-27.2)/3.3 if t<32 else (t-33)/2.4
        if t<20: s.cam_table(t,1.,1.*k)
        elif t<25: s.cam_table(t,1.,.1+.2*k,dx=-.62,dz=-.10,lens=56)
        elif t<32: s.cam_table(t,1.,.75+.45*k,dx=.12,dz=-.36,az=.012,lens=50)
        else: s.cam_table(t,1.,.5+.5*k,dx=-.10,lens=92,az=.055)
    def cadre_machine(s,t,z=1.):
        a=s.O['Repondeur'].matrix_world; s.camera(a@V((.17,-.36/z,.25)),a@V((.022,0,.030)),44,a@V((.03,-.06,.04)),4)
    def machine(s,E,t):
        s.base(E,t,0); s.lum(LuneSalle=24,lampe=.42*max(s.lp,.0),RougeLed=.14*s.ledon); s.cadre_machine(t)
    def machine2(s,E,t):
        s.base(E,t,0); s.lum(LuneSalle=22,lampe=.42*s.lp,RougeLed=.14*s.ledon); a=s.O['Repondeur'].matrix_world; s.camera(a@V((-.05,-.20,.155)),a@V((.018,.012,.045)),40,a@V((-.0,-.02,.055)),3.2)
    def reveil(s,E,t,nuit=0):
        s.base(E,t,0); s.lum(LuneSalle=26 if not nuit else 5,lampe=.30*(0 if nuit else 1 if E is P2 else 1)*(s.lp>0),RougeLed=0); a=s.O['Reveil'].matrix_world; s.camera(a@V((-.05,-.33,.095)),a@V((.004,0,.036)),37,a@V((0,-.04,.036)),4); 
    def reveil_nuit(s,E,t): s.reveil(E,t,1)
    def nuit(s,E,t):
        s.base(E,t,0); s.lum(LuneSalle=1.6,lampe=0,RougeLed=.22*s.ledon); s.cadre_machine(t)
    def cam_escalier(s,bas=0): s.camera((-.60,2.45,.86),(-.86,6.6,2.72),23,(-.85,7.,3.),8)
    def escalier(s,E,t):
        """Le noir, en haut. Un éclair : on l'attend."""
        yeux=E is P1 and t>=47.5; fl=0 if yeux else eclair(t,E.FL); on=fl>.02 or yeux; s.base(E,t,0,on); s.lum(LuneSalle=9,salle=.25,lampe=.7*(s.lp if fl<.1 else .2) if not yeux else .12,Palier=(9 if not yeux else .5)+420*fl,Eclair=300*fl,RougeLed=0,Fond=14*s.lp*(not yeux))
        if on: s.chose_((-.85,8.05,2.52),0,tete=20 if E is P1 else 34,spine=14,pitch=4,lueur=.7 if fl>.02 else 30.,ecarte=.16 if yeux else None)
        s.cam_escalier()
    def descend(s,E,t):
        """À chaque saut de la lampe, elle est quelques marches plus bas."""
        i=0 if t<54.4 else 1 if t<55.6 else 2; n=(10,5,1)[i]; s.base(E,t,0,1); s.lum(LuneSalle=9,lampe=.9*s.lp,Palier=34,RougeLed=0,Contre=0,Fond=20*s.lp); s.chose_((-.85+(.02,-.05,.04)[i],4.4+.30+n*.26+.12,(n+1)*.18),0,tete=(14,-24,30)[i],spine=(10,22,14)[i],pitch=(0,6,-4)[i],yaw=(0,10,-8)[i],bras=(38,30,44)[i],lueur=.5); s.cam_escalier()
    def tourne(s,t,pos=(.45,1.55,0),**k): return s.lea_(t,pos,207,**k)
    def cam_tourne(s,t,pos,d=.95,dx=0): f=V((-.454,.891,0)); c=V(pos)+f*d+V((dx,0,s.ez-.05)); s.bosse(t,c,V(pos)+V((0.02,0,s.ez-.062)),50,V(pos)+f*.12+V((0,0,s.ez)),2.2)
    def leve(s,E,t):
        """Des pas, à l'étage."""
        q=[38.6,39.7,40.9]; k=sum(math.exp(-(t-x)*7) for x in q if t>=x); s.base(E,t,1); pos=(.45,1.55,0); L=s.tourne(t,pos,yaw=tr([[38,22],[38.62,22],[38.8,0,1]],t),pitch=tr([[38,2],[38.62,2],[38.9,-13,1],[39.7,-13],[39.9,-17,1]],t)+.8*k,peur=tr([[38,.75],[38.6,.75],[38.75,1.05,1]],t),gx=tr([[38.6,10],[38.7,0,1],[39.72,0],[39.8,8,1],[40.9,8],[41,0,1]],t),gy=tr([[38.6,0],[38.75,15,1]],t),lid=cligne(t,[38.45,40.2]),pup=.25,bouche=.10*sm(38.6,38.8,t),br=.9*sm(38.6,38.8,t)+.2*math.sin(t*9))
        s.lum(L,Lune=4.5+10*eclair(t,E.FL),Visage=1.8,Contre=7*s.lp,Dessous=5*s.lp,LuneSalle=6,lampe=.62*(1-.35*k)); s.cam_tourne(t,pos,mix(.95,.84,(t-38)/3)); s.O['Camera'].location.z+=.004*k*math.sin(t*90)
    def recule(s,E,t):
        """« Non. Non, non, non… Je ne monte pas. »"""
        s.base(E,t,1); y=1.75-.30*sm(47.8,49.1,t); pos=(.31+.15*sm(47.8,49.1,t),y,0); L=s.tourne(t,pos,yaw=tr([[47.75,0],[49.6,0],[49.85,-13,1],[50.2,12],[50.55,-12],[50.9,10],[51.3,-6],[51.8,0]],t),pitch=tr([[47.75,-8],[49.5,-2]],t)+1.2*dr(t,7,2),peur=mix(1.05,.85,sm(48.5,50,t)),gx=2*dr(t,30,4),gy=tr([[47.75,10],[49.6,7]],t),lid=max(cligne(t,[48.9,51.6]),.85*sm(49.75,49.85,t)*(1-sm(50.15,50.3,t))),pup=.23,pas=math.pi*(49.17-t)/.6,amp=.35*(1-sm(48.8,49.2,t)),bouche=.05)
        s.lum(L,Lune=4.5,Visage=1.9,Contre=8*s.lp,Dessous=5*s.lp,LuneSalle=6,lampe=.62*s.lp); s.cam_tourne(t,(.46,1.45,0),mix(1.16,.80,sm(47.9,53,t))); s.cam.data.dof.focus_distance=max(.3,(s.cam.location-V((pos[0],pos[1],s.ez))).length-.11)
    def compose(s,E,t):
        """Elle arrache le combiné et compose un numéro."""
        s.base(E,t,1); bpy.context.view_layer.update(); W=s.tel.matrix_world; seq=[0,4,2,7,5,8]; lv=out(56.30,56.85,t); R=W@s.repos; X=V((1,0,0))
        M=R.copy(); M.translation=R.translation+V((.24,-.10,.26))*lv; M=M@Euler((0,-.9*lv,.5*lv)).to_matrix().to_4x4()
        i=min(5,max(0,int((t-56.75+.12)/.3))); u=(t-(56.75+i*.3)); pr=max(0,1-abs(u-.03)/.07) if t>56.6 else 0; ko=s.O[f'Touche{seq[i]}']; ko.location.z=s.keys[seq[i]].z-.0028*pr; bpy.context.view_layer.update(); n0,n1=seq[max(0,i-1)],seq[i]; v=sm(-.14,-.02,u) if i else 1.
        k0=s.O[f'Touche{n0}'].matrix_world.translation; k1=ko.matrix_world.translation; b=k0.lerp(k1,v)+V((0,0,.0045+.020*(1-pr)*min(1,abs(u)*8))); ar=out(56.35,56.75,t); b=b+V((.09,-.20,.14))*(1-ar)
        s.combine_a(M); L=s.lea_(t,(1.47,1.94,0),180,peur=.8,penche=22,bras={'L':dict(but=b,F=(-.62,.42,-.66),K=(.62,.72,.10),plie=78,index=6,pouce=44),**({'R':dict(but=M@V((.045,0,.022))+V((.06,-.10,.16))*(1-out(56.0,56.27,t)),F=(-.35,.75,-.45),K=(-1,-.2,.1),plie=48,pouce=30,bout='paume')} if lv<.9 else {})})
        s.lum(L,LuneSalle=9,lampe=.50*max(s.lp,.12),Visage=1.4,Lune=1.2,Contre=0); s.cordon(M@V((.100,0,-.010)),sag=.05,wob=.06); c=W.translation; s.bosse(t,(c.x-.20,c.y-.33,c.z+.36),(c.x+.01,c.y-.005,c.z+.06),36,k1,5,1.2)
    def final(s,E,t):
        """Elle enregistre le message qu'elle a écouté. Derrière elle… « Trop tard. »"""
        st=0 if t<63.3 else 1 if t<64.55 else 2 if t<65.75 else 3; s.base(E,t,1,st>0); lp=s.lp; hn=out(67.55,68.35,t); near=sm(66,68.8,t); fl=s.fl
        if st:
            P=[None,(.40,3.35,.04),(.36,1.62,.06),(.205,.33,.10+s.dz*.75)][st]; s.chose_(P,0,tete=(0,4,15,mix(17,30,near))[st]+1.2*dr(t,5,1.5),spine=(0,4,8,mix(7,12,near))[st],pitch=(0,0,2,mix(-6,-2,near))[st],yaw=(0,0,-6,-14)[st],lueur=(0,.35,.3,.26)[st],ecarte=.155 if st==3 else None)
            if hn>0: s.main_chose(t,hn,67.95)
        w=out(67.9,68.02,t); re=sm(61.9,62.7,t); p=mix(mix(.70,.95,re),1.12,w)
        s.lea_(t,(0,0,0),0,yaw=1.4*dr(t,6)+tr([[59.6,-6],[62,-3],[63.2,0]],t),pitch=tr([[59.6,3],[61.8,2],[62.4,-2],[65.8,0],[66.4,-2]],t)-2.5*w,roll=-3+dr(t,8),peur=p,gx=tr([[59.6,-6],[60.6,5],[61.8,0],[64,-3],[65.9,0],[66.6,0],[66.75,12,1],[67.88,12],[67.95,2,1]],t),gy=tr([[59.6,-4],[61.9,-4],[62.1,2,1]],t),lid=max(cligne(t,[60.3,62.05,64.9]),.55*sm(66.0,66.2,t)*(1-out(66.45,66.55,t))),pup=mix(.20,.10,w),bouche=.02+.30*w,br=(math.sin(t*4.2)*(1-sm(65.9,66.1,t))+.6*w),E={'neck-platysma':.4*w})
        a=s.lea; M=s.oreille(a); s.combine_a(M); hd=a.matrix_world@a.pose.bones['head'].matrix@a.data.bones['head'].matrix_local.inverted(); q=hd.to_3x3(); c=a.pose.bones['lowerarm02.R'].constraints['IK']; c.influence=1; bpy.context.view_layer.update()
        s.main(a,'R',M@V((-.006,-.004,.030)),q@V((.20,-.86,.42)),q@V((-.05,.42,.90)),plie=50,pouce=26,bout='paume'); s.hang('Queue',.02,.10,(.03*dr(t,10),.02*dr(t,11)))
        s.lum(None,Lune=7,LuneSalle=8,Contre=9*lp,Rappel=1.1*lp,Fond=20*lp,Main=.8*hn,lampe=.8*lp,Visage=1.0+10*fl); s.O['Rappel'].data.color=(1,.60,.34); s.cordon(M@V((.100,0,-.010)),sag=.25,wob=.0,tours=70)
        u=sm(59.6,69,t); s.bosse(t,(mix(.03,.052,u),mix(-1.06,-.86,u),s.ez+.010),(.068*sm(62.5,64,t)+.01,0,s.ez-.028),50,(0,-.15,s.ez),mix(2.4,3.6,sm(65.4,66.2,t)))
    def main_chose(s,t,hn,t2):
        T=s.ch; c=T.pose.bones['lowerarm02.R'].constraints['IK']; c.influence=1; s.O['CibleMain'].location=V((.26,.30,1.15)).lerp(V((.158,.070,1.418)),hn)+V((0,0,s.dz)); bpy.context.view_layer.update(); s.oriente(T,'R',(-.30,-1,mix(.35,-.12,hn)),(-1,.3,.05)); ty=out(t2-.2,t2+.55,t)
        for i,fz in enumerate(range(2,6)):
            b=mix(-16,17,cl(ty*1.3-i*.08))
            for q,kk in((1,1.),(2,1.5),(3,1.2)): rig.rot2(T,f'finger{fz}-{q}.R',b*kk+3*math.sin(t*5+i)*(1-ty))
        bpy.context.view_layer.update()
    def pendule(s,ang,buzz=0,L=.50):
        """Le combiné pend au bout de son fil, devant la table."""
        T=s.tel.matrix_world.translation; top=V((T.x-.02,2.085,.752)); a=ang; d=V((math.sin(a),0,-math.cos(a))); p=top+d*L; M=Matrix((-d,V((0,1,0)),(-d).cross(V((0,1,0))))).transposed().to_4x4(); Rz=Matrix.Rotation(.55,4,'X'); M.translation=p+d*.09+V((.0022*buzz,0,.0015*buzz)); s.combine_a(M@Matrix.Rotation(math.pi,4,'Y').to_4x4()@Matrix.Rotation(1.0,4,'X')); s.cordon(p+d*-.002,sag=.0,wob=.0,tours=44)
        cu=s.O['CordonTel'].data; sp=cu.splines[0]; n=len(sp.points); q=np.zeros(n*4,np.float32); sp.points.foreach_get('co',q); q=q.reshape(-1,4); a0=np.array(s.tel.matrix_world@V((.088,-.02,.016))); a1=np.array(top); b=np.array(p-d*.004); u=np.linspace(0,1,n); st=a0+(np.array(p)-a0)*u[:,None]; of=q[:,:3]-st; k=.30; c=np.where(u[:,None]<k,a0+(a1-a0)*(u[:,None]/k),a1+(b-a1)*((u[:,None]-k)/(1-k))); q[:,:3]=c+of*np.array([1,1,.6]); sp.points.foreach_set('co',q.ravel()); cu.update_tag(); return p+d*.09
    def pendu(s,E,t):
        s.base(E,t,0); vib=t>40; a=.13*(math.sin(t*2.1+.6)*math.exp(-t*.12) if not vib else .33*math.sin(t*2.1)); p=s.pendule(a,(1 if int(t*24)%2 else -1) if vib and any(q<=t<q+1.2 for q in(46.4,48.4)) else 0)
        s.lum(LuneSalle=16,lampe=.9*s.lp,RougeLed=0,Serrure=0); s.O['Rappel'].location=(.75,1.35,.9); s.O['Rappel'].rotation_quaternion=(p-V((.75,1.35,.9))).to_track_quat('-Z','Y'); s.O['Rappel'].data.energy=1.0+2.6*s.lp; s.O['Rappel'].hide_render=False; s.camera((1.02,1.18,.56),(1.265,2.12,.40),38,(1.265,2.085,.3),2.4)
    def pendu_nuit(s,E,t):
        s.base(E,t,0); p=s.pendule(.13*math.sin(t*2.1)); s.lum(LuneSalle=4,lampe=0,RougeLed=.5*s.ledon); s.O['Rappel'].location=(.75,1.35,.9); s.O['Rappel'].rotation_quaternion=(p-V((.75,1.35,.9))).to_track_quat('-Z','Y'); s.O['Rappel'].data.energy=.8; s.O['Rappel'].data.color=(.5,.65,1); s.O['Rappel'].hide_render=False; s.camera((1.02,1.18,.56),(1.265,2.12,.40),38,(1.265,2.085,.3),2.4)
    def porte_nuit(s,E,t):
        s.base(E,t,0); s.lum(SousPorte=170,RasPorte=1.0,LuneSalle=2.5,lampe=0,RougeLed=0)
        for o in s.jam: o.hide_render=t<85.8; o.location.z=.4 if t>=85.95 else .43
        s.camera((.02,.62,.62),(.01,-1.55,.62),32,(0,-1.52,.4),4)
    # ================================================================ PARTIE 2
    def oeil_(s,E,t,ex,peur,gx,gy,lid,pup,on=1.):
        """Son œil, contre le judas : un petit disque de lumière."""
        s.base(E,t,1); L=s.lea_(t,(0,-.90,0),0,peur=peur,gx=gx,gy=gy,lid=lid,pup=pup,br=0,levres=False); e=s.O['OeilLea.L'].matrix_world.translation; c=V((e.x+ex,e.y-.155,e.z+.002)); d=s.O['Disque']; d.location=V((e.x+.004,e.y-.42,e.z+.012)); d.rotation_mode='QUATERNION'; d.rotation_quaternion=(V((e.x,e.y,e.z-.001))-d.location).to_track_quat('-Z','Y'); d.data.spot_size=math.radians(6.4); d.data.spot_blend=.25
        s.lum(L,LuneSalle=3,lampe=0,Disque=5.0*on,Lune=.55,Contre=.4,RougeLed=0); s.O['Porte'].location.y=-30; s.bosse(t,(c.x,c.y,c.z),(c.x-ex*.3,e.y,e.z),46,(e.x,e.y-.014,e.z),9,.12)
    def oeil_accroche(s,E,t):
        f=t+4.8; s.oeil_(E,t,tr([[0,-.016],[.7,0,1]],f),.35+.75*sm(1.0,1.5,f),tr([[1.2,0],[1.35,7,1],[2.2,7],[2.35,-5,1]],f),0,cligne(f,[.55]),mix(.26,.12,sm(.9,1.6,f)),1 if f<2.9 or h1(math.floor(f*24))>.5 else .15)
    def oeil(s,E,t): s.oeil_(E,t,tr([[30.7,-.045],[31.7,0,1]],t),.45+.5*sm(32.2,32.5,t),tr([[32.3,0],[32.42,6,1]],t),0,cligne(t,[31.75]),mix(.25,.13,sm(31.4,32.2,t)))
    def lum_C(s,L,**k): lp=s.lp; d=dict(Lune=6.5,LuneSalle=8,Contre=9*lp,Rappel=1.1*lp,Fond=20*lp,Visage=1.4+9*s.fl,lampe=.8*lp); d.update(k); s.lum(L,**d)
    def regarde(s,E,t):
        """Personne derrière elle. On frappe."""
        s.base(E,t,1); lk=tr([[3.4,-4],[4.0,-4],[4.25,38,1],[5.0,38],[5.25,-30,1],[5.85,-28],[6.05,0,1]],t); k=out(6.0,6.1,t); L=s.lea_(t,(0,0,0),0,yaw=lk*.8,pitch=2-3*k,peur=.55+.5*k,gx=lk*.5,lid=cligne(t,[3.75,4.1,5.1]),pup=.2,bouche=.06); s.lum_C(L); s.bosse(t,(.05,mix(-1.0,-.92,(t-3.4)/3),s.ez+.01),(.03,0,s.ez-.035),50,(0,-.13,s.ez),2.4,1.4)
    def porte(s,E,t):
        n=int(t*2)%2; s.base(E,t,0); s.lum(SousPorte=170,RasPorte=1.7,LuneSalle=24,lampe=.30*s.lp,RougeLed=0)
        for o,x in zip(s.jam,(-.13,.12)): o.location.x=x+(.006 if n else -.004)
        s.camera((.02,1.35,1.02),(.01,-1.55,.92),32,(0,-1.52,.9),4)
    def marche(s,E,t):
        """Elle avance vers la porte."""
        ph=math.pi*(1+np.interp(t,[10.6,11.23,11.84,12.34,12.94,13.5],[0,1,2,3,4,4.8])); amp=.62*sm(10.5,10.9,t)*(1-sm(12.95,13.35,t)); y=1.15-tr([[10.4,0],[13.3,1.55]],t); s.base(E,t,1); L=s.lea_(t,(.02,y,0),0,peur=.62,pitch=2,yaw=1.5*dr(t,6),gx=0,lid=cligne(t,[10.95,12.6]),pas=ph,amp=amp,sway=(.05*math.sin(ph),0),pup=.21)
        s.lum_C(L,RasPorte=0,Dessous=3.,Fond=12*s.lp,Lune=4.,Visage=.7); s.bosse(t,(.12,max(y-1.42,-1.44),1.36),(.02,y,s.ez-.13),52,(0,y-.13,s.ez),2.8,1.6)
    def poignee(s,E,t):
        """Sa main s'approche, se retire. Puis la poignée tourne toute seule."""
        s.base(E,t,1 if t<17.75 else 0); lev=tr([[18.1,0],[19.2,1],[19.62,.94]],t); a=34*lev
        if 19.2<t<19.72: a+=1.1*math.sin(t*61)+.8*math.sin(t*83)
        if t>=19.72: a=34*math.exp(-(t-19.72)*17)*math.cos((t-19.72)*46); s.batt.location.y=.0025*secousse(t,[(19.72,1)])
        s.hand.rotation_euler.y=-math.radians(a); pu=(.5+.5*math.sin((t-15.2)*7))*sm(15.1,15.4,t)*(1-sm(17.6,17.9,t))
        if t<17.75:
            bpy.context.view_layer.update(); h=s.hand.matrix_world.translation+V((-.070,.030,.014)); u=tr([[13.4,0],[14.9,.90],[15.4,.955],[17.18,.965],[17.52,0,1]],t); tb=.004*(1+2.5*(u>.9)); b=h+V((-.30,.50,-.20))*(1-u)+V((tb*math.sin(t*23),tb*math.sin(t*31),tb*math.sin(t*27)))
            s.lea_(t,(-.16,-1.00,0),0,peur=.8,penche=10,bras={'L':dict(but=b,F=(.50,-.84,-.12),K=(-.80,-.42,.30),plie=mix(16,30,sm(15,16,t)),pouce=8,bout='finger3-3')},pup=.2)
        s.lum(None,SousPorte=140,RasPorte=1.0,LuneSalle=14,AppointSerrure=12+3*pu,lampe=.25*s.lp,RougeLed=0,Main=0); r=s.O['AppointSerrure'].data; r.color=(1,mix(.62,.10,pu),mix(.33,.06,pu)); v=(t-13.4)/6.9; s.bosse(t,(.29,mix(-.93,-1.05,v),1.055),(.315,-1.5,1.02),42,(.36,-1.485,1.0),3.2,.6)
    def cam_porte(s,t,u=0.): s.bosse(t,(.07,mix(-1.50,-1.42,u),s.ez+.0),(.02,-.60,s.ez-.045),mix(38,44,u),(0,-.72,s.ez),2.4,1.2)
    def devant_porte(s,E,t,**k): s.base(E,t,1); L=s.lea_(t,(0,-.60,0),0,**k); s.lum_C(L,Dessous=4.5,Lune=5,Visage=2.2,Fond=14*s.lp); return L
    def pas_elle(s,E,t): s.devant_porte(E,t,peur=.85,yaw=2*dr(t,6),pitch=tr([[20.3,8],[20.75,-1]],t),gy=tr([[20.3,-14],[20.6,0,1]],t),lid=cligne(t,[20.6,22.3]),pup=.24); s.cam_porte(t,.2+.2*(t-20.3)/2.5)
    def tes_cles(s,E,t): s.devant_porte(E,t,peur=tr([[26.2,.75],[29.8,.75],[30.3,1.0]],t),roll=3*math.sin(t*.7),yaw=3*dr(t,6),pitch=1.5*dr(t,7),lid=cligne(t,[26.9,28.4,29.98]),gx=3*math.sin(t*3),pup=.23); s.O['Visage'].data.energy*=1.35; u=sm(26.2,30.7,t); s.bosse(t,(mix(-.47,-.40,u),mix(-1.30,-1.24,u),s.ez-.10),(.015,-.62,s.ez-.035),mix(44,50,u),(-.02,-.71,s.ez),2.4,1.5,2)
    def judas(s,E,t,l,on):
        s.base(E,t,0,on,1); s.lum(NeonA=20*l,NeonB=16*l,LuneSalle=0,lampe=0,RougeLed=0); s.em('Neon').default_value=14*l+.02; s.O['Battant'].location.y=0
        for q in s.jam: q.hide_render=True
        for n in('Rappel','Contre'): s.O[n].hide_render=True
        s.camera((0,-1.665,1.52),(0,-4,1.38),20,(0,-3,1.4),16); s.cam.data.dof.use_dof=False; c=s.cam.data; c.type='PANO'; c.panorama_type='FISHEYE_EQUIDISTANT'; c.fisheye_fov=math.radians(158); r=s.sc.render; s.carre=True; r.resolution_x=r.resolution_y=int(s.res*1.18)
    def judas_loin(s,E,t):
        l=0 if t>=36 else .35 if t>35.2 and h1(math.floor(t*12))<.4 else 1.
        if l: s.chose_((.05,-6.35,-.02),180,tete=3,spine=6,lueur=.05)
        s.judas(E,t,l,1)
    def judas_pres(s,E,t):
        u=sm(37.3,39.8,t); l=0 if t>=40.3 else (.2 if h1(math.floor(t*24))<.5 else 1) if t<36.75 else 1.; L=0
        s.chose_((.02,mix(-2.42,-2.16,sm(36.5,40.3,t)),-.02),180,tete=2+30*u+1.0*math.sin(t*31)*u*.4,spine=12,pitch=-4,lueur=.05+.35*u); s.ch.location.z+=mix(1.40,1.50,u)-s.O['OeilChose.L'].matrix_world.translation.z; bpy.context.view_layer.update(); s.hang('CheveuxChose',.05,.20); s.judas(E,t,l,1)
    def judas_oeil(s,E,t):
        u=t-41.2; n=math.floor(u*9); w=.5 if u<.5 else .08; s.chose_((0,-2.0,-.30),180,tete=8,spine=12,lueur=.10); e=s.O['OeilChose.L'].matrix_world.translation.copy(); d=V((.012,-1.665-.062,1.522))-e; s.ch.location+=d; bpy.context.view_layer.update(); rig.gaze(s.eyC,(h1(n)-.5)*44*w,(h1(n+40)-.5)*30*w,.02 if .62<u<.72 else 1); s.hang('CheveuxChose',.05,.20,(0,0)); s.judas(E,t,1,1); s.O['Disque'].location=(.03,-1.655,1.55); s.O['Disque'].rotation_mode='QUATERNION'; s.O['Disque'].rotation_quaternion=V((0,-1,-.3)).to_track_quat('-Z','Y'); s.O['Disque'].data.spot_size=2.2; s.O['Disque'].data.energy=.35; s.O['Disque'].hide_render=False
    def bond(s,E,t):
        """Elle bondit en arrière."""
        u=out(42.3,43.5,t); y=-.95+1.75*u; s.base(E,t,1); L=s.lea_(t,(.05,y,0),0,peur=1.15,penche=-8*(1-u)-2,pitch=-6*(1-u),pas=math.pi*(1+np.interp(t,[42.3,42.39,42.71,43.45],[0,.2,1.2,2])),amp=.55*(1-u),bouche=.25,pup=.10,sway=(0,-.18*(1-u)),bras={'L':dict(but=V((.17,y-.33,1.24+.05*u)),F=(-.15,-.35,.93),K=(-.9,.1,.1),plie=30,bout='paume'),'R':dict(but=V((-.11,y-.31,1.20+.06*u)),F=(.15,-.35,.93),K=(.9,.1,.1),plie=24,bout='paume')}); s.lum_C(L,Dessous=4*(1-u)+1,Fond=14*s.lp); s.bosse(t,(.10,-1.44,1.30),(.05,y,1.24),30,(0,y-.13,s.ez),3.2,2.2)
    def panique(s,E,t): s.base(E,t,1); L=s.lea_(t,(0,0,0),0,peur=1.1,bouche=.12+.10*math.sin(t*9),br=math.sin(t*9),yaw=tr([[43.5,0],[44.5,0],[44.7,-20,1]],t)+2*dr(t,6,2),gx=tr([[44.45,0],[44.55,-16,1]],t),gy=tr([[44.5,0],[44.6,-5,1]],t),lid=cligne(t,[44.5]),pup=.11); s.lum_C(L); s.bosse(t,(.05,mix(-.80,-.88,(t-43.5)/1.5),s.ez+.01+.004*math.sin(t*9)),(.02,0,s.ez-.035),50,(0,-.13,s.ez),2.4,2.)
    def larme_(s,t,u):
        """Une larme : la goutte, et la trace mouillée qu'elle laisse sur la joue."""
        if 'Filet' not in bpy.data.objects:
            m=bpy.data.materials.new('Larme2'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); T=n.new('ShaderNodeBsdfTransparent'); T.inputs[0].default_value=(.95,.93,.92,1); G=n.new('ShaderNodeBsdfGlossy'); G.inputs['Roughness'].default_value=.16; G.inputs['Color'].default_value=(1,1,1,1); w=n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value=.45; r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.26; r.inputs['To Max'].default_value=.62; x=n.new('ShaderNodeMixShader'); o=n.new('ShaderNodeOutputMaterial')
            l.new(w.outputs['Facing'],r.inputs['Value']); l.new(r.outputs['Result'],x.inputs[0]); l.new(T.outputs[0],x.inputs[1]); l.new(G.outputs[0],x.inputs[2]); l.new(x.outputs[0],o.inputs[0]); s.goutte.data.materials[0]=m; s.goutte.visible_shadow=False
            c=bpy.data.curves.new('Filet','CURVE'); c.dimensions='3D'; c.bevel_depth=.0011; c.bevel_resolution=4; c.materials.append(m); f=bpy.data.objects.new('Filet',c); f.visible_shadow=False; bpy.context.scene.collection.objects.link(f)
        dg=bpy.context.evaluated_depsgraph_get(); o=s.O['Corps'].evaluated_get(dg); e=s.O['OeilLea.L'].matrix_world.translation; r=s.lea.matrix_world.to_3x3(); I=o.matrix_world.inverted(); f=bpy.data.objects['Filet']; f.hide_render=True; P=[]
        for k in range(29):
            v=u*k/28; a=V((e.x,e.y,e.z-.0135-.052*v))+r@V((.006+.004*math.sin(v*5),-.2,0)); ok,p,n,_=o.ray_cast(I@a,(I.to_3x3()@(r@V((0,1,0)))).normalized())
            if ok: P.append(o.matrix_world@p)
        if not P: return
        g=.75+.25*math.sin(math.pi*min(1,u*1.4)); s.goutte.hide_render=u<=0; s.goutte.location=P[-1]; s.goutte.scale=(.0022*g,.0014*g,.0034*g)
        if len(P)>3 and u>.03:
            f.data.splines.clear(); q=f.data.splines.new('POLY'); q.points.add(len(P)-1); f.hide_render=False
            for k,p in enumerate(P): q.points[k].co=(*p,1); q.points[k].radius=.45+.55*k/len(P)
    def larme(s,E,t):
        """La voix de maman. La vraie."""
        s.base(E,t,1); L=s.table_(t,peur=.85,pitch=5,yaw=2*dr(t,6),roll=3,gx=0,gy=-9,lid=max(cligne(t,[54.1,55.6]),.12),bouche=.05+.04*math.sin(t*5),pup=.23); s.larme_(t,sm(54.2,56.5,t)); s.lum_table(L,RougeLed=1.2,Visage=2.6*s.lp+1.4); s.cam_table(t,1.05,.5+.4*(t-53.6)/3)
    def pieds(s,E,t):
        k=cl((t-59.3)/1.6); k=round(k*24)/24; s.base(E,t,0); l=1 if t<61.4 else 1 if t<61.7 and h1(math.floor(t*24))<.5 else 0
        for i,(o,x) in enumerate(zip(s.jam,(-.13,.12))): o.location=(x-1.25*k*k*(1.0 if i==0 else 1.0)-.03*math.sin(k*14+i*2.4),-1.95,.4+(.05*max(0,math.sin(k*14+i*math.pi)) if 0<k<1 else 0)); o.hide_render=k>=1
        s.lum(SousPorte=170*l+.01,RasPorte=1.7*l+.01,LuneSalle=20,lampe=.30*s.lp,RougeLed=0); s.camera((.02,.85,.60),(.01,-1.55,.60),32,(0,-1.52,.4),4)
    def derriere(s,E,t):
        """Elle ferme les yeux, soulagée. À chaque coupure de lampe, la chose est plus près."""
        tc=float(np.interp(t,[62.4,64.6,64.95,66.05,66.4,67.4,67.75,67.95,68.15,69.9],[.2,2.45,2.80,4.25,4.62,5.75,6.15,6.42,7.70,9.35])); s.base(E,t,1,1); a=s.lea; a.location=(0,0,0); a.rotation_euler=(0,0,0)
        for k in 'LR': a.pose.bones['lowerarm02.'+k].constraints['IK'].influence=0
        s.ch.rotation_euler=(0,0,0); s.eyeglow(.22); s.C(tc)
    def salon(s,E,t):
        """Tout recommence. Et le portrait, au mur, a des yeux."""
        s.base(E,t,1); 
        for o in s.portrait: o.hide_render=False
        L=s.lea_(t,(1.06,1.70,0),180,peur=.5,pitch=tr([[73.2,2],[74.6,2],[75.4,10]],t),yaw=6*math.sin(t*.8),sway=(.03*math.sin(t*1.3),0)); s.lum(L,LuneSalle=12,lampe=.95*s.lp,RougeLed=.14*s.ledon,Lune=3.5,Contre=9,Fond=12); u=sm(73.2,77.7,t); s.bosse(t,(mix(1.74,1.58,u),mix(.30,.85,u),1.46),(mix(.94,1.0,u),3.5,mix(1.34,1.43,u)),mix(31,36,u),(1.02,2.9,1.3),5,.8)
    def pas_encore(s,E,t):
        """« Non… Pas encore. »"""
        w=sm(79.4,80.1,t); s.base(E,t,1); L=s.table_(t,peur=.55+.45*w,pitch=mix(7,0,w),yaw=1.5*dr(t,6)+tr([[80.6,0],[81,-7],[81.5,6],[82,0]],t),roll=dr(t,8),gx=0,gy=mix(-13,0,out(79.9,80.1,t)),lid=cligne(t,[78.3,80.15,81.9]),pup=.23); s.lum_table(L,RougeLed=1.0*s.ledon); s.cam_table(t,1.,.2+.6*(t-77.7)/4.9)

    # ------------------------------------------------ calcul d'une image
    VISAGE='voix_entree voit ecoute leve recule final oeil_accroche oeil regarde marche pas_elle tes_cles bond panique larme derriere pas_encore'.split()
    def visage(s,p,t,avant,chemin,spp):
        """Ne recalcule que le visage de Léa et le fond dans l'image déjà calculée (après une retouche des yeux ou des lèvres)."""
        from PIL import Image,ImageDraw,ImageFilter; from bpy_extras.object_utils import world_to_camera_view as w2c; r=s.sc.render; tmp=chemin+'.v.png'
        def cadre():
            bpy.context.view_layer.update(); h=s.lea.pose.bones['head']; M=s.lea.matrix_world@h.matrix@h.bone.matrix_local.inverted(); P=[w2c(s.sc,s.cam,M@V((x,y,s.ez+z))) for x in(-.082,.082) for y in(-.17,-.05) for z in(-.135,.050)]
            m=.015; r.border_min_x,r.border_max_x=max(0,min(q.x for q in P)-m),min(1,max(q.x for q in P)+m); r.border_min_y,r.border_max_y=max(0,min(q.y for q in P)-m),min(1,max(q.y for q in P)+m); r.use_border=True; r.use_crop_to_border=False
        s.image(p,t,tmp,spp,cadre); r.use_border=False; a=Image.open(avant).convert('RGB'); b=Image.open(tmp).convert('RGB'); W,H=a.size; f=max(4,W//60); box=[r.border_min_x*W,(1-r.border_max_y)*H,r.border_max_x*W,(1-r.border_min_y)*H]
        box=[int(v)+(f if (0 if i<2 else (W,H)[i-2])!=round(v) else 0)*(1 if i<2 else -1) for i,v in enumerate(box)]; k=Image.new('L',(W,H),0); ImageDraw.Draw(k).rectangle(box,fill=255); k=k.filter(ImageFilter.GaussianBlur(f/2.5)); a.paste(b,(0,0),k); a.save(chemin+'.t.png'); os.replace(chemin+'.t.png',chemin); os.remove(tmp)
    def image(s,p,t,chemin,spp,cadre=None):
        E,ts,n,o,u,_=plan(p,t); r=s.sc.render; s.carre=False; r.resolution_x=s.res; r.resolution_y=round(s.res*16/9/2)*2; s.cam.data.type='PERSP'; s.cam.data.dof.use_dof=True; s.O['Rappel'].data.color=(1,.60,.34); s.O['AppointSerrure'].data.color=(1,.62,.33)
        if 'zoom' in o: r.resolution_x=round(s.res*1.22/2)*2; r.resolution_y=round(s.res*1.22*16/9/2)*2
        getattr(s,n)(E,ts); s.sc.cycles.seed=7; s.sc.cycles.samples=spp+(4 if 'fige' in o else 0); r.filepath=chemin; cadre and cadre(); bpy.ops.render.render(write_still=True)
def main(a):
    def opt(n,d,f=int):
        if n in a: i=a.index(n); a.pop(i); return f(a.pop(i))
        return d
    res,spp,part,pas=opt('--res',540),opt('--spp',6),opt('--part','1/1',str),opt('--pas',1); avant,seul=opt('--avant','',str),opt('--images','',str); mode,dos,q=a[:3]; os.makedirs(dos,exist_ok=True); S=Scene(); film.config(res,spp); S.res=res
    if mode=='essai': L=[(x.split(':')[0],float(x.split(':')[1])+PARTIES[x.split(':')[0]][0].OFF,x.replace(':','_')) for x in q.split(',')]
    else:
        L=[]; vu=set()
        for i in range(0,nimages(q),pas):
            f=fichier(q,i/FPS)
            if f and f not in vu: vu.add(f); L.append((q,i/FPS,f))
        if seul: L=[q for q in L if q[2][4:].isdigit() and int(q[2][4:]) in {int(v) for v in seul.split(',')}]
        k,n=map(int,part.split('/')); L=L[k-1::n]
    for p,t,f in L:
        c=os.path.join(dos,f+'.png')
        if mode in('rendre','visage') and os.path.exists(c): continue
        if mode=='visage':
            a=os.path.join(avant,f+'.png'); t0=time.time()
            if plan(p,t)[2] in S.VISAGE: S.visage(p,t,a,c,spp); print('visage',f,round(time.time()-t0,1),flush=True)
            else: os.link(a,c)
            continue
        t0=time.time(); tmp=os.path.join(dos,'.'+f+'.png'); S.image(p,t,tmp,spp); os.replace(tmp,c); print('image',f,round(time.time()-t0,1),flush=True)
