/* Curriculum and tone helpers. Shared by the app (browser) and tools/phrases.js (Node, at build time). */
var GV=(function(){
"use strict";
/* ---------- tone helpers ---------- */
const H2N={'ả':'ạ','ẩ':'ậ','ẳ':'ặ','ẻ':'ẹ','ể':'ệ','ỉ':'ị','ỏ':'ọ','ổ':'ộ','ở':'ợ','ủ':'ụ','ử':'ự','ỷ':'ỵ'};
const NANG={}; Object.keys(H2N).forEach(k=>{ NANG[H2N[k]]=1; });
const chars=w=>Array.from(w.toLowerCase().normalize('NFC'));
const isHoi=w=>chars(w).some(c=>H2N[c]);
const isNang=w=>chars(w).some(c=>NANG[c]);
const twin=w=>Array.from(w.normalize('NFC')).map(c=>H2N[c]||c).join('');
const toneOfWord=w=>isHoi(w)?'hoi':(isNang(w)?'nang':null);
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


/* ---------- model audio clips ---------- */
// Every clip the app can play is listed here; CI renders each one to audio/<id>.mp3.
function clipId(kind,text){
  let h=0x811c9dc5; const s=kind+'|'+text.normalize('NFC');
  for(const ch of s){ const c=ch.codePointAt(0); h^=c&0xff; h=Math.imul(h,16777619)>>>0; h^=c>>>8; h=Math.imul(h,16777619)>>>0; }
  return kind.charAt(0)+h.toString(16).padStart(8,'0');
}
const spokenChunk=t=>t.replace(/\s*\|\s*/g,', ');
const spokenScript=t=>t.replace(/\s\/\/\s/g,'. ').replace(/\s\/\s/g,', ').replace(/\*/g,'').replace(/\s+/g,' ').trim();
function clipsOf(ex){
  if(ex.k==='listen') return [{kind:'word',text:ex.w},{kind:'word',text:twin(ex.w)}];
  if(ex.k==='tone'&&ex.mode==='syl') return targetsOf(ex).filter(g=>g.label!=='ưm').map(g=>({kind:'word',text:g.label}));
  if(ex.k==='tone') return [{kind:'sent',text:spokenChunk(ex.show)}];
  if(ex.k==='clarity') return [{kind:'sent',text:ex.text}];
  if(ex.k==='speech'&&!ex.custom) return [{kind:'talk',text:spokenScript(ex.text)}];
  return [];
}
function allClips(){
  const seen={}, out=[];
  ALL_LESSONS.forEach(l=>l.ex.forEach(ex=>clipsOf(ex).forEach(c=>{ const id=clipId(c.kind,c.text); if(!seen[id]){ seen[id]=1; out.push({id:id,kind:c.kind,text:c.text}); } })));
  return out;
}
return {H2N:H2N,isHoi:isHoi,isNang:isNang,twin:twin,toneOfWord:toneOfWord,countSyl:countSyl,S:S,ALL:ALL,STAGES:STAGES,ALL_LESSONS:ALL_LESSONS,
  targetsOf:targetsOf,exLabel:exLabel,clipId:clipId,clipsOf:clipsOf,allClips:allClips};
})();
if(typeof module!=='undefined') module.exports=GV;
