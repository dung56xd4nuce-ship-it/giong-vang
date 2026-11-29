(function(){
"use strict";
/* ---------- tone helpers ---------- */
const H2N={'ả':'ạ','ẩ':'ậ','ẳ':'ặ','ẻ':'ẹ','ể':'ệ','ỉ':'ị','ỏ':'ọ','ổ':'ộ','ở':'ợ','ủ':'ụ','ử':'ự','ỷ':'ỵ'};
const NANG={}; Object.keys(H2N).forEach(k=>{ NANG[H2N[k]]=1; });
const chars=w=>Array.from(w.toLowerCase().normalize('NFC'));
const isHoi=w=>chars(w).some(c=>H2N[c]);
const isNang=w=>chars(w).some(c=>NANG[c]);
const twin=w=>Array.from(w.normalize('NFC')).map(c=>H2N[c]||c).join('');
const toneOfWord=w=>isHoi(w)?'hoi':(isNang(w)?'nang':null);
const num=(v,d)=>v.toFixed(d==null?1:d).replace('.',',');
const clamp=DSP.clamp, band=DSP.band;
const countSyl=t=>{ const m=t.replace(/[\/*|]/g,' ').match(/[\p{L}\p{N}]+/gu); return m?m.length:0; };

/* ---------- curriculum ---------- */
const L=w=>({k:'listen',w:w});
const S=(show,cap,expect)=>({k:'tone',mode:'syl',show:show,cap:cap,expect:expect});
const P=w=>S(w+' '+twin(w),'Nói hai tiếng, nghỉ nửa giây ở giữa');
const CH=a=>S(a.join(' '),'Nói từng tiếng, nghỉ nửa giây giữa các tiếng');
const C=(show,cap)=>({k:'tone',mode:'chunk',show:show,cap:cap});
const SP=(text,focus)=>({k:'speech',text:text,focus:focus});
const ALL=['pace','pause','pitch','dyn','tail'];
const STAGES=[
 {n:1,name:'Sửa dấu hỏi',sub:'Hết nói hỏi thành nặng',lessons:[
  {id:'h1',title:'Nghe ra khác biệt',sub:'Tai nhận ra trước, miệng sửa sau',ex:[
    {k:'info',title:'Hai đường giọng',lines:['Dấu hỏi: giọng đi xuống thấp rồi vòng lên, kéo dài.','Dấu nặng: giọng rơi xuống rồi tắc lại ngay, rất ngắn.','Người nói ngọng thường cắt cụt tiếng trước khi kịp vòng lên. Việc của bạn là kéo dài và thả giọng đi lên.']},
    L('bảo'),L('củ'),L('tả'),L('mở'),
    S('ưm','Ngậm miệng, ngân: xuống thấp rồi vòng lên',['hoi']),S('ả','Nói quá lên: dài và vòng'),S('ạ','Ngắn, rơi và tắc'),S('ả ạ','Nói hai tiếng, nghỉ nửa giây ở giữa')]},
  {id:'h2',title:'Tiếng mở',sub:'cả, tủ, củ, mở…',ex:[S('cả'),S('tủ'),S('củ'),S('mở'),L('tủ'),S('kể'),S('đổ'),S('nghỉ'),S('quả')]},
  {id:'h3',title:'Tiếng có âm cuối',sub:'bảo, hỏi, phải, hiểu…',ex:[S('bảo'),S('hỏi'),S('phải'),S('hiểu'),L('hải'),S('bảy'),S('tuổi'),S('sửa'),S('giỏi')]},
  {id:'h4',title:'Cặp hỏi và nặng 1',sub:'Hai tiếng, hai nghĩa',ex:[P('bảo'),P('tả'),P('củ'),P('tủ'),L('nghỉ'),P('nghỉ'),P('đổ'),P('mở')]},
  {id:'h5',title:'Cặp hỏi và nặng 2',sub:'Hai tiếng, hai nghĩa',ex:[P('kể'),P('quả'),P('hải'),P('bản'),L('lửa'),P('tỉnh'),P('lửa'),P('sử')]},
  {id:'h6',title:'Chuỗi tiếng rời',sub:'Giữ đường vòng qua nhiều tiếng',ex:[CH(['thử','hỏi','cả','tổ']),CH(['bảy','quả','bưởi']),CH(['nghỉ','ở','biển']),CH(['cửa','sổ','mở']),CH(['phải','hiểu','cả']),CH(['bảo','bạn','hỏi','lại'])]},
  {id:'h7',title:'Cụm từ',sub:'Dấu hỏi ở cuối cụm',ex:['câu hỏi','ăn quả','đi ngủ','mở cửa','rất giỏi','bảy tuổi','nghỉ ở biển','chuẩn bị đầy đủ'].map(t=>C(t,'Nói liền cả cụm. Máy chấm tiếng cuối.'))},
  {id:'h8',title:'Câu ngắt cụm',sub:'Đưa dấu hỏi vào câu',ex:['Cả tổ | nghỉ ở biển | bảy buổi.','Thảo mở cửa | để thở.','Bảo hỏi | cửa hàng nhỏ | bán tỏi.','Việc này phải hiểu | thì mới giải | cho nổi.','Hãy chuẩn bị | thật tỉ mỉ | và đầy đủ.','Tôi khẳng định | chúng ta đủ | khả năng thay đổi.'].map(t=>C(t,'Nghỉ ngắn ở mỗi dấu |. Máy chấm tiếng cuối mỗi cụm.'))},
  {id:'h9',title:'Đoạn nói',sub:'Giữ dấu hỏi khi nói dài',ex:['Thưa cả tổ, | hôm nay tôi xin hỏi | một câu rất nhỏ: | chúng ta đã chuẩn bị | thật đầy đủ?','Việc gì cũng phải hiểu, | hiểu rồi mới bảo, | bảo rồi phải thử, | thử xong mới kể.','Tôi khẳng định | chúng ta sẽ thay đổi | và phát triển.'].map(t=>C(t,'Nghỉ ngắn ở mỗi dấu |. Máy chấm tiếng cuối mỗi cụm.'))}
 ]},
 {n:2,name:'Giọng diễn thuyết',sub:'Dõng dạc, truyền cảm, thuyết phục',lessons:[
  {id:'d1',title:'Cột hơi',sub:'Giọng vang bắt đầu từ hơi thở bụng',ex:[
    {k:'info',title:'Thở bụng',lines:['Đứng thẳng, thả lỏng vai, đặt một tay lên bụng.','Hít bằng mũi 4 giây cho bụng phình ra, giữ 2 giây.','Ngân đều một âm, to vừa phải, đến hết hơi. Mốc đạt là 12 giây, tốt là 18 giây.']},
    {k:'sustain',show:'a'},{k:'sustain',show:'ô'},{k:'sustain',show:'m',cap:'Ngậm miệng, cảm nhận môi và mũi rung'},
    {k:'cresc',show:'a',cap:'Bắt đầu thật nhỏ, lớn dần đều đến thật to'}]},
  {id:'d2',title:'Tròn vành rõ chữ',sub:'Mở khẩu hình, đủ từng tiếng',ex:['Buổi trưa ăn bưởi chua.','Nồi đồng nấu ốc, nồi đất nấu ếch.','Con lươn nó luồn qua lườn.','Ba bà bán bánh bò bên bờ biển.','Lúa nếp là lúa nếp làng, lúa lên lớp lớp lòng nàng lâng lâng.'].map(t=>({k:'clarity',text:t}))},
  {id:'d3',title:'Nhịp và quãng nghỉ',sub:'Chậm lại, dừng đúng chỗ',ex:[
    SP('Thưa các anh chị, / hôm nay tôi chỉ nói một điều. // Một điều thôi, / nhưng tôi tin / nó đáng để chúng ta dừng lại / và lắng nghe.',['pace','pause']),
    SP('Chúng ta không thiếu ý tưởng. / Chúng ta không thiếu người giỏi. // Điều chúng ta thiếu / là dám bắt đầu.',['pace','pause']),
    SP('Có ba việc / tôi muốn mọi người nhớ. // Một: / an toàn là trên hết. // Hai: / làm đúng ngay từ đầu. // Ba: / thấy sai thì nói, / đừng im lặng.',['pace','pause']),
    SP('Ba việc ấy, / ngày nào cũng làm, / thì việc khó mấy / cũng xong. // Tôi tin như vậy. // Và tôi mong / các bạn cũng tin như vậy.',['pace','pause'])]},
  {id:'d4',title:'Lên xuống và nhấn',sub:'Giọng có sóng mới truyền cảm',ex:[
    SP('Tôi *không* tin vào may mắn. / Tôi tin vào *chuẩn bị*. // Mỗi ngày *một* chút, / mỗi việc *kỹ* hơn một chút.',['pitch','dyn','tail']),
    SP('Và rồi sẽ đến lúc / người ta gọi thành quả của bạn / là *phi thường*. // Nhưng bạn biết rõ: / đó chỉ là *kiên trì*.',['pitch','dyn','tail']),
    SP('Bạn hỏi tôi: / làm sao để người khác *lắng nghe*? // Hãy nói điều bạn *thật sự* tin. // Nói *chậm* lại. / Nhìn vào *mắt* họ.',['pitch','dyn','tail']),
    SP('Khi đến ý quan trọng nhất, / hãy *dừng* một nhịp. // Im lặng / không phải là quên lời. // Im lặng / là để người nghe *chờ* bạn.',['pitch','dyn','tail'])]},
  {id:'d5',title:'Bài nói 60 giây',sub:'Chấm đủ năm tiêu chí',ex:[
    SP('Kính thưa quý vị, / thưa các anh chị và các bạn. // Mười năm trước, / tôi đứng ở cuối một hội trường như thế này, / và không dám giơ tay phát biểu. // Tôi sợ nói sai. / Tôi sợ giọng mình không hay. / Tôi sợ ánh mắt của người khác. // Rồi một người thầy bảo tôi: / *giọng nói* không phải thứ trời cho, / giọng nói là thứ *luyện* mà thành. // Từ hôm đó, / mỗi sáng tôi đọc to mười phút. / Chỉ *mười phút* thôi. // Hôm nay, / tôi đứng đây / để nói với các bạn một điều: // nếu tôi làm được, / các bạn *cũng* làm được. // Hãy bắt đầu / ngay từ *ngày mai*.',ALL),
    SP('Thưa cả đội, / chúng ta đang ở chặng *khó nhất*. // Thời gian gấp, / việc nhiều, / áp lực từ mọi phía. // Nhưng tôi muốn mọi người nhớ: / những gì chúng ta làm hôm nay / sẽ còn được dùng *nhiều năm* sau. // Sẽ có người tin vào nó. / Sẽ có người dựa vào nó. // Vì vậy, / chúng ta không làm cho *xong*. / Chúng ta làm cho *đúng*. // Mỗi chi tiết, / mỗi con số, / mỗi quyết định, / đều mang *tên* của chúng ta. // Hãy làm / để sau này nhìn lại, / ai cũng có thể nói: / *tôi tự hào* / vì đã có mặt ở đây.',ALL),
    {k:'speech',custom:true,focus:ALL}]}
 ]}
];
const ALL_LESSONS=[]; STAGES.forEach(s=>s.lessons.forEach(l=>{ l.stage=s.n; ALL_LESSONS.push(l); }));
function targetsOf(ex){
  if(ex.mode==='chunk') return ex.show.split('|').map(c=>{ const ws=c.replace(/[.,:;?!]/g,'').trim().split(/\s+/), w=ws[ws.length-1]; return {label:w,expect:toneOfWord(w)}; });
  const ws=ex.show.split(' '); return ws.map((w,i)=>({label:w,expect:ex.expect?ex.expect[i]:toneOfWord(w)}));
}
function exLabel(ex){
  if(ex.k==='listen') return 'Nghe: '+ex.w+' / '+twin(ex.w);
  if(ex.k==='tone') return ex.show.replace(/\s*\|\s*/g,' ');
  if(ex.k==='sustain') return 'Ngân “'+ex.show+'” một hơi';
  if(ex.k==='cresc') return 'Ngân lớn dần';
  if(ex.custom) return 'Bài nói của bạn';
  return (ex.text||'').replace(/[\/*]/g,'').replace(/\s+/g,' ').trim();
}

/* ---------- dom + store ---------- */
function el(tag,attrs){
  const e=document.createElement(tag);
  if(attrs) for(const k in attrs){ const v=attrs[k]; if(v==null||v===false) continue;
    if(k==='class') e.className=v; else if(k==='text') e.textContent=v; else if(k==='html') e.innerHTML=v;
    else if(k.slice(0,2)==='on') e.addEventListener(k.slice(2),v); else e.setAttribute(k,v===true?'':v); }
  for(let i=2;i<arguments.length;i++){ const c=arguments[i]; if(c==null||c===false) continue; if(Array.isArray(c)) c.forEach(x=>{ if(x!=null&&x!==false) e.append(x); }); else e.append(c); }
  return e;
}
const I={
  mic:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4z"/><path d="M19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.9V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.1A7 7 0 0 0 19 11z"/></svg>',
  stop:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>',
  wave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 8c3 0 4 8 8 8s5-6 10-9"/></svg>',
  flame:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-1.500.5-2.500 1.200-3.500.3 1.500 1.300 2 1.800 2C10 8 10.500 5 12 2z"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
  star:'<svg viewBox="0 0 24 24"><path d="m12 2.500 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.900L12 2.500z"/></svg>',
  lock:'<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M17 9V7A5 5 0 0 0 7 7v2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zM9 7a3 3 0 0 1 6 0v2H9V7z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="22" height="22"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5" r="2.200"/><circle cx="18" cy="12" r="2.200"/><circle cx="6" cy="19" r="2.200"/><path d="M8.200 5H14a4 4 0 0 1 4 4v.800M15.800 12H10a4 4 0 0 0-4 4v.800"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>'
};
const ic=n=>el('span',{html:I[n],style:'display:inline-flex','aria-hidden':'true'});
const css=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim();

const KEY='giong-vang-v2';
let store={les:{},words:{},days:{},xp:0};
try{ const r=localStorage.getItem(KEY); if(r){ const p=JSON.parse(r); if(p&&p.les) store=Object.assign(store,p); } }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(store)); }catch(e){} };
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dkey(new Date());
function logAttempt(score){ const k=today(), d=store.days[k]||(store.days[k]={n:0,sum:0}); d.n++; d.sum+=score; save(); }
function streak(){ let n=0; const d=new Date(); if(!store.days[dkey(d)]) d.setDate(d.getDate()-1); while(store.days[dkey(d)]){ n++; d.setDate(d.getDate()-1); } return n; }
const GOAL=10;
const starsOf=s=>s>=90?3:(s>=75?2:(s>=60?1:0));
function unlocked(stage,i){ return i===0 || !!store.les[stage.lessons[i-1].id]; }
function weakWords(){ return Object.keys(store.words).filter(w=>store.words[w].last<60||store.words[w].best<70).sort((a,b)=>store.words[a].last-store.words[b].last); }

/* ---------- audio ---------- */
let actx=null;
function AC(){ if(!actx){ const Ctx=window.AudioContext||window.webkitAudioContext; actx=new Ctx(); } if(actx.state==='suspended'&&actx.resume) actx.resume(); return actx; }
function hum(kind,slow){
  let c; try{ c=AC(); }catch(e){ return; }
  const k=slow?2:1, t=c.currentTime+0.06, f=150, o=c.createOscillator(), lp=c.createBiquadFilter(), g=c.createGain(), at=st=>f*Math.pow(2,st/12);
  o.type='sawtooth'; lp.type='lowpass'; lp.frequency.value=850; o.connect(lp); lp.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001,t);
  if(kind==='hoi'){ const d=0.56*k;
    o.frequency.setValueAtTime(at(0),t); o.frequency.linearRampToValueAtTime(at(-5),t+d*0.55); o.frequency.linearRampToValueAtTime(at(-0.5),t+d);
    g.gain.linearRampToValueAtTime(0.25,t+0.04); g.gain.setValueAtTime(0.25,t+d-0.08); g.gain.linearRampToValueAtTime(0.0001,t+d); o.start(t); o.stop(t+d+0.05);
  }else{ const d=0.2*k;
    o.frequency.setValueAtTime(at(0.5),t); o.frequency.linearRampToValueAtTime(at(-5),t+d);
    g.gain.linearRampToValueAtTime(0.27,t+0.03); g.gain.setValueAtTime(0.27,t+d-0.012); g.gain.linearRampToValueAtTime(0.0001,t+d); o.start(t); o.stop(t+d+0.05); }
}
function fx(score){
  let c; try{ c=AC(); }catch(e){ return; }
  const t=c.currentTime+0.02, notes=score>=80?[660,880]:(score>=60?[587]:[196]);
  notes.forEach((f,i)=>{ const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.value=f; o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0.0001,t+i*0.12); g.gain.linearRampToValueAtTime(0.12,t+i*0.12+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+i*0.12+0.22); o.start(t+i*0.12); o.stop(t+i*0.12+0.25); });
}
function playBuf(buf){ try{ const c=AC(), b=c.createBuffer(1,buf.length,buf.sampleRate); b.getChannelData(0).set(buf.getChannelData(0)); const s=c.createBufferSource(); s.buffer=b; s.connect(c.destination); s.start(); }catch(e){} }
function viVoice(){ try{ return (window.speechSynthesis.getVoices()||[]).filter(v=>/^vi/i.test(v.lang))[0]||null; }catch(e){ return null; } }
try{ if(window.speechSynthesis){ window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged=function(){}; } }catch(e){}
const TTS={
  native(){ try{ return !!(window.AndroidBridge&&AndroidBridge.ttsReady&&AndroidBridge.ttsReady()); }catch(e){ return false; } },
  ok(){ return this.native()||!!viVoice(); },
  say(text,rate){
    try{ if(this.native()){ AndroidBridge.speak(text,rate||0.85); return true; } }catch(e){}
    const v=viVoice(); if(!v) return false;
    try{ const u=new SpeechSynthesisUtterance(text); u.voice=v; u.lang=v.lang; u.rate=rate||0.85; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); return true; }catch(e){ return false; }
  },
  stop(){ try{ if(window.AndroidBridge&&AndroidBridge.stopSpeak) AndroidBridge.stopSpeak(); }catch(e){} try{ window.speechSynthesis&&window.speechSynthesis.cancel(); }catch(e){} }
};
const Mic={
  stream:null,on:false,
  open(){ if(this.stream) return Promise.resolve();
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('nomic'));
    return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}).then(s=>{ this.stream=s; }); },
  start(cfg,onLevel,onDone){
    const c=AC(), sr=c.sampleRate, chunks=[]; let n=0,t=0,peak=-90,run=0,heard=false,quiet=0;
    this.src=c.createMediaStreamSource(this.stream); this.node=c.createScriptProcessor(2048,1,1); this.sink=c.createGain(); this.sink.gain.value=0; this.on=true;
    this.node.onaudioprocess=e=>{
      if(!this.on) return;
      const d=e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); n+=d.length;
      let s=0; for(let i=0;i<d.length;i++) s+=d[i]*d[i];
      const db=10*Math.log10(s/d.length+1e-12), ms=d.length/sr*1000; t+=ms; if(db>peak) peak=db;
      const loud=db>-48&&db>peak-20;
      if(loud){ run++; quiet=0; if(run>=2) heard=true; } else { run=0; quiet+=ms; }
      onLevel(db,t,heard);
      if((heard&&cfg.silence&&quiet>=cfg.silence)||t>=cfg.max||(!heard&&t>=7000)) this.stop();
    };
    this.src.connect(this.node); this.node.connect(this.sink); this.sink.connect(c.destination);
    this._done=()=>{ const x=new Float32Array(n); let o=0; chunks.forEach(ch=>{ x.set(ch,o); o+=ch.length; }); onDone({length:n,numberOfChannels:1,sampleRate:sr,getChannelData:()=>x},heard); };
  },
  stop(){ if(!this.on) return; this.on=false; try{ this.node.onaudioprocess=null; this.src.disconnect(); this.node.disconnect(); this.sink.disconnect(); }catch(e){} const f=this._done; this._done=null; if(f) setTimeout(f,0); },
  cancel(){ this._done=null; this.stop(); this.on=false; },
  close(){ this.cancel(); if(this.stream){ this.stream.getTracks().forEach(t=>t.stop()); this.stream=null; } }
};

/* ---------- drawing ---------- */
function setup(cv,h){ const dpr=window.devicePixelRatio||1, w=cv.clientWidth||320; cv.style.height=h+'px'; cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); const g=cv.getContext('2d'); g.scale(dpr,dpr); g.font='11px system-ui,sans-serif'; return {g:g,w:w,h:h}; }
const TPL={hoi:[[0,0],[120,-2.5],[240,-5],[330,-4],[430,-1]],nang:[[0,0.5],[90,-1.5],[190,-5]]};
function drawTone(cv,t,tpl,color,h){
  const s=setup(cv,h||120), g=s.g, Lp=28, R=8, T=8, B=18, tmax=Math.max(600,(t.st.length?t.st[t.st.length-1][0]:0)+60), lo=-9, hi=4;
  const X=ms=>Lp+(s.w-Lp-R)*ms/tmax, Y=v=>T+(s.h-T-B)*(hi-Math.max(lo,Math.min(hi,v)))/(hi-lo);
  g.strokeStyle=css('--line'); g.fillStyle=css('--muted'); g.lineWidth=1;
  [4,0,-4,-8].forEach(v=>{ g.beginPath(); g.moveTo(Lp,Y(v)); g.lineTo(s.w-R,Y(v)); g.stroke(); g.textAlign='right'; g.fillText((v>0?'+':'')+v,Lp-5,Y(v)+4); });
  g.textAlign='center'; for(let ms=0;ms<=tmax;ms+=200) g.fillText(ms+' ms',Math.min(s.w-R-18,Math.max(Lp+12,X(ms))),s.h-4);
  if(tpl&&TPL[tpl]){ g.setLineDash([5,4]); g.strokeStyle=css('--muted'); g.lineWidth=2; g.beginPath(); TPL[tpl].forEach((p,i)=>{ if(i) g.lineTo(X(p[0]),Y(p[1])); else g.moveTo(X(p[0]),Y(p[1])); }); g.stroke(); g.setLineDash([]); }
  if(!t.ok) return;
  g.strokeStyle=color; g.lineWidth=3.5; g.lineJoin='round'; g.lineCap='round'; g.beginPath();
  let prev=null; t.st.forEach(p=>{ if(prev==null||p[0]-prev>45) g.moveTo(X(p[0]),Y(p[1])); else g.lineTo(X(p[0]),Y(p[1])); prev=p[0]; });
  g.stroke(); const e=t.st[t.st.length-1]; g.fillStyle=color; g.beginPath(); g.arc(X(e[0]),Y(e[1]),4.5,0,7); g.fill();
}
function drawTimeline(cv,fr,cl){
  const s=setup(cv,96), g=s.g, n=fr.n||1, T=6, B=16, H=s.h-T-B, lo=fr.thr-6, hi=fr.peak+3, X=k=>s.w*k/n;
  g.fillStyle=css('--tint'); for(let i=1;i<cl.length;i++){ const a=cl[i-1][1]+1,b=cl[i][0]; g.fillRect(X(a),T,Math.max(1,X(b)-X(a)),H); }
  g.fillStyle=css('--line'); g.beginPath(); g.moveTo(0,T+H); for(let i=0;i<n;i++){ const v=Math.max(0,Math.min(1,(fr.db[i]-lo)/(hi-lo))); g.lineTo(X(i+0.5),T+H-v*H*0.55); } g.lineTo(s.w,T+H); g.closePath(); g.fill();
  const f=[]; for(let i=0;i<n;i++) if(fr.f0[i]>0) f.push(fr.f0[i]); const med=DSP.median(f)||150;
  g.fillStyle=css('--accent'); for(let i=0;i<n;i++){ if(!(fr.f0[i]>0)) continue; const st=Math.max(-10,Math.min(10,12*Math.log2(fr.f0[i]/med))); g.fillRect(X(i),T+H*0.5-st/10*H*0.48-1,Math.max(1.5,s.w/n),2.2); }
  g.fillStyle=css('--muted'); g.textAlign='left'; g.fillText('0 giây',2,s.h-3); g.textAlign='right'; g.fillText(num(n*fr.hop/1000,0)+' giây',s.w-2,s.h-3);
}
function later(f){ requestAnimationFrame(()=>{ try{ f(); }catch(e){} }); }
function timeline(fr,cl){ const cv=el('canvas',{role:'img','aria-label':'Cao độ, âm lượng và quãng nghỉ theo thời gian'}); later(()=>drawTimeline(cv,fr,cl)); return el('div',null,cv,el('p',{class:'small muted',text:'Chấm xanh: cao độ · nền xám: âm lượng · dải nhạt: quãng nghỉ'})); }
function fact(k,v,g,score){ const f=el('div',{class:'fact'},el('span',{class:'k',text:k}),el('span',{class:'v num',text:v}),el('span',{class:'g',text:g})); if(score!=null){ const b=el('div',{class:'bar'+(score>=70?'':(score>=40?' warn':' bad'))}), i=el('i'); i.style.width=Math.max(4,Math.round(score))+'%'; b.append(i); f.append(b); } return f; }
const clsOf=s=>s>=80?'good':(s>=60?'warn':'bad');
const titleOf=s=>s>=90?'Xuất sắc':(s>=80?'Rất tốt':(s>=60?'Đạt':(s>=40?'Gần được':'Chưa đạt')));

/* ---------- scoring ---------- */
function toneScore(t,expect,tailMode){
  if(!t.ok) return expect==='nang'?70:15;
  if(expect==='hoi') return Math.round(100*(tailMode?clamp(t.rise/3,0,1):t.hoi));
  return Math.round(100*(tailMode?clamp(1-(t.rise-0.5)/2,0,1):(0.6*clamp(1-(t.rise-0.3)/2,0,1)+0.4*clamp((400-t.dur)/140,0,1))));
}
function toneTip(p,tailMode){
  const t=p.t, w='“'+p.tg.label+'”';
  if(!t.ok) return 'Tiếng '+w+' quá ngắn hoặc khàn nên máy không đo được. Nói to và tròn tiếng hơn.';
  if(p.tg.expect==='hoi'){
    if(p.score>=80) return 'Tiếng '+w+' đã xuống rồi vòng lên rõ. Giữ đúng cảm giác này.';
    if(t.rise<1.3) return (tailMode||t.dur>=280)?'Tiếng '+w+' mới chỉ đi xuống. Xuống tới đáy rồi kéo giọng vòng lên, như hỏi lại “hả?”.':'Tiếng '+w+' bị cụt và tắc, đang thành dấu nặng. Kéo dài gấp đôi, xuống thấp rồi thả giọng vòng lên.';
    return 'Tiếng '+w+' đã có vòng lên nhưng còn ít. Lên cao hơn và kéo dài thêm.';
  }
  if(p.score>=80) return 'Tiếng '+w+' ngắn, rơi xuống và tắc. Đúng dấu nặng.';
  return t.rise>=1.3?'Tiếng '+w+' đang vòng lên như dấu hỏi. Dấu nặng thì rơi xuống và dừng ngay.':'Tiếng '+w+' hơi dài. Dấu nặng cần cắt dứt khoát.';
}
function evalTone(buf,ex){
  const m=DSP.prep(buf,25), fr=DSP.frames(m.x,m.sr,10), chunk=ex.mode==='chunk', tg=targetsOf(ex), need=tg.length;
  let cl=DSP.clusters(fr,chunk?220:130,90);
  if(!cl.length) return {retry:'Chưa nghe rõ tiếng. Chạm để nói lại, to hơn một chút.'};
  while(cl.length>need){
    if(chunk){ let bi=1,bg=1e9; for(let i=1;i<cl.length;i++){ const g=cl[i][0]-cl[i-1][1]; if(g<bg){ bg=g; bi=i; } } cl[bi-1][1]=cl[bi][1]; cl.splice(bi,1); }
    else{ let si=0; for(let i=1;i<cl.length;i++) if(cl[i][1]-cl[i][0]<cl[si][1]-cl[si][0]) si=i; cl.splice(si,1); }
  }
  if(!chunk&&cl.length<need) return {retry:'Máy nghe được '+cl.length+' tiếng, cần '+need+' tiếng. Nói tách từng tiếng, nghỉ nửa giây ở giữa.'};
  const off=need-cl.length, parts=[];
  tg.forEach((g,i)=>{ const c=cl[i-off]; if(!c||!g.expect) return;
    const long=(c[1]-c[0]+1)*fr.hop>720, tm=chunk||long, t=tm?DSP.tail(fr,c[0],c[1],chunk?450:600):DSP.tone(fr,c[0],c[1]);
    parts.push({tg:g,t:t,tail:tm,score:toneScore(t,g.expect,tm)}); });
  if(!parts.length) return {retry:'Chưa chấm được. Chạm để nói lại.'};
  const score=Math.round(parts.reduce((a,p)=>a+p.score,0)/parts.length), nodes=[];
  parts.forEach(p=>{ if(p.tg.expect==='hoi'&&p.tg.label!=='ưm'){ const w=store.words[p.tg.label]||(store.words[p.tg.label]={best:0,last:0,n:0}); w.last=p.score; w.n++; if(p.score>w.best) w.best=p.score; } });
  parts.forEach(p=>{ const cv=el('canvas',{role:'img','aria-label':'Đường cao độ của tiếng '+p.tg.label}), c=clsOf(p.score);
    nodes.push(el('div',{class:'tcard'},el('div',{class:'hd'},el('span',{class:p.tg.expect,text:p.tg.label+(p.tg.expect==='hoi'?' · hỏi':' · nặng')}),el('span',{class:c+'-t num',text:p.score+' điểm'})),cv));
    later(()=>drawTone(cv,p.t,p.tail?null:p.tg.expect,css('--'+c),parts.length>2?84:116)); });
  if(parts.length===1&&parts[0].t.ok){ const t=parts[0].t; nodes.push(el('div',{class:'facts'},fact('Vòng lên ở cuối','+'+num(t.rise)+' bc',parts[0].tg.expect==='hoi'?'dấu hỏi: từ 2 bán cung':'dấu nặng: dưới 1'),parts[0].tail?fact('Xuống thấp nhất','−'+num(Math.max(0,t.drop))+' bc','so với đầu tiếng'):fact('Độ dài tiếng',Math.round(t.dur)+' ms',parts[0].tg.expect==='hoi'?'dấu hỏi: từ 300':'dấu nặng: dưới 280'))); }
  const worst=parts.slice().sort((a,b)=>a.score-b.score)[0];
  let tip=toneTip(worst,worst.tail); if(off>0) tip+=' Máy chỉ tách được '+cl.length+'/'+need+' cụm, lần sau nghỉ rõ hơn ở dấu |.';
  return {score:score,nodes:nodes,tip:tip};
}
function evalSustain(buf){
  const m=DSP.prep(buf,60), fr=DSP.frames(m.x,m.sr,20), s=DSP.sustain(fr);
  if(!s||s.dur<1) return {retry:'Chưa nghe thấy tiếng ngân. Chạm để thử lại.'};
  const sD=100*clamp(s.dur/18,0,1), sP=band(s.pitchSd,-1,0,0.5,1.6), sL=band(s.loudSd,-1,0,2.2,6), score=Math.round(0.6*sD+0.25*sP+0.15*sL);
  const tip=s.dur<12?'Hơi còn ngắn. Hít sâu xuống bụng, nhả hơi tiết kiệm, đừng dốc hết ở hai giây đầu.':(s.pitchSd>0.5?'Giọng còn rung và trôi cao độ. Siết nhẹ cơ bụng để đẩy hơi đều.':(s.loudSd>2.2?'Âm lượng lúc to lúc nhỏ. Giữ một mức đến giây cuối.':'Hơi dài, đều và vững. Lần sau tăng âm lượng thêm một nấc mà vẫn giữ đều.'));
  return {score:score,tip:tip,nodes:[el('div',{class:'facts'},fact('Một hơi ngân được',num(s.dur)+' giây','đạt 12, tốt 18',sD),fact('Cao độ dao động','±'+num(s.pitchSd,2)+' bc','đều: dưới 0,5',sP)),timeline(fr,[s.c])]};
}
function evalCresc(buf){
  const m=DSP.prep(buf,60), fr=DSP.frames(m.x,m.sr,20), s=DSP.cresc(fr);
  if(!s||s.dur<1) return {retry:'Chưa nghe thấy tiếng ngân. Chạm để thử lại.'};
  const sG=100*clamp(s.gain/10,0,1), sD=100*clamp(s.dur/5,0,1), score=Math.round(0.7*sG+0.3*sD);
  const tip=s.gain<4?'Âm lượng gần như không đổi. Bắt đầu nhỏ như thì thầm, kết thúc như gọi người ở cuối phòng.':(s.dur<5?'Lớn dần quá nhanh. Kéo dài ít nhất 5 giây, tăng thật đều.':(s.gain<10?'Có lớn dần nhưng biên độ còn hẹp. Mở rộng khoảng cách giữa nhỏ nhất và to nhất.':'Kiểm soát âm lượng tốt. Đây là kỹ năng để đẩy cao trào trong bài nói.'));
  return {score:score,tip:tip,nodes:[el('div',{class:'facts'},fact('Âm lượng tăng',(s.gain>=0?'+':'−')+num(Math.abs(s.gain))+' dB','đích: từ +10 dB',sG),fact('Thời gian ngân',num(s.dur)+' giây','đích: từ 5 giây',sD)),timeline(fr,[s.c])]};
}
function evalClarity(buf,ex){
  const m=DSP.prep(buf,60), fr=DSP.frames(m.x,m.sr,20), syl=countSyl(ex.text), s=DSP.speech(fr,syl);
  if(!s||s.total<0.8) return {retry:'Chưa nghe rõ. Chạm để đọc lại cả câu.'};
  const pk=DSP.peaks(fr), ratio=pk/syl, rate=syl/s.speak, sR=band(ratio,0.5,0.85,1.35,1.9), sP=band(rate,1.2,2,4.6,6.5), score=Math.round(0.7*sR+0.3*sP);
  const tip=ratio<0.85?'Một số tiếng bị dính hoặc nuốt mất. Đọc chậm lại, mở miệng rộng, bật rõ phụ âm đầu từng tiếng.':(rate>4.6?'Rõ tiếng nhưng hơi vội. Giữ độ rõ này ở tốc độ chậm hơn.':(rate<2?'Rõ tiếng. Giờ đọc nhanh dần mà vẫn giữ đủ từng tiếng.':'Từng tiếng tách bạch, khẩu hình tốt.'));
  return {score:score,tip:tip,nodes:[el('div',{class:'facts'},fact('Số tiếng tách rõ',Math.min(pk,syl)+'/'+syl,'máy đếm đỉnh âm từng tiếng',sR),fact('Tốc độ',num(rate)+' tiếng/giây','đích: 2 đến 4,6',sP)),timeline(fr,s.cl)]};
}
const METRIC={pace:['Tốc độ','đích: 140 đến 190 tiếng/phút'],pause:['Quãng nghỉ',''],pitch:['Lên xuống giọng','đích: từ 6,5 bán cung'],dyn:['Độ nhấn âm lượng','đích: từ 4,5 dB'],tail:['Giữ hơi cuối câu','đích: tụt không quá 8 dB']};
function evalSpeech(buf,ex,text){
  const m=DSP.prep(buf,150), fr=DSP.frames(m.x,m.sr,20), syl=countSyl(text), s=DSP.speech(fr,syl||null);
  if(!s||s.total<3) return {retry:'Bản nói quá ngắn để chấm. Chạm để đọc lại trọn bài.'};
  const marks=(text.match(/\s\/{1,2}\s/g)||[]).length, longs=(text.match(/\s\/\/\s/g)||[]).length;
  const nP=s.pauses.length, nLong=s.pauses.filter(p=>p>=0.6).length, pt=s.pauses.reduce((a,b)=>a+b,0), sc={}, val={}, goal={};
  if(s.pace!=null){ sc.pace=band(s.pace,105,140,190,230); val.pace=Math.round(s.pace)+' tiếng/phút'; }
  if(marks){ sc.pause=0.6*band(nP/marks,0.25,0.7,1.4,2.4)+0.4*(longs?band(nLong/longs,0.1,0.7,2.2,3.5):100); val.pause=nP+' lần nghỉ'; goal.pause='bài có '+marks+' chỗ nghỉ, '+longs+' chỗ dừng dài'; }
  else{ sc.pause=band(pt/s.total,0.06,0.17,0.36,0.55); val.pause=nP+' lần nghỉ'; goal.pause='nghỉ chiếm '+Math.round(100*pt/s.total)+'%, đích 17 đến 36%'; }
  sc.pitch=band(s.range,3,6.5,15,22); val.pitch=num(s.range)+' bc';
  sc.dyn=band(s.dyn,2,4.5,13,19); val.dyn=num(s.dyn)+' dB';
  if(s.tail!=null){ sc.tail=band(s.tail,-15,-8,3,9); val.tail=(s.tail>0?'+':'−')+num(Math.abs(s.tail))+' dB'; }
  const keys=ex.focus.filter(k=>sc[k]!=null), score=Math.round(keys.reduce((a,k)=>a+sc[k],0)/(keys.length||1));
  const grid=el('div',{class:'facts'}); keys.forEach(k=>grid.append(fact(METRIC[k][0],val[k],goal[k]||METRIC[k][1],sc[k])));
  const worst=keys.slice().sort((a,b)=>sc[a]-sc[b])[0]; let tip='Các chỉ số đều trong vùng tốt. Nói lại lần nữa, đứng thẳng, nhìn thẳng, và so hai lần.';
  if(worst&&sc[worst]<80){
    if(worst==='pace') tip=s.pace>190?'Bạn nói nhanh ('+Math.round(s.pace)+' tiếng/phút). Chậm lại để người nghe kịp thấm, nhất là ở câu quan trọng.':'Tốc độ hơi chậm ('+Math.round(s.pace)+' tiếng/phút). Giữ quãng nghỉ nhưng nói liền mạch hơn trong từng cụm.';
    else if(worst==='pause') tip=((marks&&nP<marks*0.7)||(!marks&&pt/s.total<0.17))?'Thiếu quãng nghỉ. Dừng hẳn ở mỗi dấu ‖ và đếm thầm “một, hai” trước khi nói tiếp.':((marks&&longs&&nLong<longs*0.7)?'Có nghỉ nhưng chỗ nào cũng ngắn. Ở dấu ‖ cần dừng ít nhất nửa giây.':'Ngắt hơi quá nhiều làm câu bị vụn. Gom mỗi ý thành một hơi.');
    else if(worst==='pitch') tip=s.range<6.5?'Giọng còn đều đều. Lên cao ở chữ cần nhấn, hạ thấp dứt khoát ở cuối câu khẳng định.':'Cao độ dao động quá rộng, dễ thành lên gân. Giữ nền giọng trầm, chỉ bật lên ở chữ chính.';
    else if(worst==='dyn') tip=s.dyn<4.5?'Âm lượng gần như một mức. Nói to hẳn ở chữ tô nền, nhỏ và chậm lại ở câu tâm tình.':'Âm lượng thay đổi quá mạnh. Giữ nền vững, chỉ nhấn vài chữ chọn lọc.';
    else tip=s.tail<-8?'Cuối câu bị hụt hơi, tiếng nhỏ dần. Lấy hơi trước mỗi cụm và giữ lực đến tiếng cuối.':'Cuối câu đang bị đẩy to lên. Hạ giọng dứt khoát để câu nghe chắc chắn.';
  }
  return {score:score,tip:tip,nodes:[grid,timeline(fr,s.cl)]};
}
function evaluate(ex,buf,text){
  if(ex.k==='tone') return evalTone(buf,ex);
  if(ex.k==='sustain') return evalSustain(buf);
  if(ex.k==='cresc') return evalCresc(buf);
  if(ex.k==='clarity') return evalClarity(buf,ex);
  return evalSpeech(buf,ex,text);
}
const micCfg=ex=>ex.k==='tone'?(ex.mode==='chunk'?{silence:1500,max:20000}:{silence:1200,max:10000}):(ex.k==='sustain'||ex.k==='cresc'?{silence:800,max:50000}:(ex.k==='clarity'?{silence:1800,max:40000}:{silence:3500,max:150000}));

/* ---------- views ---------- */
const app=document.getElementById('app');
let view='home', sess=null;
function starRow(n,big){ const r=el('span',{class:'stars'+(big?' big':''),role:'img','aria-label':n+' trên 3 sao'}); for(let i=0;i<3;i++){ const s=el('span',{html:I.star,style:'display:inline-flex'}); if(i<n) s.firstChild.setAttribute('class','on'); r.append(s); } return r; }
function ringEl(frac,label){ const r=21, c=2*Math.PI*r, d=el('div',{class:'ring'}); d.innerHTML='<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="21" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="6"/><circle cx="27" cy="27" r="21" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+(c*Math.min(1,frac)).toFixed(1)+' '+c.toFixed(1)+'"/></svg>'; d.append(el('em',{class:'num',text:label})); return d; }
function topBar(title){ return el('div',{class:'top'},el('h1',{class:'grow',text:title}),el('span',{class:'stat',title:'Chuỗi ngày luyện liên tiếp',style:'color:var(--warn)'},ic('flame'),el('span',{class:'num',style:'color:var(--ink)',text:String(streak())})),el('span',{class:'stat',title:'Điểm kinh nghiệm',style:'color:var(--accent)'},ic('bolt'),el('span',{class:'num',style:'color:var(--ink)',text:String(store.xp)}))); }
function navBar(){ const b=(v,icon,label)=>el('button',{type:'button','aria-current':String(view===v),onclick:()=>{ view=v; render(); }},ic(icon),label); return el('nav',{class:'nav'},b('home','home','Lộ trình'),b('progress','chart','Tiến trình')); }

function home(){
  const sc=el('div',{class:'scroll'}), d=store.days[today()], n=d?d.n:0;
  sc.append(el('div',{class:'daily'},ringEl(n/GOAL,Math.min(n,GOAL)+'/'+GOAL),el('div',{class:'grow'},el('b',{text:n>=GOAL?'Xong mục tiêu hôm nay':'Mục tiêu hôm nay: '+GOAL+' lượt nói'}),el('span',{text:n>=GOAL?'Điểm trung bình hôm nay: '+Math.round(d.sum/d.n):(n?'Còn '+(GOAL-n)+' lượt nữa':'Mỗi ngày 10 phút là đủ để giọng thay đổi')}))));
  STAGES.forEach(st=>{
    const done=st.lessons.filter(l=>store.les[l.id]).length;
    sc.append(el('div',{class:'stage'},el('h2',{text:'Bước '+st.n+' · '+st.name}),el('small',{class:'num',text:done+'/'+st.lessons.length+' bài'})));
    const path=el('div',{class:'path'}); let nextMarked=false;
    st.lessons.forEach((l,i)=>{
      const r=store.les[l.id], open=unlocked(st,i), isNext=open&&!r&&!nextMarked; if(isNext) nextMarked=true;
      path.append(el('button',{class:'node'+(r?' done':'')+(isNext?' next':'')+(open?'':' locked'),type:'button',disabled:!open,'aria-label':l.title+(open?'':' (chưa mở)'),onclick:()=>startSession(l)},
        el('span',{class:'badge num'},r?el('span',{html:I.check,style:'display:inline-flex'}):(open?String(i+1):el('span',{html:I.lock,style:'display:inline-flex'}))),
        el('span',{class:'grow'},el('span',{class:'t',style:'display:block',text:l.title}),el('span',{class:'s',text:r?('Điểm cao nhất '+r.best+' · học '+r.n+' lần'):(open?l.sub:'Học xong bài trước để mở')})),
        r?starRow(r.stars):(isNext?el('span',{class:'small',style:'font-weight:700;color:var(--accent)',text:'Học'}):null)));
    });
    sc.append(path);
  });
  app.append(topBar('Giọng Vang'),sc,navBar());
}

function progress(){
  const sc=el('div',{class:'scroll'}); let s7=0,n7=0; const days=[];
  for(let i=13;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const r=store.days[dkey(d)]; days.push({d:d,r:r}); if(i<7&&r){ s7+=r.sum; n7+=r.n; } }
  sc.append(el('div',{class:'kpis'},el('div',{class:'kpi'},el('b',{class:'num',text:String(streak())}),el('span',{text:'ngày liên tiếp'})),el('div',{class:'kpi'},el('b',{class:'num',text:n7?String(Math.round(s7/n7)):'–'}),el('span',{text:'điểm TB 7 ngày'})),el('div',{class:'kpi'},el('b',{class:'num',text:String(store.xp)}),el('span',{text:'điểm kinh nghiệm'}))));
  STAGES.forEach(st=>{ const done=st.lessons.filter(l=>store.les[l.id]), stars=done.reduce((a,l)=>a+store.les[l.id].stars,0), bar=el('div',{class:'pbar'}), i=el('i'); i.style.width=Math.round(100*done.length/st.lessons.length)+'%'; bar.append(i);
    sc.append(el('div',{class:'panel'},el('div',{class:'row'},el('b',{class:'grow',text:'Bước '+st.n+' · '+st.name}),el('span',{class:'small muted num',text:done.length+'/'+st.lessons.length+' bài · '+stars+'/'+st.lessons.length*3+' sao'})),bar)); });
  const cv=el('canvas',{role:'img','aria-label':'Điểm trung bình mỗi ngày trong 14 ngày qua'});
  sc.append(el('div',{class:'panel'},el('b',{text:'14 ngày qua'}),cv,el('p',{class:'small muted',text:'Cột cao là điểm trung bình trong ngày. Số dưới cột là số lượt nói.'})));
  later(()=>{ const s=setup(cv,130), g=s.g, bw=s.w/14, H=s.h-32;
    g.strokeStyle=css('--line'); g.setLineDash([3,4]); [60,90].forEach(v=>{ const y=10+H*(1-v/100); g.beginPath(); g.moveTo(0,y); g.lineTo(s.w,y); g.stroke(); }); g.setLineDash([]);
    days.forEach((x,i)=>{ const cx=i*bw+bw/2; g.textAlign='center'; g.fillStyle=css('--muted'); g.fillText(String(x.d.getDate()),cx,s.h-2);
      if(!x.r){ g.fillStyle=css('--line'); g.fillRect(cx-bw*0.3,10+H-3,bw*0.6,3); return; }
      const a=x.r.sum/x.r.n, h=Math.max(4,H*a/100); g.fillStyle=css(a>=80?'--good':(a>=60?'--warn':'--bad')); g.beginPath(); if(g.roundRect) g.roundRect(cx-bw*0.3,10+H-h,bw*0.6,h,4); else g.rect(cx-bw*0.3,10+H-h,bw*0.6,h); g.fill();
      g.fillStyle=css('--muted'); g.fillText(String(x.r.n),cx,s.h-14); }); });
  const weak=weakWords(), wp=el('div',{class:'panel'},el('b',{text:'Tiếng dấu hỏi còn yếu'}));
  if(weak.length){ const ch=el('div',{class:'chips'}); weak.slice(0,14).forEach(w=>ch.append(el('span',{class:'chip hoi'},w,el('i',{class:'num',text:String(store.words[w].last)})))); wp.append(ch,el('button',{class:'btn primary wide',type:'button',text:'Luyện '+Math.min(8,weak.length)+' tiếng yếu nhất',onclick:()=>startSession({id:'weak',title:'Luyện tiếng yếu',ex:weak.slice(0,8).map(w=>S(w))})})); }
  else wp.append(el('p',{class:'muted',text:Object.keys(store.words).length?'Chưa có tiếng nào dưới 60 điểm. Tốt lắm.':'Học Bước 1 để máy ghi nhận từng tiếng bạn nói.'}));
  sc.append(wp);
  app.append(topBar('Tiến trình'),sc,navBar());
}

function modal(title,text,buttons){ const m=el('div',{class:'modal',role:'dialog','aria-modal':'true'}), p=el('div',{class:'panel'},el('h2',{text:title}),el('p',{text:text})), row=el('div',{class:'btns'}); buttons.forEach(b=>row.append(el('button',{class:'btn'+(b.primary?' primary':''),type:'button',text:b.text,onclick:()=>{ m.remove(); if(b.fn) b.fn(); }}))); p.append(row); m.append(p); document.body.append(m); }
function startSession(lesson){ try{ AC(); }catch(e){} sess={lesson:lesson,list:lesson.ex,i:0,best:[],choice:null}; view='session'; render(); }
function exitSession(){ modal('Dừng bài học?','Điểm các bài tập đã làm trong lượt này sẽ không được tính.',[{text:'Dừng',fn:()=>{ Mic.close(); TTS.stop(); sess=null; view='home'; render(); }},{text:'Học tiếp',primary:true}]); }
function micHelp(){ modal('Chưa dùng được micro','App cần quyền micro để nghe và chấm giọng bạn. Mở Cài đặt của máy, tìm Giọng Vang (hoặc trình duyệt đang dùng), bật quyền Micro rồi thử lại.',[{text:'Đã hiểu',primary:true}]); }

function renderPrompt(ex){
  const out=[];
  if(ex.k==='tone'&&ex.mode==='syl'){ const tg=targetsOf(ex), p=el('div',{class:'prompt'+(tg.length>2?' mid':'')}); tg.forEach((g,i)=>{ if(i) p.append(el('span',{class:'sep',text:'·'})); p.append(el('span',{class:g.expect||'',text:g.label})); }); out.push(p); }
  else if(ex.k==='tone'){ const p=el('p',{class:'script',style:ex.show.indexOf('|')<0?'text-align:center;font-size:34px;font-weight:800':''}); ex.show.split('|').forEach((c,i)=>{ if(i) p.append(el('span',{class:'pz',text:'|'}));
      const ws=c.trim().split(/\s+/); ws.forEach((w,j)=>{ p.append(j||i?' ':''); const bare=w.replace(/[.,:;?!]/g,''), tn=j===ws.length-1?toneOfWord(bare):null; if(tn) p.append(el('span',{class:tn,text:w})); else p.append(w); }); p.append(' '); }); out.push(p); }
  else if(ex.k==='sustain'||ex.k==='cresc') out.push(el('div',{class:'prompt',text:ex.show+'…'}));
  else if(ex.k==='clarity') out.push(el('p',{class:'script',text:ex.text}));
  else if(ex.k==='speech'&&!ex.custom){ const p=el('p',{class:'script'}); ex.text.split(/(\s\/\/\s|\s\/\s|\*[^*]+\*)/).forEach(s=>{ if(!s) return; if(s===' // ') p.append(' ',el('span',{class:'pz',text:'‖'}),' '); else if(s===' / ') p.append(' ',el('span',{class:'pz',text:'|'}),' '); else if(s.charAt(0)==='*') p.append(el('strong',{class:'em',text:s.slice(1,-1)})); else p.append(s); }); out.push(p,el('p',{class:'small muted',text:'| nghỉ ngắn · ‖ dừng một nhịp · chữ tô nền cần nhấn'})); }
  if(ex.cap) out.push(el('p',{class:'hint',text:ex.cap}));
  return out;
}
const ASK={listen:'Bạn nghe thấy tiếng nào?',sustain:'Hít sâu rồi ngân đều một hơi',cresc:'Ngân một hơi, lớn dần',clarity:'Đọc rõ từng tiếng, không nuốt chữ',speech:'Nói như đang đứng trước hội trường'};
function askOf(ex){ if(ex.k!=='tone') return ASK[ex.k]||''; const tg=targetsOf(ex); if(ex.mode==='chunk') return tg.length>1?'Đọc câu, giữ rõ dấu ở cuối mỗi cụm':'Nói cả cụm, rõ dấu ở tiếng cuối'; if(tg.length===1) return tg[0].expect==='nang'?'Nói đúng dấu nặng':'Nói rõ dấu hỏi'; return tg.length===2&&tg[1].expect==='nang'&&tg[0].expect==='hoi'?'Nói hai tiếng cho khác hẳn nhau':'Nói từng tiếng, tiếng nào đúng dấu tiếng đó'; }

function session(){
  const s=sess, ex=s.list[s.i], scored=s.list.filter(e=>e.k!=='info').length;
  const bar=el('i'); bar.style.width=Math.round(100*s.i/s.list.length)+'%';
  app.append(el('div',{class:'sbar'},el('button',{class:'x',type:'button','aria-label':'Dừng bài học',text:'✕',onclick:exitSession}),el('div',{class:'prog',role:'progressbar','aria-valuemin':'0','aria-valuemax':String(s.list.length),'aria-valuenow':String(s.i)},bar),el('span',{class:'small muted num',text:(s.i+1)+'/'+s.list.length})));
  const box=el('div',{class:'stagebox'}), bottom=el('div');
  app.append(box,bottom);
  const next=()=>{ if(ex.k!=='info'&&s.best[s.i]==null) s.best[s.i]=0; Mic.cancel(); TTS.stop(); s.i++; s.choice=null; if(s.i>=s.list.length) finish(); else render(); };
  const record=score=>{ s.best[s.i]=Math.max(s.best[s.i]||0,score); logAttempt(score); fx(score); };
  box.append(el('div',{class:'kicker',text:s.lesson.title}));

  if(ex.k==='info'){
    box.append(el('div',{class:'ask',text:ex.title})); ex.lines.forEach(t=>box.append(el('p',{style:'font-size:17px',text:t})));
    if(s.lesson.id==='h1') box.append(el('div',{class:'aids',style:'justify-content:flex-start'},el('button',{class:'pillbtn',type:'button',onclick:()=>hum('hoi')},ic('wave'),'Đường hỏi'),el('button',{class:'pillbtn',type:'button',onclick:()=>hum('nang')},ic('wave'),'Đường nặng'),el('button',{class:'pillbtn',type:'button',onclick:()=>hum('hoi',true)},ic('wave'),'Hỏi, thật chậm')),el('p',{class:'small muted',text:'Tiếng ngân mô phỏng đường nét cao độ của hai dấu.'}));
    bottom.className='dock'; bottom.append(el('button',{class:'btn primary wide',type:'button',text:'Bắt đầu luyện',onclick:next})); return;
  }

  box.append(el('div',{class:'ask',text:askOf(ex)}));

  if(ex.k==='listen'){
    const pair=[ex.w,twin(ex.w)], voice=TTS.ok();
    if(!s.choice) s.choice={target:Math.random()<0.5?0:1,picked:null};
    const st=s.choice, playTarget=()=>{ if(voice) TTS.say(pair[st.target],0.8); else hum(st.target?'nang':'hoi'); };
    box.append(el('button',{class:'bigplay',type:'button','aria-label':'Nghe',onclick:playTarget},ic('play')),el('p',{class:'hint',text:voice?'Chạm để nghe, rồi chọn tiếng bạn nghe được':'Chạm để nghe đường giọng, rồi chọn dấu'}));
    const ch=el('div',{class:'choices'});
    pair.forEach((w,i)=>{ const b=el('button',{class:'choice '+(i?'nang':'hoi'),type:'button',onclick:()=>{ if(st.picked!=null) return; st.picked=i; record(i===st.target?100:0); render(); }},w,el('small',{text:i?'dấu nặng':'dấu hỏi'}));
      if(st.picked!=null){ b.disabled=true; if(i===st.target) b.className='choice right'; else if(i===st.picked) b.className='choice wrong'; } ch.append(b); });
    box.append(ch);
    if(st.picked==null){ bottom.className='dock'; bottom.append(el('button',{class:'skip',type:'button',text:'Bỏ qua bài tập này',onclick:next})); later(playTarget); }
    else{ const ok=st.picked===st.target; bottom.className='sheet '+(ok?'good':'bad');
      bottom.append(el('div',{class:'verdict'},el('div',null,el('b',{class:ok?'good-t':'bad-t',text:ok?'Đúng rồi':'Chưa đúng'}),el('span',{class:'tip',text:'Đó là “'+pair[st.target]+'”: '+(st.target?'rơi xuống và tắc, rất ngắn.':'xuống thấp rồi vòng lên, kéo dài.')}))),
        el('div',{class:'aids',style:'justify-content:flex-start'},el('button',{class:'pillbtn',type:'button',onclick:()=>{ if(voice) TTS.say(pair[0]+'. '+pair[1],0.75); else{ hum('hoi'); setTimeout(()=>hum('nang'),900); } }},ic('play'),'Nghe lại cả hai')),
        el('div',{class:'btns'},el('button',{class:'btn',type:'button',text:'Câu khác',onclick:()=>{ s.choice=null; render(); }}),el('button',{class:'btn primary',type:'button',text:'Tiếp tục',onclick:next}))); }
    return;
  }

  renderPrompt(ex).forEach(n=>box.append(n));
  let ta=null;
  if(ex.custom){ ta=el('textarea',{id:'custom-text','aria-label':'Bài nói của bạn',placeholder:'Dán hoặc gõ bài nói của bạn. Có thể thêm dấu / và // để đánh dấu chỗ nghỉ.'}); try{ ta.value=localStorage.getItem(KEY+':text')||''; }catch(e){} ta.addEventListener('input',()=>{ try{ localStorage.setItem(KEY+':text',ta.value); }catch(e){} }); box.append(ta,el('p',{class:'small muted',text:'Máy đếm số tiếng trong văn bản để tính tốc độ, nên hãy đọc trọn bài.'})); }
  if(ex.k==='tone'){ const tg=targetsOf(ex), aids=el('div',{class:'aids'}), say=ex.show.replace(/\s*\|\s*/g,', ');
    if(TTS.ok()&&ex.show!=='ưm') aids.append(el('button',{class:'pillbtn',type:'button',onclick:()=>TTS.say(ex.mode==='syl'?tg.map(g=>g.label).join('. '):say,ex.mode==='syl'?0.75:0.85)},ic('play'),'Nghe mẫu'));
    aids.append(el('button',{class:'pillbtn',type:'button',onclick:()=>hum('hoi',true)},ic('wave'),'Đường hỏi'));
    if(tg.some(g=>g.expect==='nang')) aids.append(el('button',{class:'pillbtn',type:'button',onclick:()=>hum('nang')},ic('wave'),'Đường nặng'));
    box.append(aids); }
  else if((ex.k==='clarity'||(ex.k==='speech'&&!ex.custom))&&TTS.ok()) box.append(el('div',{class:'aids',style:'justify-content:flex-start'},el('button',{class:'pillbtn',type:'button',onclick:()=>TTS.say(ex.text.replace(/\s\/\/\s/g,'. ').replace(/\s\/\s/g,', ').replace(/\*/g,''),0.9)},ic('play'),'Nghe đọc mẫu')));

  const cv=el('canvas',{'aria-hidden':'true'}), micBtn=el('button',{class:'mic',type:'button','aria-label':'Bắt đầu nói'},ic('mic')), lbl=el('div',{class:'lbl',role:'status',text:s.best[s.i]!=null?'Chạm để nói lại':'Chạm micro rồi nói'}), levels=[];
  function drawLevel(){ const z=setup(cv,44), g=z.g, n=Math.floor(z.w/5), a=levels.slice(-n); g.fillStyle=css(Mic.on?'--accent':'--line'); for(let i=0;i<n;i++){ const v=i<a.length?clamp((a[i]+62)/50,0.04,1):0.04; const h=v*z.h; g.fillRect(i*5,(z.h-h)/2,3,h); } }
  function showDock(){ bottom.className='dock'; bottom.textContent=''; bottom.append(cv,micBtn,lbl,el('button',{class:'skip',type:'button',text:s.best[s.i]!=null?'Tiếp tục với điểm '+s.best[s.i]:'Bỏ qua bài tập này',onclick:next})); later(drawLevel); }
  function showSheet(r,buf){
    const c=clsOf(r.score); bottom.className='sheet '+c; bottom.textContent='';
    bottom.append(el('div',{class:'verdict'},el('span',{class:'scorebig num',text:String(r.score)}),el('div',null,el('b',{text:titleOf(r.score)}),el('span',{class:'small muted',text:s.best[s.i]>r.score?'Cao nhất lượt này: '+s.best[s.i]:'trên thang 100'}))));
    r.nodes.forEach(n=>bottom.append(n));
    bottom.append(el('p',{class:'tip',text:r.tip}),el('div',{class:'aids',style:'justify-content:flex-start'},el('button',{class:'pillbtn',type:'button',onclick:()=>playBuf(buf)},ic('play'),'Nghe lại giọng bạn')),
      el('div',{class:'btns'},el('button',{class:'btn',type:'button',text:'Thử lại',onclick:()=>{ showDock(); startRec(); }}),el('button',{class:'btn primary',type:'button',text:'Tiếp tục',onclick:next})));
    bottom.scrollTop=0;
  }
  function startRec(){
    if(ex.custom&&countSyl(ta.value)<5){ lbl.textContent='Hãy nhập bài nói của bạn trước.'; return; }
    TTS.stop(); try{ AC(); }catch(e){}
    micBtn.disabled=true;
    Mic.open().then(()=>{
      if(view!=='session'||sess!==s||s.list[s.i]!==ex) return;
      micBtn.disabled=false; micBtn.className='mic live'; micBtn.firstChild.innerHTML=I.stop; micBtn.setAttribute('aria-label','Dừng'); levels.length=0; lbl.textContent='Mời bạn nói';
      const long=ex.k!=='tone';
      Mic.start(micCfg(ex),(db,t,heard)=>{ levels.push(db); drawLevel(); lbl.textContent=heard?('Đang nghe'+(long?' · '+Math.floor(t/1000)+' giây':'')+' · chạm để dừng'):'Mời bạn nói'; },
        (buf,heard)=>{ micBtn.className='mic'; micBtn.firstChild.innerHTML=I.mic; micBtn.setAttribute('aria-label','Bắt đầu nói'); drawLevel();
          if(!heard){ lbl.textContent='Chưa nghe thấy tiếng. Chạm để nói lại.'; return; }
          lbl.textContent='Đang chấm điểm…';
          setTimeout(()=>{ let r; try{ r=evaluate(ex,buf,ex.custom?ta.value:ex.text); }catch(e){ r={retry:'Không chấm được lần này. Chạm để nói lại.'}; }
            if(r.retry){ lbl.textContent=r.retry; return; } record(r.score); save(); showSheet(r,buf); },30); });
    }).catch(()=>{ micBtn.disabled=false; micHelp(); });
  }
  micBtn.addEventListener('click',()=>{ if(Mic.on) Mic.stop(); else startRec(); });
  showDock();
}

function finish(){
  const s=sess, idx=[]; s.list.forEach((e,i)=>{ if(e.k!=='info') idx.push(i); });
  const avg=Math.round(idx.reduce((a,i)=>a+(s.best[i]||0),0)/(idx.length||1)), stars=starsOf(avg), gain=idx.reduce((a,i)=>a+Math.round((s.best[i]||0)/10),0);
  store.xp+=gain;
  if(s.lesson.id!=='weak'){ const r=store.les[s.lesson.id]||(store.les[s.lesson.id]={best:0,stars:0,n:0}); r.n++; if(avg>r.best) r.best=avg; if(stars>r.stars) r.stars=stars; }
  save(); Mic.close(); s.result={avg:avg,stars:stars,gain:gain,idx:idx}; view='summary'; render(); fx(avg);
}
function summary(){
  const s=sess, r=s.result, sc=el('div',{class:'scroll center'}), c=clsOf(r.avg);
  const all=ALL_LESSONS, at=all.indexOf(s.lesson), nx=at>=0&&at<all.length-1&&all[at+1].stage===s.lesson.stage?all[at+1]:null;
  sc.append(el('div',{class:'kicker',style:'margin-top:12px',text:s.lesson.title}),starRow(r.stars,true),el('div',{class:'hero-score num '+c+'-t',text:String(r.avg)}),
    el('h2',{text:r.stars===3?'Hoàn hảo':(r.stars===2?'Làm rất tốt':(r.stars===1?'Đạt bài học':'Xong bài, cần luyện thêm'))}),
    el('p',{class:'muted',text:'+'+r.gain+' điểm kinh nghiệm · chuỗi '+streak()+' ngày'}));
  const list=el('div',{class:'list',style:'width:100%;text-align:left'}); r.idx.forEach(i=>{ const v=s.best[i]||0; list.append(el('div',{class:'li'},el('span',{text:exLabel(s.list[i])}),el('b',{class:'num '+clsOf(v)+'-t',text:String(v)}))); });
  sc.append(list);
  if(r.stars<3) sc.append(el('p',{class:'small muted',text:'1 sao từ 60 điểm, 2 sao từ 75, 3 sao từ 90. Học lại để nâng sao.'}));
  const btns=el('div',{class:'dock'});
  if(nx) btns.append(el('button',{class:'btn primary wide',type:'button',text:'Bài tiếp theo: '+nx.title,onclick:()=>startSession(nx)}));
  btns.append(el('div',{class:'btns',style:'width:100%'},el('button',{class:'btn',type:'button',text:'Học lại',onclick:()=>startSession(s.lesson)}),el('button',{class:'btn'+(nx?'':' primary'),type:'button',text:'Về lộ trình',onclick:()=>{ sess=null; view='home'; render(); }})));
  app.append(sc,btns);
}
function render(){ app.textContent=''; if(view==='session'&&sess) session(); else if(view==='summary'&&sess) summary(); else if(view==='progress') progress(); else{ view='home'; home(); } }
window.onAndroidBack=function(){ const m=document.querySelector('.modal'); if(m){ m.remove(); return true; } if(view==='session'){ exitSession(); return true; } if(view!=='home'){ sess=null; view='home'; render(); return true; } return false; };
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ TTS.stop(); if(Mic.on) Mic.stop(); } });
render();
})();
