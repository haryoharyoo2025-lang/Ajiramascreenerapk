const assert=require("node:assert/strict");
const engine=require("../ajirama-intelligence.js");
function candles(n=90){
 const out=[];let p=1000;
 for(let i=0;i<n;i++){const drift=i<45?0.8:(i<70?-0.25:0.65);const o=p;p+=drift+(i%4-1.5)*0.18;const c=p;out.push({time:1700000000+i*86400,open:o,high:Math.max(o,c)+2,low:Math.min(o,c)-2,close:c,volume:100000+(i%7)*5000});}
 return out;
}
const data=candles();
const result=engine.analyze(data);
assert.equal(result.ok,true);
assert.equal(result.barCount,90);
assert.equal(result.volumeAvailable,true);
assert.ok(result.atr14>0);
assert.ok(result.score>=0&&result.score<=100);
assert.ok(Array.isArray(result.patterns));
const bad=engine.analyze([{time:1,open:10,high:8,low:9,close:10,volume:1},{time:2,open:10,high:11,low:9,close:10,volume:1}]);
assert.equal(bad.ok,false);
const noVol=engine.analyze(data.map(({volume,...b})=>b));
assert.equal(noVol.volumeAvailable,false);
assert.equal(noVol.volumeRatio,null);
const duplicate=engine.validateBars([...data,data.at(-1)]);
assert.equal(duplicate.bars.length,data.length);
const unordered=engine.validateBars([...data].reverse());
assert.ok(unordered.bars[0].time<unordered.bars.at(-1).time);
console.log("AJIRAMA intelligence tests: PASS");
