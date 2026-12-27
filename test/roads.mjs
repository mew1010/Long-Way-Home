// node test/roads.mjs — ışık, dönel kavşak, refüj, rampa, zemin ve olay sıklığı
import assert from 'node:assert';import {Road,LOT,groundY} from '../js/road.js';
for(const seed of[1,5,31,777,20261,1000004242,1700000031,2000000001,2000000777,2100020261,2139999999]){const r=new Road(seed,60800);r.ensure(60800);const m=` (tohum ${seed})`,at=s=>r.pts[Math.round(s/4)];
  const f=r.lights[0].s-LOT;assert(f>=400&&f<=900,'ilk ışık '+f+m);assert(r.rings.length>2&&r.rings[0].s<5000,'dönel kavşak '+r.rings.map(g=>g.s)+m);
  const J=[...r.juncs].sort((a,b)=>a.s-b.s);for(let i=0;i<J.length;i++){const j=J[i];if(i)assert(j.s-J[i-1].s>=150,'kavşaklar bitişik @'+j.s+m);
    for(const l of[r.stations,r.stops,r.tunnels,r.bridges,r.hills])assert(!r.near(l,j.s,0,60),'kavşak çakışıyor @'+j.s+m);assert(!r.near(r.events,j.s,0,100));
    assert(Math.abs(at(j.s).g)<.02&&Math.abs(at(j.s-12).h-at(j.s+12).h)<.01,'kavşak düz değil @'+j.s+m);const w=r.pose(j.s,30,{});assert.equal(groundY(r,w.x,w.z,r.project(w.x,w.z,j.s)),j.y)}
  {let h=0,b=0;for(let k=0;k<290;k++){const q=r.rough(k);h+=q.holes.length;if(q.hump){b++;assert(r.dent(q.hump,1)>.08&&r.dent(q.hump+2,1)<=0)}for(const o of q.holes)assert(r.dent(o.s,o.d)<0&&Math.abs(o.d)<3.2)}assert(h>60&&h<420&&b>=1,'çukur '+h+' tümsek '+b+m)}
  for(const p of r.pts)if(p.s>1500&&!p.j){const v=r.limitAt(p.s)/3.6;assert(Math.abs(p.k)*v*v<7.5,'tabeladaki hızda dönülmez viraj @'+p.s+m)}
  // kayma: sürekli, türevi de sürekli; hr/hl ile uyumlu
  for(const q of[...r.rings,...r.medians])for(let s=q.s0-20,a=r.shift(s-1),d=0;s<q.s1+20;s++){const b=r.shift(s);assert(Math.abs(b-a)<.6&&Math.abs(b-a-d)<.08,'kayma sıçradı @'+s+m);d=b-a;a=b}
  assert(r.rings.every(g=>r.shift(g.s)>=(g.K||10)&&at(g.s).hr>r.shift(g.s)+3));
  let g=0,early=0;for(const p of r.pts){g=Math.max(g,Math.abs(p.g));if(p.s<6000)early=Math.max(early,Math.abs(p.g));assert(!(p.dirt>0&&p.cob>0))}assert(g<=.12&&g>.08&&early>.06,'eğim '+g+' '+early+m);
  const n=t=>r.events.filter(e=>e.type===t).length;assert(n('crash')<=2,'kaza sahnesi '+n('crash')+m);assert(r.events.length>=(seed<1e9?8:16)&&r.events.length<=(seed<1e9?26:42),'olay '+r.events.length+m);assert(r.surfs.length>1&&r.medians.length,'yol türü'+m);
  for(let t=0,c='';t<84;t++){const k=r.light(r.lights[0],t);if(c==='g')assert(k!=='r');if(c==='r')assert(k!=='y');c=k}}
console.log('tamam');
