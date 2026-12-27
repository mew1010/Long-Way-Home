// node test/care.mjs — bakım sisteminin sınırları
import assert from 'node:assert';import {Care,repairCost,repairLabel,doRepair,tyreStep} from '../js/care.js';import {Car} from '../js/car.js';import {Wallet} from '../js/wallet.js';import {rng} from '../js/util.js';
const ROAD={g:0,h:0,urban:0,tun:false},mk=seed=>{const car=new Car(),g={car,rng:rng(seed)};return new Care(g)};
const drive=(c,km,o)=>{Object.assign(c.g.car,{road:ROAD,v:22,thr:.35,rpm:2500},o);const n=km*1000/c.g.car.v*30,seen=new Set();for(let i=0;i<n;i++){c.step(1/30);for(const w of c.warnings)seen.add(w.id)}return seen},P=c=>c.tyres.reduce((s,t)=>s+t.p,0)/4;
// sakin 60 km: uyarı nadirdir, motor sağlam, hararet normal
let sum=0;const N=20;for(let s=1;s<=N;s++){const c=mk(s),w=drive(c,60);sum+=w.size;assert(w.size<=2,[...w].join());assert(c.engine>.95&&c.temp<100,'sakin '+c.engine+' '+c.temp)}assert(sum/N<=.35,'uyarı ortalaması '+sum/N);
// kötü arazi 5 km, sakin 5 km'den belirgin yıpratır
{const a=mk(3),b=mk(3),p=P(a);drive(a,5);drive(b,5,{off:true,v:14});assert(p-P(a)<.05);assert(p-P(b)>.2,'arazi '+(p-P(b)));assert(b.warnings.some(w=>w.id.startsWith('tyre')))}
// şişirme ve değiştirme, inik sol lastik sola çeker
{const c=mk(1);c.tyres[0].p=.1;c.effects(0);assert(c.fx.pull>.05&&c.fx.mu<.95&&c.fx.drag>.9);assert(c.warnings.some(w=>w.text==='Sol ön lastik patlak'));let t=0;while(!c.inflate(0,.1)&&t<20)t+=.1;assert(t>2&&t<6);c.tyres[0].leak=.001;c.newTyre(0);assert.deepEqual(c.tyres[0],{p:1,w:1,leak:0})}
// yağ: azsa motor yıpranır, doldurunca uyarı söner
{const c=mk(1);c.oil=0;drive(c,10);assert(c.engine<.85);assert(c.warnings.some(w=>w.id==='oil'&&w.level===2));let t=0;while(!c.fill('oil',.1)&&t<20)t+=.1;assert(t<6&&c.oil===1&&!c.warnings.some(w=>w.id==='oil'))}
// susuz tam gaz: hararet, buhar, güç kaybı; motor aşınmayla tamamen ölmez
{const c=mk(1);c.coolant=.05;drive(c,8,{thr:1,rpm:4500});assert(c.temp>118&&c.steam>.4&&c.fx.pow<1&&c.warnings[0].level===2);drive(c,80);assert(c.engine>=.12)}
// uzun süre 190 ile gidince hararet uyarısı çıkar, yavaşlayınca söner; 120'de çıkmaz; her uyarının ne yapılacağı yazılıdır
{const c=mk(2);assert(!drive(c,20,{v:33,thr:.6,rpm:3500}).has('temp'));assert(drive(c,12,{v:53,thr:1,rpm:5500}).has('temp'));drive(c,5,{v:22,thr:.35,rpm:2500});assert(!c.hot);for(const id of['temp','oil','coolant','engine','tyre0','tread2','fuel','battery','washer','dirt','bulb']){const[a,y]=c.tip(id);assert(a.length>8&&['','st','mec'].includes(y),id)}}
// çarpma, silecek, kartlar
{const c=mk(2);c.hit(12,.8,2);assert(c.leak>0);c.dirt=.8;assert(c.wipe()&&c.dirt<.3);c.washer=0;assert(!c.wipe());for(const k of['engine','oil','coolant','washer','battery','fuel','bulb','tyre0','tyre3']){const d=c.cardFor(k);assert(d.title&&d.hint);for(const r of d.rows)assert(r.v>=0&&r.v<=1&&r.text)}}
// kaydet / yükle
{const a=mk(4),b=mk(9);drive(a,20);a.nail(2);a.bulb=1;b.load(JSON.parse(JSON.stringify(a.save())));assert.deepEqual(b.save(),a.save());b.load(undefined)}
// sağlam bakım car.js'in davranışını değiştirmez
{const c=mk(1);for(let i=0;i<4;i++)c.newTyre(i);c.effects(0);assert.deepEqual({...c.fx,pull:c.fx.pull+0},{mu:1,pull:0,drag:0,vib:0,pow:1})}
// ayrı tamir ücreti ve uygulaması; krikolu iki aşamalı lastik değişimi
{const c=mk(1),g=c.g;g.care=c;g.wallet=new Wallet(g);g.toasts=[];g.toast=m=>g.toasts.push(m);let fixed=0;g.rig={fix(){fixed++}};
  assert.equal(repairCost(g),0);assert.equal(repairLabel(g),null);assert.equal(doRepair(g),false);
  c.bulb=1;assert.equal(repairCost(g),60);assert(repairLabel(g).includes('Ampul')&&repairLabel(g).includes('¤'));assert.equal(doRepair(g),true);assert.equal(c.bulb,-1);assert.equal(g.wallet.tl,5000-60);
  g.car.hp=.5;g.car.dents=[{}];c.leak=.001;const cost=repairCost(g);assert(cost>=900&&repairLabel(g).includes('tamir'));g.wallet.tl=100;assert.equal(doRepair(g),false);g.wallet.tl=2000;assert.equal(doRepair(g),true);assert(g.car.hp===1&&c.leak===0&&fixed===2&&g.wallet.tl===2000-cost);
  const j={};let lifted=0,done=0;const s1=tyreStep(g,'t',{x:0,y:0,z:0},j,k=>{lifted=k},()=>{done++});assert(s1.label.includes('Kriko'));
  for(let i=0;i<45;i++)s1.hold(.1);assert(j.a_&&lifted>=.99&&done===0);
  const s2=tyreStep(g,'t',{x:0,y:0,z:0},j,k=>{lifted=k},()=>{done++});assert(s2.label.includes('lastiğ'));
  for(let i=0;i<45;i++)s2.hold(.1);assert(j.b_&&lifted<.05&&done===1)}
console.log('tamam, uyarı ortalaması',sum/N);
