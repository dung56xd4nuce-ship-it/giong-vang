// Scores how well a folder of model clips teaches hỏi vs nặng, using the app's own analyser.
// A hỏi word passes when it is at least 300 ms and either climbs back up or has the two-part
// (trầm + dứt) shape; a nặng word passes when it is short. Usage: node score_voice.js clips.json dir
const DSP=require('../dsp.js'), GV=require('../src/lessons.js'), fs=require('fs'), cp=require('child_process');
const clips=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).filter(c=>c.kind==='word'), dir=process.argv[3];
let pass=0, total=0; const bad=[];
for(const c of clips){
  const exp=GV.toneOfWord(c.text), f=dir+'/'+c.id+'.mp3'; if(!exp||!fs.existsSync(f)) continue;
  const raw=cp.execSync(`ffmpeg -loglevel error -i ${f} -ac 1 -ar 22050 -f f32le -`,{maxBuffer:1<<24});
  const x=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
  const m=DSP.prep({length:x.length,numberOfChannels:1,sampleRate:22050,getChannelData:()=>x},5), fr=DSP.frames(m.x,m.sr,10), cl=DSP.clusters(fr,130,90);
  total++; if(!cl.length){ bad.push(c.text+' (lặng)'); continue; }
  let k=cl[0]; cl.forEach(q=>{ if(q[1]-q[0]>k[1]-k[0]) k=q; });
  const t=DSP.tone(fr,k[0],k[1]), b=DSP.brk(fr,k[0],k[1]);
  const ok = exp==='hoi' ? (t.dur>=300 && (t.rise>=1.3 || b.has)) : (t.dur<300 && t.rise<1.5);
  if(ok) pass++; else bad.push(`${c.text} ${Math.round(t.dur)}ms r${(t.rise||0).toFixed(1)}${b.has?' brk':''}`);
}
console.log(JSON.stringify({pass,total,bad}));
