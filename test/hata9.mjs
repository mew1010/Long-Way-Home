// node test/hata9.mjs — iç mekân yağış/yaprak kutusu, kapak 15 km/s kapanışı, krikolu kendi lastiği, kasiyer dönüşü, basılı tutma kilidi
import assert from 'node:assert/strict';
globalThis.document??={documentElement:{classList:{toggle(){},remove(){},add(){}}},getElementById:()=>({firstElementChild:{style:{}},addEventListener(){},querySelectorAll:()=>[],classList:{toggle(){},remove(){},add(){}}}),querySelectorAll:()=>[],addEventListener(){},createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
globalThis.addEventListener??=()=>{};globalThis.matchMedia??=()=>({matches:false,addEventListener(){}});
const {T,V}=await import('../js/geo.js');
const {Stops}=await import('../js/stops.js');
const {Rig}=await import('../js/rig.js');
const {People}=await import('../js/people.js');
const {Walk}=await import('../js/walk.js');

// 1) Stops.inRoom ve toggleHose: dükkân içi tespiti ve hava hortumu ağı hatasız kurulur
{
  const scene=new T.Scene(),st=new Stops({scene,walk:{held:null},audio:{play(){},on(){}}});
  st.cur={rooms:[{x:10,y:0,z:20,h:Math.PI/2,hw:5,hl:3,H:3.2}]};
  assert.equal(st.inRoom(10,1.5,20),true,'oda ortası içeride');
  assert.equal(st.inRoom(10,1.5,24.5),true,'90° dönmüş hw yönünde içeride');
  assert.equal(st.inRoom(14,1.5,20),false,'hl=3 dışında');
  assert.equal(st.inRoom(10,4,20),false,'çatı üstü dışarıda');
  st.toggleHose({air:V(0,1,0)});assert(st.hose&&st.hose.tip.geometry.attributes.position.count>100,'hava tabancası + el geometrisi kuruldu');st.drop();assert.equal(st.hose,null);
}

// 2) Rig: açık kaput/bagaj hareket uyarısı, 15 km/s üstünde kapanma ve kendi lastiğinde krikolu iki aşama
{
  const scene=new T.Scene(),carG=new T.Group(),toasts=[],sounds=[];
  const car={x:0,y:0,z:0,v:0,vf:0,steer:0,rpm:800,hp:1,fuel:40,tank:50,dents:[]};
  const care={dirt:0,tyres:[{p:.2,w:1,leak:0},{p:1,w:1,leak:0},{p:1,w:1,leak:0},{p:1,w:1,leak:0}],newTyre(i){this.tyres[i]={p:1,w:1,leak:0}}};
  const walk={mode:'out',held:{id:'sparetyre'},take(){const h=this.held;this.held=null;return h}};
  const g={scene,carG,car,care,walk,state:'play',cam:{position:V(2.2,1.2,1.2)},opt:{plate:'LWH 07'},q:{lite:true},audio:{play:(n)=>sounds.push(n)},toast:m=>toasts.push(m)};
  const rig=new Rig(g);
  // kaput açık, yavaş hareket -> uyarı, henüz kapanmaz
  rig.set('hood',1);rig.parts.hood.v=1;car.v=1.5; // 5.4 km/s
  rig.update(.05);
  assert.equal(rig.isOpen('hood'),true,'15 km/s altında hemen kapanmaz');
  assert(toasts.some(t=>t.includes('Kaput açık')),'hareket edince uyarı çıkar');
  // 15 km/s üstüne çıkınca kapanır ve çarpma sesi çalar
  car.v=5; // 18 km/s
  for(let i=0;i<12;i++)rig.update(.05);
  assert.equal(rig.isOpen('hood'),false,'15 km/s üstünde kaput kapanır');
  assert.equal(rig.parts.hood.v,0,'kaput tamamen kapandı');
  assert(sounds.includes('hood_close'),'kaput kapanma sesi çalar');
  // bagaj da aynı şekilde
  toasts.length=0;rig.set('trunk',1);rig.parts.trunk.v=1;car.v=1.2;rig.update(.05);
  assert(toasts.some(t=>t.includes('Bagaj')),'bagaj açık uyarısı çıkar');
  car.v=4.6;for(let i=0;i<12;i++)rig.update(.05);
  assert.equal(rig.isOpen('trunk'),false,'15 km/s üstünde bagaj kapanır');
  assert(sounds.includes('trunk_close'),'bagaj kapanma sesi çalar');
  // kendi lastiğini stepne ile krikolu 2 aşamada değiştirme
  car.v=0;const sp1=rig.spots().find(s=>s.id==='jackown0');assert(sp1&&sp1.hold,'önce kriko aşaması gelir');
  for(let i=0;i<45;i++)sp1.hold(.1);assert(rig.root.position.y>.05,'araba krikoyla kalkar');
  const sp2=rig.spots().find(s=>s.id==='fixown0');assert(sp2&&sp2.hold,'ikinci aşama yedek lastik takma');
  for(let i=0;i<45;i++)sp2.hold(.1);assert(care.tyres[0].p===1&&walk.held===null&&Math.abs(rig.root.position.y)<.01,'lastik takılıp araba iner');
}

// 3) People: kasiyer ve sürücü konuşurken/yaklaşınca oyuncuya döner
{
  const scene=new T.Scene(),cam={position:V(3,1.6,0)};
  const g={scene,cam,walk:{active:true},opt:{gfx:'low'}};
  const ppl=new People(g);
  const cid=ppl.add({x:0,y:0,z:0,h:0,kind:'kasiyer',pose:'stand'});
  const did=ppl.add({x:0,y:0,z:1,h:0,kind:'musteri0',pose:'stand',turn:1});
  ppl.talk(did,6);
  for(let i=0;i<40;i++)ppl.update(.05);
  const kas=ppl.l.find(p=>p.id===cid),drv=ppl.l.find(p=>p.id===did);
  assert(Math.abs(kas.G.rotation.y-Math.PI/2)<.2,'kasiyer oyuncuya döner: '+kas.G.rotation.y);
  assert(Math.abs(drv.G.rotation.y-Math.atan2(3,-1))<.2,'sürücü oyuncuya döner: '+drv.G.rotation.y);
}

// 4) Walk.interact: basılı tutarken nişan kaçsa bile yakındaysa hold devam eder
{
  let progress=0;const pos=V(0,1,2);
  const spot={id:'rock0',pos,r:.6,max:2.5,label:'Yuvarla',hold:dt=>{progress+=dt/2;pos.x+=dt*1.2;return Math.min(1,progress)},on:()=>progress<1};
  const carG=new T.Group();carG.position.set(50,0,50);carG.updateMatrixWorld();
  const g={cam:new T.PerspectiveCamera(60,1,.1,100),carG,keys:{KeyE:1},hud:{focus(){}},rig:{spots:()=>[]},stops:{spots:()=>[]},needs:{spots:()=>[spot]},cargo:{spots:()=>[]}};
  g.cam.position.set(0,1.6,0);g.cam.lookAt(0,1,2);g.cam.updateMatrixWorld();
  const w=Object.create(Walk.prototype);Object.assign(w,{g,ground:[],mode:'out',x:0,y:0,z:0,press:false,hit:true,n:0});
  w.interact(.1);assert.equal(w.holding,'rock0','basılı tutma kilitlenir');
  // kamerayı başka yöne çevir (nişan kaçsın), ama yakın kal
  g.cam.lookAt(-5,1,0);g.cam.updateMatrixWorld();
  for(let i=0;i<25;i++)w.interact(.1);
  assert(progress>=1,'nişan kaçsa da yakındayken iş %100 biter: '+progress);
}

console.log('hata9 tamam');
