// node test/sounds.mjs — list.json ile snd/ aynı dosyaları tutar; audio.js'in çaldığı her döngü kayıtlıdır; siren ve kuş kuralları
import assert from 'node:assert';import fs from 'node:fs';
const R=new URL('..',import.meta.url).pathname,L=JSON.parse(fs.readFileSync(R+'snd/list.json')),f=fs.readdirSync(R+'snd').filter(x=>x.endsWith('.mp3')).map(x=>x.slice(0,-4));assert.deepEqual(Object.keys(L).sort(),f.sort());
globalThis.matchMedia=()=>({matches:false});globalThis.fetch=()=>new Promise(()=>{});const{Audio}=await import('../js/audio.js');
const a=new Audio(),P=()=>({setTargetAtTime(){}}),lv={};Object.assign(a,{c:{currentTime:0},wetG:{gain:P()},eg:{gain:P()},lp:{frequency:P()},band(){}});a.lv=(k,g,r=1)=>{assert(k in L&&L[k]>0&&isFinite(g)&&isFinite(r),k);lv[k]=[g,r]};
const car={hp:1,fuel:9,v:0,rpm:900,thr:0,shift:0,slip:0,off:false},o={inside:false,out:true,D:3,wet:0,rain:0,scrape:0,near:0,truck:0,birds:1,crickets:0,sea:0,town:0};let on=0;
for(let i=0;i<6000;i++){a.c.currentTime=i/10;a.update(car,o);on+=lv.birds[0]>0}assert(on>600&&on<2400,'kuş payı '+on/6000);
const s=(D,rel=0)=>{a.update(car,{...o,siren:{k:'amb',D,rel}});return lv.siren_amb};assert(s(10)[0]>s(150)[0]&&s(500)[0]===0&&s(50,30)[1]>1&&s(50,-30)[1]<1&&lv.siren_fire[0]===0);
car.v=20;a.update(car,o);assert(lv.gravel[0]===0&&lv.cobble[0]===0);a.update(car,{...o,dirt:1});assert(lv.gravel[0]>.3&&lv.roll[0]===0);console.log('tamam, kuş payı',(on/6000).toFixed(2));
