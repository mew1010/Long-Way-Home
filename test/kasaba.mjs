// node test/kasaba.mjs — kasaba trafiği: akıyor, kilitlenmiyor, iç içe girmiyor, kırmızıda geçmiyor
import assert from 'node:assert';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
const{Net}=await import('../js/sokak.js'),{Sokak,LIGHT}=await import('../js/kasaba.js'),{hit}=await import('../js/car.js');
{let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}
const N=new Net(7);let red=0;for(const[x,z]of[[60,40],[0,-300],[-220,60],[-330,-10],[-190,1900]]){
  const t=new Sokak({add(){},remove(){}},N,{live:new Map(),chunks:new Map(),cols:()=>[],cover:0},{});t.density=19;t.sound=()=>{};t.unseen=()=>true;const car={x,z,h:0,s:0,d:0,v:0,L:4.4,W:1.76};car.s=N.project(x,z).s;Object.assign(car,N.pose(car.s,1.75,{}),{v:0});t.fill(car);
  let over=0,mv=0,n=0,still=0;const was=new Map(),pair=new Map();
  for(let i=0;i<600*30;i++){t.update(1/30,car,{});if(i<900)continue;
    for(const v of t.v){n++;mv+=v.v;still=Math.max(still,v.still);const q=was.get(v);if(q&&q.lane&&!v.seg.lane&&v.seg.n.k==='light'&&v.v>2){const l=LIGHT(v.seg.n,Math.abs(Math.sin(v.P.h))>.7?0:1,t.t);if(l==='r')red++}was.set(v,v.seg)}
    if(i%30===0)for(const a of t.v)for(const b of t.v)if(a.id<b.id&&Math.hypot(a.P.x-b.P.x,a.P.z-b.P.z)<8){const s=.8,A={x:a.P.x,z:a.P.z,h:a.P.h,hw:a.W/2*s,hl:a.L/2*s},B={x:b.P.x,z:b.P.z,h:b.P.h,hw:b.W/2*s,hl:b.L/2*s};if(hit(A,B)){over++;const k=[a.seg,b.seg].map(q=>q.lane?q.e.ad:'K:'+q.n.id+q.n.k).sort().join('|');pair.set(k,(pair.get(k)||0)+1)}}}
  console.log(x,z,'araç',t.v.length,'ort km/s',(mv/n*3.6).toFixed(1),'en uzun duruş',still.toFixed(0),'iç içe sn',over,[...pair].sort((a,b)=>b[1]-a[1]).slice(0,5).join(' ; '));
  assert(mv/n>2.2,'trafik akmıyor');assert(over<n/30/30*.02+3,'iç içe araç')}
console.log('kırmızıda',red);assert(red<3);console.log('tamam');
