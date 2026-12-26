// ana menü: arkada giden arabanın yönünde hiç araç olmaz, karşıdan gelen şeridimize girmez
import assert from 'node:assert';import {Road} from '../js/road.js';import {Traffic} from '../js/traffic.js';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})}; // plaka dokusu node'da çizilmez
{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}
const road=new Road(31,60800);road.ensure(62000);const DT=1/20;
const t=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});t.density=16;t.sound=()=>{};
const car={s:3000,d:1.75,W:1.76,v:15,fwdRoad:15,h:0,x:0,z:0},inp={sig:0,flash:false};t.fill(car);assert(t.v.some(v=>v.dir>0),'oyunda aynı yönde araç olur');
t.bos=true;let kars=0;for(let i=0;i<6000;i++){car.s+=15*DT;const p=road.pose(car.s,car.d,{});Object.assign(car,{h:p.h,x:p.x,z:p.z});t.update(DT,car,inp);if(i>4000)kars=Math.max(kars,t.v.length);
  for(const v of t.v){assert(v.dir<0,'aynı yönde araç');assert(v.by!==null||Math.abs(v.s-car.s)>v.L||v.d+v.W/2<car.d-car.W/2,'şeridimizde: '+v.k+' '+v.d)}}
assert(kars>1&&kars<16,'karşı yön akmaya devam eder: '+kars);console.log('menu tamam');
