/* AJIRAMA SCREENER PRO — deterministic OHLCV intelligence engine.
 * Signals are rule-based observations, not predictions or broker-flow data.
 */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports) module.exports=api;
  if(root) root.AjiramaIntelligence=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const finite=v=>Number.isFinite(Number(v));
  const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:NaN;
  const round=(v,d=2)=>Number.isFinite(v)?Number(v.toFixed(d)):null;
  function validateBars(input){
    const errors=[], map=new Map();
    if(!Array.isArray(input)) return {bars:[],errors:["Input candle bukan array."],volumeAvailable:false};
    input.forEach((b,i)=>{
      if(!b||typeof b!=="object"){errors.push("Baris "+(i+1)+" bukan objek.");return;}
      let time=Number(b.time); if(time>1e12)time=Math.floor(time/1000);
      const o=Number(b.open),h=Number(b.high),l=Number(b.low),c=Number(b.close);
      const rawVol=b.volume, v=rawVol===null||rawVol===undefined||rawVol===""?null:Number(rawVol);
      if(!Number.isFinite(time)||time<=0||![o,h,l,c].every(Number.isFinite)||![o,h,l,c].every(x=>x>0)||
        h<Math.max(o,c,l)||l>Math.min(o,c,h)|| (v!==null&&(!Number.isFinite(v)||v<0))){
        errors.push("Candle tidak valid pada indeks "+i+".");return;
      }
      map.set(time,{time,open:o,high:h,low:l,close:c,volume:v});
    });
    const bars=[...map.values()].sort((a,b)=>a.time-b.time);
    if(bars.length<2)errors.push("Minimal dua candle OHLC valid diperlukan.");
    return {bars,errors,volumeAvailable:bars.length>0&&bars.every(b=>Number.isFinite(b.volume))};
  }
  function sma(a,n){return a.map((_,i)=>i+1<n?null:mean(a.slice(i+1-n,i+1)));}
  function ema(a,n){if(!a.length)return [];const k=2/(n+1),out=[a[0]];for(let i=1;i<a.length;i++)out.push(a[i]*k+out[i-1]*(1-k));return out;}
  function rsi(a,n=14){const out=Array(a.length).fill(null);if(a.length<=n)return out;let g=0,l=0;for(let i=1;i<=n;i++){const d=a[i]-a[i-1];g+=Math.max(0,d);l+=Math.max(0,-d);}g/=n;l/=n;out[n]=l===0?(g===0?50:100):100-100/(1+g/l);for(let i=n+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(n-1)+Math.max(0,d))/n;l=(l*(n-1)+Math.max(0,-d))/n;out[i]=l===0?(g===0?50:100):100-100/(1+g/l);}return out;}
  function atr(bars,n=14){const tr=bars.map((b,i)=>{if(!i)return b.high-b.low;const p=bars[i-1].close;return Math.max(b.high-b.low,Math.abs(b.high-p),Math.abs(b.low-p));});return sma(tr,n);}
  function pivots(bars,left=2,right=2){
    const highs=[],lows=[];
    for(let i=left;i<bars.length-right;i++){
      let hi=true,lo=true;
      for(let j=i-left;j<=i+right;j++){if(j===i)continue;if(bars[j].high>=bars[i].high)hi=false;if(bars[j].low<=bars[i].low)lo=false;}
      if(hi)highs.push({index:i,time:bars[i].time,price:bars[i].high});
      if(lo)lows.push({index:i,time:bars[i].time,price:bars[i].low});
    }
    return {highs,lows};
  }
  function structure(bars,ps){
    const close=bars[bars.length-1].close, prior=bars[bars.length-2]?.close;
    const h=ps.highs.filter(p=>p.index<bars.length-1),l=ps.lows.filter(p=>p.index<bars.length-1);
    const lastH=h.at(-1),prevH=h.at(-2),lastL=l.at(-1),prevL=l.at(-2);
    const trend=lastH&&prevH&&lastL&&prevL?(lastH.price>prevH.price&&lastL.price>prevL.price?"bullish":lastH.price<prevH.price&&lastL.price<prevL.price?"bearish":"range"):"unknown";
    const bosUp=!!lastH&&close>lastH.price&&prior<=lastH.price;
    const bosDown=!!lastL&&close<lastL.price&&prior>=lastL.price;
    const chochUp=bosUp&&trend==="bearish",chochDown=bosDown&&trend==="bullish";
    return {trend,bosUp,bosDown,chochUp,chochDown,lastSwingHigh:lastH?.price??null,lastSwingLow:lastL?.price??null};
  }
  function equalLevels(points,atrValue,kind){
    if(points.length<2)return null;
    const a=points.at(-1),b=points.at(-2),tol=Math.max((Number.isFinite(atrValue)?atrValue:0)*0.2,Math.abs(a.price)*0.002);
    return Math.abs(a.price-b.price)<=tol?{kind,level:round((a.price+b.price)/2),tolerance:round(tol),points:[a.price,b.price]}:null;
  }
  function detectPatterns(ps,atrValue){
    const out=[],hs=ps.highs.slice(-3),ls=ps.lows.slice(-3);
    const slope=a=>a.length<2?0:(a.at(-1).price-a[0].price)/(a.at(-1).index-a[0].index||1);
    if(hs.length>=3&&ls.length>=3){
      const sh=slope(hs),sl=slope(ls),scale=Math.max(atrValue||0,1);
      if(Math.abs(sh)<scale/30&&sl>scale/100)out.push({name:"Ascending triangle",bias:"bullish",confidence:"candidate"});
      else if(sh< -scale/100&&Math.abs(sl)<scale/30)out.push({name:"Descending triangle",bias:"bearish",confidence:"candidate"});
      else if(sh<0&&sl>0)out.push({name:"Symmetrical triangle",bias:"neutral",confidence:"candidate"});
    }
    if(hs.length>=2&&ls.length>=2){
      const width1=hs.at(-2).price-ls.at(-2).price,width2=hs.at(-1).price-ls.at(-1).price;
      if(width1>0&&width2>0&&width2<width1*0.72)out.push({name:"Range contraction",bias:"neutral",confidence:"candidate"});
    }
    return out;
  }
  function analyze(input){
    const checked=validateBars(input),bars=checked.bars;
    if(bars.length<2)return {ok:false,errors:checked.errors,barCount:bars.length};
    const c=bars.map(b=>b.close),last=bars.at(-1),prev=bars.at(-2),s20=sma(c,20),s50=sma(c,50),r=rsi(c,14),a=atr(bars,14),ps=pivots(bars),st=structure(bars,ps),atrNow=a.at(-1);
    const vols=bars.map(b=>b.volume),volReady=checked.volumeAvailable&&vols.length>=21;
    const avgVol=volReady?mean(vols.slice(-21,-1)):null,volRatio=volReady&&avgVol>0?last.volume/avgVol:null;
    const patterns=detectPatterns(ps,atrNow);
    const eqh=equalLevels(ps.highs,atrNow,"EQH"),eql=equalLevels(ps.lows,atrNow,"EQL");
    const nearestSupport=ps.lows.filter(p=>p.price<last.close).at(-1)?.price??null;
    const nearestResistance=ps.highs.filter(p=>p.price>last.close).at(-1)?.price??null;
    const breakoutUp=!!nearestResistance&&last.close>nearestResistance&&prev.close<=nearestResistance;
    const breakoutDown=!!nearestSupport&&last.close<nearestSupport&&prev.close>=nearestSupport;
    const scoreParts=[
      {name:"Trend close > SMA20",points:s20.at(-1)!==null&&last.close>s20.at(-1)?20:0},
      {name:"SMA20 > SMA50",points:s20.at(-1)!==null&&s50.at(-1)!==null&&s20.at(-1)>s50.at(-1)?20:0},
      {name:"RSI momentum 50–70",points:r.at(-1)>=50&&r.at(-1)<=70?15:0},
      {name:"BOS bullish",points:st.bosUp?20:0},
      {name:"Volume confirmation",points:volRatio!==null&&volRatio>=1.5?15:0},
      {name:"CHoCH bullish",points:st.chochUp?10:0}
    ];
    const score=scoreParts.reduce((s,x)=>s+x.points,0);
    const reasons=scoreParts.filter(x=>x.points>0).map(x=>x.name);
    const risks=[];
    if(!checked.volumeAvailable)risks.push("Volume tidak lengkap; konfirmasi volume dinonaktifkan.");
    if(bars.length<50)risks.push("Riwayat kurang dari 50 candle; struktur/MA jangka menengah masih terbatas.");
    if(!Number.isFinite(atrNow))risks.push("ATR belum tersedia; level risiko berbasis ATR belum dihitung.");
    const stop=Number.isFinite(atrNow)?round(last.close-1.5*atrNow):null;
    const target1=Number.isFinite(atrNow)?round(last.close+2*atrNow):null;
    const target2=Number.isFinite(atrNow)?round(last.close+3*atrNow):null;
    return {ok:true,barCount:bars.length,volumeAvailable:checked.volumeAvailable,errors:checked.errors,
      latestTime:last.time,close:round(last.close),sma20:round(s20.at(-1)),sma50:round(s50.at(-1)),rsi14:round(r.at(-1)),atr14:round(atrNow),atrPct:round(atrNow/last.close*100),
      volumeRatio:round(volRatio),volumeConfirmed:volRatio!==null&&volRatio>=1.5,structure:st,eqh,eql,patterns,
      breakoutUp,breakoutDown,support:round(nearestSupport),resistance:round(nearestResistance),
      riskLevels:{stopLoss:stop,target1,target2},score,scoreMax:100,reasons,risks,
      signal:st.bosUp||st.chochUp?"Bullish structure break":st.bosDown||st.chochDown?"Bearish structure break":score>=60?"Bullish setup candidate":"Wait / no confirmed setup"};
  }
  function render(container,result){
    if(!container)return;
    if(!result?.ok){container.innerHTML='<div class="aji-intel-empty">Belum cukup data OHLC valid untuk analisis struktur.</div>';return;}
    const s=result.structure,items=[
      ["MARKET STRUCTURE",s.trend.toUpperCase()],
      ["BOS / CHoCH",[s.bosUp?"BOS ↑":s.bosDown?"BOS ↓":"—",s.chochUp?"CHoCH ↑":s.chochDown?"CHoCH ↓":""].filter(Boolean).join(" · ")],
      ["LIQUIDITY",[(result.eqh?"EQH":"") ,(result.eql?"EQL":"")].filter(Boolean).join(" · ")||"Belum terdeteksi"],
      ["VOLUME",result.volumeRatio===null?"Tidak tersedia":result.volumeRatio+"× rata-rata 20 candle"],
      ["SCORE",result.score+"/"+result.scoreMax],
      ["LEVEL",["S "+(result.support??"—"),"R "+(result.resistance??"—")].join(" · ")]
    ];
    const esc=v=>String(v).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    container.innerHTML='<div class="aji-intel"><div class="aji-intel-head"><div><b>AJIRAMA MARKET STRUCTURE</b><small>'+esc(result.signal)+' · '+result.barCount+' candle</small></div><strong>'+result.score+'/100</strong></div><div class="aji-intel-grid">'+items.map(x=>'<div><small>'+esc(x[0])+'</small><b>'+esc(x[1])+'</b></div>').join("")+'</div><div class="aji-intel-foot">'+(result.patterns.length?"Pola kandidat: "+result.patterns.map(p=>esc(p.name)).join(", "):"Pola chart belum terkonfirmasi")+' · Stop '+(result.riskLevels.stopLoss??"—")+' · TP1 '+(result.riskLevels.target1??"—")+' · TP2 '+(result.riskLevels.target2??"—")+'</div>'+(result.risks.length?'<div class="aji-intel-warn">'+result.risks.map(esc).join(" ")+'</div>':"")+'</div>';
  }
  return {version:"1.0.0",validateBars, sma,ema,rsi,atr,pivots,analyze,render};
});
