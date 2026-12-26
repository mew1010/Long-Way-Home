// node test/flash.mjs — selektör yalnız anlamlı nedenle yakılır: normal trafikte 0, (a) arkada takılan, (b) çarpışma rotası, (c) gece yanıtı, (d) tehlike haberi
import assert from 'node:assert';import {Road} from '../js/road.js';import {Traffic} from '../js/traffic.js';import {KINDS} from '../js/models.js';import {U} from '../js/geo.js';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})}; // plaka dokusu node'da çizilmez
{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}
const road=new Road(31,60800);road.ensure(62000);const DT=1/30,kind=k=>KINDS.find(q=>q[0]===k);
const sim=()=>{const t=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});t.density=0;t.log=[];t.horns=[];t.sound=(k,v)=>{if(k==='horn')t.horns.push([t.t,v.why])};
  const b=t.blink;t.blink=function(v,n,why,...a){const ok=b.call(this,v,n,why,...a);if(ok){t.log.push({t:t.t,why,n,x:Math.abs(v.s-car.s),tail:v.tail,v});assert(v.fq.slice(1).every((q,i)=>i%2?q>=.12&&q<=.16:q>=.16&&q<=.22),'ritim')}return ok};
  const car={s:0,d:1.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0},inp={sig:0,flash:false};
  const step=()=>{car.s+=car.v*DT;const p=road.pose(car.s,car.d,{});Object.assign(car,{fwdRoad:car.v,h:p.h,x:p.x,z:p.z});t.update(DT,car,inp)};return{t,car,inp,step}};
const quiet=(l,a)=>!road.events.some(e=>e.s1>a-400&&e.s0<a+l+400);
const straight=(l,f=1000)=>{for(let s=f;s<55000;s+=20){let ok=quiet(l,s);for(let x=-200;ok&&x<l;x+=8){const p=road.at(s+x,{});ok=p.R===1&&p.L===1&&!p.tun&&p.urban<.1&&Math.abs(p.k)<1/250}if(ok)return s}assert.fail('düz yol yok')};
// normal trafik: oyuncu kendi şeridinde, akışa uyarak 10 dk
{const S=sim(),{t,car}=S;let n=0;t.density=19;t.next=t.jamAt=1e9;car.s=1000;t.fill(car);let far=0;
  for(let i=0;i<600/DT;i++){const p=road.at(car.s,{});const D=p.R<.9?0:1.75;car.d=D+(road.shift?.(car.s)||0);let g=1e9,u=0;for(const o of t.v)if(Math.abs(o.d-D)<2.4&&o.s>car.s&&o.s-car.s-o.L<g){g=o.s-car.s-o.L;u=o.dir*o.v}
    const lim=road.limitAt(car.s)/3.6*1.02,want=Math.min(lim,Math.max(0,u+(g-12)*.4));car.v=Math.max(0,car.v+Math.max(-7*DT,Math.min(2.5*DT,want-car.v)));if(car.s>56000)break;S.step();n=Math.max(n,t.v.length);for(const v of t.v)if(v.flash&&Math.abs(v.s-car.s)>160)far++}
  const c={};for(const l of t.log)c[l.why]=(c[l.why]||0)+1;console.log('normal trafik',JSON.stringify(c),'yol',Math.round(car.s-1000),'m, en çok araç',n);
  assert(n>8&&car.s>7500);assert.equal(far,0,'uzaktan selektör');assert(!c.karsi&&!c.gece,'nedensiz selektör');assert((c.uyari||0)<=4);
  for(const l of t.log){if(l.why==='uyari')assert(l.x>=60&&l.x<=150);else assert(l.x<38&&l.tail>=4)}}
const a=straight(700),clear=t=>{t.next=1e9;t.warnT=1e9};
// (a) yavaş oyuncunun arkasında takılan araba: ilki birkaç sn sonra, araları 12-20 sn
{const S=sim(),{t,car}=S;clear(t);car.s=a;car.v=8;const v=t.spawn(a-60,1,kind('sedan'));v.reck=false;v.ag=.3;v.mult=1.1;let last=0;for(let i=0;i<60/DT;i++){car.v=8;S.step()}
  const l=t.log;console.log('arkada',l.length,l.map(q=>q.t.toFixed(1)).join(' '));assert(l.length>=2&&l.length<=5);assert(l.every(q=>q.why==='arka'&&q.n===2&&q.x<38));assert(l[0].t>7);for(let i=1;i<l.length;i++)assert(l[i].t-l[i-1].t>=12)}
// (b) karşı şeritteyiz: 140 m'den yakında ısrarla yakar, korna çalar; dönünce hemen susar
{const S=sim(),{t,car}=S;clear(t);car.s=a;car.v=12;car.d=-1.75;const v=t.spawn(a+330,-1,kind('truck'));let back=0;while(v.s-car.s>45){S.step();if(v.s-car.s>142)assert.equal(t.log.length,0,'erken')}
  console.log('karşı şerit',t.log.length,'korna',t.horns.length,'ilk',Math.round(t.log[0]?.x),'m');assert(t.log.length>=1&&t.log[0].x<=100&&t.log.every(l=>l.why==='karsi'));assert(t.horns.length>=1);const n=t.log.length,h=t.horns.length;car.d=1.75;S.step();assert.equal(v.flash,0);for(let i=0;i<90;i++){S.step();assert.equal(v.flash,0)}assert.equal(t.log.length,n);assert.equal(t.horns.length,h)}
// arka arkaya dört araç: yalnız en öndeki yakar
{const S=sim(),{t,car}=S;clear(t);car.s=a;car.v=12;car.d=-1.75;const V=[0,45,90,135].map(x=>t.spawn(a+250+x,-1,kind('sedan'))).filter(Boolean);assert(V.length>2);while(V[0].s-car.s>45)S.step();assert(t.log.length&&t.log.every(l=>l.v===V[0]),'arkadakiler de yaktı')}
// orta çizgiye yakın ama kendi şeridimizde: tepki yok; gece selektörümüze tek yanıt, gündüz yok
for(const night of[0,1]){U.uNight.value=night;const S=sim(),{t,car,inp}=S;clear(t);car.s=a;car.v=15;car.d=.5;const v=t.spawn(a+330,-1,kind('moto'));inp.flash=true;while(v.s>car.s-10)S.step();
  assert.equal(t.log.length,night,'gece yanıtı');if(night)assert(t.log[0].why==='gece'&&t.log[0].n===1&&t.log[0].x<160)}U.uNight.value=0;
// (d) haber: yalnız olay 300-900 m ilerideyse
{const e=road.events.find(e=>e.dir>0&&e.type!=='animal'&&!road.events.some(o=>o!==e&&Math.abs(o.s0-e.s0)<1700)&&[0,40,80,120,160,200,240].every(x=>road.at(e.s0-700+x,{}).R===1&&!road.at(e.s0-700+x,{}).tun));assert(e);
  for(const[dist,n]of[[700,1],[1500,0]]){const S=sim(),{t,car}=S;t.next=1e9;t.warnT=0;car.s=e.s0-dist;car.v=15;let v;for(let q=250;!v&&q<330;q+=10)v=t.spawn(car.s+q,-1,kind('sedan'));assert(v);while(v.s>car.s)S.step();assert.equal(t.log.filter(l=>l.why==='uyari').length,n,'haber '+dist)}}
// oyuncunun kısa selektörü: öndeki yavaş araç sağ sinyal verip kenara yanaşır, geçilince şeridine döner
{const S=sim(),{t,car,inp}=S;clear(t);car.s=a;car.v=9;const v=t.spawn(a+35,1,kind('tractor'));const d0=v.d;for(let i=0;i<10;i++)S.step();inp.flash=true;S.step();inp.flash=false;let m=0,mn=9;for(let i=0;i<4/DT;i++){S.step();if(i*DT>.8)assert.equal(v.sig,-1);m=Math.max(m,v.d-d0);mn=Math.min(mn,v.v)}assert(mn>3,'yol verirken durdu '+mn);
  console.log('yol verme',m.toFixed(2),'m');assert(m>.7);car.d=-1.75;while(car.s<v.s+15){car.v=16;S.step()}car.d=1.75;for(let i=0;i<120;i++)S.step();assert(v.sig===0&&Math.abs(v.d-d0)<.4,'şeride dönmedi')}
// önü açık ama karşısı dolu: sağa yanaşmak yerine hızlanır
{const S=sim(),{t,car,inp}=S;clear(t);car.s=a;car.v=17;const v=t.spawn(a+30,1,kind('sedan'));v.reck=false;v.v=17;t.oppFree=()=>false;for(let i=0;i<10;i++)S.step();const v0=v.v;let e=0;inp.flash=true;S.step();inp.flash=false;for(let i=0;i<5/DT;i++){car.v=17;S.step();e=Math.max(e,v.v)}console.log('hızlanma',v0.toFixed(1),'→',e.toFixed(1));assert(e>v0+1,'hızlanmadı')}
console.log('tamam');
