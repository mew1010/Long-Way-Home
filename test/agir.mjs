// node test/agir.mjs — ağır vasıtalar çok şeritli yolda sağ şeritte kalır (>=%85), sollayıp döner, tüm yeni modeller ve çok oyunculu eşleşme sağlamdır
import assert from 'node:assert';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
let saat=200;Object.defineProperty(globalThis,'performance',{value:{now:()=>saat*1000}});globalThis.setInterval=()=>0;console.warn=()=>{};
const{Road}=await import('../js/road.js'),{Traffic}=await import('../js/traffic.js'),{KINDS,EMERGENCY,TR,vehicle,trailer,fine,FAM}=await import('../js/models.js'),{Oda,SURUM}=await import('../js/oda.js');
{let s=17;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}

// 1) Bütün modeller, dorseler ve LOD geometrileri sağlam
assert.equal(KINDS.at(-2)[0],'coupe');assert.equal(KINDS.at(-1)[0],'sport');
const uniqK=new Set(KINDS.map(k=>k[0])),uniqT=new Set(KINDS.map(k=>k[1]).filter(Boolean));
assert(uniqK.size>=36,'yeterli araç türü yok: '+uniqK.size);assert(uniqT.size>=9,'yeterli dorse türü yok: '+uniqT.size);
for(const k of[...KINDS,...EMERGENCY]){
  const m=vehicle(k[0]);assert(FAM[k[0]],'aile eksik: '+k[0]);
  assert(m.L>1.5&&m.W>.6&&m.H>1&&Number.isFinite(m.mass),k[0]);
  for(const g of[m.g,m.lod].filter(Boolean)){assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite),k[0]);assert(g.attributes.position.count>30,k[0])}
  if(m.seat)assert(m.seat.y<m.H&&m.seat.belt<m.seat.y,k[0]);
  if(k[1]){const tr=trailer(k[1]);assert(tr.len>3&&tr.back>3);for(const g of[tr.g,tr.lod].filter(Boolean))assert(g.attributes.position.array.every(Number.isFinite),k[1])}
}
assert(fine(vehicle('bus')).fg.attributes.position.count>vehicle('bus').g.attributes.position.count);

// 2) Çok şeritli yolda uzun simülasyon: ağırların zamanının >=%85'i en sağ şeritte geçer, çarpışma artmaz
const isHeavyCheck=v=>v.heavy||/semi|truck|flatbed|dump|mixer|bus|midibus|tractor|rv|boxvan/.test(v.k)||!!v.tr;
let heavyTicks=0,rightTicks=0,crashes=0;
for(const seed of[11,31]){
  const road=new Road(seed,60800);road.ensure(62000);
  // en az 2 şeritli uzun bir bölümü bul
  const seg=road.lanePlan.find((p,i)=>p.R>=2&&p.s>1500&&p.s<50000&&(road.lanePlan[i+1]?.s||60000)-p.s>=1200);
  assert(seg,'çok şeritli bölüm bulunamadı');
  const T=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});
  T.density=22;T.next=T.jamAt=1e9;T.sound=k=>{if(k==='crash')crashes++};T.board=()=>{};
  const car={s:seg.s+300,d:1.75,W:1.76,v:22,fwdRoad:22,h:0,x:0,z:0};
  T.fill(car);
  // birkaç ekstra ağır araç da sahaya ekle
  for(const[k,tr,off]of[['semi','reefer',140],['bus',0,260],['mixer',0,380],['dump',0,500],['semi','container',620],['suv','caravan',740]]){
    const kd=KINDS.find(q=>q[0]===k&&(q[1]||0)===tr);if(kd)T.spawn(car.s+off,1,kd,true);
  }
  const DT=1/20;
  for(let step=0;step<360/DT;step++){
    // oyuncuyu çok şeritli bölge boyunca yavaşça gezdir (veya sınırda geri sar)
    const endS=(road.lanePlan[road.lanePlan.indexOf(seg)+1]?.s||seg.s+1500)-200;
    car.s+=car.v*DT;if(car.s>endS){car.s=seg.s+250;for(const v of[...T.v])if(Math.abs(v.s-car.s)>1000)T.remove(v);T.fill(car)}
    const p=road.pose(car.s,1.75,{});Object.assign(car,{x:p.x,z:p.z,h:p.h,d:1.75+(road.shift?.(car.s)||0)});
    T.update(DT,car,{sig:0,flash:false,horn:false});
    if(step<60)continue;
    for(const v of T.v){
      if(v.free||!isHeavyCheck(v))continue;
      const at=road.at(v.s,{}),nf=road.at(Math.max(0,v.s+v.dir*140),{}),n=Math.floor((v.dir>0?at.R:at.L)+.04),nx=Math.floor((v.dir>0?nf.R:nf.L)+.04);
      if(n>=2&&nx>=2&&!road.events.some(e=>!e.cleared&&v.s>e.s0-150&&v.s<e.s1+150)){
        heavyTicks++;if(v.lane===n-1)rightTicks++;
      }
    }
  }
}
const ratio=rightTicks/Math.max(1,heavyTicks);
console.log('ağır sağ şerit oranı',(ratio*100).toFixed(1)+'% ('+rightTicks+'/'+heavyTicks+') çarpışma:',crashes);
assert(heavyTicks>2000,'yeterli ağır vasıta ölçülmedi: '+heavyTicks);
assert(ratio>=.85,'ağır vasıta sağ şerit oranı <%85: '+(ratio*100).toFixed(1)+'%');
assert(crashes<=4,'çok fazla çarpışma: '+crashes);

// 3) Duran engelde sola çıkıp geçtikten sonra sağa dönüş + şerit artışı / azalışı
{
  const road=new Road(31,60800);road.ensure(62000);
  const seg=road.lanePlan.find((p,i)=>p.R===2&&p.s>2000&&(road.lanePlan[i+1]?.s||60000)-p.s>=1200);
  const T=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});
  T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};
  const s0=seg.s+300,car={s:s0-400,d:1.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
  const semi=T.spawn(s0,1,KINDS.find(k=>k[0]==='semi'&&k[1]==='box'),true);
  assert.equal(semi.lane,1,'tır sağ şeritte doğmalı');
  // önüne duran araç koy
  const obs=T.spawn(s0+65,1,KINDS.find(k=>k[0]==='sedan'),true);obs.lane=1;obs.d=1.5*3.5;T.hitBy(obs);obs.free.vx=obs.free.vz=0;
  let wentLeft=false,returnedRight=false;
  for(let i=0;i<60*20;i++){
    T.update(1/20,car,{});
    if(semi.lane===0)wentLeft=true;
    if(wentLeft&&semi.s>obs.s+30&&semi.lane===1){returnedRight=true;break}
  }
  assert(wentLeft,'engel karşısında sola çıkmadı');assert(returnedRight,'engeli geçince sağ şeride dönmedi');
  // şerit artışı (1 -> 2)
  const inc=road.lanePlan.find((p,i)=>i>0&&road.lanePlan[i-1].R===1&&p.R===2&&p.s>2000);
  if(inc){
    const T2=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});
    T2.density=0;T2.next=T2.jamAt=1e9;T2.board=()=>{};
    const bus=T2.spawn(inc.s-40,1,KINDS.find(k=>k[0]==='bus'),true);
    for(let i=0;i<40*20;i++)T2.update(1/20,{s:inc.s-300,d:1.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0},{});
    assert.equal(bus.lane,1,'şerit artınca otobüs sağ şeride geçmedi');
  }
  // şerit azalışı (2 -> 1): güvenle birleşir, yoldan çıkmaz
  const dec=road.lanePlan.find((p,i)=>i>0&&road.lanePlan[i-1].R===2&&p.R===1&&p.s>2000);
  if(dec){
    const T3=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),w:{},cover:0,wet:0,green:()=>true},{});
    T3.density=0;T3.next=T3.jamAt=1e9;T3.board=()=>{};
    const trk=T3.spawn(dec.s-140,1,KINDS.find(k=>k[0]==='semi'&&k[1]==='box'),true);
    assert.equal(trk.lane,1,'daralma öncesi sağ şeritte olmalı');
    for(let i=0;i<40*20;i++)T3.update(1/20,{s:dec.s-400,d:1.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0},{});
    assert.equal(trk.lane,0,'şerit azalınca tır güvenle sol şeride birleşmedi');
    assert(!trk.free,'şerit daralmasında tır kaza yapmamalı');
  }
}

// 4) Çok oyunculu: SURUM=4 eski istemciyi reddeder; yeni modeller ağda doğru modelle kurulur
assert.equal(SURUM,4);
const posta=[],hat=new Map();class Ag{constructor(i){this.i=i;hat.set(i,this)}yolla(m,k=null){const s=JSON.stringify(m);for(const[j]of hat)if(j!==this.i&&(this.i===0?(k===null||k===j):j===0))posta.push([j,this.i,s])}at(){}kes(){}}
const dagit=()=>{while(posta.length){const[j,k,s]=posta.shift();hat.get(j)?.gelen(k,JSON.parse(s))}};
const O0=new Oda(new Ag(0),{ad:'Kurucu'}),O1=new Oda(new Ag(1),{ad:'Konuk'});O0.kurul();
let retN=null;O1.red=n=>retN=n;hat.get(0).gelen(1,{t:'selam',ad:'Eski',v:3});dagit();assert.equal(retN,'surum');
O1.selam();dagit();dagit();assert.equal(O1.no,1);
const G=[];[O0,O1].forEach((o,i)=>o.basla=y=>{const road=new Road(y.seed,60800,''),s=3000-i*20,p=road.pose(s,1.75,{}),car={...p,s,d:1.75,v:20,vf:20,fwdRoad:20,vx:0,vz:0,r:0,W:1.76,L:4.4,sig:0,road:p,hp:1};
  const T=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),cols:()=>[],cover:0},{});T.density=0;T.board=()=>{};
  G[i]={traffic:T,car,road,sky:{t:.4,type:'clear'},walk:{mode:'drive'},inp:{}};o.bagla(G[i])});
O0.baslat({seed:9,town:'',len:60});dagit();
const testModels=[['mixer',0],['midibus',0],['citycar',0],['fastback',0],['big4x4',0],['crewpickup',0],['boxvan',0],['flatbed',0],['minibus',0],['semi','reefer'],['semi','container'],['semi','carrier']];
testModels.forEach(([k,tr],idx)=>{const kd=KINDS.find(q=>q[0]===k&&(q[1]||0)===tr);assert(kd,'tür yok '+k+'/'+tr);const v=G[0].traffic.spawn(3040+idx*35,1,kd,true);assert(v,'spawn '+k)});
for(let i=0;i<6;i++){saat+=.2;O1.kare(.1,'play');O0.kare(.1,'play');dagit()}
O1.kare(.1,'play');
for(const[k,tr]of testModels){
  const rv=G[1].traffic.v.find(v=>v.uz&&v.k===k&&(v.kind[1]||0)===tr);
  assert(rv,'çok oyunculuda eksik model: '+k+'/'+tr);
  if(tr)assert(rv.tr&&rv.tm,'çok oyunculuda dorse yok: '+k+'/'+tr);
}
console.log('tamam');process.exit();
