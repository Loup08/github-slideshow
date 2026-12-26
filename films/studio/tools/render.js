/* node tools/render.js [--fps 60]           -> export/studio.mp4 (il faut son.wav, voir son.py)
   node tools/render.js --frames 0,2.5,7     -> export/f-<t>.jpg, pour vérifier
   --dir ../renard : exporte un autre film du dépôt
   --page partie-2.html --son son-2.wav --nom terminus-2 : une autre page du même dossier
   node tools/render.js --sons               -> sons.json */
const fs=require('fs'),path=require('path'),os=require('os'),{spawn,execFileSync}=require('child_process'),{chromium}=require('playwright');
const a=process.argv.slice(2),opt=n=>{const i=a.indexOf(n);return i<0?null:a[i+1]};const R=path.resolve(opt('--dir')||path.join(__dirname,'..')),NOM=opt('--nom')||path.basename(R),PAGE=opt('--page')||'index.html',SON=opt('--son')||'son.wav';const fps=+(opt('--fps')||60),out=path.join(R,'export');fs.mkdirSync(out,{recursive:true});
(async()=>{const bs=[];
  // un navigateur par cœur : les pages d'un même navigateur se partagent un seul processus de dessin
  const open=async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files','--disable-gpu']});bs.push(b);const p=await b.newPage();p.on('pageerror',e=>{console.error('page:',e.message);process.exitCode=1});await p.goto('file://'+R+'/'+PAGE);await p.evaluate(()=>FILM.ready);return p};
  const p=await open(),dur=await p.evaluate(()=>FILM.dur);
  if(a.includes('--sons'))fs.writeFileSync(R+'/sons.json',JSON.stringify(await p.evaluate(()=>({dur:FILM.dur,sons:FILM.sons,beats:FILM.beats}))));
  else if(opt('--frames'))for(const t of opt('--frames').split(','))fs.writeFileSync(`${out}/f-${t}.jpg`,Buffer.from(await p.evaluate(t=>FILM.jpg(t),+t),'base64'));
  else{const n=Math.round(dur*fps),N=Math.max(1,os.cpus().length),parts=[];
    await Promise.all([...Array(N)].map(async(_,j)=>{const q=j?await open():p,f=`${out}/${NOM}-part${j}.mp4`;parts[j]=f;const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-threads','1','-preset','veryfast','-crf',opt('--crf')||'19','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',f],{stdio:['pipe','inherit','inherit']});
      for(let i=Math.floor(n*j/N);i<Math.floor(n*(j+1)/N);i++)if(!ff.stdin.write(Buffer.from(await q.evaluate(t=>FILM.jpg(t),i/fps),'base64')))await new Promise(k=>ff.stdin.once('drain',k));
      ff.stdin.end();await new Promise(k=>ff.on('close',k))}));
    fs.writeFileSync(out+'/'+NOM+'-parts.txt',parts.map(f=>`file '${f}'`).join('\n'));
    execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',out+'/'+NOM+'-parts.txt','-i',R+'/'+SON,'-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out+`/${NOM}.mp4`]);
    parts.concat(out+'/'+NOM+'-parts.txt').forEach(f=>fs.unlinkSync(f));console.log(out+`/${NOM}.mp4`)}
  for(const b of bs)await b.close()})();
