(function(){
"use strict";
const fmt=n=>Number(n).toLocaleString("id-ID",{maximumFractionDigits:2});
const sma=(a,n)=>a.map((v,i)=>i<n-1?null:a.slice(i-n+1,i+1).reduce((s,x)=>s+x,0)/n);
const ema=(a,n)=>{const k=2/(n+1),o=[];a.forEach((v,i)=>o.push(i?v*k+o[i-1]*(1-k):v));return o;};
const rsi=(a,n=14)=>{const out=Array(a.length).fill(null);if(a.length<=n)return out;let g=0,l=0;for(let i=1;i<=n;i++){const d=a[i]-a[i-1];g+=Math.max(0,d);l+=Math.max(0,-d);}g/=n;l/=n;out[n]=l?100-100/(1+g/l):100;for(let i=n+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(n-1)+Math.max(0,d))/n;l=(l*(n-1)+Math.max(0,-d))/n;out[i]=l?100-100/(1+g/l):100;}return out;};
const line=(chart,data,color,width=2)=>{const s=chart.addLineSeries({color,lineWidth:width,priceLineVisible:false,lastValueVisible:false});s.setData(data.filter(x=>x&&Number.isFinite(x.value)));return s;};
function aggregate(bars,tf){if(tf==="1D")return bars.slice();const groups=new Map();bars.forEach(b=>{const d=new Date(b.time*1000),key=tf==="1M"?d.getUTCFullYear()+"-"+d.getUTCMonth():(()=>{const x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));x.setUTCDate(x.getUTCDate()+4-(x.getUTCDay()||7));const y=x.getUTCFullYear(),start=new Date(Date.UTC(y,0,1));return y+"-W"+Math.ceil((((x-start)/86400000)+1)/7)})();if(!groups.has(key))groups.set(key,{time:b.time,open:b.open,high:b.high,low:b.low,close:b.close,volume:Number(b.volume)||0});else{const g=groups.get(key);g.high=Math.max(g.high,b.high);g.low=Math.min(g.low,b.low);g.close=b.close;g.volume+=Number(b.volume)||0;}});return [...groups.values()];}
function mount(opts){const root=typeof opts.container==="string"?document.querySelector(opts.container):opts.container;if(!root)return null;root.innerHTML="";
const style=document.createElement("style");style.textContent=`
.ap-chart{background:#0b1522;border:1px solid #24384d;border-radius:12px;overflow:hidden;color:#e5edf6;font:12px system-ui}
.ap-head{padding:12px 13px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:#101d2c;border-bottom:1px solid #24384d}
.ap-title{font-weight:850;letter-spacing:.4px}.ap-muted{color:#91a5ba;font-size:10px}.ap-row{display:flex;gap:5px;align-items:center;flex-wrap:wrap;padding:9px 10px;border-bottom:1px solid #1e3043}
.ap-chart button{background:#17283a;color:#dce8f4;border:1px solid #30465c;border-radius:6px;padding:6px 8px;font-size:10px;font-weight:700}
.ap-chart button.active{background:#104337;border-color:#168c6d;color:#71e5b7}.ap-chart button:disabled{opacity:.4}
.ap-chart-main{height:390px;width:100%}.ap-chart-volume{height:105px;width:100%;border-top:1px solid #1e3043}
.ap-sub{border-top:1px solid #1e3043}.ap-subhead{padding:7px 10px;color:#a8bbce;font-size:10px;display:flex;justify-content:space-between}
.ap-subchart{height:145px;width:100%}.ap-levels{display:flex;gap:7px;flex-wrap:wrap;padding:8px 10px;color:#9eb2c6;font-size:10px}
.ap-pill{padding:4px 7px;border:1px solid #2b4056;border-radius:6px}.ap-pill b{color:#e7eef7}
.ap-empty{padding:26px 14px;color:#e8b85b;text-align:center;line-height:1.7}
@media(max-width:560px){.ap-chart-main{height:330px}.ap-chart-volume{height:85px}.ap-subchart{height:125px}.ap-row{gap:4px;padding:7px}.ap-chart button{padding:6px 7px}}
`;root.appendChild(style);
const shell=document.createElement("section");shell.className="ap-chart";shell.innerHTML=`
<div class="ap-head"><div><div class="ap-title">AJIRAMA · PRO CHART ENGINE</div><div class="ap-muted" data-status>Chart OHLCV dari data emiten aktif</div></div><div class="ap-muted" data-count>— candle</div></div>
<div class="ap-row"><span class="ap-muted">PERIODE</span><button data-tf="1D" class="active">1D</button><button data-tf="1W">1W</button><button data-tf="1M">1M</button><button data-tf="ALL">ALL</button><span style="flex:1"></span><button data-reset>Reset zoom</button></div>
<div class="ap-row"><span class="ap-muted">OVERLAY</span><button data-ind="sma20" class="active">SMA20</button><button data-ind="sma50">SMA50</button><button data-ind="sma200">SMA200</button><button data-ind="ema20">EMA20</button><button data-ind="bb">Bollinger</button><button data-ind="vwap">VWAP</button></div>
<div data-price class="ap-chart-main"></div><div class="ap-chart-volume" data-volume></div>
<div class="ap-row"><span class="ap-muted">OSCILLATOR</span><button data-panel="rsi" class="active">RSI</button><button data-panel="macd" class="active">MACD</button><button data-panel="stoch">Stochastic</button><button data-panel="aroon">Aroon</button></div>
<div data-oscillators></div><div class="ap-levels" data-levels></div>`;
root.appendChild(shell);
const q=s=>shell.querySelector(s);let bars=[],tf="1D",charts=[],priceChart=null,volumeChart=null,series={},over={sma20:true,sma50:false,sma200:false,ema20:false,bb:false,vwap:false},panels={rsi:true,macd:true,stoch:false,aroon:false},disposed=false;
function chartBase(el,height){const c=LightweightCharts.createChart(el,{width:el.clientWidth,height,layout:{background:{color:"#0b1522"},textColor:"#8fa5bb",fontSize:10},grid:{vertLines:{color:"#182a3b"},horzLines:{color:"#182a3b"}},rightPriceScale:{borderColor:"#2a3d52"},timeScale:{borderColor:"#2a3d52",timeVisible:true,secondsVisible:false},crosshair:{mode:LightweightCharts.CrosshairMode.Normal}});charts.push(c);return c;}
function closeCharts(){charts.forEach(c=>c.remove());charts=[];priceChart=volumeChart=null;series={};}
function sync(){const all=charts.slice();let syncing=false;all.forEach(src=>src.timeScale().subscribeVisibleLogicalRangeChange(range=>{if(!range||syncing)return;syncing=true;all.forEach(dst=>{if(dst!==src)try{dst.timeScale().setVisibleLogicalRange(range)}catch(e){}});syncing=false;}));}
function calc(){const c=bars.map(x=>x.close),m20=sma(c,20),m50=sma(c,50),m200=sma(c,200),e20=ema(c,20),mid=m20,sd=c.map((v,i)=>i<19?null:Math.sqrt(c.slice(i-19,i+1).reduce((s,x)=>s+Math.pow(x-mid[i],2),0)/20)),rv=rsi(c,14),e12=ema(c,12),e26=ema(c,26),mac=e12.map((v,i)=>v-e26[i]),sig=ema(mac,9),hist=mac.map((v,i)=>v-sig[i]),st=[];bars.forEach((b,i)=>{if(i<13){st.push(null);return;}const a=bars.slice(i-13,i+1),lo=Math.min(...a.map(x=>x.low)),hi=Math.max(...a.map(x=>x.high));st.push(hi===lo?50:(b.close-lo)/(hi-lo)*100);});
let pv=0,vol=0,vwap=[];bars.forEach(b=>{const v=Number(b.volume)||0;pv+=((b.high+b.low+b.close)/3)*v;vol+=v;vwap.push(vol?pv/vol:null);});
const arU=[],arD=[];bars.forEach((b,i)=>{if(i<24){arU.push(null);arD.push(null);return;}const a=bars.slice(i-24,i+1);let hi=0,lo=0;for(let j=0;j<a.length;j++){if(a[j].high>=a[hi].high)hi=j;if(a[j].low<=a[lo].low)lo=j;}arU.push((hi/24)*100);arD.push((lo/24)*100);});
return {c,m20,m50,m200,e20,sd,rv,mac,sig,hist,st,vwap,arU,arD};}
function toLine(values){return values.map((v,i)=>v===null||!Number.isFinite(v)?null:{time:bars[i].time,value:v}).filter(Boolean);}
function render(){if(disposed)return;closeCharts();const all=opts.bars||[];if(!Array.isArray(all)||all.length<5){q("[data-price]").innerHTML='<div class="ap-empty">DATA CANDLE BELUM CUKUP<br><small>Minimal 5 candle OHLC valid diperlukan.</small></div>';q("[data-status]").textContent="Tidak ada data candle valid";return;}
bars=aggregate(all,tf);if(tf==="ALL")bars=all.slice();const a=calc(),el=q("[data-price]"),h=el.clientHeight||390;
priceChart=chartBase(el,h);const candle=priceChart.addCandlestickSeries({upColor:"#16c784",downColor:"#ea5967",borderUpColor:"#16c784",borderDownColor:"#ea5967",wickUpColor:"#16c784",wickDownColor:"#ea5967"});candle.setData(bars);
const add=(key,values,color,width=2)=>{if(over[key])line(priceChart,toLine(values),color,width);};
add("sma20",a.m20,"#e8b85b",2);add("sma50",a.m50,"#4d8dff",2);add("sma200",a.m200,"#d18cff",2);add("ema20",a.e20,"#ff8f70",2);
if(over.bb){line(priceChart,toLine(a.m20.map((v,i)=>v==null?null:v+2*a.sd[i])),"#7899b9",1);line(priceChart,toLine(a.m20.map((v,i)=>v==null?null:v-2*a.sd[i])),"#7899b9",1);}
if(over.vwap)line(priceChart,toLine(a.vwap),"#42c7c0",2);
const last=bars[bars.length-1],levels=opts.stock||{};[{key:"support",label:"SUPPORT",color:"#29c995"},{key:"resistance",label:"RESISTANCE",color:"#e8b85b"},{key:"sl",label:"STOP LOSS",color:"#ea5967"},{key:"tp1",label:"TP1",color:"#4d8dff"},{key:"tp2",label:"TP2",color:"#bb8cff"}].forEach(x=>{const v=Number(levels[x.key]);if(Number.isFinite(v)&&v>0)candle.createPriceLine({price:v,color:x.color,lineWidth:1,lineStyle:LightweightCharts.LineStyle.Dashed,axisLabelVisible:true,title:x.label});});
priceChart.timeScale().fitContent();
const ve=q("[data-volume]");volumeChart=chartBase(ve,ve.clientHeight||105);const vol=volumeChart.addHistogramSeries({priceFormat:{type:"volume"},priceScaleId:"right"});vol.setData(bars.map(b=>({time:b.time,value:Number(b.volume)||0,color:b.close>=b.open?"#176c59":"#783b4c"})));volumeChart.priceScale("right").applyOptions({scaleMargins:{top:.08,bottom:.02}});volumeChart.timeScale().fitContent();
const holder=q("[data-oscillators]");holder.innerHTML="";Object.entries(panels).forEach(([name,on])=>{if(!on)return;const block=document.createElement("div");block.className="ap-sub";const title=document.createElement("div");title.className="ap-subhead";title.innerHTML="<span>"+({rsi:"RSI (14)",macd:"MACD (12,26,9)",stoch:"STOCHASTIC (14,3)",aroon:"AROON (25)"}[name])+"</span><b>"+({rsi:fmt(a.rv.at(-1)||0),macd:fmt(a.hist.at(-1)||0),stoch:fmt(a.st.at(-1)||0),aroon:"UP "+fmt(a.arU.at(-1)||0)+" / DOWN "+fmt(a.arD.at(-1)||0)}[name])+"</b>";const chartEl=document.createElement("div");chartEl.className="ap-subchart";block.append(title,chartEl);holder.append(block);const ch=chartBase(chartEl,chartEl.clientHeight||145);if(name==="rsi"){line(ch,toLine(a.rv),"#4bd0a6",2);line(ch,bars.map(b=>({time:b.time,value:70})),"#9a6570",1);line(ch,bars.map(b=>({time:b.time,value:30})),"#9a6570",1);}if(name==="macd"){const hist=ch.addHistogramSeries({priceLineVisible:false});hist.setData(bars.map((b,i)=>({time:b.time,value:a.hist[i],color:a.hist[i]>=0?"#18866b":"#a04453"})));line(ch,toLine(a.mac),"#4d8dff",2);line(ch,toLine(a.sig),"#ea5967",2);}if(name==="stoch"){line(ch,toLine(a.st),"#e8b85b",2);line(ch,bars.map(b=>({time:b.time,value:80})),"#9a6570",1);line(ch,bars.map(b=>({time:b.time,value:20})),"#9a6570",1);}if(name==="aroon"){line(ch,toLine(a.arU),"#16c784",2);line(ch,toLine(a.arD),"#ea5967",2);}ch.timeScale().fitContent();});
sync();q("[data-count]").textContent=bars.length+" candle · "+tf;q("[data-status]").textContent=(opts.stock?.ticker||"Emiten")+" · "+(tf==="1D"?"Harian":tf==="1W"?"Mingguan":tf==="1M"?"Bulanan":"Seluruh histori")+" · sumber data mengikuti Ajirama";
q("[data-levels]").innerHTML=[["Harga terakhir",last.close],["SMA20",a.m20.at(-1)],["SMA50",a.m50.at(-1)],["RSI14",a.rv.at(-1)],["MACD hist",a.hist.at(-1)]].map(([k,v])=>'<span class="ap-pill">'+k+' <b>'+(v==null?"—":fmt(v))+'</b></span>').join("");
}
shell.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.tf){tf=b.dataset.tf;shell.querySelectorAll("[data-tf]").forEach(x=>x.classList.toggle("active",x===b));render();}if(b.dataset.ind){const k=b.dataset.ind;over[k]=!over[k];b.classList.toggle("active",over[k]);render();}if(b.dataset.panel){const k=b.dataset.panel;panels[k]=!panels[k];b.classList.toggle("active",panels[k]);render();}if(b.hasAttribute("data-reset"))charts.forEach(c=>c.timeScale().fitContent());});
let ro;if(window.ResizeObserver){ro=new ResizeObserver(()=>{charts.forEach(c=>c.applyOptions({width:root.clientWidth}));});ro.observe(root);}
render();
return {update(next){opts={...opts,...next};render();},destroy(){disposed=true;ro?.disconnect();closeCharts();root.innerHTML="";}};
}
window.AjiramaTechnicalPro={mount};
})();