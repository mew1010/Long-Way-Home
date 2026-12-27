// node test/chair.mjs — bagaj valizi ayrımı, kamp sandalyesi kurulum/kayıt/uzaklaşınca bagaja dönüş ve çok oyunculu isteğe bağlı alan
import assert from 'node:assert';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})}),getElementById:()=>({addEventListener(){},querySelectorAll:()=>[],classList:{toggle(){},remove(){},add(){}}}),querySelectorAll:()=>[],documentElement:{classList:{toggle(){},remove(){},add(){}}},addEventListener(){}};
globalThis.addEventListener??=()=>{};globalThis.matchMedia??=()=>({matches:false,addEventListener(){}});globalThis.navigator??={maxTouchPoints:0};globalThis.innerWidth??=1280;globalThis.innerHeight??=720;
const {ITEMS,Cargo,campChairMesh,find,inside,clash}=await import('../js/cargo.js');
const {Rig}=await import('../js/rig.js');
const {Walk}=await import('../js/walk.js');
const {Road}=await import('../js/road.js');
const {Oda}=await import('../js/oda.js');
const {T}=await import('../js/geo.js');

// 1) Kamp sandalyesi ITEMS sonunda (0..31 eski ağ indeksleri korunur) ve bagaj valiziyle çakışmadan sığar
const ids=Object.keys(ITEMS);
assert.equal(ids.indexOf('chair'),32,'chair en sonda olmalı');
const g={scene:new T.Group(),carG:new T.Group(),car:{x:0,y:0,z:0,h:0,s:100,v:0,ax:0,ay:0,W:1.76,L:4.4},road:new Road(11,10000,''),world:{cols:()=>[],live:new Map()},traffic:{v:[]},keys:{},opt:{},q:{lite:true},audio:{play(){}},toast(){}};
g.rig=new Rig({...g,remote:true});
const F=g.rig.trunkFloor;
assert(F.z1<=-1.29,'bagaj yük alanı arkadaki valizden (z=-1.28) ayrı olmalı');
g.cargo=new Cargo(g);
assert(g.cargo.put('chair',null,1),'kamp sandalyesi bagaja sığmalı');
for(const id of['bread','water','parcel','eggs','cake','milk','tea'])assert(g.cargo.put(id,null,1),id+' sandalye varken de sığmalı');
for(let i=0;i<g.cargo.list.length;i++){
  assert(inside(g.cargo.list[i],F),'bagaj sınırı '+g.cargo.list[i].id);
  for(let j=i+1;j<g.cargo.list.length;j++)assert(!clash(g.cargo.list[i],g.cargo.list[j]),'çakışma');
}

// 2) Katlanır sandalye ağı 0..1 animasyonda sonlu köşeler üretir
const cm=campChairMesh();
for(const t of[0,.5,1]){cm.setOpen(t);cm.group.updateMatrixWorld(true);assert(cm.group.children.length===4)}

// 3) Kurma, kayıt, eski kayıt uyumu ve uzaklaşınca bagaja kayıpsız dönüş
g.walk=new Walk(g);
g.road.ensure(500);
const p0=g.road.pose(120,2.5,{});
g.car.x=p0.x;g.car.y=p0.y;g.car.z=p0.z;g.car.s=120;
g.walk.x=p0.x;g.walk.y=p0.y;g.walk.z=p0.z;g.walk.s=120;g.walk.yaw=p0.h;g.walk.mode='out';
// bagajdan al -> yere kur
const ci=g.cargo.list.findIndex(b=>b.id==='chair');
assert.equal(g.cargo.take(ci),'chair');
assert(g.walk.give('chair'));
assert(g.walk.placeChair(),'sandalye düz yere kurulmalı');
assert(g.walk.chair&&!g.walk.held);
// kayıt -> yeniden yükle
const sv=g.walk.save();
assert(sv.chair&&sv.chair.p.length===3,'yerdeki sandalye kaydedilmeli');
const w2=new Walk(g);
w2.load({ground:[],held:null,out:null,cam:0}); // eski kayıt (chair alanı yok)
assert.equal(w2.chair,null,'eski kayıt hatasız açılmalı');
w2.load(sv);
assert(w2.chair&&Math.hypot(w2.chair.x-g.walk.chair.x,w2.chair.z-g.walk.chair.z)<.05,'sandalye kayıttan yüklenmeli');
// yakındayken bagaj açılırsa yerinde kalır
assert.equal(w2.reclaimChair(),false);
// araba uzaklaşınca bagaj açılışında otomatik bagaja döner
g.car.x+=80;g.walk=w2;
assert.equal(g.walk.reclaimChair(),true,'uzaklaşınca bagaja dönmeli');
assert.equal(g.walk.chair,null);
assert(g.cargo.list.some(b=>b.id==='chair'),'sandalye bagaja geri gelmeli');

// katlanırken el dolarsa sandalye kaybolmaz: bagaja gider, bagaj da almazsa yerde kalır
const say=()=>g.cargo.list.filter(b=>b.id==='chair').length,katla=()=>{g.walk.masa=null;g.walk.foldChair();g.walk._h={id:'bread',rig:new T.Group()};for(let i=0;i<20;i++)g.walk.update(.05)};
g.cam=new T.PerspectiveCamera();g.keys={};g.walk.mode='out';g.cargo.load({list:[]});g.walk._h=null;g.walk.spawnChair(g.walk.x+1,0,g.walk.z,0);katla();assert.equal(say()+(g.walk.chair?1:0),1,'el doluyken katlanan sandalye kaybolmamalı');
{const put=g.cargo.put;g.cargo.load({list:[]});g.cargo.put=()=>false;g.walk._h=null;g.walk.spawnChair(g.walk.x+1,0,g.walk.z,0);katla();assert(g.walk.chair,'bagaj doluysa yerde kalmalı');g.cargo.put=put;g.walk.removeChair();g.walk._h=null}
// valizden önceki kayıtta en arkada duran eşya yüklenince yük alanına alınır
{const h=ITEMS.water.size;g.cargo.load({list:[{id:'water',x:0,y:0,z:-1.2-h[2]/2,ry:0}]});assert.equal(g.cargo.list.length,1);assert(inside(g.cargo.list[0],g.cargo.F),'eski kayıttaki eşya valizin içinde kalmamalı')}

// 4) Çok oyunculu: isteğe bağlı ks alanı kabul edilir, bozuk ks reddedilir
const oda=new Oda({yolla(){},at(){},kes(){}},{ad:'A'});oda.kurul();
oda.kisi.set(1,{no:1,ad:'B',hat:1,ses:100});oda.g=g;
oda.al(1,{t:'d',z:101,p:[0,0,0,0,0,0,0,0,0,0,0,0,100],f:[1,0,2,1.2,0],o:3,ks:[1,0,2,1.2]});
assert.deepEqual(oda.kisi.get(1).d.ks,[1,0,2,1.2]);
oda.al(1,{t:'d',z:102,p:[0,0,0,0,0,0,0,0,0,0,0,0,100],f:[1,0,2,1.2,0],o:3,ks:[1,NaN]});
assert.equal(oda.kisi.get(1).d.z,101,'bozuk ks paketi reddedilmeli');
console.log('chair tamam');process.exit();
