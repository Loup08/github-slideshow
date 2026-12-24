"""Silhouettes. t tête, c cou, v tête en avant, l largeur du buste, e épaisseur du buste, h hauteur du buste, j longueur des jambes, g grosseur des jambes,
b longueur des bras, f grosseur des bras, m mains, p pieds, w dos voûté (degrés)."""
D0 = dict(t=.70, c=.045, v=.0, l=.94, e=.92, h=1.10, j=1.28, g=.95, b=1.12, f=.94, m=.90, p=.95, w=0)
PROP = {
 'chevalier':dict(t=.70,l=1.0,h=1.12,j=1.34,b=1.14), 'mamie':dict(t=.80,c=.02,v=.05,l=.92,h=1.0,j=1.05,b=1.12,f=.8,w=13),
 'plombier':dict(t=.70,c=.02,l=1.05,e=1.0,j=1.12,g=1.05,b=1.1), 'boucher':dict(t=.62,c=.01,l=1.14,e=1.02,h=1.14,j=1.16,g=1.0,b=1.18,f=1.18,m=1.05),
 'facteur':dict(t=.72,c=.07,l=.80,e=.8,h=1.16,j=1.5,g=.78,b=1.26,f=.78), 'mime':dict(t=.72,c=.085,l=.80,e=.80,h=1.18,j=1.5,g=.76,b=1.28,f=.74,m=.95),
 'accordeon':dict(t=.74,c=.02,l=1.0,e=1.0,j=1.12,b=1.08), 'chef':dict(t=.70,c=.01,l=1.06,e=1.12,h=1.06,j=1.02,b=1.05,m=.95), 'sanglier':dict(t=.86,c=.0,l=1.12,h=1.06,j=1.05,b=1.12,f=1.1,m=1.0), 'mobylette':dict(t=.86,c=.0,l=1.0,e=1.0,h=1.0,j=1.0,g=1.0,b=1.0,f=1.0,m=1.0,p=1.0),
 'marionnettiste':dict(t=.74,c=.07,v=.05,l=.76,e=.78,h=1.18,j=1.58,g=.70,b=1.36,f=.68,m=1.0,w=9), 'magicienne':dict(t=.74,c=.06,l=.84,e=.86,h=1.10,j=1.48,g=.82,b=1.18,f=.76,m=.85), 'petanqueur':dict(t=.76,c=.01,v=.03,l=1.02,e=1.05,j=1.02,b=1.08,w=6),
 'concierge':dict(t=.76,c=.03,v=.03,l=.90,h=1.08,j=1.22,b=1.16,f=.82,w=6), 'scaphandrier':dict(t=.88,c=.0,l=1.05,e=1.0,h=1.08,j=1.12,g=1.05,b=1.1,f=1.05,m=1.0,p=1.1), 'docteur':dict(t=.76,c=.05,l=.80,e=.82,h=1.16,j=1.46,g=.78,b=1.24,f=.76),
 'pickpocket':dict(t=.76,c=.05,v=.03,l=.82,e=.84,h=1.06,j=1.38,g=.80,b=1.22,f=.76,w=8), 'apiculteur':dict(t=.80,c=.02,l=.96,j=1.18,b=1.1), 'peintre':dict(t=.74,c=.07,l=.82,e=.84,h=1.14,j=1.42,g=.80,b=1.24,f=.78),
 'golem':dict(t=.74,c=.0,l=1.12,e=1.05,h=1.10,j=1.08,g=1.1,b=1.22,f=1.12,m=1.12,p=1.05), 'gargouille':dict(t=.82,c=.02,v=.07,l=.92,e=.92,h=1.06,j=1.12,g=.86,b=1.22,f=.86,m=1.1,p=1.05,w=14),
 'footballeur':dict(t=.70,c=.05,l=.92,e=.88,h=1.10,j=1.46,g=1.0,b=1.16,f=.82), 'fermiere':dict(t=.74,c=.02,l=1.05,e=1.02,h=1.06,j=1.16,b=1.12,f=1.05,m=1.0), 'catcheur':dict(t=.60,c=.01,l=1.18,e=1.02,h=1.12,j=1.24,g=1.08,b=1.20,f=1.22,m=1.08),
 'sirene':dict(t=.74,c=.05,l=.84,e=.86,h=1.10,j=1.2,b=1.18,f=.76,m=.85), 'momie':dict(t=.76,c=.05,v=.05,l=.82,e=.80,h=1.12,j=1.40,g=.78,b=1.30,f=.76,m=1.05,w=8), 'hommecanon':dict(t=.68,c=.04,l=1.02,e=.98,h=1.10,j=1.24,g=.90,b=1.14,f=1.02),
 'jardinier':dict(t=.76,c=.04,v=.03,l=.88,e=.9,h=1.08,j=1.32,g=.84,b=1.20,f=.84,w=7), 'diva':dict(t=.70,c=.03,l=1.10,e=1.10,h=1.10,j=1.12,b=1.12,f=1.10,m=.85), 'mousquetaire':dict(t=.72,c=.07,l=.84,e=.84,h=1.12,j=1.50,g=.80,b=1.26,f=.78),
 'voyante':dict(t=.78,c=.04,v=.03,l=.88,e=.88,h=1.06,j=1.24,b=1.20,f=.78,w=7), 'yeti':dict(t=.72,c=.0,v=.05,l=1.14,e=1.05,h=1.08,j=1.04,b=1.30,f=1.12,m=1.12,p=1.1,w=9),
 'germaine':dict(t=.74,c=.01,l=1.08,e=1.04,h=1.04,j=1.10,b=1.14,f=1.12,m=1.02), 'raymond':dict(t=.62,c=.0,l=1.16,e=1.06,h=1.10,j=1.10,g=1.05,b=1.20,f=1.18,m=1.08), 'lulu':dict(t=.74,c=.07,l=.80,e=.82,h=1.10,j=1.54,g=.78,b=1.26,f=.70,m=.85), 'maestro':dict(t=.76,c=.06,v=.05,l=.80,e=.82,h=1.14,j=1.40,g=.76,b=1.30,f=.74,m=.95,w=9),
 'sorciere':dict(t=.80,c=.05,v=.07,l=.82,e=.84,h=1.06,j=1.20,b=1.28,f=.70,m=1.0,w=14),
}
PROP.update({
 'squelette':dict(t=.80,c=.02,l=.95,h=1.06,j=1.24,g=1.0,b=1.16,f=1.0,m=1.0,p=1.0,w=6), 'noye':dict(t=.80,c=.02,v=.05,l=.98,h=1.08,j=1.20,g=.95,b=1.20,f=.95,m=1.05,w=9), 'decapite':dict(t=1.,c=.0,l=.88,e=.88,h=1.14,j=1.46,g=.86,b=1.22,f=.84,m=1.0),
 'ankou':dict(t=.86,c=.05,v=.05,l=.86,e=.88,h=1.16,j=1.30,g=.9,b=1.24,f=.90,m=1.0,w=9), 'dame':dict(t=.88,c=.03,v=.04,l=.90,e=.92,h=1.10,j=1.10,g=.9,b=1.24,f=.90,m=1.0,w=4),
 'poupee':dict(t=1.12,c=.03,l=1.0,e=1.0,h=1.04,j=1.10,g=1.0,b=1.10,f=1.0,m=1.0,p=1.0), 'veuve':dict(t=.76,c=.07,v=.02,l=.80,e=.84,h=1.14,j=1.34,b=1.22,f=.74,m=.88), 'fossoyeur':dict(t=.76,c=.0,v=.09,l=1.0,e=1.0,h=1.08,j=1.24,g=.95,b=1.24,f=1.0,m=1.12,w=17),
})
