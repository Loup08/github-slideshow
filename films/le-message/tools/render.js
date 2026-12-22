/* Exporte un épisode en MP4 vertical pour TikTok (1080 × 1920, 30 i/s, H.264 + AAC).
   Usage : node tools/render.js [page.html] [sortie.mp4] [--fps 30] [--jobs 4] [--frames 0,10,42.5] [--audio]
   --frames : n'exporte que ces instants en JPEG (vérification rapide), sans vidéo.
   --audio : n'exporte que le mixage, en WAV.
   Il faut : playwright (Chromium) et ffmpeg. */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const {chromium}=require('playwright');

const ROOT=path.resolve(__dirname,'..');
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf(n);return i>=0?args.splice(i,2)[1]:null};
const fps=+(opt('--fps')||30),frames=opt('--frames'),jobs=+(opt('--jobs')||Math.max(1,Math.min(4,require('os').cpus().length)));
const audio=args.includes('--audio')&&args.splice(args.indexOf('--audio'),1).length>0;
const page_=args[0]||'index.html',out=path.resolve(args[1]||'export/partie-1.mp4');
const TYPES={'.html':'text/html','.js':'text/javascript','.json':'application/json','.mp3':'audio/mpeg'};

const server=http.createServer((q,r)=>{
  const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);
});

(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url=`http://127.0.0.1:${server.address().port}/${page_}`;
  const bs=[];
  const open=async()=>{ /* un navigateur par tronçon : sinon ils se partagent un seul moteur de dessin */
    const b=await chromium.launch();bs.push(b);const p=await b.newPage({viewport:{width:1200,height:2100},deviceScaleFactor:1});
    p.on('pageerror',e=>console.error('page:',e.message));
    await p.goto(url);await p.evaluate(()=>window.FILM.ready);await p.waitForTimeout(800);
    await p.evaluate(()=>window.FILM.full());return p;
  };
  const jpg=async(p,t)=>Buffer.from((await p.evaluate(t=>window.FILM.frame(t),t)).split(',')[1],'base64');
  const ff=(a,stdin)=>{const c=spawn('ffmpeg',['-y','-loglevel','error',...a],{stdio:[stdin?'pipe':'ignore','inherit','inherit']});c.done=new Promise((ok,ko)=>c.on('close',k=>k?ko(new Error('ffmpeg '+k)):ok()));return c};
  const p=await open(),dir=path.dirname(out);fs.mkdirSync(dir,{recursive:true});
  if(frames){
    for(const t of frames.split(',').map(Number))fs.writeFileSync(path.join(dir,`frame-${t}.jpg`),await jpg(p,t));
    console.log('images écrites dans',dir);
  }else{
    const tmp=fs.mkdtempSync(path.join(dir,'.rendu-')),wav=path.join(tmp,'mix.wav');
    console.log('mixage audio…');fs.writeFileSync(wav,Buffer.from(await p.evaluate(()=>window.FILM.mix()),'base64'));
    if(audio)fs.copyFileSync(wav,out);
    else{
      /* chaque image ne dépend que de son temps : le film est coupé en tronçons rendus en même temps, puis recollés */
      const n=Math.round(await p.evaluate(()=>window.FILM.dur)*fps),size=Math.ceil(n/(jobs*3)),parts=[];
      for(let i=0;i<n;i+=size)parts.push([i,Math.min(n,i+size)]);
      console.log(`rendu de ${n} images, ${jobs} en parallèle…`);let next=0;const seg=k=>path.join(tmp,`${String(k).padStart(3,'0')}.mp4`);
      await Promise.all(Array.from({length:jobs},async(_,w)=>{
        const q=w?await open():p;
        while(next<parts.length){
          const k=next++,[a,z]=parts[k],c=ff(['-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','20','-maxrate','6M','-bufsize','9M','-pix_fmt','yuv420p','-profile:v','high','-r',String(fps),seg(k)],true);
          for(let i=a;i<z;i++)if(!c.stdin.write(await jpg(q,i/fps)))await new Promise(ok=>c.stdin.once('drain',ok));
          c.stdin.end();await c.done;console.log(`  tronçon ${k+1}/${parts.length}`);
        }
      }));
      const list=path.join(tmp,'liste.txt');fs.writeFileSync(list,parts.map((_,k)=>`file '${seg(k)}'`).join('\n'));
      await ff(['-f','concat','-safe','0','-i',list,'-i',wav,'-map','0:v','-map','1:a','-c:v','copy','-af','volume=2dB,alimiter=limit=0.84:level=false','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-shortest',out]).done;
    }
    fs.rmSync(tmp,{recursive:true});console.log('écrit :',out);
  }
  await Promise.all(bs.map(b=>b.close()));server.close();
})().catch(e=>{console.error(e);process.exit(1)});
