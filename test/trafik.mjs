// node test/trafik.mjs — sürücü karakterleri, durağa/benzinliğe girip çıkma, dolmuş/otobüs durağı, kar küreme aracı, daralma kuyruğu ve 5 tohum x 20 dk güvenlik simülasyonu
import assert from 'node:assert';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
let saat=300;Object.defineProperty(globalThis,'performance',{value:{now:()=>saat*1000}});globalThis.setInterval=()=>0;console.warn=()=>{};
const {Road}=await import('../js/road.js');
const {Traffic}=await import('../js/traffic.js');
const {KINDS}=await import('../js/models.js');
const {U}=await import('../js/geo.js');
const {Oda,SURUM}=await import('../js/oda.js');

const kind=k=>KINDS.find(q=>q[0]===k);
const setSeed=s=>{let rs=s;Math.random=()=>(rs=(rs*16807)%2147483647)/2147483647};
function makeWorld(road,w={}){
  const live=new Map(),plows=[];
  const world={
    road,live,plows,chunks:new Map(),w:{rain:0,snow:0,fog:0,cloud:0,...w},cover:w.cover||0,wet:w.wet||0,
    cols:()=>[],
    plowed(s,d){for(const q of plows)if(s>=q.s0&&s<=q.s1&&Math.abs(d-q.d)<=q.hw)return 1;return 0},
    green(e,dir,t){const l=live.get(e.id);if(l?.q)return l.q.phase==='go'&&l.q.dir===dir;const u=(t+e.id*13)%44;return dir>0?u<14:u>=22&&u<36},
    sync(s){for(const e of road.events){const near=Math.abs(e.s0-s)<1400&&!e.cleared;if(near&&!live.has(e.id))live.set(e.id,{e,col:[],busy:false});else if(!near&&live.has(e.id))live.delete(e.id)}}
  };
  return world;
}
const findStraight=(road,len,from=1000)=>{
  for(let s=from;s<55000;s+=20){
    if(road.events.some(e=>e.s1>s-350&&e.s0<s+len+350))continue;
    let ok=true;for(let x=-120;ok&&x<len;x+=8){const p=road.at(s+x,{});ok=p.R===1&&p.L===1&&!p.tun&&!p.bd&&!p.j&&p.urban<.1&&Math.abs(p.k)<1/240}
    if(ok)return s;
  }
  assert.fail('düz 1+1 yol bulunamadı');
};

// 1) SÜRÜCÜ KARAKTERLERİ: 5 karakter ayırt edilebilir (hız, takip, fren/tepki, sinyal, şerit ortalama, sollama cesareti)
{
  setSeed(42);
  const road=new Road(31,60800);road.ensure(62000);
  const world=makeWorld(road);
  const T=new Traffic({add(){},remove(){}},road,world,{});T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};
  const s0=findStraight(road,650);
  const counts={sakin:0,normal:0,aceleci:0,dalgin:0,acemi:0},multSum={sakin:0,normal:0,aceleci:0,dalgin:0,acemi:0},wobSum={sakin:0,normal:0,aceleci:0,dalgin:0,acemi:0};
  for(let i=0;i<150;i++){
    const v=T.make(kind('sedan'));T.kur(v,s0+i*2,1,0);v.mult*=v.spdMul;
    assert(v.tip in counts,'bilinmeyen karakter: '+v.tip);
    counts[v.tip]++;multSum[v.tip]+=v.mult;wobSum[v.tip]+=v.wobA;
  }
  for(const k of Object.keys(counts))assert(counts[k]>=6,'karakter yeterince çıkmadı: '+k+'='+counts[k]);
  const avgM=k=>multSum[k]/counts[k],avgW=k=>wobSum[k]/counts[k];
  assert(avgM('aceleci')>avgM('normal')&&avgM('normal')>avgM('sakin')&&avgM('normal')>avgM('acemi'),'hız sırası bozuk');
  assert(avgW('dalgin')>avgW('normal')&&avgW('acemi')>avgW('sakin'),'şerit salınımı ayırt edilmiyor');

  // Sinyal alışkanlığı: dalgın bazen unutur ya da uzun açık bırakır; sakin/normal/acemi düzenli verir
  const sigRate={},longSig={};
  for(const tip of['sakin','normal','aceleci','dalgin','acemi']){
    let gave=0,longs=0;
    for(let i=0;i<120;i++){
      const v=T.make(kind('sedan'));T.kur(v,s0,1,0);v.tip=tip;v.reck=tip==='aceleci';v.sig=0;v.sigT=0;
      T.sig(v,1,1.4,false);
      if(v.sig===1)gave++;
      if(v.sigT>=7)longs++;
    }
    sigRate[tip]=gave/120;longSig[tip]=longs;
  }
  assert.equal(sigRate.sakin,1,'sakin sinyal atlamamalı');
  assert.equal(sigRate.normal,1,'normal sinyal atlamamalı');
  assert(sigRate.dalgin<.85&&sigRate.dalgin>.2,'dalgın bazen sinyal unutmalı: '+sigRate.dalgin);
  assert(longSig.dalgin>5,'dalgın bazen sinyali açık unutmalı: '+longSig.dalgin);

  // Takip mesafesi + tepki/fren + şerit ortalama: her karakter 14 m/s öndekini izler
  const gaps={},biases={},lagErr={};
  for(const tip of['sakin','normal','aceleci','dalgin','acemi']){
    const T2=new Traffic({add(){},remove(){}},road,makeWorld(road),{});T2.density=0;T2.next=T2.jamAt=1e9;T2.board=()=>{};T2.planStop=()=>{};
    const lead=T2.spawn(s0+65,1,kind('sedan'),true);
    const fol=T2.spawn(s0+20,1,kind('sedan'),true);
    fol.tip=tip;fol.ag=tip==='aceleci'?.9:tip==='sakin'?.15:tip==='acemi'?.18:.5;fol.reck=tip==='aceleci';
    fol.bias=tip==='aceleci'?-.14:tip==='acemi'?.18:0;fol.wobA=tip==='dalgin'?.27:tip==='sakin'?.05:.1;
    fol.react=tip==='dalgin'?.42:tip==='acemi'?.28:tip==='aceleci'?.08:.16;
    fol.mult=1.2;fol.v=14;lead.v=14;T2.oppFree=()=>false; // sollama kapalı: yalnız takip ölçülür
    const car={s:s0-200,d:8,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
    for(let i=0;i<20*20;i++){lead.v=14;lead.d=1.75;car.s=fol.s-180;T2.update(1/20,car,{})}
    gaps[tip]=lead.s-fol.s-lead.L;biases[tip]=fol.d-1.75;
    // ani yavaşlamada tepki gecikmesi (pVel - gerçek hız)
    lead.v=6;T2.update(1/20,car,{});T2.update(1/20,car,{});
    lagErr[tip]=Math.max(0,(fol.pVel??6)-6);
  }
  assert(gaps.acemi>gaps.normal&&gaps.sakin>gaps.normal&&gaps.normal>gaps.aceleci,'takip mesafesi sırası: '+JSON.stringify(gaps));
  assert(biases.acemi>biases.aceleci+.15,'şerit ortalama farkı yok');
  assert(lagErr.dalgin>lagErr.aceleci+.5,'dalgın tepki gecikmesi belirgin olmalı: '+JSON.stringify(lagErr));

  // Sollama cesareti: 10 m/s yavaş araç, 240 m ileride karşı araç -> aceleci sollar, sakin/acemi beklemede kalır
  const passed={};
  for(const tip of['aceleci','sakin','acemi']){
    const T3=new Traffic({add(){},remove(){}},road,makeWorld(road),{});T3.density=0;T3.next=T3.jamAt=1e9;T3.board=()=>{};
    const slow=T3.spawn(s0+55,1,kind('truck'),true);slow.mult=.42;slow.v=9.5;
    const f=T3.spawn(s0+34,1,kind('sedan'),true);f.tip=tip;f.ag=tip==='aceleci'?.92:.15;f.reck=tip==='aceleci';f.mult=tip==='aceleci'?1.15:.9;f.v=18;f.think=0;
    const opp=T3.spawn(s0+380,-1,kind('sedan'),true);opp.v=15;
    const car={s:s0-400,d:8,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
    let didOt=false;
    for(let i=0;i<5*20;i++){slow.v=9.5;T3.update(1/20,car,{});if(f.ot)didOt=true}
    passed[tip]=didOt;
  }
  assert(passed.aceleci,'aceleci sollamalı');
  assert(!passed.sakin&&!passed.acemi,'sakin/acemi riske girmemeli');
  console.log('1) karakterler tamam:',JSON.stringify(counts),'bosluk:',Object.fromEntries(Object.entries(gaps).map(([k,v])=>[k,+v.toFixed(1)])));
}

// 2) DURAĞA / BENZİNLİĞE GİRİP ÇIKAN ARAÇLAR + OYUNCUYU KAPATMAMA
{
  setSeed(77);
  const road=new Road(31,60800);road.ensure(20000);
  const st=road.stations[0];assert(st,'benzinlik yok');
  const T=new Traffic({add(){},remove(){}},road,makeWorld(road),{});T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};
  const v=T.spawn(st.s0-90,1,kind('sedan'),true);assert(v);
  const pSt=road.at(st.s0+64,{}),info=T.stopSlots(st,true,pSt.hr);
  // Oyuncu birinci pompa şeridinde (hr+7.75): slotFree reddetmeli, AI karşı pompa şeridini (hr+13.25) seçmeli
  const car={s:st.s0+64,d:pSt.hr+7.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
  const cp=road.pose(car.s,car.d,{});Object.assign(car,{h:cp.h,x:cp.x,z:cp.z});
  assert.equal(T.slotFree(st,info.slots[1],v,car,true),false,'oyuncu pompası dolu görünmeli');
  const freeSlots=info.slots.filter(sl=>T.slotFree(st,sl,v,car,true));
  assert(freeSlots.length>0&&freeSlots.every(sl=>Math.abs(sl.d-car.d)>3),'boş karşı pompa bulunmalı');
  v.stPlan={st,isSt:true,slot:freeSlots[0],enterS:info.enterS,exitS:info.exitS,padEnd:info.padEnd,sc:info.sc,phase:'in',wait:0,outT:0,inT:0};
  // Arkasında normal trafik aracı: durağa giren araç onu kilitlememeli
  const behind=T.spawn(st.s0-125,1,kind('hatch'),true);
  let sawInSig=false,sawPark=false,sawOutSig=false,exited=false,minCarDist=1e9;
  for(let i=0;i<75*15;i++){
    T.update(1/15,car,{});
    if(v.stPlan?.phase==='in'&&v.sig===-1)sawInSig=true;
    if(v.stPlan?.phase==='park'&&v.park&&v.d>pSt.hr+4)sawPark=true;
    if(v.stPlan?.phase==='out'&&v.sig===1)sawOutSig=true;
    if(sawPark&&!v.stPlan&&v.s>st.s1&&v.d<pSt.hr+.5){exited=true;break}
    minCarDist=Math.min(minCarDist,Math.hypot(v.s-car.s,v.d-car.d));
  }
  assert(sawInSig,'benzinliğe girerken sağ sinyal vermedi');
  assert(sawPark,'pompaya yanaşıp durmadı');
  assert(sawOutSig,'çıkarken sol sinyal vermedi');
  assert(exited,'benzinlikten yola dönmedi');
  assert(minCarDist>3.2,'oyuncunun pompasına fazla yaklaştı: '+minCarDist.toFixed(1));
  assert(behind.s>st.s1+40,'arkadaki araç kilitlendi');
  // Yol üstü market/durak testi
  const stop=road.stops.find(s=>s.type!=='parking'&&s.s0>2000);assert(stop,'yol üstü durak yok');
  const v2=T.spawn(stop.s0-80,1,kind('wagon'),true);assert(v2);
  const p2=road.at(stop.s0+28,{}),inf2=T.stopSlots(stop,false,p2.hr);
  v2.stPlan={st:stop,isSt:false,slot:inf2.slots[0],enterS:inf2.enterS,exitS:inf2.exitS,padEnd:inf2.padEnd,sc:inf2.sc,phase:'in',wait:0,outT:0,inT:0};
  const farCar={s:stop.s0-250,d:8,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
  let p2Park=false,p2Out=false;
  for(let i=0;i<70*15;i++){T.update(1/15,farCar,{});if(v2.stPlan?.phase==='park')p2Park=true;if(p2Park&&!v2.stPlan&&v2.s>stop.s1){p2Out=true;break}}
  assert(p2Park&&p2Out,'yol üstü durağa girip çıkamadı');
  console.log('2) benzinlik/durak tamam (oyuncu mesafesi '+minCarDist.toFixed(1)+' m)');
}

// 3) DOLMUŞ VE OTOBÜS: yalnız uygun yerde durur (viraj/kavşak/tünel/köprüde durmaz), dörtlü+kapı açar, sonra sinyalle kalkar
{
  setSeed(99);
  const road=new Road(31,60800);road.ensure(62000);
  const T=new Traffic({add(){},remove(){}},road,makeWorld(road),{});T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};
  // Tehlikeli yerler reddedilmeli
  const tun=road.tunnels[0];if(tun)assert.equal(T.busStopSafe((tun.s0+tun.s1)/2,1),false,'tünelde durmamalı');
  const br=road.bridges[0];if(br)assert.equal(T.busStopSafe((br.s0+br.s1)/2,1),false,'köprüde durmamalı');
  const jn=road.juncs[0];if(jn)assert.equal(T.busStopSafe(jn.s,1),false,'kavşakta durmamalı');
  const crv=road.pts.find(p=>p.s>1000&&Math.abs(p.k)>1/180);if(crv)assert.equal(T.busStopSafe(crv.s,1),false,'keskin virajda durmamalı');
  const rural=road.pts.find(p=>p.s>2000&&p.urban<.1);if(rural)assert.equal(T.busStopSafe(rural.s,1),false,'kırsalda durmamalı');
  // Uygun köy/şehir busStop noktası bul
  let bsS=null;
  for(let i=100;i<road.pts.length-100;i++){if(i%50===4&&T.busStopSafe(i*4,1)){bsS=i*4;break}}
  assert(bsS,'uygun dolmuş durağı noktası bulunamadı');
  const dlm=T.spawn(bsS-75,1,kind('dolmus'),true);assert(dlm);
  const behind=T.spawn(bsS-105,1,kind('sedan'),true);
  dlm.bs={s:bsS,phase:'in',wait:5.5,outT:0,inT:0};
  const car={s:bsS-200,d:8,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
  let sawStop=false,sawHzDoor=false,sawOutSig=false,resumed=false,crashes=0;
  T.sound=k=>{if(k==='crash')crashes++};
  for(let i=0;i<45*15;i++){
    T.update(1/15,car,{});
    if(dlm.bs?.phase==='stop'){sawStop=true;if(dlm.hz>0&&dlm.doorOpen&&dlm.park)sawHzDoor=true}
    if(dlm.bs?.phase==='out'&&dlm.sig===1)sawOutSig=true;
    if(sawStop&&!dlm.bs&&dlm.s>bsS+18&&dlm.v>5){resumed=true;if(behind.s>bsS+12)break}
  }
  assert(sawStop&&sawHzDoor,'dolmuş durakta dörtlü+kapı ile durmadı');
  assert(sawOutSig&&resumed,'dolmuş sinyalle yeniden kalkmadı');
  assert.equal(crashes,0,'dolmuş durağında çarpışma');
  assert(behind.s>bsS+10,'arkadaki araç takılı kaldı');
  console.log('3) dolmuş durağı tamam (s='+bsS+')');
}

// 4) KAR KÜREME ARACI: yalnız yoğun karda çıkar, sağ şeritte kalır, geçtiği şeridi temizler, tek şeritte yol verir, çok oyunculu uyumlu
{
  setSeed(123);
  const road=new Road(31,60800);road.ensure(62000);
  // Açık ve yağmurlu havada asla çıkmaz
  for(const w of[{rain:0,snow:0,cover:0},{rain:1,snow:0,cover:0,wet:1}]){
    const T=new Traffic({add(){},remove(){}},road,makeWorld(road,w),{});T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};T.plowT=0;
    const car={s:3000,d:1.75,W:1.76,v:15,fwdRoad:15,h:0,x:0,z:0};
    for(let i=0;i<300;i++){T.plowT=-1;T.guests(1,car)}
    assert.equal(T.v.filter(v=>v.k==='plow').length,0,'karsız havada küreme aracı çıktı');
  }
  // Yoğun karda çıkar
  const snowW=makeWorld(road,{snow:.85,cover:.85});
  const T=new Traffic({add(){},remove(){}},road,snowW,{});T.density=0;T.next=T.jamAt=1e9;T.board=()=>{};T.plowT=-1;
  const car={s:3000,d:1.75,W:1.76,v:15,fwdRoad:15,h:0,x:0,z:0};
  for(let i=0;i<20&&!T.v.some(v=>v.k==='plow');i++){T.plowT=-1;car.s=3000+i*120;T.guests(1,car)}
  const pl=T.v.find(v=>v.k==='plow');assert(pl,'yoğun karda küreme aracı çıkmadı');
  assert(pl.heavy&&pl.keepRight,'küreme aracı ağır/sağ şerit kuralına uymalı');
  // Sürüş: ağır gider ve geçtiği şeridi world.plowed / uPlow0 ile temizler
  const sStart=pl.s;
  for(let i=0;i<12*15;i++)T.update(1/15,{...car,s:pl.s-40,d:8,v:0,fwdRoad:0},{});
  assert(pl.v<=12.5,'küreme aracı fazla hızlı: '+pl.v.toFixed(1));
  assert(Math.abs(pl.s-sStart)>40,'küreme aracı ilerlemedi');
  const midS=(sStart+pl.s)/2;
  assert.equal(snowW.plowed(midS,pl.d),1,'küreme aracının geçtiği şerit temizlenmedi');
  assert(U.uPlow0.value.y>U.uPlow0.value.x,'uPlow0 üniformu güncellenmedi');
  // Tek şeritte arkadan araç gelince sağa yanaşıp yol verir
  const s1=findStraight(road,500,4000);
  const T2=new Traffic({add(){},remove(){}},road,makeWorld(road,{snow:.9,cover:.9}),{});T2.density=0;T2.next=T2.jamAt=1e9;T2.board=()=>{};
  const p2=T2.spawn(s1+40,1,kind('plow'),true);p2.pyCd=0;
  const carBehind={s:s1+18,d:1.75,W:1.76,v:14,fwdRoad:14,h:0,x:0,z:0};
  let yielded=false;
  for(let i=0;i<10*15;i++){carBehind.s=p2.s-18;T2.update(1/15,carBehind,{});if(p2.pyT>0&&p2.d>2.25&&p2.sig===-1)yielded=true}
  assert(yielded,'küreme aracı tek şeritte sağa yanaşıp yol vermedi');
  // Çok oyunculu: SURUM=5 korunur, küreme aracı ve duraktaki dolmuş uzakta doğru görünür
  assert.equal(SURUM,5);
  const posta=[],hat=new Map();class Ag{constructor(i){this.i=i;hat.set(i,this)}yolla(m,k=null){const s=JSON.stringify(m);for(const[j]of hat)if(j!==this.i&&(this.i===0?(k===null||k===j):j===0))posta.push([j,this.i,s])}at(){}kes(){}}
  const dagit=()=>{while(posta.length){const[j,k,s]=posta.shift();hat.get(j)?.gelen(k,JSON.parse(s))}};
  const O0=new Oda(new Ag(0),{ad:'K'}),O1=new Oda(new Ag(1),{ad:'G'});O0.kurul();O1.selam();dagit();dagit();
  const G=[];[O0,O1].forEach((o,i)=>o.basla=y=>{const rd=new Road(y.seed,60800,''),s=3000-i*20,p=rd.pose(s,1.75,{}),c={...p,s,d:1.75,v:15,vf:15,fwdRoad:15,vx:0,vz:0,r:0,W:1.76,L:4.4,sig:0,road:p,hp:1};
    const tr=new Traffic({add(){},remove(){}},rd,makeWorld(rd,{snow:.8,cover:.8}),{});tr.density=0;tr.board=()=>{};
    G[i]={traffic:tr,car:c,road:rd,sky:{t:.4,type:'snow'},walk:{mode:'drive'},inp:{}};o.bagla(G[i])});
  O0.baslat({seed:9,town:'',len:60});dagit();
  const mpPlow=G[0].traffic.spawn(3045,1,kind('plow'),true);mpPlow.sig=-1;
  const mpBus=G[0].traffic.spawn(3085,1,kind('dolmus'),true);mpBus.park=true;mpBus.hz=1;mpBus.v=0;
  for(let i=0;i<6;i++){saat+=.2;O1.kare(.1,'play');O0.kare(.1,'play');dagit()}
  O1.kare(.1,'play');
  const rPlow=G[1].traffic.v.find(v=>v.uz&&v.k==='plow');
  const rBus=G[1].traffic.v.find(v=>v.uz&&v.k==='dolmus');
  assert(rPlow&&rPlow.sig===-1,'çok oyunculuda küreme aracı/sinyali eksik');
  assert(rBus&&rBus.park&&rBus.hz>0,'çok oyunculuda dolmuş duruşu/dörtlüsü eksik');
  console.log('4) kar küreme & çok oyunculu tamam');
}

// 5) DARALMA SIRA YÖNETİMİ (tohum 758078811, home 60800: kaya 32610, arıza ~37067, çalışma ~45809)
{
  const road=new Road(758078811,60800);road.ensure(62000);
  const DT=1/12;
  for(const targetS of[32610,37067,45809]){
    const ev=road.events.find(e=>Math.abs(e.s0-targetS)<120);assert(ev,'olay yok '+targetS);
    setSeed(targetS+19);
    const world=makeWorld(road);world.sync(ev.s0);
    const T=new Traffic({add(){},remove(){}},road,world,{});T.density=17;T.next=T.jamAt=1e9;T.board=()=>{};
    let cr=0;T.sound=k=>{if(k==='crash')cr++};
    const car={s:ev.s0-55,d:8.5,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
    for(let i=0;i<4;i++){T.spawn(ev.s0-96-i*16,1,KINDS[i%10],true);T.spawn(ev.s1+96+i*16,-1,KINDS[(i+3)%10],true)}
    let maxRedP=0,maxRedM=0,redP=0,redM=0,passP=0,passM=0;
    const seen=new Set();
    for(let k=0;k<180/DT;k++){
      T.update(DT,car,{});
      const q=world.live.get(ev.id)?.q;
      if(q){
        redP=q.waitP>0&&!(q.phase==='go'&&q.dir>0)?redP+DT:0;
        redM=q.waitM>0&&!(q.phase==='go'&&q.dir<0)?redM+DT:0;
        maxRedP=Math.max(maxRedP,redP);maxRedM=Math.max(maxRedM,redM);
      }
      for(const v of T.v){const ps=v.dir>0?v.s>ev.s1+5:v.s<ev.s0-5;if(ps&&!seen.has(v.id)){seen.add(v.id);if(v.dir>0)passP++;else passM++}}
    }
    assert.equal(cr,0,'daralmada çarpışma: '+ev.type);
    assert(passP>=8&&passM>=8,'iki yön de akmalı: '+ev.type+' '+passP+'/'+passM);
    assert(maxRedP<=35&&maxRedM<=35,'kırmızı bekleme >35 sn: '+ev.type+' '+maxRedP.toFixed(1)+'/'+maxRedM.toFixed(1));
    // Oyuncu kuyruktayken önündeki araçlar ilerler
    setSeed(targetS+29);
    const w2=makeWorld(road);w2.sync(ev.s0);
    const T2=new Traffic({add(){},remove(){}},road,w2,{});T2.density=0;T2.next=T2.jamAt=1e9;T2.board=()=>{};
    const v1=T2.spawn(ev.s0-96,1,KINDS[0],true),v2=T2.spawn(ev.s0-114,1,KINDS[1],true);
    for(let i=0;i<4;i++)T2.spawn(ev.s1+96+i*16,-1,KINDS[(i+3)%10],true);
    const qCar={s:ev.s0-130,d:1.75,W:1.76,v:0,fwdRoad:0,h:0,x:0,z:0};
    let cleared1=false,cleared2=false;
    for(let k=0;k<55/DT;k++){
      if(qCar.s<ev.s0-68&&v2.s-qCar.s>14){qCar.v=Math.min(10,qCar.v+3*DT);qCar.s+=qCar.v*DT;qCar.fwdRoad=qCar.v}else{qCar.v=0;qCar.fwdRoad=0}
      const cp=road.pose(qCar.s,qCar.d,{});Object.assign(qCar,{h:cp.h,x:cp.x,z:cp.z});
      T2.update(DT,qCar,{});
      if(v1.s>ev.s1+5)cleared1=true;if(v2.s>ev.s1+5)cleared2=true;
    }
    assert(cleared1&&cleared2,'oyuncu kuyruktayken önündeki ilerlemedi: '+ev.type);
    console.log(`5) daralma ${ev.type} s=${ev.s0|0}: maxKirmizi=${maxRedP.toFixed(1)}s/${maxRedM.toFixed(1)}s gecen=${passP}/${passM} carpisma=0`);
  }
}

// 6) 5 TOHUM x 20 DAKİKA SİMÜLASYON (önceki sürüm baz: carpisma=3, kilit60=161)
{
  const SEEDS=[11,31,101,777,758078811],DT=1/8;
  let totCrash=0,totLock60=0;
  for(const seed of SEEDS){
    setSeed(seed*13+7);
    const road=new Road(seed,60800);road.ensure(62000);
    const world=makeWorld(road);
    const T=new Traffic({add(){},remove(){}},road,world,{});
    T.density=26;T.next=1e9;T.jamAt=1e9;T.board=()=>{};
    let crashes=0,locks=0;const lockedIds=new Set();
    T.sound=k=>{if(k==='crash')crashes++};
    const car={s:1200,d:1.75,W:1.76,v:18,fwdRoad:18,h:0,x:0,z:0};
    world.sync(car.s);T.fill(car);
    for(let step=0;step<1200/DT;step++){
      const p=road.at(car.s,{}),D=p.R<.9?0:1.75;car.d=D+(road.shift?.(car.s)||0);
      let g=1e9,u=0;for(const o of T.v)if(o.dir>0&&!o.free&&Math.abs(o.d-D)<2.4&&o.s>car.s&&o.s-car.s-o.L<g){g=o.s-car.s-o.L;u=o.v}
      const lim=road.limitAt(car.s)/3.6,want=Math.min(lim,Math.max(0,u+(g-12)*.4));
      car.v=Math.max(0,car.v+Math.max(-6*DT,Math.min(2.5*DT,want-car.v)));
      car.s+=car.v*DT;if(car.s>55000){car.s=1400;for(const v of[...T.v])T.remove(v);world.sync(car.s);T.fill(car)}
      const po=road.pose(car.s,car.d,{});Object.assign(car,{fwdRoad:car.v,h:po.h,x:po.x,z:po.z});
      if(step%10===0)world.sync(car.s);
      T.update(DT,car,{sig:0,flash:false,horn:false});
      for(const v of T.v){if(v.free||v.park)continue;if((v.still||0)>60&&!lockedIds.has(v.id)){lockedIds.add(v.id);locks++}}
    }
    totCrash+=crashes;totLock60+=locks;
  }
  console.log(`6) 5x20dk sim: carpisma=${totCrash} (baz<=3) kilit60=${totLock60} (baz<=161)`);
  assert(totCrash<=3,'çarpışma bazdan fazla: '+totCrash);
  assert(totLock60<=161,'60 sn üzeri kilitlenme bazdan fazla: '+totLock60);
}
console.log('tamam');process.exit();
