# python atelier/tension.py : refait combattants.html (Haute-Tension) à partir d'index.html. À lancer chaque fois qu'index.html change.
import os,re
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); s=open(R+'/index.html').read()
def r(a,b):
    global s; assert s.count(a)>=1,a; s=s.replace(a,b)
r('<html lang="fr">','<html lang="fr" data-jeu="combattants">'); r('<title>Niveau Zéro</title>','<title>Haute-Tension</title>'); r('<h1>Niveau Zéro</h1>','<h1>Haute-Tension</h1>'); r('content="Niveau Zéro">','content="Haute-Tension">')
r('<link rel="stylesheet" href="style.css">','<link rel="stylesheet" href="style.css">\n<link rel="stylesheet" href="tension.css">'); r('manifest.json','manifest-ht.json'); r('img/icone-180.png','img/ht-180.png')
s=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1Haute-Tension, jeu de combat 3D : vingt combattants originaux se battent dans une ville cyberpunk entièrement destructible, sous la pluie et les néons. Contre l’ordinateur ou un ami en direct, au doigt en paysage ou au clavier.',s)
r('<img src="img/carte.jpg"','<img')
s=re.sub(r'<p>Tu sais faire une étincelle.*?</p>','<p></p>',s); open(R+'/combattants.html','w').write(s)
