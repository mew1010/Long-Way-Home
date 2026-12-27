// node test/sounds.mjs — list.json ile snd/ aynı dosyaları tutar; audio.js'in çaldığı her döngü kayıtlıdır; siren, kuş ve çarpışma kuralları
import assert from 'node:assert';import fs from 'node:fs';
const R=new URL('..',import.meta.url).pathname,L=JSON.parse(fs.readFileSync(R+'snd/list.json')),f=fs.readdirSync(R+'snd').filter(x=>x.endsWith('.mp3')).map(x=>x.slice(0,-4));assert.deepEqual(Object.keys(L).sort(),f.sort());
globalThis.matchMedia=()=>({matches:false});globalThis.fetch=()=>new Promise(()=>{});const{Audio,crashMix}=await import('../js/audio.js');
const a=new Audio(),P=()=>({setTargetAtTime(){}}),lv={};Object.assign(a,{c:{currentTime:0},wetG:{gain:P()},eg:{gain:P()},lp:{frequency:P()},band(){}});a.lv=(k,g,r=1,fr=0)=>{assert(k in L&&L[k]>0&&isFinite(g)&&isFinite(r),k);lv[k]=[g,r,fr]};
const car={hp:1,fuel:9,v:0,rpm:900,thr:0,shift:0,slip:0,off:false},o={inside:false,out:true,D:3,wet:0,rain:0,scrape:0,near:0,truck:0,birds:1,crickets:0,sea:0,town:0};let on=0;
for(let i=0;i<6000;i++){a.c.currentTime=i/10;a.update(car,o);on+=lv.birds[0]>0}assert(on>600&&on<2400,'kuş payı '+on/6000);
const s=(D,rel=0)=>{a.update(car,{...o,siren:{k:'amb',D,rel}});return lv.siren_amb};assert(s(10)[0]>s(150)[0]&&s(500)[0]===0&&s(50,30)[1]>1&&s(50,-30)[1]<1&&lv.siren_fire[0]===0);
car.v=20;a.update(car,o);assert(lv.gravel[0]===0&&lv.cobble[0]===0);a.update(car,{...o,dirt:1});assert(lv.gravel[0]>.3&&lv.roll[0]===0);
// sürtme kabin içinde boğuk, dışarıda açık
a.update(car,{...o,inside:true,out:false,scrape:.8});const scIn=lv.scrape;a.update(car,{...o,inside:false,out:false,scrape:.8});const scOut=lv.scrape;
assert(scIn[2]>0&&scOut[2]>scIn[2]*2,'sürtme kabin süzgeci');
// çarpışma: sürekli eğri, eşikte sıçrama yok, malzemeler ayrışır, aynı ses arka arkaya gelmez, kabin boğuk/tok
assert.strictEqual(crashMix(.4),null);assert.strictEqual(crashMix(12,250),null);
for(const mat of['metal','rail','wall','tree']){
  let prev=null;
  for(let dv=.6;dv<=22;dv=Math.round((dv+.2)*10)/10){
    const m=crashMix(dv,0,mat,false);assert(m&&m.layers.length>0,mat+dv);
    const prim=Math.hypot(...m.layers.filter(l=>l.d===0).map(l=>l.g));
    assert(prim<=.92,'kırpılma payı '+mat+' '+dv+' '+prim);
    if(prev!==null){assert(Math.abs(prim-prev)<.045,`sıçrama ${mat} ${dv}: ${prev}->${prim}`);assert(prim>=prev-.002)}
    prev=prim;
  }
}
const has=(m,k)=>m.layers.some(l=>l.k===k);
assert(has(crashMix(10,0,'rail',false),'rail')&&has(crashMix(10,0,'wall',false),'wall')&&has(crashMix(10,0,'tree',false),'tree'));
assert(has(crashMix(4,0,'sign',false),'sign')&&!has(crashMix(4,0,'sign',false),'heavy')&&!has(crashMix(4,0,'sign',false),'glass'));
assert(has(crashMix(3,0,'cone',false),'cone')&&!has(crashMix(3,0,'cone',false),'heavy')&&!has(crashMix(3,0,'cone',false),'glass'));
assert(has(crashMix(18,0,'metal',false),'glass')&&has(crashMix(18,0,'metal',false),'debris')&&has(crashMix(18,0,'metal',false),'heavy'));
const mIn=crashMix(14,0,'metal',true),mOut=crashMix(14,0,'metal',false),mFar=crashMix(14,80,'metal',false);
assert(mIn.lp>0&&mIn.lp<2500&&mIn.shelf>=3&&mOut.lp===0&&mOut.shelf===0,'kabin içi/dışı farkı');
assert(mFar.vol<mOut.vol*.4&&mFar.lp>0&&mFar.lp<10000,'uzak kaza sönümü');
// arka arkaya aynı ses seçilmez
for(const k of['graze','light','mid','heavy','glass','debris','rail','wall','tree','sign','cone']){
  let p='';for(let i=0;i<50;i++){const cur=a.pick(k);assert(cur in L&&L[cur]===0,cur);assert.notStrictEqual(cur,p,'ardışık tekrar '+k);p=cur}
}
// crash() tüm malzemelerde kayıtlı sesleri, küçük perde/kazanç farkıyla ve soğuma kurallarıyla çalar
const hits=[];a.hit=(k,v,opts)=>{assert(k in L&&L[k]===0&&isFinite(v)&&v>0&&v<=.95&&opts.rate>.6&&opts.rate<1.5,k);hits.push({k,v,...opts})};
a.c.currentTime=10;a.ins=false;
for(const[mat,dv]of[['metal',1.2],['metal',4],['metal',10],['metal',18],['rail',9],['wall',12],['tree',11],['sign',4],['cone',3],['light',3]]){
  a.c.currentTime+=1;const n0=hits.length;a.crash(dv,0,mat);assert(hits.length>n0,'çarpışma sessiz '+mat+dv);
}
const nBefore=hits.length;a.crash(8,0,'metal');a.c.currentTime+=.02;const nMid=hits.length;a.crash(8,0,'metal');assert.strictEqual(hits.length,nMid,'soğuma');
a.c.currentTime+=.05;a.crash(18,0,'metal');assert(hits.length>nMid,'büyük darbe soğumayı aşar');
// ardışık darbelerde perde ve kazanç farkı
const rates=new Set(),vols=new Set();
for(let i=0;i<10;i++){a.c.currentTime+=1;const n0=hits.length;a.crash(10,0,'metal');rates.add(hits[n0].rate.toFixed(4));vols.add(hits[n0].v.toFixed(4))}
assert(rates.size>4&&vols.size>4,'perde/ses farkı');
console.log('tamam, kuş payı',(on/6000).toFixed(2),'çarpışma',hits.length);
