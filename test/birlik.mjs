// node test/birlik.mjs — arkadaşlar arası işler: eşya ne kaybolur ne çoğalır, bidon ve direksiyon doğru hesaba yazılır, halat gerçek fizikle çeker
import assert from 'node:assert';
globalThis.document??={documentElement:{classList:{contains:()=>false,toggle(){}}},getElementById:()=>({addEventListener(){},firstElementChild:{style:{}},style:{}}),querySelectorAll:()=>[],createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true})})};
globalThis.addEventListener??=()=>{};globalThis.matchMedia??=()=>({matches:false});
let saat=100;Object.defineProperty(globalThis,'performance',{value:{now:()=>saat*1000}});globalThis.setInterval=()=>0;
const{Birlik,SOZ}=await import('../js/birlik.js'),{Oda}=await import('../js/oda.js'),{Car}=await import('../js/car.js');
const road={project:(x,z)=>({s:z,d:-x}),at:()=>({hr:9,hl:9,pad:0,h:0,g:0,d:0,R:2}),pose:(s,d)=>({x:-d,y:0,z:s,h:0}),stops:[]};
const kisi=()=>{const c=new Car();c.s=0;c.road=road.at();const g={state:'play',road,car:c,sky:{t:.4},toasts:[],toast(t){this.toasts.push(t)},yer:[],rig:{q:0,toggle(){this.q^=32},fix(){},restore(){},ac(){},ext:{uPaint:{value:{setHex(){}}}}},needs:{l:[],do(k){this.l.push(k)}},
  cargo:{list:[],max:2,put(id){if(this.list.length>=this.max)return false;this.list.push({id,x:.1*this.list.length,z:-1.5});return true},take(i){return this.list.splice(i,1)[0].id}}};
  g.walk={mode:'out',held:null,x:0,y:0,z:0,give(id){if(this.held)return false;this.held={id};return true},put(id){g.yer.push(id)},otur(){this.mode='yolcu'},lock(){},direksiyon(){this.mode='drive'},kalk(){this.mode='out'}};return g};
const hat=[],posta=[],O=[0,1].map(i=>{const o=new Oda({yolla:m=>posta.push([1-i,i,JSON.stringify(m)])},{ad:'O'+i});o.kurul();o.no=i;o.kurucu=!i;o.kisi.clear();for(const n of[0,1])o.kisi.set(n,{no:n,ad:'O'+n,hat:n===i?undefined:n});o.ses=1e9;o.g=kisi();o.T={v:[]};return o});
const dagit=()=>{while(posta.length){const[k,i,s]=posta.shift(),m=JSON.parse(s);O[k].al(O[k].kurucu?i:0,O[k].kurucu?m:{...m,k:i})}},P=(i)=>O[i].kisi.get(1-i),A=O[0].g,B=O[1].g;
const var_=()=>[A,B].flatMap(g=>[g.walk.held?.id,...g.yer,...g.cargo.list.map(b=>b.id)]).filter(Boolean).sort().join();
const ver=(i,n,id,ek={})=>{O[i].bir.iste(P(i),n,{id,...ek},id);dagit()};
// elden ele; eli doluysa geri döner
A.walk.give('bread');ver(0,'ver','bread');assert.equal(B.walk.held.id,'bread');assert.equal(A.walk.held,null);A.walk.give('water');ver(0,'ver','water');assert.equal(A.walk.held.id,'water');assert.equal(var_(),'bread,water');
// bagajına koy, dolunca geri gelir; bagajından al
ver(0,'koy','water');assert.equal(var_(),'bread,water');assert.equal(B.cargo.list.length,1);B.cargo.max=1;A.walk.give('milk');ver(0,'koy','milk');assert.equal(A.walk.held.id,'milk');
A.walk.held=null;O[0].bir.iste(P(0),'al',{id:'water',p:[0,-1.5]});dagit();assert.equal(A.walk.held.id,'water');O[0].bir.iste(P(0),'al',{id:'water',p:[0,-1.5]});dagit();assert.equal(var_(),'bread,water');
// yanıt gelmezse eşya geri gelir, geç kalan yanıt çoğaltmaz
O[0].bir.iste(P(0),'ver',{id:'water'},'water');const gec=posta.splice(0);assert.equal(A.walk.held,null);saat+=9;O[0].bir.kare();assert.equal(A.walk.held.id,'water');O[0].al(1,{t:'ok',o:0,i:O[0].bir.n,v:1});assert.equal(A.walk.held.id,'water');assert(gec.length);
// arabadaki arkadaşa yiyecek uzatılır, başka eşya geri gelir
B.walk.held=null;B.walk.mode='drive';ver(0,'ver','water');assert.deepEqual(B.needs.l,['water']);A.walk.give('toolbox');ver(0,'ver','toolbox');assert.equal(A.walk.held.id,'toolbox');A.walk.held=null;
// bidon
B.car.fuel=0;A.walk.give('bidon');ver(0,'yakit','bidon');assert.equal(B.car.fuel,10);assert.equal(A.walk.held,null);B.car.fuel=50;A.walk.give('bidon');ver(0,'yakit','bidon');assert.equal(A.walk.held.id,'bidon');A.walk.held=null;
// hazır mesaj ve bozuk iletiler
O[0].bir.soyle(2);dagit();assert.equal(P(1).soz,SOZ[2]);for(const m of[{t:'soz',i:'x'},{t:'soz',i:99},{t:'is',o:0,i:1,n:'ver',id:'__proto__'},{t:'is',o:0,i:1,n:'koy',id:'yok'},{t:'is',o:0,i:1,n:'al',id:'water',p:'x'},{t:'is',o:0,i:'x',n:'ver'},{t:'is',o:0,i:2,n:'dir'},{t:'ok',o:0,i:77,v:1},{t:'ok',o:0},{t:'foto',i:0,l:[0],z:1},{t:'foto',i:-1,l:'x'},{t:'is',o:0,i:3,n:'halat',L:'uzun'},{t:'is',o:0,i:4,n:'coz'}])O[0].al(1,{z:O[0].saat(),...m});
assert.equal(A.walk.held,null);assert.equal(O[0].bir.cekici,null);posta.length=0;
// direksiyon: sahibi verir, yanındaki sürer; yakıt ve sağlamlık sahibine yazılır; geri verince herkes yerinde
A.walk.mode='drive';A.car.fuel=30;B.car.fuel=44;P(0).y=[1,0];P(0).y=[0,0];P(0).d={z:saat,p:[],y:[0,0]};O[1].bindi={no:0,k:0,q:0,p:[5,0,5,0,0,0,5],yak:44,hp:1,ezik:[]};B.walk.mode='yolcu';
O[0].direksiyon();assert.equal(A.walk.mode,'yolcu');assert(O[0].pasif);P(1).d={z:saat,p:[],u:[1,30,.8]};O[1].sira();assert.equal(B.walk.mode,'drive');assert(!O[1].pasif);assert.equal(B.car.fuel,30);assert.equal(B.car.hp,.8);
P(0).d.S=[1,0,20,0,0,6,0,.1,0,6,0,1,27.5,.7];O[0].tasi(A.car,.016);assert.equal(A.car.fuel,27.5);assert.equal(A.car.hp,.7);assert.equal(A.car.sig,1);assert.equal(A.car.z,20);O[0].direksiyon();assert.equal(A.walk.mode,'yolcu','giderken alınmaz');
P(0).d.S[5]=P(0).d.S[9]=0;P(0).d.z=saat+=.1;O[0].tasi(A.car,.016);B.car.v=0;O[1].direksiyon();dagit();assert.equal(A.walk.mode,'drive');assert.equal(A.car.fuel,27.5);P(1).d.u=undefined;O[1].sira();assert.equal(B.walk.mode,'yolcu');O[1].in_();assert.equal(B.car.fuel,44);assert.equal(B.walk.mode,'out');
// süren odadan düşerse direksiyon sahibine döner
P(0).d={z:saat,p:[],y:[0,0]};A.car.v=0;O[0].direksiyon();assert(O[0].surucu);O[0].kisi.delete(1);O[0].sira();assert.equal(A.walk.mode,'drive');O[0].kisi.set(1,{no:1,ad:'O1',hat:1});
// halat: motoru susmuş araba 60 m sonra da halatın ucunda, öndeki durunca ona bindirmeden durur. Konumlar 80 ms geç gelir
{const on=A.car,ar=B.car;for(const[c,z]of[[on,5],[ar,-4]]){c.reset(0,0,z,0);c.s=z;c.hp=1;c.fuel=20}ar.hp=0;const L=5,ge=[[],[]],inp=()=>({up:0,down:0,steer:0,hand:false}),v=[P(0),P(1)].map(p=>p.v={P:{},kay:[0,0,0]});O[1].bir.cekici={no:0,L};P(0).d={j:[0,L]};
  let enU=0,enK=99,t=0;const D=()=>Math.hypot(on.x-Math.sin(on.h)*2.2-ar.x-Math.sin(ar.h)*2.2,on.z-Math.cos(on.h)*2.2-ar.z-Math.cos(ar.h)*2.2);
  for(;t<40;t+=1/120){[on,ar].forEach((c,i)=>{ge[i].push([c.x,c.z,c.h,c.vx,c.vz]);if(ge[i].length>10)ge[i].shift();const[x,z,h,a,b]=ge[i][0],q=(ge[i].length-1)/120,o=v[1-i];Object.assign(o.P,{x:x+a*q,z:z+b*q,h});o.kay=[a,b,0]});
    O[0].bir.hat=O[0].bir.bagli();O[1].bir.hat=O[1].bir.bagli();const i=inp(),j=inp();if(t<18)i.up=on.v<12?1:0;else i.down=on.v>.6?.6:0;if(t>14&&t<16)i.steer=.25;if(t>16&&t<17)i.steer=-.25;O[1].bir.yon(j,ar);if(t>=18&&ar.v>on.v)j.down=1;on.step(1/120,i,road,1);O[0].bir.cek(1/120,on);ar.step(1/120,j,road,1);O[1].bir.cek(1/120,ar);if(t>4&&t<18){enU=Math.max(enU,D());assert(ar.v>1,'çekilmiyor')}enK=Math.min(enK,D())}
  console.log('halat en uzun',enU.toFixed(2),'en kısa',enK.toFixed(2),'yol',ar.z.toFixed(0),'son hız',ar.v.toFixed(2));assert(ar.z>60&&enU<L+1.5&&enK>.3&&ar.v<.3&&O[1].bir.cekici);
  {const h=O[1].bir.hat,p=h[0][0],v=p.v;p.v=null;O[1].bir.yon({steer:0},ar);p.v=v}
  on.reset(0,0,900,0);Object.assign(v[1].P,{x:0,z:900,h:0});O[1].bir.hat=O[1].bir.bagli();O[1].bir.cek(1/120,ar);assert.equal(O[1].bir.cekici,null)}
// geç gelen istek yapılmaz; çekilen ayrılırsa halat çekene, süren koparsa direksiyon hızlıyken bile sahibine döner
A.walk.mode=B.walk.mode='out';A.walk.held=B.walk.held=null;posta.length=0;A.walk.give('bread');O[0].bir.iste(P(0),'ver',{id:'bread'},'bread');saat+=9;O[0].bir.kare();dagit();assert.equal(A.walk.held.id,'bread');assert.equal(B.walk.held,null);A.walk.held=null;
{const p=P(0);p.d={j:[0,5]};O[0].modelSil=()=>{};O[0].T={v:[],remove(){}};O[0].ustlen=()=>{};A.walk.mode='drive';A.cargo.list=[];O[0].surucu={no:1,t:saat};A.car.v=20;O[0].ayril(p);assert.equal(O[0].surucu,null);assert.equal(A.walk.mode,'drive');assert.equal(A.cargo.list[0].id,'halat')}
console.log('tamam');process.exit()
