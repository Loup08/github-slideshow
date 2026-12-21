/* Exporte la pub en MP4 vertical (1080 × 1920, 30 i/s, H.264 + AAC).
   Usage : node tools/render.js [page.html] [sortie.mp4] [--fps 30] [--frames 0,3.2,12.7] [--lib dossier/node_modules]
   --frames : n'exporte que ces instants en JPEG (vérification rapide), sans vidéo.
   --lib    : sans accès à cdnjs ni Google Fonts, sert three@0.128 et @fontsource/{cinzel,inter} depuis ce node_modules.
   Il faut : playwright (Chromium) et ffmpeg. */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const {chromium}=require('playwright');

const ROOT=path.resolve(__dirname,'..');
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf(n);return i>=0?args.splice(i,2)[1]:null};
const fps=+(opt('--fps')||30),frames=opt('--frames'),lib=opt('--lib');
const page_=args[0]||'index.html',out=path.resolve(args[1]||'export/pub-blackjack.mp4');
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg'};

const server=http.createServer((q,r)=>{
  const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);
});

async function routeLocal(p){
  const L=path.resolve(lib);
  await p.route(/cdnjs\.cloudflare\.com\/.*three/,r=>r.fulfill({body:fs.readFileSync(path.join(L,'three/build/three.min.js')),contentType:'text/javascript'}));
  const faces=[['Cinzel','cinzel',[600,700]],['Inter','inter',[400,500,600,700,800]]].flatMap(([fam,id,ws])=>ws.flatMap(w=>['latin','latin-ext'].map(s=>
    `@font-face{font-family:'${fam}';font-weight:${w};font-style:normal;src:url(https://localfont/${id}/${id}-${s}-${w}-normal.woff2) format('woff2')}`))).join('\n');
  await p.route(/fonts\.googleapis\.com/,r=>r.fulfill({body:faces,contentType:'text/css'}));
  await p.route(/^https:\/\/localfont\//,r=>{const [,id,file]=new URL(r.request().url()).pathname.split('/');
    r.fulfill({body:fs.readFileSync(path.join(L,'@fontsource',id,'files',file)),contentType:'font/woff2',headers:{'Access-Control-Allow-Origin':'*'}})});
}

(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url=`http://127.0.0.1:${server.address().port}/${page_}`;
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:1200,height:2100},deviceScaleFactor:1});
  p.on('pageerror',e=>console.error('page:',e.message));
  if(lib)await routeLocal(p);
  await p.goto(url);await p.evaluate(()=>window.FILM.ready);await p.waitForTimeout(800);
  await p.evaluate(()=>window.FILM.full());
  const dur=await p.evaluate(()=>window.FILM.dur);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  if(frames){
    for(const t of frames.split(',').map(Number)){
      const d=await p.evaluate(t=>window.FILM.frame(t),t);
      fs.writeFileSync(path.join(path.dirname(out),`frame-${t}.jpg`),Buffer.from(d.split(',')[1],'base64'));
    }
    console.log('images écrites dans',path.dirname(out));
  }else{
    console.log('mixage audio…');
    const wav=path.join(path.dirname(out),'mix.wav');
    fs.writeFileSync(wav,Buffer.from(await p.evaluate(()=>window.FILM.mix()),'base64'));
    const n=Math.round(dur*fps);console.log(`rendu de ${n} images…`);
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-i',wav,
      '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-profile:v','high','-r',String(fps),
      '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',out],{stdio:['pipe','inherit','inherit']});
    for(let i=0;i<n;i++){
      const d=await p.evaluate(t=>window.FILM.frame(t),i/fps);
      if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(ok=>ff.stdin.once('drain',ok));
      if(i%90===0)console.log(`  ${(i/fps).toFixed(0)} s`);
    }
    ff.stdin.end();await new Promise(ok=>ff.on('close',ok));
    fs.unlinkSync(wav);console.log('vidéo :',out);
  }
  await b.close();server.close();
})();
