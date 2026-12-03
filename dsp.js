/* Pure signal analysis: pitch (YIN), loudness, syllable clusters, tone shape, speech statistics. */
var DSP = (function(){
  function median(a){ if(!a.length) return 0; var b=Array.prototype.slice.call(a).sort(function(x,y){return x-y}); var m=b.length>>1; return b.length%2?b[m]:(b[m-1]+b[m])/2; }
  function quant(a,p){ if(!a.length) return 0; var b=Array.prototype.slice.call(a).sort(function(x,y){return x-y}); var i=(b.length-1)*p, lo=Math.floor(i), hi=Math.ceil(i); return b[lo]+(b[hi]-b[lo])*(i-lo); }
  function mean(a){ if(!a.length) return 0; var s=0; for(var i=0;i<a.length;i++) s+=a[i]; return s/a.length; }
  function sd(a){ if(a.length<2) return 0; var m=mean(a), s=0; for(var i=0;i<a.length;i++) s+=(a[i]-m)*(a[i]-m); return Math.sqrt(s/a.length); }
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  // trapezoid score 0..100: 0 below a, 100 between b and c, 0 above d
  function band(v,a,b,c,d){ if(v<=a||v>=d) return 0; if(v<b) return 100*(v-a)/(b-a); if(v<=c) return 100; return 100*(d-v)/(d-c); }

  function prep(buf, maxSec){
    var n=buf.length, ch=buf.numberOfChannels, sr=buf.sampleRate;
    if(maxSec) n=Math.min(n, Math.floor(maxSec*sr));
    var f=Math.max(1, Math.round(sr/11025)), m=Math.floor(n/f), y=new Float32Array(m), c, i, k;
    for(c=0;c<ch;c++){ var d=buf.getChannelData(c); for(i=0;i<m;i++){ var s=0, o=i*f; for(k=0;k<f;k++) s+=d[o+k]; y[i]+=s/(f*ch); } }
    return {x:y, sr:sr/f};
  }

  function frames(x, sr, hopMs){
    var hop=Math.round(sr*hopMs/1000), W=Math.round(sr*0.025), maxLag=Math.floor(sr/65), minLag=Math.floor(sr/500);
    var need=W+maxLag+1, N=Math.max(0, Math.floor((x.length-need)/hop)+1);
    var f0=new Float32Array(N), db=new Float32Array(N), d=new Float32Array(maxLag+2), i, t, o, tau;
    for(i=0;i<N;i++){
      o=i*hop; var e=0; for(t=0;t<W;t++) e+=x[o+t]*x[o+t];
      db[i]=10*Math.log10(e/W+1e-12);
    }
    var mx=-1e9; for(i=0;i<N;i++) if(db[i]>mx) mx=db[i];
    var peak=Math.max(quant(db,0.95), mx-6), floor=quant(db,0.1);  // short words in a long recording
    var thr=Math.max(peak-28, Math.min(floor+6, peak-12));
    for(i=0;i<N;i++){
      if(db[i]<thr) continue;
      o=i*hop; var run=0; d[0]=1;
      for(tau=1;tau<=maxLag;tau++){ var s=0; for(t=0;t<W;t++){ var df=x[o+t]-x[o+t+tau]; s+=df*df; } run+=s; d[tau]=run>0? s*tau/run : 1; }
      var best=-1;
      for(tau=minLag;tau<=maxLag;tau++){ if(d[tau]<0.15){ while(tau+1<=maxLag && d[tau+1]<d[tau]) tau++; best=tau; break; } }
      if(best<0){ var mv=1, mi=-1; for(tau=minLag;tau<=maxLag;tau++) if(d[tau]<mv){ mv=d[tau]; mi=tau; } if(mi>0 && mv<0.3) best=mi; }
      if(best>0){ var bt=best; if(best>1 && best<maxLag){ var a=d[best-1], b=d[best], c2=d[best+1], den=a-2*b+c2; if(den!==0) bt=best+0.5*(a-c2)/den; } f0[i]=sr/bt; }
    }
    // octave repair against the global median, then 5-point median smoothing over voiced frames
    var v=[]; for(i=0;i<N;i++) if(f0[i]>0) v.push(f0[i]);
    var med=median(v);
    if(med>0) for(i=0;i<N;i++){ if(f0[i]>1.85*med) f0[i]/=2; else if(f0[i]>0 && f0[i]<0.54*med) f0[i]*=2; }
    var sm=new Float32Array(N);
    for(i=0;i<N;i++){ if(!(f0[i]>0)) continue; var w=[]; for(t=Math.max(0,i-2);t<=Math.min(N-1,i+2);t++) if(f0[t]>0) w.push(f0[t]); sm[i]=median(w); }
    return {f0:sm, db:db, hop:hopMs, thr:thr, peak:peak, n:N};
  }

  // runs of frames louder than the threshold; gaps shorter than minGapMs are bridged
  function clusters(fr, minGapMs, minDurMs){
    var out=[], s=-1, i, hop=fr.hop;
    for(i=0;i<=fr.n;i++){ var on=i<fr.n && fr.db[i]>=fr.thr; if(on && s<0) s=i; if(!on && s>=0){ out.push([s,i-1]); s=-1; } }
    var mg=[]; for(i=0;i<out.length;i++){ if(mg.length && (out[i][0]-mg[mg.length-1][1]-1)*hop<minGapMs) mg[mg.length-1][1]=out[i][1]; else mg.push([out[i][0],out[i][1]]); }
    return mg.filter(function(c){ return (c[1]-c[0]+1)*hop>=minDurMs; });
  }

  // shape of one syllable: how far it falls, how far it climbs back, how long it lasts
  function tone(fr, a, b){
    var hop=fr.hop, pts=[], i, dur=(b-a+1)*hop;
    for(i=a;i<=b;i++) if(fr.f0[i]>0) pts.push([(i-a)*hop, fr.f0[i]]);
    if(pts.length<5) return {ok:false, dur:dur, st:[]};
    var nh=Math.max(2, Math.round(pts.length*0.2));
    var head=median(pts.slice(0,nh).map(function(p){return p[1]}));
    var st=pts.map(function(p){ return [p[0], 12*Math.log2(p[1]/head)]; });
    var mi=0; for(i=1;i<st.length;i++) if(st[i][1]<st[mi][1]) mi=i;
    var end=median(st.slice(-3).map(function(p){return p[1]}));
    var rise=Math.max(0, end-st[mi][1]);
    if(st[st.length-1][0]-st[mi][0]<40) rise=Math.min(rise,0.5);
    var hoi=0.65*clamp(rise/3.5,0,1)+0.35*clamp((dur-170)/180,0,1);
    var label = (rise>=1.3 && hoi>=0.6) ? 'hoi' : ((dur<280 && rise<1.3) ? 'nang' : 'mid');
    return {ok:true, dur:dur, st:st, rise:rise, drop:-st[mi][1], hoi:hoi, label:label, hz:head};
  }

  function speech(fr, syl){
    var hop=fr.hop, cl=clusters(fr,300,100), i, k; if(!cl.length) return null;
    var a=cl[0][0], b=cl[cl.length-1][1], total=(b-a+1)*hop/1000, speak=0, pauses=[];
    for(i=0;i<cl.length;i++){ speak+=(cl[i][1]-cl[i][0]+1)*hop/1000; if(i) pauses.push((cl[i][0]-cl[i-1][1]-1)*hop/1000); }
    var f=[]; for(i=a;i<=b;i++) if(fr.f0[i]>0) f.push(fr.f0[i]);
    var med=median(f), st=f.map(function(v){ return 12*Math.log2(v/med); });
    var sp=[]; for(i=0;i<cl.length;i++) for(k=cl[i][0];k<=cl[i][1];k++) sp.push(fr.db[k]);
    var w=Math.max(1,Math.round(400/hop)), smo=[], acc=0;
    for(i=0;i<sp.length;i++){ acc+=sp[i]; if(i>=w) acc-=sp[i-w]; if(i>=w-1) smo.push(acc/w); }
    var tails=[];
    for(i=0;i<cl.length;i++){ var n=cl[i][1]-cl[i][0]+1; if(n*hop<1200) continue; var seg=Array.prototype.slice.call(fr.db, cl[i][0], cl[i][1]+1);
      tails.push(mean(seg.slice(Math.floor(n*0.8)))-mean(seg.slice(Math.floor(n*0.15),Math.floor(n*0.7)))); }
    return {total:total, speak:speak, pauses:pauses, cl:cl, a:a, b:b,
      pace: syl? syl/(total/60) : null, medHz:med,
      range: st.length>8? quant(st,0.9)-quant(st,0.1) : 0,
      dyn: smo.length>4? quant(smo,0.9)-quant(smo,0.1) : 0,
      tail: tails.length? mean(tails) : null};
  }

  function sustain(fr){
    var cl=clusters(fr,200,300), i; if(!cl.length) return null;
    var c=cl[0]; for(i=1;i<cl.length;i++) if(cl[i][1]-cl[i][0]>c[1]-c[0]) c=cl[i];
    var n=c[1]-c[0]+1, lo=c[0]+Math.floor(n*0.1), hi=c[1]-Math.floor(n*0.1), f=[], d=[];
    for(i=lo;i<=hi;i++){ d.push(fr.db[i]); if(fr.f0[i]>0) f.push(fr.f0[i]); }
    var med=median(f);
    return {dur:n*fr.hop/1000, c:c, hz:med, pitchSd: sd(f.map(function(v){return 12*Math.log2(v/med)})), loudSd: sd(d)};
  }
  // last winMs of a cluster, for the final syllable of a phrase
  function tail(fr,a,b,winMs){ return tone(fr, Math.max(a, b-Math.round(winMs/fr.hop)+1), b); }
  // syllable nuclei: prominent peaks of the smoothed loudness curve
  function peaks(fr){
    var cl=clusters(fr,300,100), n=0, w=Math.max(1,Math.round(50/fr.hop)), gap=Math.round(110/fr.hop), i, k;
    cl.forEach(function(c){
      var e=[], last=-999, valley=1e9;
      for(i=c[0];i<=c[1];i++){ var s=0,m=0; for(k=Math.max(c[0],i-w);k<=Math.min(c[1],i+w);k++){ s+=fr.db[k]; m++; } e.push(s/m); }
      for(i=0;i<e.length;i++){
        var isMax=(i===0||e[i]>=e[i-1])&&(i===e.length-1||e[i]>e[i+1]);
        if(e[i]<valley) valley=e[i];
        if(isMax && e[i]-valley>=2.5 && i-last>=gap){ n++; last=i; valley=e[i]; }
      }
    });
    return n;
  }
  // loudness growth across the longest sustained sound
  function cresc(fr){
    var s=sustain(fr); if(!s) return null;
    var c=s.c, n=c[1]-c[0]+1, lo=c[0]+Math.floor(n*0.08), hi=c[1]-Math.floor(n*0.08), sx=0,sy=0,sxx=0,sxy=0,m=0,i;
    for(i=lo;i<=hi;i++){ var x=i-lo, y=fr.db[i]; sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; m++; }
    var den=m*sxx-sx*sx, slope=den? (m*sxy-sx*sy)/den : 0;
    return {dur:s.dur, gain:slope*(m-1), c:c};
  }
  // A hỏi syllable said the tách–ghép way has two parts: a low part, then a short stopped part.
  // Look for a loudness dip or a voicing break after the first voiced stretch.
  function brk(fr,a,b){
    var n=b-a+1, i, k; if(n<8) return {has:false,depth:0,gap:0};
    var e=[]; for(i=a;i<=b;i++){ var s=0,m=0; for(k=Math.max(a,i-1);k<=Math.min(b,i+1);k++){ s+=fr.db[k]; m++; } e.push(s/m); }
    var fv=0; while(fv<n && !(fr.f0[a+fv]>0)) fv++;
    var lo=Math.max(Math.floor(n*0.3), fv+4), hi=Math.floor(n*0.88); if(lo>=hi) return {has:false,depth:0,gap:0};
    var vi=lo; for(i=lo;i<=hi;i++) if(e[i]<e[vi]) vi=i;
    var pre=-1e9, post=-1e9; for(i=0;i<vi;i++) pre=Math.max(pre,e[i]); for(i=vi+1;i<n;i++) post=Math.max(post,e[i]);
    var depth=Math.min(pre,post)-e[vi], gap=0, run=0;
    for(i=a+lo;i<=a+hi;i++){ if(!(fr.f0[i]>0)){ run++; if(run>gap) gap=run; } else run=0; }
    var after=0; for(i=a+vi;i<=b;i++) if(fr.f0[i]>0||fr.db[i]>fr.thr) after++;
    return {has:(depth>=3||gap*fr.hop>=30)&&after*fr.hop>=40, depth:depth, gap:gap*fr.hop};
  }
  return {brk:brk,prep:prep, frames:frames, clusters:clusters, tone:tone, tail:tail, peaks:peaks, cresc:cresc, speech:speech, sustain:sustain, band:band, median:median, clamp:clamp};
})();
if(typeof module!=='undefined') module.exports=DSP;
