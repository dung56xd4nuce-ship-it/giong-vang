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
/* Tách–ghép: tiếng dấu hỏi = cả tiếng mang dấu huyền + phần cuối mang dấu nặng, nói liền.
   Kiểu 1 vần một nguyên âm: tủ = tù + ụ. Kiểu 2 vần ua/ưa/ia: của = cùa + ợ.
   Kiểu 3 vần cuối i/y hoặc o/u: chổi = chồi + ị, đảo = đào + ụ. Kiểu 4 vần cuối m/n/ng/nh: bản = bàn + ự. */
const HUYEN={'ả':'à','ẩ':'ầ','ẳ':'ằ','ẻ':'è','ể':'ề','ỉ':'ì','ỏ':'ò','ổ':'ồ','ở':'ờ','ủ':'ù','ử':'ừ','ỷ':'ỳ'};
const PLAIN={'ả':'a','ẩ':'â','ẳ':'ă','ẻ':'e','ể':'ê','ỉ':'i','ỏ':'o','ổ':'ô','ở':'ơ','ủ':'u','ử':'ư','ỷ':'y'};
const NANG_OF={'a':'ạ','ă':'ặ','â':'ậ','e':'ẹ','ê':'ệ','i':'ị','y':'ỵ','o':'ọ','ô':'ộ','ơ':'ợ','u':'ụ','ư':'ự'};
const ONSETS=['ngh','ng','nh','ch','gh','kh','ph','th','tr','qu','gi','b','c','d','đ','g','h','k','l','m','n','p','r','s','t','v','x'];
const KIND=['','vần một nguyên âm','vần ua, ưa, ia','vần cuối i, y, o, u','vần cuối m, n, ng, nh'];
function splitHoi(w){
  const lw=w.toLowerCase().normalize('NFC'); if(!isHoi(lw)||/\s/.test(lw)) return null;
  const base=Array.from(lw).map(c=>HUYEN[c]||c).join(''), plain=Array.from(lw).map(c=>PLAIN[c]||c).join('');
  let r=plain;
  for(const o of ONSETS){ if(r.startsWith(o)&&r.length>o.length){ r=r.slice(o.length); break; } }
  let tail,type;
  if(/(m|n|ng|nh)$/.test(r)){ tail='ự'; type=4; }
  else if(/^(ua|ưa|ia|ya)$/.test(r)){ tail='ợ'; type=2; }
  else if(r.length>1&&/[iy]$/.test(r)&&r!=='uy'){ tail='ị'; type=3; }
  else if(r.length>1&&/[ou]$/.test(r)){ tail='ụ'; type=3; }
  else { tail=NANG_OF[r.slice(-1)]; type=1; }
  return {word:lw,base:base,tail:tail,type:type,kind:KIND[type]};
}
const countSyl=t=>{ const m=t.replace(/[\/*|]/g,' ').match(/[\p{L}\p{N}]+/gu); return m?m.length:0; };

/* ---------- curriculum ---------- */
const L=w=>({k:'listen',w:w});
const SPL=w=>{ const d=splitHoi(w); return {k:'tone',mode:'syl',split:d,show:d.base+' '+d.tail,expect:['huyen','nang'],cap:'Nói hai tiếng rời, nghỉ nửa giây: “'+d.base+'” trầm và dài, “'+d.tail+'” ngắn, dứt'}; };
// Each practised hỏi word also gets a short everyday phrase: voices read a word far more naturally in context.
const PHRASE={'ả':'chị ả','tủ':'cái tủ','cả':'tất cả','củ':'dưa củ','rổ':'cái rổ','mở':'mở cửa','kể':'kể chuyện','đổ':'đổ nước','bỏ':'bỏ đi','nghỉ':'nghỉ ngơi','quả':'quả cam',
  'của':'của tôi','rửa':'rửa tay','tỉa':'tỉa cây','cửa':'cánh cửa','lửa':'ngọn lửa','chổi':'cái chổi','hỏi':'câu hỏi','phải':'bên phải','bảy':'bảy giờ','tuổi':'tuổi trẻ',
  'đảo':'hòn đảo','bảo':'bảo vệ','chảo':'cái chảo','hiểu':'hiểu biết','khẩu':'khẩu trang','bản':'bản vẽ','tỉnh':'tỉnh dậy','biển':'bờ biển','cảm':'cảm ơn','hỏng':'hỏng rồi'};
const JOIN=w=>{ const d=splitHoi(w); if(d) d.phrase=PHRASE[d.word]||null; return {k:'tone',mode:'syl',show:w,join:d}; };
const M=w=>[SPL(w),JOIN(w)];
const INFO=(title,lines,demo)=>({k:'info',title:title,lines:lines,demo:demo});
const S=(show,cap,expect)=>({k:'tone',mode:'syl',show:show,cap:cap,expect:expect});
const P=w=>S(w+' '+twin(w),'Nói hai tiếng, nghỉ nửa giây ở giữa');
const CH=a=>S(a.join(' '),'Nói từng tiếng, nghỉ nửa giây giữa các tiếng');
const C=(show,cap)=>({k:'tone',mode:'chunk',show:show,cap:cap});
const SP=(text,focus)=>({k:'speech',text:text,focus:focus});
const ALL=['pace','pause','pitch','dyn','tail'];
const STAGES=[
 {n:1,name:'Sửa dấu hỏi',sub:'Hết nói hỏi thành nặng',lessons:[
  {id:'h1',title:'Hiểu dấu hỏi',sub:'Dấu hỏi = huyền + nặng, nói liền',ex:[
    INFO('Dấu hỏi gồm hai phần',['Phần đầu là cả tiếng nói trầm như dấu huyền. Phần cuối là nguyên âm cuối nói ngắn, dứt như dấu nặng. Hai phần nói liền thành một tiếng.','tủ = tù + ụ · của = cùa + ợ · chổi = chồi + ị · bản = bàn + ự','Người ngọng chỉ nói phần cuối nên “tủ” thành “tụ”. Cách sửa: tách ra nói hai tiếng, rồi nói nhanh dần cho liền lại.'],'tủ'),
    L('bảo'),L('củ'),L('tả'),L('mở'),SPL('ả'),JOIN('ả')]},
  {id:'k1',title:'Kiểu 1: một nguyên âm',sub:'tủ = tù + ụ',ex:[
    INFO('Vần chỉ có một nguyên âm',['Cả tiếng mang dấu huyền, cộng nguyên âm đó mang dấu nặng.','tủ = tù + ụ · cả = cà + ạ · rổ = rồ + ộ · tẻ = tè + ẹ · củ = cù + ụ','Mỗi từ luyện hai bước: tách ra hai tiếng, rồi nói liền thành một.'],'cả')].concat(M('tủ'),M('cả'),M('củ'),M('rổ'),M('mở'))},
  {id:'k2',title:'Kiểu 1: luyện thêm',sub:'kể, đổ, bỏ, nghỉ, quả',ex:[].concat(M('kể'),M('đổ'),M('bỏ'),M('nghỉ'),M('quả'))},
  {id:'k3',title:'Kiểu 2: vần ua, ưa, ia',sub:'của = cùa + ợ',ex:[
    INFO('Vần ua, ưa, ia',['Cả tiếng mang dấu huyền, cộng âm “ợ”.','của = cùa + ợ · rửa = rừa + ợ · tỉa = tìa + ợ'],'của')].concat(M('của'),M('rửa'),M('tỉa'),M('cửa'),M('lửa'))},
  {id:'k4',title:'Kiểu 3: vần cuối i, y',sub:'chổi = chồi + ị',ex:[
    INFO('Vần kết thúc bằng i hoặc y',['Cả tiếng mang dấu huyền, cộng âm “ị” ngắn.','chổi = chồi + ị · hỏi = hòi + ị · bảy = bày + ị · tuổi = tuồi + ị'],'chổi')].concat(M('chổi'),M('hỏi'),M('phải'),M('bảy'),M('tuổi'))},
  {id:'k5',title:'Kiểu 3: vần cuối o, u',sub:'đảo = đào + ụ',ex:[
    INFO('Vần kết thúc bằng o hoặc u',['Chữ o, u ở cuối vần đọc là âm u. Cả tiếng mang dấu huyền, cộng âm “ụ” ngắn.','đảo = đào + ụ · bảo = bào + ụ · hiểu = hiều + ụ'],'đảo')].concat(M('đảo'),M('bảo'),M('chảo'),M('hiểu'),M('khẩu'))},
  {id:'k6',title:'Kiểu 4: vần cuối m, n, ng, nh',sub:'bản = bàn + ự',ex:[
    INFO('Vần kết thúc bằng m, n, ng, nh',['Cả tiếng mang dấu huyền, cộng âm “ự” ngắn, hơi ngân qua mũi.','bản = bàn + ự · tỉnh = tình + ự · biển = biền + ự'],'bản')].concat(M('bản'),M('tỉnh'),M('biển'),M('cảm'),M('hỏng'))},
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
  if(ex.split) return 'Tách: '+ex.split.base+' + '+ex.split.tail;
  if(ex.join) return 'Ghép: '+ex.join.word;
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
  if(ex.k==='info'&&ex.demo){ const d=splitHoi(ex.demo); return [{kind:'word',text:d.base},{kind:'word',text:d.tail},{kind:'word',text:d.word}]; }
  if(ex.join) return [{kind:'word',text:ex.join.word},{kind:'word',text:ex.join.base},{kind:'word',text:ex.join.tail}].concat(ex.join.phrase?[{kind:'sent',text:ex.join.phrase}]:[]);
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
return {JOIN:JOIN,splitHoi:splitHoi,H2N:H2N,isHoi:isHoi,isNang:isNang,twin:twin,toneOfWord:toneOfWord,countSyl:countSyl,S:S,ALL:ALL,STAGES:STAGES,ALL_LESSONS:ALL_LESSONS,
  targetsOf:targetsOf,exLabel:exLabel,clipId:clipId,clipsOf:clipsOf,allClips:allClips};
})();
if(typeof module!=='undefined') module.exports=GV;
