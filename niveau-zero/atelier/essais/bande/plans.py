# Le découpage de la bande-annonce. PLANS : [début, fin, source, départ dans la source, options] (fond : fondu enchaîné en s ; coup : recul de l'image à l'impact ; sec : secousse en points ; eclair : éclat blanc ; avance : lent zoom ; v : vitesse).
# 'frappe' : les trois images à l'encre du coup (f2, 444 à 446), ralenties sans répétition : ffmpeg minterpolate=fps=96 sur f2 440 à 451, images 16 à 27.
# Coupes calées sur la musique : titre0 joué depuis 18,28 s (grande entrée à 38,24), combat1 dont la première frappe (0,62) tombe à 33,10, boss0 pris à 34,40.
G=lambda m:33.10+m-.62; Q=lambda k:51.20+k*.855
C={'coup':.030}; I={'coup':.040,'sec':3,'eclair':.45}
PLANS=[
 (0,4.4,'lacO',0,{}),(4.4,8.1,'village',0,{'fond':.6}),(8.1,11.0,'cerisierB',0,{'fond':.6}),(11.0,14.5,'dos',0,{'fond':.6}),(14.5,19.96,'etincelle',.05,{'fond':.4}),
 (19.96,22.0,'f1',2.0,{}),(22.0,24.02,'volcan',0,{}),(24.02,25.5,'givre',0,{}),(25.5,27.5,'cristal',0,{}),(27.5,29.27,'lagune',0,{}),(29.27,31.84,'baleine',0,{}),
 (31.84,33.10,'declic',0,{}),
 (G(.62),G(2.5),'trounoir',0,I),(G(2.5),G(4.36),'exti',0,C),(G(4.36),G(5.18),'orage',0,C),(G(5.18),G(6.2),'trombe',0,C),(G(6.2),G(7.44),'geodeB',0,C),(G(7.44),G(9.12),'dragB',0,C),(G(9.12),G(10.12),'vagueH',.42,C),(G(10.12),G(11.78),'mont',0,C),(G(11.78),G(13.24),'casB',0,I),(G(13.24),G(15.12),'ange',0,{}),(G(15.12),G(17.34),'demon',0,{}),(G(17.34),G(18.72),'finB',0,I),
 (Q(0),Q(1),'vorn',0,C),(Q(1),Q(2),'azgarod',0,C),(Q(2),Q(3),'serael',0,C),(Q(3),Q(4),'morkhaim',0,C),(Q(4),Q(5),'ithuriel',0,C),(Q(5),Q(6),'ouroth',0,C),
 (Q(6),57.61,'f2',6.1,{}),(57.61,58.47,'f2',10.6,{}),(58.47,59.33,'f2',13.5,{}),(59.33,60.19,'f2',15.5,{}),(60.19,61.36,'f2',17.33,{}),(61.36,61.90,'frappe',0,{}),(61.90,63.2,None,0,{}),
 (63.2,65.4,'flammeN',.05,{}),(65.4,72.4,'titreP',0,{}),
]
DUREE=72.4
TEXTES=[
 (1.0,4.2,'Ici, chacun naît avec un niveau.',{}),(11.9,14.3,'Toi, tu es à zéro.',{'x':.60,'y':.84}),(18.2,19.9,'Pour l’instant.',{'x':.24,'y':.70}),
 (29.6,31.8,'Un monde entier à explorer.',{'y':.90}),
 (33.35,34.95,'1 652 sorts.',{'t':76,'ent':.3,'pas':.012,'y':.88}),(42.75,45.2,'Tout se casse.',{'t':76,'ent':.3,'pas':.012,'y':.88}),
 (46.55,47.58,'Deviens un ange.',{'t':66,'ent':.3,'pas':.010,'so':.2,'y':.88}),(48.45,49.80,'Ou un démon.',{'t':66,'ent':.3,'pas':.012,'so':.2,'y':.88}),
 (51.3,54.4,'Sept gardiens.',{'t':76,'ent':.3,'pas':.012,'y':.88}),(57.7,60.1,'Le dernier n’a jamais perdu.',{'t':62,'ent':.35,'pas':.012,'y':.88}),
 (68.2,73,'Niveau Zéro',{'t':150,'y':.29,'esp':.02,'pas':.07,'ent':.9,'halo':(255,150,50),'ombre':.55}),(69.5,73,'Dans ton navigateur. Gratuit. Seul ou avec un ami.',{'t':42,'y':.475,'pas':.010,'ombre':.85}),
]
FONDUS=[(0,0),(.9,1),(61.85,1),(61.90,0),(63.2,0),(63.25,1),(71.5,1),(72.35,0),(73,0)]
