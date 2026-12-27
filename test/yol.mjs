// node test/yol.mjs — yol çeşitliliği: eski tohumların yolu birebir aynı, yeni yollar kendini kesmez, özellikler çıkar, adlar tekrar etmez
import assert from 'node:assert';import {createHash} from 'node:crypto';import {Road} from '../js/road.js';
for(const[s,b]of[[31,'66c83dc00f'],[20261,'35690ac655'],[1000004242,'29dd8685b9'],[1700000031,'cc59021119']]){const r=new Road(s,60800,'Eskikoy');r.ensure(60800);const h=createHash('md5');for(const p of r.pts)h.update([p.x,p.y,p.z,p.h,p.hr,p.hl,p.pad,p.cl,p.cr].map(v=>v.toFixed(3)).join());h.update(JSON.stringify([r.stops.map(t=>[t.type,t.s0,t.name]),r.stations,r.towns,r.events.map(e=>[e.type,e.s0]),r.bridges.map(b=>b.s0),r.juncs.map(j=>j.s)]));assert.equal(h.digest('hex').slice(0,10),b,'eski kaydın yolu değişti: '+s)}
const say={};for(let i=0;i<10;i++){const s=2e9+i*13999999,r=new Road(s,60800,'Ev'),m=' tohum '+s;r.ensure(60800);const P=r.pts;
  for(let a=0;a<P.length;a+=4)for(let b=a+30;b<Math.min(P.length,a+200);b+=4)assert(Math.hypot(P[a].x-P[b].x,P[a].z-P[b].z)>45,'yol kendine yaklaştı @'+P[a].s+m);
  const A=r.towns.map(t=>t.name);assert.equal(new Set(A).size,A.length,'kasaba adı tekrar etti'+m);
  for(const j of r.juncs){const k=j.koy?'koy':j.ray?'ray':j.ring?'gobek'+j.K:'isik';say[k]=(say[k]||0)+1;if(j.ray){let red=0;for(let t=0;t<170;t++)red+=r.light(j,t)==='r';assert(red>=26&&red<=28)}}
  for(const t of r.temalar)say[t.k]=(say[t.k]||0)+1;for(const u of r.ustler){say.ust=(say.ust||0)+1;for(const l of[r.bridges,r.tunnels,r.towns,r.juncs])assert(!r.near(l,u.s,0,40),'üst geçit çakıştı @'+u.s+m)}}
for(const k of['koy','ray','ust','gobek7.4','gobek10','gobek13.4','cinar','zeytin','bag','aycicek','turbin','bogaz','sanayi'])assert(say[k]>=4,k+' '+say[k]);
console.log('tamam');
