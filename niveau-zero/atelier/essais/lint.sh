# (une fois : S=/tmp/essais; mkdir -p $S/lint; cp lint/* $S/lint/; cd $S/lint; npm i)
S=${S:-/tmp/essais}; D="$(cd "$(dirname "$0")" && pwd)"; J="$(cd "$(dirname "$0")/../../js" && pwd)"; cd $S/lint; rm -rf src; mkdir src; for f in $(cd "$J"; ls *.js | grep -v "corps-\|creatures\|modeles\|arbres.js\|occlusion\|monde.js"); do cp "$J/$f" src/; done; npx eslint src | cut -c1-200
# noms importés qui n'existent pas
cd "$J"; node -e '
const fs=require("fs");const ex={};const F=fs.readdirSync(".").filter(f=>f.endsWith(".js"));
for(const f of F){const s=fs.readFileSync(f,"utf8");const e=ex[f]=new Set;for(const m of s.matchAll(/export (?:async )?(?:function\*?|class|const|let|var) ([^;=(]+?)(?=[\s(=;{])/g))e.add(m[1].trim());for(const m of s.matchAll(/export \{([^}]*)\}/g))m[1].split(",").forEach(x=>e.add(x.trim().split(" as ").pop()));for(const m of s.matchAll(/export (?:const|let) (.+)/g)){for(const q of m[1].matchAll(/(?:^|, )([A-Za-z_$][\w$]*) =/g))e.add(q[1]);for(const q of m[1].split(";")[0].split(","))e.add(q.trim().split(" ")[0]);}}
for(const f of F){const s=fs.readFileSync(f,"utf8");for(const m of s.matchAll(/import \{([^}]*)\} from .\.\/([\w-]+\.js)/g))for(const n of m[1].split(",").map(x=>x.trim().split(" as ")[0]).filter(Boolean))if(ex[m[2]]&&!ex[m[2]].has(n))console.log(f,"importe",n,"absent de",m[2]);
for(const m of s.matchAll(/import \* as (\w+) from .\.\/([\w-]+\.js)/g))for(const u of new Set([...s.matchAll(new RegExp("(?<![\\w.$])"+m[1]+"\\.([A-Za-z_]\\w*)","g"))].map(x=>x[1])))if(!ex[m[2]].has(u))console.log(f,m[1]+"."+u,"absent de",m[2]);}'

# du code avalé par un commentaire « // » (deux résultats normaux : livre3d.js, mobilier.js)
node "$D/avale.mjs" $S/lint $(ls *.js | grep -v "corps-\|creatures\|modeles\|occlusion") | cut -c1-240
