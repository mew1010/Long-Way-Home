// node test/sokak.mjs — sokak ağı: arayüz, bağlılık, rota ve dönüş yönü
import assert from 'node:assert';import {Net,NODES,SITES,H} from '../js/sokak.js';import {DS} from '../js/road.js';
const n=new Net(3);assert(n.pts.length>1200);n.pts.forEach((p,i)=>assert(p.s===i*DS&&Object.values(p).every(v=>v===v)));
for(const e of n.edges){for(let i=e.i0;i<e.i1;i++)assert(Math.abs(Math.hypot(n.pts[i+1].x-n.pts[i].x,n.pts[i+1].z-n.pts[i].z)-DS)<.5,e.ad);for(let i=e.i0;i<=e.i1;i++)assert(Math.abs(n.pts[i].k)<1/18&&Math.abs(n.pts[i].g)<.14,e.ad+' keskin/dik '+n.pts[i].k+' '+n.pts[i].g)}
// yanal yön: d>0 sağ
const q=n.pose(n.homeS,5,{}),p=n.project(q.x,q.z,n.homeS);assert(Math.abs(p.s-n.homeS)<.3&&Math.abs(p.d-5)<.2);
// her düğümden her yere yol var
for(const a in NODES)for(const b in NODES)if(a!==b){const r=n.route({x:NODES[a][0],z:NODES[a][1],h:0},{x:NODES[b][0],z:NODES[b][1]});assert(r.len>50&&r.len<6000&&r.pts.length>10,a+b+r.len);for(let i=1;i<r.pts.length;i++)assert(Math.hypot(r.pts[i].x-r.pts[i-1].x,r.pts[i].z-r.pts[i-1].z)<9,a+b+' kopuk')}
// evden güneye inip Okul Sokağı'na: güneye bakarken doğu (-x) soldur
{const r=n.route({x:220,z:440,h:Math.PI},{x:160,z:200});assert.equal(r.turns[0].dir,1,'doğu solda');assert(!r.rev);assert(n.route({x:220,z:440,h:0},{x:160,z:200}).rev)}
for(const s of n.stops){const m=n.pts[(s.s0+28)/DS];assert(m.pad>19,s.name);for(const v of[s.s0,s.s1])assert(Object.values(n.nodes).every(k=>Math.hypot(k.x-n.pts[v/DS].x,k.z-n.pts[v/DS].z)>k.t),s.name+' kavşakta')}
for(const k in SITES){const s=SITES[k],y=H(s.x,s.z);for(let a=0;a<6;a++)assert(Math.abs(H(s.x+Math.cos(a)*s.r,s.z+Math.sin(a)*s.r)-y)<.4,k+' düz değil')}
console.log('tamam');
