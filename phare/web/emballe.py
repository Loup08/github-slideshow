# Assemble la page à publier : python3 emballe.py EXPORT_GODOT SORTIE
import sys, os, re, json, base64, shutil, subprocess
exp, out = map(os.path.abspath, sys.argv[1:3]); ici = os.path.dirname(os.path.abspath(__file__)); jeu = ici + '/../jeu'
MAX = 30_000_000; MARGE = .15
shutil.rmtree(out, ignore_errors=True); os.makedirs(out + '/musique')
config = json.loads(re.search(r'GODOT_CONFIG = (\{.*?\});', open(exp + '/index.html').read()).group(1))
config['ensureCrossOriginIsolationHeaders'] = False
fichiers = {}
for f in sorted(os.listdir(exp)):
    if f.endswith('.js'): shutil.copy(f'{exp}/{f}', out)
    elif f.endswith(('.wasm', '.pck')):
        d = open(f'{exp}/{f}', 'rb').read(); n = -(-len(d) // MAX); fichiers[f] = [len(d), n]; pas = -(-len(d) // n)
        for k in range(n): open(f"{out}/{f.replace('.wasm', f'.{k + 1}.wasm') if n > 1 else f}", 'wb').write(d[k * pas:(k + 1) * pas])
pistes = {}
for f in sorted(os.listdir(jeu + '/sons')):
    if not f.startswith('m_') or not f.endswith('.ogg'): continue
    nom = f[2:-4]; s = f'{jeu}/sons/{f}'; duree = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', s]))
    pistes[nom] = 0 if nom == 'victoire' else round(duree, 4)
    filtre = '[0]anull' if nom == 'victoire' else '[0]asplit[a][b];[b]atrim=0:0.5[c];[a][c]concat=n=2:v=0:a=1'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', s, '-filter_complex', filtre, '-c:a', 'libmp3lame', '-q:a', '5', f'{out}/musique/{nom}.mp3'], check=True)
shutil.copy(ici + '/affiche.jpg', out); shutil.copy(ici + '/credits.txt', out)
p = open(ici + '/index.html').read()
for cle, v in dict(POLICE=base64.b64encode(open(jeu + '/polices/titre.woff2', 'rb').read()).decode(), CONFIG=json.dumps(config), FICHIERS=json.dumps(fichiers), PISTES=json.dumps(pistes)).items(): p = p.replace(f'@@{cle}@@', v)
open(out + '/index.html', 'w').write(p)
t = 0
for r, _, fs in os.walk(out):
    for f in fs: n = os.path.getsize(f'{r}/{f}'); t += n; print(f'{n:>10}', os.path.relpath(f'{r}/{f}', out))
print(f'{t / 1e6:.1f} Mo')
