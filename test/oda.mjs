// node test/oda.mjs — çok oyunculu oda: her aracın tek sahibi var, kopyalar tutuyor, ayrılanın araçları miras kalıyor, bozuk ileti oyunu durdurmuyor
import assert from 'node:assert';
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
let saat=100;Object.defineProperty(globalThis,'performance',{value:{now:()=>saat*1000}});globalThis.setInterval=()=>0;console.warn=()=>{};
const{Oda}=await import('../js/oda.js'),{Road}=await import('../js/road.js'),{Traffic}=await import('../js/traffic.js'),{kodOk,kodYap}=await import('../js/ag.js');
for(let i=0;i<50;i++){const k=kodYap();assert.equal(kodOk(k),k);assert.equal(kodOk(' '+k.toLowerCase()+' '),k)}assert.equal(kodOk('AB'),null);assert.equal(kodOk('<b>AB'),null);
// sahte bağlantı: 60 ms gecikme, sıra karışabilir
const posta=[],hat=new Map();class Ag{constructor(i){this.i=i;hat.set(i,this)}yolla(m,k=null,haric=null){const s=JSON.stringify(m);for(const[j]of hat)if(j!==this.i&&(this.i===0?(k===null||k===j)&&j!==haric:j===0))posta.push([saat+.04+Math.random()*.04,j,this.i,s])}at(){}kes(){}}
const dagit=()=>{for(let i=0;i<posta.length;i++)if(posta[i][0]<=saat){const[,j,k,s]=posta.splice(i--,1)[0];hat.get(j)?.gelen(k,JSON.parse(s))}};
const O=[0,1,2].map(i=>new Oda(new Ag(i),{ad:'O'+i})),G=[];O[0].kurul();O[1].selam();saat+=.2;dagit();saat+=.2;dagit();O[2].selam();for(let i=0;i<4;i++){saat+=.2;dagit()}
assert.deepEqual(O.map(o=>o.no),[0,1,2]);assert.deepEqual(O[2].liste().map(p=>p.ad),['O0','O1','O2']);
O.forEach((o,i)=>o.basla=y=>{const road=new Road(y.seed,60800,''),s=3000-i*40,p=road.pose(s,1.75,{}),car={...p,s,d:1.75,v:20,vf:20,fwdRoad:20,vx:0,vz:0,r:0,W:1.76,L:4.4,sig:0,road:p,hp:1};const T=new Traffic({add(){},remove(){}},road,{live:new Map(),chunks:new Map(),cols:()=>[],cover:0},{});T.density=17;T.unseen=()=>true;T.board=()=>{};
  const g=G[i]={traffic:T,car,road,sky:{t:.4,type:i?'rain':'clear'},walk:{mode:'drive'},inp:{}};o.bagla(g);T.fill(car)});
O[0].baslat({seed:5,town:'',len:60});
const adim=(n,f)=>{for(let k=0;k<n*30;k++){saat+=1/30;dagit();G.forEach((g,i)=>{if(!hat.has(i))return;const c=g.car;c.s+=c.v/30;Object.assign(c,g.road.pose(c.s,1.75,{}));c.vx=Math.sin(c.h)*c.v;c.vz=Math.cos(c.h)*c.v;c.road=g.road.at(c.s,{});O[i].kare(1/30,'play');g.traffic.update(1/30,c,g.inp)});f?.()}};
const sahip=()=>{const m=new Map();G.forEach((g,i)=>{if(hat.has(i))for(const v of g.traffic.v)if(!v.uz&&!v.oy)m.set(v.id,[...(m.get(v.id)||[]),i])});return m};
adim(12);let cift=0,kare=0,fark=0,n=0;adim(60,()=>{kare++;for(const l of sahip().values())if(l.length>1)cift++;for(const v of G[1].traffic.v)if(v.uz){const a=G[v.uz.k]?.traffic.v.find(o=>o.id===v.id&&!o.uz);if(a&&Math.abs(a.s-G[1].car.s)<200&&!a.free){fark+=Math.abs(a.s-v.s);n++}}});
console.log('araç',G.map(g=>g.traffic.v.filter(v=>!v.oy).length),'çift sahip kare',cift,'/',kare,'kopya farkı m',(fark/n).toFixed(2));assert(cift<kare*.05);assert(n>500&&fark/n<1.5);
assert(G.every(g=>g.traffic.v.filter(v=>!v.oy).length<34),'trafik katlanmasın');
G.forEach((g,i)=>{for(const v of g.traffic.v)if(v.oy)assert(Math.hypot(v.P.x-G[v.oy.no].car.x,v.P.z-G[v.oy.no].car.z)<2.5,'arkadaş konumu')});
assert.equal(G[1].sky.hava,'clear');assert(Math.abs(G[2].traffic.t-G[0].traffic.t)<.4);
// çarpan sahiplenir
const u=G[2].traffic.v.find(v=>v.uz&&!v.free);G[2].traffic.hitBy(u);assert(!u.uz);adim(1);assert.deepEqual(sahip().get(u.id),[2]);
// aynı araca aynı anda iki kişi çarpar: sahipsiz kalmaz
const w=G[1].traffic.v.find(v=>v.uz?.k===0&&!v.free&&G[2].traffic.v.some(q=>q.id===v.id&&q.uz));if(w){G[1].traffic.hitBy(w);G[2].traffic.hitBy(G[2].traffic.v.find(q=>q.id===w.id));adim(1);assert.deepEqual(sahip().get(w.id),[1])}
// bozuk iletiler
for(const m of[null,5,'x',{},{t:'a',l:[[NaN]],z:1},{t:'a',l:[[1,999,0,3e3,0,1,0,0,0,0,0]],z:saat},{t:'d',p:[1,2],z:saat},{t:'al',i:{},o:1},{t:'al',i:[1],o:77},{t:'ez',e:['a'],i:3},{t:'yok',z:'q'},{t:'d',p:[0,0,0,0,0,0,0,0,0,0,0,0,10],e:'length',z:saat+1},{t:'d',p:[0,0,0,0,0,0,0,0,0,0,0,0,10],q:'x',z:saat+1},{t:'d',p:[0,0,0,0,0,0,0,0,0,0,0,0,10,1e12],z:saat+1},{t:'liste',l:[]},{t:'d',p:[0,0,0,0,0,0,0,0,0,0,0,0,1e12],z:saat+9},{t:'a',l:[[1,1,0,1e12,0,1,0,0,0,0,0]],z:saat+9}])O[0].al(1,m);O[1].al(0,{t:'liste',l:'x'});adim(1);assert.equal(O[0].kisi.size,3);
// arkadaşının arabasına binen trafik sahibi olmaz, inince yeniden olur; dolu koltuk herkeste dolu görünür
O[1].bindi={no:0,k:0,q:0,p:[0,0,0,0,0,0,G[1].car.s],ezik:[]};adim(2);assert.deepEqual(O[2].etkin(),[0,2]);assert(O[2].koltukDolu(0,0)&&!O[2].koltukDolu(0,1));assert(![...sahip().values()].flat().includes(1));O[1].bindi=null;adim(2);assert.deepEqual(O[2].etkin(),[0,1,2]);
// konuk gidince araçları ortada kalmaz
const o1=G[1].traffic.v.filter(v=>!v.uz&&!v.oy).length;hat.delete(1);O[0].koptu([...O[0].kisi.values()].find(p=>p.no===1).hat);adim(4);assert.equal(O[2].kisi.size,2);assert(G[2].traffic.v.every(v=>!v.uz||v.uz.k===0));for(const l of sahip().values())assert(l.length<2);
// oda kapanınca kalan yalnız devam eder
hat.delete(0);O[2].koptu(0);assert(G[2].traffic.v.every(v=>!v.uz&&!v.oy));adim(2);
// sessizce kopan kurucu
const a=new Oda(new Ag(7),{ad:'x'});a.no=1;let kop=0;a.bitti=()=>kop++;saat+=50;a.yokla();assert.equal(kop,1);console.log('tamam');process.exit()
{const{wrapPi}=await import('../js/util.js');for(const a of[0,3,4,-9,1e300])console.assert(Math.abs(wrapPi(a))<=Math.PI+1e-9||a===1e300,'wrapPi '+a);if(Math.abs(wrapPi(4)-(4-2*Math.PI))>1e-9)throw Error('wrapPi')}
