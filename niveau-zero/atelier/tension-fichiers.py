# python atelier/tension-fichiers.py <dossier> : copie ce qu'il faut pour servir Haute-Tension seul (son artefact) ; combattants.html y devient index.html
import sys,os,re,shutil
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); D=sys.argv[1]; os.makedirs(D,exist_ok=True)
SANS=re.compile(r'^(img/(monde\d|carte|biome|sol|cerf|cheval|renard|mouton|vache|sanglier|(azgarod|ithuriel|morkhaim|ouroth|premier|serael|vorn)-|icone-\d|perso-poupee|pluie-|tenue)|js/corps-(azgarod|ithuriel|morkhaim|ouroth|premier|serael|vorn|perso-poupee)|js/bac)')
n=t=0
for d in ['img','js','lib','sons','polices']:
    for r,_,F in os.walk(os.path.join(R,d)):
        for f in F:
            p=os.path.relpath(os.path.join(r,f),R)
            if SANS.match(p): continue
            os.makedirs(os.path.dirname(os.path.join(D,p)),exist_ok=True); shutil.copy(os.path.join(R,p),os.path.join(D,p)); n+=1; t+=os.path.getsize(os.path.join(R,p))
for a,b in [('combattants.html','index.html'),('style.css','style.css'),('tension.css','tension.css'),('polices.css','polices.css'),('manifest-ht.json','manifest-ht.json')]: shutil.copy(os.path.join(R,a),os.path.join(D,b)); n+=1; t+=os.path.getsize(os.path.join(R,a))
print(n,'fichiers',round(t/1e6,1),'Mo')
