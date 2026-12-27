// Babayla araba günü: evde kaput, sanayide lastik ve yağ, arsada kayma dersi, zincir, takviye, dönüşte direksiyonda baba.
import {T,V,Geo,mat} from './geo.js';
import {SITES} from './sokak.js';
import {hit} from './car.js';
import {clamp} from './util.js';
import {tl} from './wallet.js';
const A=SITES.arsa,PI=Math.PI,B='Babam',U='Usta',S='Sürücü';
// arsa düzeni (yerel): fren pisti z=20, slalom z=2, kayma dairesi ve varil güneyde, bozuk araba kuzeybatıda
const BAS=40,CIZ=2,FZ=20,SZ=2,SX=[28,17,6,-5,-16],KUTU=-30,DAI={x:20,z:-21},VAR={x:-19,z:-23},KOMSU={x:-33,z:31,h:PI/2};
const KON=[...[40,30.5,21,11.5,2].flatMap(x=>[[x,FZ-3.6],[x,FZ+3.6]]),...SX.map(x=>[x,SZ]),...[0,1,2,3,4,5].map(i=>[DAI.x+Math.cos(i*PI/3)*3.2,DAI.z+Math.sin(i*PI/3)*3.2])];
const FIYAT={iyi:900,orta:620,yama:300};
let K={}; // adımın geçici durumu
let KL=null,ZN=null; // koniler, zincirler: basla kurar
// --- biçimler: modülde bir kez kurulur ---
const memo={},geo=(k,f)=>memo[k]??=(()=>{const g=new Geo();f(g);return g.build()})();
let M0=null;const mesh=(k,f)=>{const m=new T.Mesh(geo(k,f),M0||=mat({snow:0}));m.castShadow=m.receiveShadow=true;return m};
const koni=g=>{g.box(0,0,0,.34,.035,.34,'#1f2124');['#e8541c','#f2efe8','#e8541c','#f2efe8','#e8541c'].forEach((k,i)=>g.cyl(0,.035+i*.1,0,.125-i*.022,.103-i*.022,.1,12,k))};
const kriko=g=>{g.box(0,0,0,.2,.03,.13,'#a3241c');for(const s of[1,-1])for(const[a,b]of[[[.03,.03],[.13,.13]],[[.13,.13],[.03,.23]]]){const p=V((a[0]+b[0])/2*s,(a[1]+b[1])/2,0);g.mat(new T.Matrix4().makeRotationZ(Math.atan2(b[1]-a[1],(b[0]-a[0])*s)).setPosition(p));g.box(0,-.012,0,.15,.024,.05,'#c8372d');g.mat(null)}g.box(0,.22,0,.12,.025,.08,'#a3241c');g.tube(0,.13,0,.009,.36,6,'#8d949b');g.tube(-.2,.13,0,.022,.03,8,'#2a2d31')};
const tava=g=>{g.cyl(0,0,0,.2,.24,.1,16,'#2a2d31');g.cyl(0,.09,0,.215,.215,.012,16,'#0b0a09',10)};
const ak=g=>g.cyl(0,0,0,.012,.018,.2,6,'#0b0a09',10);
const poyra=g=>{g.tube(0,0,0,.14,.02,20,'#8a8f94');g.tube(-.03,0,0,.075,.05,14,'#5d5550');for(let i=0;i<4;i++){const a=i*PI/2+PI/4;g.tube(-.07,Math.sin(a)*.052,Math.cos(a)*.052,.007,.05,6,'#9aa1a8')}g.box(.02,.06,.08,.09,.09,.08,'#4a4d50')};
const bijon=g=>g.tube(0,0,0,.014,.03,6,'#c9ced4');
// tekerlek zinciri: iki yan halka ve sırtta çapraz baklalar; açıya göre sıralı (yarısı çizilince lastiğe serilmiş görünür)
const N=36,zincir=g=>{const R=['#aab0b6','#8b9299'],q=new T.Matrix4(),bak=(a,r,x,z,i)=>{const m=new T.Matrix4().makeRotationX(-a).multiply(q.makeTranslation(x,0,r));if(z)m.multiply(q.makeRotationZ(z));g.mat(m.multiply(q.makeRotationY(i%2?.8:-.8)));g.box(0,-.028,0,.02,.056,.011,R[i%2])};
  for(let i=0;i<N;i++){const a=i/N*2*PI;for(const s of[1,-1])bak(a,.262,s*.128,0,i);if(i%4)continue;for(let k=0;k<6;k++)bak(a,.338,(k-2.5)*.045,PI/2+(i%8?.5:-.5),k);for(const s of[1,-1])for(let k=0;k<2;k++)bak(a,.285+k*.03,s*.125,0,i+k)}g.mat(null)};
// külle çekilen çizgiler (yerel)
const cizgi=g=>{const k='#33312f',b=(x,z,w,d)=>g.box(x,0,z,w,.012,d,k);b(CIZ,FZ,.4,6.6);b(BAS,FZ,.25,6.6);b(BAS,SZ,.25,5);b(KUTU,SZ,.4,5);b(KUTU+6,SZ-2.5,12,.2);b(KUTU+6,SZ+2.5,12,.2);
  for(let i=0;i<40;i++){const a=i/40*2*PI;g.at(DAI.x+Math.cos(a)*13,0,DAI.z+Math.sin(a)*13,-a);g.box(0,0,0,.2,.012,1.2,k)}g.mat(null)};
const kapak=g=>g.box(0,0,0,1.42,.035,1.05,'#3f6f8f');
const bolme=g=>{g.box(0,0,0,1.3,.02,.95,'#141517');g.box(.42,.02,-.2,.24,.14,.18,'#1d2023');for(const s of[1,-1])g.cyl(.42+s*.08,.16,-.2,.015,.015,.03,8,s>0?'#c8372d':'#2a2d31');g.box(-.1,.02,.05,.5,.1,.45,'#6a7076')};
// --- yer hesapları ---
const yer=(o,x,z)=>({x:o.x+x*Math.cos(o.h)+z*Math.sin(o.h),z:o.z-x*Math.sin(o.h)+z*Math.cos(o.h)}); // yerel -> dünya; arabada +x sol
const C=(d,x,z)=>yer(d.g.car,x,z),L=(x,z)=>({x:A.x+x,z:A.z+z}),bak=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
const san=d=>{const R=d.g.road,s=R.stops.find(t=>t.type==='mechanic'),m=(s.s0+s.s1)/2,w=R.pose(m,R.pts[Math.round(m/4)].hr,{});return{x:w.x,z:w.z,h:w.h+PI/2,s}};
const disarda=d=>d.g.walk.mode==='out',surer=d=>d.g.walk.mode==='drive';
function koyAraba(d,x,z,h){const g=d.g,R=g.road,q=R.project(x,z);g.car.reset(x,R.gy(x,z,q),z,h);g.car.s=q.s;g.car.d=q.d;g.car.road=R.at(q.s,{});g.world.update(q.s,false,true)}
const yanas=(d,zorla)=>{const s=san(d),p=yer(s,2.5,-6.2),c=d.g.car;if(zorla||Math.hypot(p.x-c.x,p.z-c.z)>2)koyAraba(d,p.x,p.z,s.h+PI);s.s.people=s.s.people?.slice(0,1);return s}; // dükkânda tek usta kalır, öteki bizimle ilgilenir
// --- baba: dışarıda durur, araba kullanılırken yan koltuğa geçer ---
function durur(d,p,q=d.g.car){if(d.yan&&!surer(d))d.yolcu(null);return K.baba=d.kisi({...p,h:bak(p,q),kind:'baba',ad:B})}
function biner(d){if(surer(d)&&!d.yan){if(K.baba){d.kisiSil(K.baba);K.baba=null}d.yolcu('baba')}}
const yaninda=d=>{if(!surer(d)&&!d.yan)durur(d,C(d,-1.9,.3))};
const de=(d,t)=>!d.konusuyor&&d.soyle([[B,t]]);
const ses=(d,k,v=.6,...a)=>d.g.audio?.play(k,v,...a);
// nokta + yerdeki halka birlikte
function is(d,p,o){d.hedefle({x:p.x,z:p.z,r:.9,ad:o.ad||'Araba'},{yaya:1});return d.spot({x:p.x,z:p.z,r:.4,...o})}
// --- teker, kriko ---
const TI=3,TX=-.9; // sağ arka
function teker(d,v){const w=d.g.rig.wheels[TI];w.w=v?w.w0:0;w.r=v?w.r0:0;if(K.poyra)K.poyra.visible=!v}
function kaldir(d,k){K.lift=k;const r=d.g.rig.root;r.position.y=.07*k;r.rotation.set(.025*k,0,-.06*k)}
function krikoKur(d,k){const h=d.g.car.h,p=C(d,-.72,-.72),w=d.g.rig.wheels[TI],q=C(d,w.x,w.z);K.kriko=d.koy(mesh('kriko',kriko),p.x,p.z,{h});K.poyra=d.koy(mesh('poyra',poyra),q.x,q.z,{y:.4,h});K.poyra.visible=false;kaldir(d,k)}
const bij=(d,i)=>{const a=i*PI/2+PI/4;return{p:C(d,TX,-1.3+Math.cos(a)*.06),y:.33+Math.sin(a)*.06}};
const bijKur=(d,v)=>{K.bij=[0,1,2,3].map(i=>{const{p,y}=bij(d,i),m=d.koy(mesh('bijon',bijon),p.x,p.z,{y,h:d.g.car.h});m.visible=v;return m})};
const krikoda=d=>{if(surer(d)&&K.lift>.1&&d.g.walk.exit())d.soyle([[B,'Dur dur, araba krikoda! İn aşağı.']])};
const toparla=d=>{teker(d,1);kaldir(d,0);d.elinden('sparetyre')};
const elde=(d,id)=>()=>d.g.walk.held?.id===id;
// --- koniler: tek çizim, çarpan devrilir ---
const _o=new T.Object3D();
function dik(){KL.l.forEach((k,i)=>{Object.assign(k,{x:A.x+KON[i][0],z:A.z+KON[i][1],y:0,ry:i,v:0,vy:0,yat:0});yazKon(k,i)});KL.m.instanceMatrix.needsUpdate=true}
function yazKon(k,i){_o.position.set(k.x,KL.y+k.y+k.yat*.13,k.z);_o.rotation.set(k.yat*1.42,k.ry,0,'YXZ');_o.updateMatrix();KL.m.setMatrixAt(i,_o.matrix)}
function koniler(d,dt){const c=d.g.car,b=KL.b;if(Math.hypot(c.x-A.x,c.z-A.z)>60)return;let n=0;b.x=c.x;b.z=c.z;b.h=c.h;KL.l.forEach((k,i)=>{
    if(Math.abs(k.x-c.x)<3&&Math.abs(k.z-c.z)<3&&c.v>.4){KL.k.x=k.x;KL.k.z=k.z;const h=hit(b,KL.k);if(h){if(!k.yat)ses(d,'crash_light_1',.16,0,1.7);k.yat=k.yat||.05;k.v=Math.max(k.v,1.2+c.v*.5);k.a=Math.atan2(c.vx-h.nx*2,c.vz-h.nz*2);k.vy=1+c.v*.1}}
    if(k.v>0||k.yat&&k.yat<1||k.y>0){k.x+=Math.sin(k.a)*k.v*dt;k.z+=Math.cos(k.a)*k.v*dt;k.v=Math.max(0,k.v-3.4*dt);k.vy-=9.8*dt;k.y=Math.max(0,k.y+k.vy*dt);k.yat=Math.min(1,k.yat+dt*4);k.ry+=k.v*dt*2;yazKon(k,i);n=1}});if(n)KL.m.instanceMatrix.needsUpdate=true}
// --- zincir: takılınca tekerle döner; s: 0 yok, 1 serili, 2 kancalı ---
function zincirler(s){ZN.forEach((m,i)=>{m.visible=s[i]>0;m.geometry.setDrawRange(0,s[i]>1?Infinity:Math.floor(m.geometry.attributes.position.count*.55/36)*36)})}
const zemin=d=>{const c=d.g.car;d.tutus=Math.hypot(c.x-A.x,c.z-A.z)<56?d.data.zincir?.88:.36:1};
// her karede: koni, zincir dönüşü ve şıkırtısı, arsanın kaygan zemini
function arsada(d,dt){zemin(d);koniler(d,dt);if(!d.data.zincir)return;const c=d.g.car,a=clamp(c.vf/.33,-19,19)*dt;ZN.forEach((m,i)=>{m.rotation.x+=a;const dy=c.wy?clamp(c.wy[i+2]-c.y,-.12,.12)*.6:0;m.position.y=.33+dy});if(c.v>1&&(K.sik=(K.sik||0)-Math.abs(a))<0){K.sik=1.3;ses(d,'coin',.05,0,.7)}}
// --- fren denemesi: başa dizil, hızlan, çizgide bas. Sonuç: 30 km/s hızdan durma mesafesi (m) ve çizgiyi ne kadar geçtiği ---
function fren(d,dt,son){const c=d.g.car,f=K.f||={st:0,n:0,t:0},x=c.x-A.x,z=c.z-A.z,basa=()=>{Object.assign(f,{st:0,h:0,t:0,u:0});f.n++};f.t+=dt;
  if(f.st===0){if(!f.h){f.h=1;d.hedefle({...L(BAS,FZ),r:6,ad:'Pist başı'})}
    if(Math.abs(x-BAS)<6.5&&Math.abs(z-FZ)<3.4&&c.v<.8){if(Math.sin(c.h)<-.88){f.st=1;f.t=0;d.hedefle({...L(CIZ,FZ),r:3,ad:'Çizgi'});d.soyle([[B,f.n?'Hadi, tekrar. Otuzu gör, çizgide bas.':'Şimdi gazla, otuzu geç. Yerdeki çizgiye gelince frene bas.']])}else if(f.t>7){f.t=0;de(d,'Burnunu öbür çizgiye çevir, iki sıra koninin arasından bakacaksın.')}}return}
  if(f.st===1){if((c.brk>.4||c.hb)&&c.v>3.5&&x<BAS-6){f.st=2;f.x=c.x;f.z=c.z;f.v=c.v}else if(x<CIZ-9&&!f.u){f.u=1;de(d,'Çizgi geride kaldı, bas frene!')}else if(f.t>25){basa();de(d,'Olmadı, başa dön.')}return}
  if(c.v>.25)return;if(f.v<5.5&&f.n<2){basa();d.soyle([[B,'Çok yavaş geldin, bundan bir şey anlaşılmaz. Bir daha.']]);return}
  K.f=null;son(Math.max(2,Math.round(Math.hypot(c.x-f.x,c.z-f.z)*(8.33/Math.max(f.v,4))**2)),CIZ-x-Math.sin(c.h)*2.2)}
const sapma=c=>c.v<1.5?0:Math.atan2(c.vl,Math.abs(c.vf));
// ters direksiyon: dairede kayarken direksiyonu kayan yöne çevirme süresi
function ters(d,dt){const c=d.g.car,b=sapma(c);K.t+=dt;K.i-=dt;if(c.v<2||Math.hypot(c.x-A.x-DAI.x,c.z-A.z-DAI.z)>24)return;
  if(Math.abs(b)>.14){if(c.steer*c.vl>0&&Math.abs(b)<1.1)K.ters+=dt;else if(K.i<0&&Math.abs(b)>.2){K.i=2.2;d.g.toast(c.vl>0?'Arka sola kayıyor: sola çevir':'Arka sağa kayıyor: sağa çevir',1.6)}}
  else if(K.i<0&&K.t>12){K.i=9;de(d,['Direksiyonu kır, gaza yüklen. Arka kaysın, korkma.','Kaymıyor mu? Dönerken el frenini bir çek bırak.','Devam, dairenin etrafında dön.'][(K.n=(K.n||0)+1)%3])}}
// el freni dönüşü: çekiliyken ya da kayarken dönülen açı
function donus(d,dt){const c=d.g.car;K.t+=dt;if(Math.hypot(c.x-A.x-VAR.x,c.z-A.z-VAR.z)>22)return;if(c.hb&&c.v>3&&!K.don){K.don=1;K.aci=0}
  if(!K.don)return;K.aci+=c.r*dt;if(c.v<1||!c.hb&&Math.abs(sapma(c))<.1){const a=Math.abs(K.aci)*57.3;K.don=0;K.en=Math.max(K.en,a);K.den++;if(a<120&&K.den<4)de(d,a<50?'Az döndü. Önce direksiyonu kır, hemen ardından el frenini çek.':'Yaklaştın. Biraz daha hızlı gel, el frenini bırakma.')}}
const DERS=85; // sn: öğrenemese de ders ilerler
// takviye kablosu: dört uç sırayla, son uçta kablo görünür
function bagla(d){const k=d.komsu,on=yer(k,.42,1.3),bz=C(d,.45,1.14),sa=yer(k,-.1,1.55),UC=[[on,1.06,'Kırmızıyı boş aküye tak'],[bz,.78,'Kırmızıyı bizim aküye tak'],[bz,.78,'Siyahı bizim aküye tak'],[sa,1,'Siyahı motorun demirine tak']];K.kab=[];
  const uc=(p,y,s)=>V(p.x+s*.08,d.zemin(p.x,p.z)+y,p.z),kablo=(a,b,color)=>{const ara=(t,y)=>a.clone().lerp(b,t).setY(y);const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a,ara(.33,a.y+.02),ara(.5,a.y-.22),ara(.67,b.y+.26),b]),24,.014,6),new T.MeshLambertMaterial({color}));o.castShadow=true;d.scene.add(o);d.nesne.push(o);K.kab.push(o)};
  const sira=i=>{const[p,y,t]=UC[i];is(d,p,{y,sure:.9,label:t,ad:'Akü',act:d=>{ses(d,'tock',.7);if(i===1)kablo(uc(on,1.06,1),uc(bz,.8,1),'#c8281e');if(i<3)return sira(i+1);kablo(uc(sa,1,0),uc(bz,.8,-1),'#17181b');d.data.d=3;K.m=3;K.md=0;d.hedefle(null);d.kisiSil(K.adam);d.soyle([[B,'Tamam, bas marşa!']])}})};sira(0)}
const bitir=()=>{K.son=1};

export default{id:'baba',ad:'Babayla araba günü',kisa:'Eller biraz kirlenecek. Eldivenini unutma.',saat:9,hava:'snow',
basla(d){const g=d.g,rig=g.rig;K={};rig.wheels=rig.wheels.map(w=>({...w,w0:w.w,r0:w.r})); // ortak modele dokunmadan teker sökülebilsin
  rig.spots().forEach(s=>{if(/^tyre/.test(s.id)){const o=s.on;s.on=()=>!K.bij&&!K.s&&o()}}); // iş sırasında aynı yerdeki hazır nokta karışmasın
  KL={y:d.zemin(A.x,A.z),m:new T.InstancedMesh(geo('koni',koni),mat({snow:.25}),KON.length),l:KON.map(()=>({})),b:{hw:g.car.W/2,hl:g.car.L/2},k:{x:0,z:0,r:.17}};KL.m.castShadow=true;g.scene.add(KL.m);dik();KL.m.computeBoundingSphere();KL.m.boundingSphere.radius+=20;
  ZN=[2,3].map(i=>{const w=rig.wheels[i],m=mesh('zincir',zincir);m.geometry=m.geometry.clone();m.position.set(w.x,.33,w.z);g.carG.add(m);return m});zincirler(d.data.zincir?[2,2]:[0,0]);
  d.koy(mesh('cizgi',cizgi),A.x,A.z,{y:.05,kal:1});
  // mahalle maçlarından kalma kale, lastik yığınları, kürenmiş kar, satılık tabelası, varil
  d.site({x:A.x,z:A.z,h:0,r:52,build(k){
    for(const s of[1,-1]){const x=s*3+2,z=-46;k.S.cyl(x,-.2,z,.05,.05,2.4,7,'#d8d4c8');k.post(x,z,.08)}k.b(2,2.16,-46,6.1,.09,.09,'#d8d4c8');
    for(const[x,z,n]of[[47,9,3],[46,-6,2],[-6,-45,4],[14,-46,2],[-46,-6,3]]){for(let i=0;i<n;i++){k.S.cyl(x+(i%2)*.05,i*.21,z,.33,.33,.2,14,i%2?'#1b1c1e':'#26282b');k.S.cyl(x+(i%2)*.05,i*.21+.01,z,.19,.19,.196,10,'#0d0e0f')}k.post(x,z,.36)}
    for(const[x,z,r]of[[-47,12,1.5],[-45,16,1.1],[36,-32,1.3],[33,-35,.9],[-38,-28,1.4],[10,47,1.2]]){k.S.blob(x,.1,z,r,r*.55,r*.85,'#e6ebf0',2,.18);k.post(x,z,r*.75)}
    k.S.cyl(VAR.x,0,VAR.z,.3,.3,.88,16,'#2f5d8a');for(const y of[.28,.58])k.S.cyl(VAR.x,y,VAR.z,.315,.315,.03,16,'#28507a');k.post(VAR.x,VAR.z,.32);
    for(const s of[1,-1])k.b(-10+s*1.1,-.3,45,.09,2.4,.09,'#7a5a3c');k.b(-10,1.1,45,2.7,1.05,.05,'#d9d2c0');k.text('LAND FOR SALE',-10,1.62,45.04,2.5,.8,'#f0ead8','#b3281e')}});
  d.komsu=d.arac({kind:'sedan',...L(KOMSU.x,KOMSU.z),h:KOMSU.h,renk:'#3f6f8f',kal:1})},
yarim(d,i){if(i>1&&i<6)d.soyle([[B,'Sen geç kalma, eve sür. Beni usta bırakır.']]);toparla(d);d.yolcu(surer(d)?'baba':null);d.g.rig.set('hood',0);d.g.rig.set('trunk',0)},
kapanis(d,gec){return gec>0?null:[['Annem',d.data.kir?'Hoş geldiniz. {ad}, bu ellerin hali ne? Doğru lavaboya.':'Hoş geldiniz, tam vaktinde.'],[B,d.data.zincir?'Bugün tamirhanede de çalıştı, arsada da. Kışın gözüm arkada kalmaz artık.':'Birkaç iş yarım kaldı ama olsun, bir gün daha gideriz.'],['Annem','Yine mi o arsa! Yirmi senedir akıllanmadın.']]},
adimlar:[
{id:'kaput',text:d=>['Kaputu aç','Yağ çubuğuna bak','Motoru çalıştır'][d.data.d],ikon:'🔧',yaya:1,dk:8,puan:60,to:d=>({...C(d,-.3,2.7),r:1.2,ad:'Araba'}),
  begin(d){K={};durur(d,C(d,-1.5,2.5),C(d,0,1.4));d.g.care.oil=Math.min(d.g.care.oil,.3);
    d.soyle([[B,'Günaydın {ad}. Dün gelirken arabadan bir ses geliyordu, ta içeriden duydum.'],[B,'Aç bakalım şu kaputu.']])},
  update(d,dt){const g=d.g,o=d.data;
    if(o.d===0&&g.rig.isOpen('hood')){o.d=1;d.soyle([[B,'Çubuğu çek, sil, bir daha daldır. Öyle bakılır.']]);is(d,C(d,-.1,1.9),{y:.95,sure:2.2,label:'Yağ çubuğuna bak',ad:'Motor',act:d=>{ses(d,'tock');
      d.sor(B,'Kapkara, dibine de inmiş. En son ne zaman baktın buna?',['Yola çıkmadan baktım','Hiç bakmadım baba'],i=>{d.saygi(B,i?.03:-.02);d.soyle([[B,i?'Doğruyu söyledin ya, o da bir şey.':'Bakmışsın da görmemişsin o zaman.'],[B,'Geç direksiyona, çalıştır. Bir dinleyeyim.']],d=>{o.d=2;d.hedefle({...C(d,1.7,0),r:1,ad:'Sürücü kapısı'},{yaya:1})})})}})}
    if(o.d===2&&surer(d)){K.k=(K.k||0)+dt;if(!K.b){K.b=1;ses(d,'belt',.5,2.6)}if(K.k>2.4&&!K.c){K.c=1;d.soyle([[B,'Tamam, bu ciyaklama kayış sesi. Kapatıyorum kaputu.']],d=>{g.rig.set('hood',0);d.soyle([[B,'Tamirhaneye gidiyoruz, bizim ustaya. Sesinden anlar o derdini.']],bitir)})}}
    return K.son}},
{id:'sanayi',text:d=>surer(d)?'Tamirhaneye sür':'Arabaya bin',to:'mechanic',ikon:'🚗',puan:80,
  begin(d){K={i:0};yaninda(d)},
  update(d,dt){const c=d.g.car;biner(d);if(K.son)return true;
    if(c.thr>.7&&c.v<9&&(K.k=(K.k||0)-dt)<0){K.k=9;ses(d,'belt',.22,.7)}
    if(d.yan&&K.i<4&&d.stepT>5+K.i*17&&!d.konusuyor)d.soyle([[[B,'Motor soğukken yüklenme. Yarım dakika sabret, sonra bas.']],[[B,'Bak yine ciyakladı. Soğukta kayış sertleşir.'],[B,'Ses yapan arabadan korkma, sana haber veriyor.']],[[B,'Bu ustayla okulda aynı sırada oturduk. Sınıfın zilini de o tamir etmişti.']],[[B,'Sen küçükken bu yolda uyurdun hep. Motor sustu mu uyanırdın.']]][K.i++]);
    if(c.v>17&&!K.h){K.h=1;d.soyle([[B,'Yavaş. Yerin buz olduğunu frene basınca anlarsın.']]);d.saygi(B,-.02)}
    if(surer(d)&&d.vardi(14)&&!K.g&&!d.konusuyor){K.g=1;d.atla(4,'Usta seni dükkânın önüne aldı',()=>{yanas(d,1);K.son=1})}}},
{id:'sok',text:d=>['Ustayla konuş','Arabayı krikoyla kaldır','Bijonları sök','Tekeri çek al','Lastiği ustaya ver'][d.data.d],to:d=>({...yer(san(d),4.6,-4.9),r:1.6,ad:'Arka teker'}),yaya:1,ikon:'🛞',dk:20,birak:toparla,
  begin(d){toparla(d);K={};const s=yanas(d),u=yer(s,5.6,-7.8);if(d.yan)d.yolcu(null);K.usta=d.kisi({...u,h:bak(u,C(d,-.8,-1)),kind:'usta',ad:U});durur(d,yer(s,5.4,-3),C(d,-.8,-1));
    d.soyle([[U,'Oo, kimler gelmiş! Bu {ad} mı? Boyu bizi geçmiş!'],[B,'Kayış ötüyor usta. Yağı da kapkara.'],[U,'Kayışı ben gererim, beş dakikalık iş. Ama siz şu arka lastiği gördünüz mü?'],[U,'Koca çivi yemiş. Eve kadar zor giderdiniz.'],[B,'Çırak yok mu?'],[U,'Okulda. Kriko orada, {ad} sökse olmaz mı?'],[B,'Söker. İki eli de sağlam.']],kriko_)},
  update(d){krikoda(d);if(K.kr&&d.data.d===1)kaldir(d,clamp(K.kr.k||0));return K.son}},
{id:'yag',text:d=>['Yağı seç','Karter tapasını aç','Yağın boşalmasını bekle','Tapayı geri tak','Yeni yağı al','Yağı motora dök'][d.data.d],to:d=>({...yer(san(d),4.4,-7.2),r:1.6,ad:'Motor'}),yaya:1,ikon:'🛢️',dk:25,birak:toparla,
  begin(d){toparla(d);K={};const s=yanas(d),u=yer(s,6.6,-9);if(d.yan)d.yolcu(null);krikoKur(d,1);teker(d,0);K.bij=[];K.usta=d.kisi({...u,h:s.h,kind:'usta',ad:U,pose:'work'});durur(d,C(d,1.4,2.9),C(d,0,1.5));const l=yer(s,6.6,-8.3);d.esyaKoy('sparetyre',l.x,l.z,{y:.02});
    const t=C(d,-.72,1.35);d.koy(mesh('tava',tava),t.x,t.z);if(d.data.yag)return bosalt(d);
    const al=k=>{const p=FIYAT[k]-(d.data.paz||0);if(d.g.wallet.can(p)){d.g.wallet.pay(p);ses(d,'coin');d.g.toast('−'+tl(p),2)}else d.soyle([[B,'Dur, bunu ben veririm.']]);d.data.yag=k;bosalt(d)};
    const sor=()=>{const z=d.data.paz||0;d.sor(U,z?'Peki, babanın hatırına. Hangisi?':'Lastik bende, siz de yağı boşaltın. Hangisinden koyalım?',[`Tam sentetik · ${tl(FIYAT.iyi-z)}`,`Normal yağ · ${tl(FIYAT.orta-z)}`,...(z?[]:['Bir indirim yok mu usta?'])],i=>{if(i===2){d.data.paz=80;d.saygi(B,.03);d.soyle([[B,'Ha şöyle. Sormadan para verilmez.']],sor)}
      else d.soyle([[U,i?'Olur, o da iş görür. Yalnız değişimini geciktirme.':'İyi seçim. Bu soğukta donmaz, marşı da rahat basar.']],()=>al(i?'orta':'iyi'))})};sor()},
  update(d,dt){krikoda(d);const o=d.data,g=d.g;
    if(o.d===2){K.t+=dt;g.care.oil=Math.max(.04,g.care.oil-dt*.08);if(K.t>5.5){d.kaldir(K.ak);o.d=3;is(d,C(d,-.98,1.35),{y:.22,sure:1.6,ses:'tock',aralik:.3,label:'Tapayı tak',ad:'Karter',act:doldur})}}
    if(o.d===5&&g.care.oil>.97&&!K.o){K.o=1;d.elinden('oil');g.rig.set('hood',0);d.soyle([[B,o.yag==='iyi'?'Oldu. Bu yağla kışı çıkarırsın.':'Oldu. Bahara bir daha bakarız.'],[U,'Kayış da tamam, gerdim. Artık ötmez.']],bitir)}
    return K.son}},
{id:'tak',text:d=>['Yamalı lastiği al','Tekeri yerine tak','Bijonları çapraz sık','Krikoyu indir'][d.data.d],to:d=>({...yer(san(d),5.6,-7.2),r:1.6,ad:U}),yaya:1,ikon:'🔩',dk:20,birak:toparla,
  begin(d){toparla(d);K={};const s=yanas(d),u=yer(s,6.1,-7.6),l=yer(s,5.2,-7.2);if(d.yan)d.yolcu(null);krikoKur(d,1);teker(d,0);bijKur(d,false);K.usta=d.kisi({...u,h:bak(u,C(d,-.8,-1)),kind:'usta',ad:U});durur(d,yer(s,5.4,-3),C(d,-.8,-1));const m=d.esyaKoy('sparetyre',l.x,l.z);ses(d,'air_hiss',.5,1.2);
    d.soyle([[U,'Yama tamam, havasını da bastım. Tak bakalım.']]);
    is(d,l,{y:.2,r:.5,label:'Lastiği al',ad:'Lastik',on:()=>!d.g.walk.held,act:(d,q)=>{if(!d.ver('sparetyre'))return;d.kaldir(m);d.spotSil(q);d.data.d=1;is(d,C(d,TX,-1.3),{y:.35,r:.5,sure:1.4,label:'Tekeri yerine tak',ad:'Poyra',on:elde(d,'sparetyre'),act:sik})}})},
  update(d){krikoda(d);if(K.kr&&!K.in)kaldir(d,1-clamp(K.kr.k||0));return K.son}},
{id:'cay',text:'Ustanın kahvesini iç',to:d=>({...yer(san(d),-3.6,-9),r:1.6,ad:'Kahve masası'}),yaya:1,ikon:'☕',puan:60,
  begin(d){K={};const s=yanas(d),m=yer(s,-3.6,-10.2);if(d.yan)d.yolcu(null);for(const[x,kind,ad]of[[-4.55,'usta',U],[-2.65,'baba',B]]){const p=yer(s,x,-10.2);d.kisi({...p,h:bak(p,m),kind,ad,pose:'sit'})}
    d.soyle([[U,'Gelin, bir kahve için, eliniz ısınsın.']]);d.spot({...m,y:.85,r:.5,sure:2.6,label:'Kahveni iç',act:d=>{ses(d,'place');d.g.needs?.do('tea');d.soyle([[U,'Baban ilk arabasını buraya nasıl getirdi, biliyor musun?']]);d.sor(U,'İterek. Üç kilometre.',['Baba, doğru mu?','Bunu hiç anlatmadı'],i=>d.soyle([[B,i?'Anlatılacak tarafı yok ki.':'İki kilometreydi. Her sefer üç diyor.'],[U,'Kar bastırıyor, dönüşte dikkat edin. Zinciriniz var mı?'],[B,'Benim eskiler bagajda. Ama {ad} önce bir zincirsiz görsün, kaymak neymiş.'],[U,'Boş arsada mı? Hâlâ orada mı öğretiyorsun?'],[B,'Orada çarpacak bir şey yok, ondan.']],()=>d.atla(50,'Sandviçler yendi, kahveler içildi',bitir)))}})},
  update:()=>K.son},
{id:'arsa',text:d=>surer(d)?'Boş arsaya git':'Arabaya bin',to:{...L(BAS,FZ+4),r:12,ad:'Boş arsa'},ikon:'🏁',puan:60,dk:5,
  begin(d){K={};yaninda(d);d.soyle([[B,'Yolun sonundaki arsaya sür. Yavaş gir, içerisi cam gibi.']])},
  update(d,dt){biner(d);arsada(d,dt);if(d.yan&&surer(d)&&d.vardi(13)&&!K.v){K.v=1;d.soyle([[B,'Sabah erkenden gelip konileri dizdim. Çizgiler de sobanın külü.'],[B,'Şu dipteki kaleyi hatırladın mı? Dizini orada yarmıştın.']],bitir)}return K.son}},
{id:'kay',text:d=>['Çizgide durmayı dene','Dairede kay, toparla','Varilde el freniyle dön'][Math.min(d.data.d,2)],to:{...L(BAS,FZ),r:6,ad:'Pist başı'},ikon:'❄️',puan:120,dk:20,
  begin(d){K={};dik();yaninda(d);d.soyle([[B,'İki sıra koninin başına geç, burnun çizgiye baksın.']])},
  update(d,dt){biner(d);arsada(d,dt);const o=d.data;if(K.son)return true;if(!surer(d))return;
    if(o.d===0)fren(d,dt,(m,a)=>{o.fr0=m;o.d=1;Object.assign(K,{t:0,i:0,ters:0,hz:0});d.hedefle({...L(DAI.x,DAI.z),r:13,ad:'Daire'});d.soyle([[B,a>1?`Çizgiyi ${Math.round(a)} metre geçtin. Orada çocuk olsaydı?`:'Çizgiyi geçmedin ama erken bastın, gördüm.'],[B,`Otuzla giderken ${m} metrede durdun. Aklında tut, birazdan zincirle bakacağız.`],[B,'Şimdi öbür tarafa, dairenin etrafında dön. Arka kayınca direksiyonu kaydığı yöne çevir.'],[B,'Frene basma sakın. Gazdan ayağını çek, bekle.']],()=>K.hz=1)});
    else if(!K.hz);
    else if(o.d===1){ters(d,dt);const iyi=K.ters>1.8;if(iyi||K.t>DERS){if(iyi){d.puan(30,'Kayan arabayı topladın');d.saygi(B,.04)}o.d=2;Object.assign(K,{t:0,en:0,den:0,hz:0});d.hedefle({...L(VAR.x,VAR.z),r:14,ad:'Varil'});
      d.soyle([[B,iyi?'Oldu! Eline geldi, değil mi?':'Zor iş, ben de bir kışta öğrendim. Elin alışır.'],[B,'Son numara. Varile doğru hızlan, direksiyonu kır, el frenini çek. Burnu geri dönsün.'],[B,'Bunu annene anlatmıyoruz.']],()=>K.hz=1)}}
    else if(o.d===2){donus(d,dt);const iyi=K.en>=120;if(iyi||K.den>=4||K.t>DERS){o.d=3;if(iyi){d.puan(30,'El freni dönüşü');d.saygi(B,.03)}d.soyle([[B,iyi?`${Math.round(K.en/10)*10} derece döndün! Ben ilk denememde varili devirmiştim.`:'Neyse, dönmese de olur. Yolda zaten lazım olmasın.'],[B,'Yeter, midem döndü. Dur bir yerde, zincirleri takalım.']],bitir)}}}},
{id:'zincir',text:d=>!disarda(d)?'Dur, arabadan in':d.data.d?'Zincirleri tak':'Bagajdan zincirleri al',to:d=>({...C(d,0,-3),r:1.4,ad:'Bagaj'}),yaya:1,ikon:'⛓️',dk:25,
  begin(d){K={s:[0,0]};d.data.zincir=0;zincirler(K.s)},
  update(d,dt){koniler(d,dt);zemin(d);if(K.son)return true;if(!disarda(d)){if(K.b&&!K.y){K.y=1;d.g.toast('Önce zincirleri tak',2.5)}if(K.b)d.g.walk.exit();else if(d.g.car.v>1)d.yon.to&&d.hedefle({...C(d,0,-3),r:1.4,ad:'Bagaj'},{yaya:1});return}if(K.b)return;K.b=1;durur(d,C(d,-2,-2.9),C(d,0,-1.5));
    d.soyle([[B,'Bizimki arkadan çekiyor. Zincir çeken tekere takılır, öne değil.']]);is(d,C(d,0,-2.25),{y:.85,r:.55,sure:1,label:'Zincirleri çıkar',ad:'Bagaj',act:d=>{d.data.d=1;d.g.rig.set('trunk',1);ses(d,'coin',.5,0,.6);d.soyle([[B,'Bu zincirler senden yaşlı.']]);
      K.yig=[1,-1].map(s=>{const m=mesh('zincir',zincir),p=C(d,s*1.45,-1.3);m.scale.set(.25,.8,.8);d.koy(m,p.x,p.z,{y:.04});m.rotation.set(0,d.g.car.h,PI/2,'YXZ');return m});serer(0)(d)}})}},
{id:'dur',text:d=>!surer(d)?'Arabaya bin':d.data.d?'Konilerden geç, kutuda dur':'Zincirle çizgide dur',to:{...L(BAS,FZ),r:6,ad:'Pist başı'},ikon:'🏁',puan:120,
  begin(d){K={};dik();yaninda(d);d.soyle([[B,'Aynı pist, aynı çizgi. Bak bakalım fark var mı.']])},
  update(d,dt){biner(d);arsada(d,dt);const o=d.data,c=d.g.car,x=c.x-A.x,z=c.z-A.z;if(K.son)return true;if(!surer(d)||K.bt)return;
    if(o.d===0)return void fren(d,dt,(m,a)=>{o.fr1=m;const e=o.fr0||m+1;o.d=1;Object.assign(K,{t:0,yan:[]});if(Math.abs(a)<1.5)d.puan(25,'Tam çizgide durdun');d.hedefle({...L(BAS,SZ),r:6,ad:'Slalom başı'});d.soyle([[B,m<e?`Demin ${e} metreydi, şimdi ${m}. Zincirin farkı bu.`:`${m} metre. Frene biraz geç bastın galiba.`],[B,'Şimdi konilerin bir sağından bir solundan geç, dipteki kutuda dur.']])});
    K.t+=dt;if(!K.g){if(Math.abs(x-BAS)<6&&Math.abs(z-SZ)<4&&c.v<1.5&&Math.sin(c.h)<-.85){K.g=1;K.sx=x;K.t=0;d.hedefle({...L(KUTU+3,SZ),r:3,ad:'Kutu'});d.soyle([[B,'Başla. Acele etme, direksiyonu yumuşak çevir.']])}else if(K.t>120){K.bt=1;d.soyle([[B,'Tamam, bu kadarı yeter. Üşüdüm.']],bitir)}return}
    SX.forEach((q,i)=>{if(K.sx>q&&x<=q)K.yan[i]=Math.sign(z-SZ)});K.sx=x;const dur=c.v<.3&&x<KUTU+13&&Math.abs(z-SZ)<4;if(!dur&&K.t<75)return;K.bt=1;
    const n=KL.l.slice(10,15).filter(k=>k.yat).length,sira=SX.every((_,i)=>K.yan[i]&&(!i||K.yan[i]===-K.yan[i-1])),iyi=dur&&!n&&sira&&x+Math.sin(c.h)*2.2>KUTU-.6;if(iyi)d.puan(35,'Slalomu temiz geçtin');else if(n)d.puan(-5*n,n+' koni devrildi');d.saygi(B,iyi?.05:.01);
    d.soyle([[B,iyi?'Tertemiz. Ehliyeti ben versem böylesine veririm.':n?`${n} koni gitti. Olsun, koninin canı yanmaz.`:!sira?'Sırayı şaşırdın ama kaymadın. O da bir şey.':'Güzel, araba hep elindeydi.']],bitir)}},
{id:'aku',text:d=>['Çalışmayan arabaya yanaş','Arabadan in, kaputu aç','Takviye kablosunu bağla','Marşı bekle','Kabloyu topla'][d.data.d],to:{...L(KOMSU.x+5.4,KOMSU.z),r:4,ad:'Çalışmayan araba'},ikon:'🔋',dk:15,
  begin(d){K={};const k=d.komsu,q=yer(k,0,1.28),r=yer(k,0,1.5);K.adam=d.kisi({...yer(k,-1.5,1.9),h:PI/2,kind:'musteri2',ad:S,pose:'wave'});K.kp=d.koy(mesh('kapak',kapak),q.x,q.z,{y:1.41});K.kp.rotation.set(-1.05,k.h,0,'YXZ');K.bl=d.koy(mesh('bolme',bolme),r.x,r.z,{y:.93,h:k.h});
    yaninda(d);d.soyle([[S,'Bir dakika bakar mısınız! Bizimki tık demiyor.'],[B,'Akü bu. Soğuk gece bitirmiş. Burnunu onun burnuna yanaştır {ad}, kablo kısa.']])},
  update(d,dt){biner(d);arsada(d,dt);const g=d.g,o=d.data,k=d.komsu;if(K.son)return true;
    if(o.d===0){const a=C(d,0,2.2),b=yer(k,0,2.2),ic=d.vardi(5.5)&&surer(d);if(ic)K.t=(K.t||0)+dt;if(ic&&(Math.hypot(a.x-b.x,a.z-b.z)<3.6||K.t>25)){o.d=1;d.soyle([[B,'Yeter, dur. Kaputu aç gel.']]);d.hedefle({...C(d,-.2,2.9),r:1.4,ad:'Kaput'},{yaya:1})}else if(ic&&K.t>3&&!K.y){K.y=1;de(d,'Kablo yetişmez. Kaputlar karşı karşıya gelsin.')}}
    else if(o.d===1&&disarda(d)){if(!K.b){K.b=1;durur(d,C(d,-1.6,1.9),C(d,0,1.5));K.adam.o.pose='stand'}
      if(g.rig.isOpen('hood')){o.d=2;d.hedefle(null);d.sor(B,'Kablo burada. İlk hangisi, {ad}?',['Kırmızı, artı kutba','Siyah, eksi kutba'],i=>{if(!i)d.puan(15,'Kablo sırasını bildin');d.soyle([[B,i?'Yok. Önce kırmızı, artıya. Ters bağlarsan kıvılcım atar.':'Aferin. Siyah en son, o da motorun demirine.']]);bagla(d)})}}
    else if(o.d===3&&(K.m-=dt)<0){if(K.md===0){K.md=1;K.m=5;K.tik=.9;d.soyle([[S,'Yok, yine tık tık ediyor.'],[B,'Acele etme. İki dakika bizimkinden beslensin.']])}
      else if(K.md===1){K.md=2;K.m=2.2;ses(d,'start',.9,0,.9)}else{o.d=4;K.adam=d.kisi({...yer(k,-1.5,1.9),h:PI/2,kind:'musteri2',ad:S});d.soyle([[S,'Çalıştı! Çok yaşayın.'],[B,'Söndürme, yarım saat dolaş ki dolsun.']]);is(d,C(d,.2,1.9),{y:.8,r:.5,sure:1.8,ses:'coin',aralik:.7,label:'Kabloyu sök, topla',ad:'Kablo',act:topla})}}
    if(K.tik>0){const t=K.tik;K.tik-=dt;if((t*3.4|0)!==(K.tik*3.4|0))ses(d,'tock',.5,0,.7)}}},
{id:'donus',text:d=>surer(d)?'Baban sürüyor, yaslan':'Yan koltuğa geç',to:'ev',ikon:'🏠',puan:80,
  begin(d){K={i:0,t:0,z:0};d.g.rig.set('hood',0);yaninda(d);d.soyle([[B,'Ver anahtarı. Dönüşte ben süreyim, sen yoruldun.']])},
  update(d,dt){arsada(d,dt);if(K.son)return true;const c=d.g.car,o=d.data;
    if(surer(d)&&!d.pilot&&!K.a&&!d.konusuyor){K.a=1;d.atla(2,'Baban direksiyona geçti',()=>{if(K.baba)d.kisiSil(K.baba);const R=d.g.road,p=R.pose(R.project(c.x,c.z).s,-1.75,{});if(Math.hypot(c.x-A.x,c.z-A.z)<75)koyAraba(d,p.x,p.z,p.h+PI);d.yolcu('baba',true)})}
    if(!d.pilot)return;K.t+=dt;K.z=c.v<.4?K.z+dt:0;
    if(!d.konusuyor&&K.i<LAF.length&&K.t>3+K.i*16)LAF[K.i++](d,o);
    if(!K.v&&!d.soru&&(d.vardi(6)||K.z>60||K.t>400)){K.v=1;const ev=d.yon.D<9;d.atla(ev?2:6,ev?'Baban arabayı park etti':'Uyuyakalmışsın, eve geldiniz',()=>{d.yolcu(null);d.eveKoy();K.son=1})}}},
]};
// --- işlerin iç adımları ---
function kriko_(d){d.data.d=1;krikoKur(d,0);bijKur(d,true);K.kr=is(d,C(d,-.95,-.72),{y:.3,sure:3.2,ses:'scrape',aralik:1,label:'Krikoyu kaldır',ad:'Kriko',act:d=>{d.data.d=2;kaldir(d,1);d.soyle([[B,'Bijonlar sıkıdır, ağırlığını ver. Söktüklerini cebine koy, kaybolmasın.']]);let n=0;
  for(let i=0;i<4;i++){const{p,y}=bij(d,i);d.spot({...p,y,r:.055,sure:1.1,ses:'tock',aralik:.28,label:'Bijonu sök',act:d=>{K.bij[i].visible=false;ses(d,'coin',.3);if(++n===4){d.data.d=3;is(d,C(d,TX,-1.3),{y:.33,sure:.9,label:'Tekeri çek al',ad:'Teker',act:cek})}}})}}})}
function cek(d){if(d.g.walk.held)d.g.walk.drop();teker(d,0);d.ver('sparetyre');Object.assign(d.data,{d:4,kir:1});d.g.toast('Ellerin simsiyah oldu',2.5);const u=K.usta;
  is(d,u,{y:1.1,r:.6,max:3.2,on:elde(d,'sparetyre'),label:'Lastiği ustaya ver',ad:U,act:(d,s)=>{d.elinden('sparetyre');ses(d,'place');d.spotSil(s);const p=yer(san(d),6.4,-7.4);d.esyaKoy('sparetyre',p.x,p.z);d.soyle([[U,'Ver bakalım. Oo, çivi değil, vida bu. Yama tutar, yeni lastiğe gerek yok.']],bitir)}})}
function bosalt(d){d.data.d=1;is(d,C(d,-.98,1.35),{y:.22,sure:2.6,ses:'scrape',aralik:.9,label:'Tapayı aç',ad:'Karter',act:d=>{d.data.d=2;ses(d,'pour',.7,5);const p=C(d,-.72,1.35);K.ak=d.koy(mesh('ak',ak),p.x,p.z,{y:.08});K.t=0;d.hedefle(null);d.soyle([[B,'Elini çek, sıcak akar. Bak nasıl zift olmuş.']])}})}
function doldur(d){d.data.d=4;const p=yer(san(d),4.4,-9.4),m=d.esyaKoy('oil',p.x,p.z);d.g.rig.set('hood',1);d.soyle([[B,'Kaputu açtım. Bidon şurada. Yavaş dök, taşırma.']]);
  is(d,p,{y:.15,label:'Yağı al',ad:'Yağ bidonu',on:()=>!d.g.walk.held,act:(d,s)=>{if(!d.ver('oil'))return;d.kaldir(m);d.spotSil(s);d.data.d=5;is(d,C(d,.05,1.75),{y:.92,r:.45,sure:3.6,ses:'pour',aralik:2.6,label:'Yağı dök',ad:'Motor',on:elde(d,'oil'),act:d=>{d.g.care.oil=1}})}})}
function sik(d){d.elinden('sparetyre');teker(d,1);ses(d,'place');d.data.d=2;let n=0,ilk;for(let i=0;i<4;i++){const{p,y}=bij(d,i);d.spot({...p,y,r:.055,sure:1,ses:'tock',aralik:.22,label:'Bijonu sık',act:d=>{K.bij[i].visible=true;ses(d,'tock',.8);
  if(++n===1)ilk=i;else if(n===2){if(i===(ilk+2)%4)d.puan(15,'Bijonu çapraz sıktın');else de(d,'Yan yana sıkma, teker yamuk oturur. Karşısındakine geç.')}
  if(n===4){d.data.d=3;K.kr=is(d,C(d,-.95,-.72),{y:.3,sure:1.8,ses:'scrape',aralik:.9,label:'Krikoyu indir',ad:'Kriko',act:d=>{K.in=1;kaldir(d,0);d.kaldir(K.kriko);Object.assign(d.g.care.tyres[TI],{p:1,leak:0});ses(d,'place');
    d.sor(U,`Eline sağlık. Yama ${tl(FIYAT.yama)}, kayış benden olsun.`,['Buyur usta','Baba, sen verir misin?'],i=>{if(!i&&d.g.wallet.can(FIYAT.yama)){d.g.wallet.pay(FIYAT.yama);ses(d,'coin');d.saygi(B,.03);d.soyle([[B,'Elim cüzdana gitmişti, sen önce davrandın.']],bitir)}else d.soyle([[B,'Verelim. Okurken de böyle derdin.']],bitir)})}})}}})}}
// i: 0 sol, 1 sağ; önce serilir, sonra kanca gerilir
const serer=i=>d=>{const p=C(d,i?-.93:.93,-1.3),t=i?'Sağ':'Sol',ad=t+' arka teker';is(d,p,{y:.55,sure:2,ses:'coin',aralik:.5,label:t+' tekere zinciri ser',ad,act:d=>{d.kaldir(K.yig[i]);K.s[i]=1;ZN[i].rotation.x=0;zincirler(K.s);
  is(d,p,{y:.3,sure:2.4,ses:'tock',aralik:.5,label:t+' kancayı ger, kilitle',ad,act:d=>{K.s[i]=2;zincirler(K.s);ses(d,'coin',.5,0,.7);
    if(i){d.data.zincir=1;d.g.rig.set('trunk',0);d.puan(10,'Zincirler sıkı');d.soyle([[B,'Çek bakayım. Sallanmıyor, güzel. Benden çabuk taktın.']],bitir);return}
    d.sor(B,'Doğduğun gece hastaneye bu zincirlerle gittik.',['Anlatsana baba','Kar çok muydu?'],i=>d.soyle([[B,i?'Diz boyu. Sokakta bizden başka araba yok.':'Gece üç. Annen arkada bağırıyor, ben burada kanca arıyorum.'],[B,'Parmaklarım tutmadı, eldiveni dişimle çıkardım. Yirmi dakikada takmışım.']]));serer(1)(d)}})}})};
function topla(d){K.kab.forEach(m=>{d.kaldir(m);m.geometry.dispose()});d.kaldir(K.kp);d.kaldir(K.bl);d.g.rig.set('hood',0);ses(d,'hood_close');
  d.sor(S,'Borcum ne kadar?',['Ne borcu, geçmiş olsun','Gönlünden ne koparsa'],i=>{d.saygi(B,i?-.04:.05);if(i){d.g.wallet.tl+=200;ses(d,'coin');d.g.toast('+'+tl(200),2);d.soyle([[S,'Buyur, iki yüz var üstümde.'],[B,'Yolda kalandan para alınmaz {ad}.']],bitir)}else{d.g.cargo.put('honey');d.soyle([[S,'Olmaz öyle. Bende bizim arıların balı var, birini bagajınıza koyuyorum.'],[B,'Annen balı görünce arsayı sormaz.']],bitir)}})}
// dönüş yolu sohbeti
const LAF=[d=>d.soyle([[B,'Koltuğu ne kadar geri çekmişsin, ayağım yetişmiyor.']]),
  (d,o)=>d.soyle([[B,o.fr0>o.fr1?`${o.fr0} metreden ${o.fr1} metreye indi. Unutma bunu.`:'Zincirin farkını gördün.'],[B,'Ama zincirle de elliyi geçme. Koparsa çamurluğu yırtar.']]),
  d=>d.sor(B,'O gece var ya, hastaneye gittiğimiz gece. Araba kapıda bir daha çalışmadı.',['Ne yaptın?','Akü müydü?'],i=>d.soyle([[B,i?'Aküydü. Demin o adamı görünce aklıma geldi.':'Bıraktım orada, annenle içeri koştum. Kapısı bile açık kalmış.'],[B,'Sabah çıktım, biri kapıyı kapatmış, aküye kablo takıp çalıştırmış. Not da bırakmamış.'],[B,'O gün bugün bagajda kablo taşırım.']])),
  d=>d.soyle([[B,'Haftaya yine gelsen şu amortisörlere de bakardık.'],[B,'Yani işin olmazsa.']]),
  d=>d.soyle([[B,'Annene kaydığımızı söyleme. Zincir taktık dersin.']])];
