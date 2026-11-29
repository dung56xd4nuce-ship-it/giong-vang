// Measures the tone shape of every model word clip with the app's own analyser. Usage: node check_tone.js clips.json audio_dir
const DSP=require('../dsp.js'), fs=require('fs'), cp=require('child_process');
const GV=require('../src/lessons.js');
const clips=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).filter(c=>c.kind==='word');
let ok=0,n=0; const rows=[];
for(const c of clips){
  const raw=cp.execSync(`ffmpeg -loglevel error -i ${process.argv[3]}/${c.id}.mp3 -ac 1 -ar 22050 -f f32le -`,{maxBuffer:1<<24});
  const x=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
  const buf={length:x.length,numberOfChannels:1,sampleRate:22050,getChannelData:()=>x};
  const m=DSP.prep(buf,5), fr=DSP.frames(m.x,m.sr,10), cl=DSP.clusters(fr,130,90);
  if(!cl.length){ rows.push([c.text,'no-voice']); continue; }
  let c0=cl[0]; cl.forEach(k=>{ if(k[1]-k[0]>c0[1]-c0[0]) c0=k; });
  const t=DSP.tone(fr,c0[0],c0[1]), exp=GV.toneOfWord(c.text);
  const good = exp==='hoi' ? t.label==='hoi' : exp==='nang' ? t.label!=='hoi' : true;
  if(exp){ n++; if(good) ok++; }
  rows.push([c.text,exp||'-',t.label,Math.round(t.dur)+'ms','rise '+(t.rise||0).toFixed(1),good?'':'<<']);
}
rows.forEach(r=>console.log(r.join('\t'))); console.log('match',ok,'/',n);
