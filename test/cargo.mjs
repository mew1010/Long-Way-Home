// node test/cargo.mjs — bagaj yerleşimi: çakışma ve taşma olmaz, ağırlar altta, kayma sınırda kalır
import assert from 'node:assert';import {ITEMS,Cargo,itemGeo,find,pack,slide,clash,inside,dims} from '../js/cargo.js';import {rng} from '../js/util.js';
const F={x0:-.52,x1:.52,z0:-2.08,z1:-1.1,h:.46},ids=Object.keys(ITEMS);assert.equal(ids.length,34);
for(const id of ids){const g=itemGeo(id);g.computeBoundingBox();const b=g.boundingBox,[x,y,z]=ITEMS[id].size,e=.002;assert(b.min.y>-e&&b.max.y<=y+e&&Math.max(b.max.x,-b.min.x)<=x/2+e&&Math.max(b.max.z,-b.min.z)<=z/2+e,`${id} ölçü: ${JSON.stringify(b)}`);assert(g.attributes.uv.count===g.attributes.position.count,id);assert(find(id,[],F),id+' boş bagaja sığmıyor')}
const ok=(L,m,ez=1)=>L.forEach((a,i)=>{assert(inside(a,F),m+' taşma '+a.id);L.forEach((b,j)=>{if(j>i)assert(!clash(a,b),`${m} çakışma ${a.id}/${b.id}`);const[w,,d]=dims(a.id,a.ry),[u,,e]=dims(b.id,b.ry);if(ez&&j!==i&&b.y>a.y&&Math.abs(b.y-a.y-ITEMS[a.id].size[1])<.003&&Math.abs(a.x-b.x)<(w+u)/2-.001&&Math.abs(a.z-b.z)<(d+e)/2-.001)assert(ITEMS[a.id].flat,`${m} ezildi: ${b.id} > ${a.id}`)})});
let sum=0,mx=0;for(let s=1;s<=40;s++){const r=rng(s);let L=[];for(let k=0;k<25;k++){const id=r.pick(ids),t=performance.now(),p=find(id,L,F);if(p)L.push(p);else{const n=pack([...L,{id}],F);if(n)L=n}mx=Math.max(mx,performance.now()-t)}ok(L,'dizme '+s);sum+=L.length;
  for(let i=0;i<300;i++){const a=i/40+s;slide(L,F,Math.sin(a)*9,Math.cos(a*1.7)*9,.02)}ok(L,'kayma '+s,0)}
assert(sum/40>8,'bagaj az alıyor: '+sum/40);
{const ev=[],g={rig:{trunkFloor:{...F,y:.5},parts:{trunk:{v:1}}},car:{ax:0,ay:0},quests:{on:(e,i)=>ev.push(e+i)},toast(){}};const{T}=await import('../js/geo.js');g.carG=new T.Group();g.scene=new T.Group();const c=new Cargo(g);
  for(const id of['parcel','cake','dogfood','eggs'])assert(c.put(id,new T.Vector3(0,1.4,-3)));const half=c.save();for(let i=0;i<60;i++)c.update(.03);assert.deepEqual(ev,['trunkparcel','trunkcake','trunkdogfood','trunkeggs']);ok(c.list,'sınıf');
  const d=new Cargo(g);d.load(JSON.parse(JSON.stringify(half)));for(let i=0;i<60;i++)d.update(.03);assert.equal(ev.length,8);assert.equal(d.take(0),'parcel');ok(d.list,'alma');assert.equal(d.list.length,3);d.load();assert.equal(d.list.length,0)}
console.log('tamam: ortalama',sum/40,'eşya, en uzun yerleştirme',mx.toFixed(1)+' ms');
