// serveur local + navigateur ; les images vont dans $S/v (S=/tmp/essais par défaut) ; /s/… sert ce dossier (copie figée : $S/gel/niveau-zero)
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
export const ICI=path.dirname(fileURLToPath(import.meta.url)), D=path.resolve(ICI,'../../..'), S=process.env.S||'/tmp/essais'; fs.mkdirSync(S+'/v',{recursive:true}); fs.mkdirSync(S+'/rz',{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json'};
export const srv=http.createServer((q,r)=>{const u=decodeURI(q.url.split('?')[0]);const f=u.startsWith('/s/')?S+u.slice(2):D+u;fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
await new Promise(r=>srv.once('listening',r)); export const base='http://localhost:'+srv.address().port;
export const nav=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
export const ecoute=p=>{p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text()))console.log(m.text().slice(0,1200))});p.on('pageerror',e=>{console.log('ERR',e.message,e.stack);if(!globalThis.PRET)process.exit(1)})};
