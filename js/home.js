// Yolun sonundaki ev: bahçe, park yeri, çıkmaz sokak, kapı ve karşılama
// Bahçe ekseni: başlangıç park yerinin ortası, +z yola doğru, +x gelinen yöne (geri), y yukarı
import {T,V,Geo,mat} from './geo.js';
import {World} from './world.js';
import {rng,damp,clamp,lerp,wrapPi} from './util.js';
const WIN='#ffad48',WALL='#efe3cc',WOOD='#7a5638',TILE='#b4532f',ST=['#a79c8a','#978c7b','#b5aa97','#8c8375','#a39479'];
const DOOR=[.6,.32,-14.42]; // menteşe
const toWorld=(H,x,y,z)=>{const c=Math.cos(H.h+Math.PI/2),s=Math.sin(H.h+Math.PI/2);return V(H.x+c*x+s*z,H.y+y,H.z-s*x+c*z)};
// world.js parça kurarken çağırır. S: sabit geometri, o: parça kökeni, c: parça (col, pools, yard)
export function buildHome(world,c,S,o){
  const road=world.road,H=road.homePos,r=rng(road.seed^0x77),X1=17,X0=road.homeS-road.end,ZB=-30;
  S.at(H.x-o.x,H.y,H.z-o.z,H.h+Math.PI/2);
  const col=(x,z,hw,hl)=>{const w=toWorld(H,x,0,z);c.col.push({x:w.x,z:w.z,h:H.h+Math.PI/2,hw,hl})},post=(x,z,q)=>{const w=toWorld(H,x,0,z);c.col.push({x:w.x,z:w.z,r:q})};
  const plant=(k,x,z,s,y=0)=>{const w=toWorld(H,x,y,z);(c.homeP=c.homeP||[]).push([k,w.x,w.y,w.z,s,r()*6.28])},pool=(x,z,q)=>{const w=toWorld(H,x,.05,z);world.pool(c,w.x-o.x,w.y,w.z-o.z,q)};
  // taş duvar: x ya da z boyunca örülü sıralar, üstünde kapak taşı
  const wall=(a,b,k,alongX,rows=3)=>{const L=b-a,m=(a+b)/2,h=rows*.27;alongX?S.box(m,-.8,k,L,.8+h-.02,.3,'#7d7466'):S.box(k,-.8,m,.3,.8+h-.02,L,'#7d7466');
    for(let j=0;j<rows;j++)for(let u=a+(j%2)*.25;u<b-.1;){const w=Math.min(b-u,.42+r()*.42),d=.38+r()*.05;alongX?S.box(u+w/2,j*.27,k,w-.03,.25,d,r.pick(ST)):S.box(k,j*.27,u+w/2,d,.25,w-.03,r.pick(ST));u+=w}
    for(let u=a;u<b-.05;u+=.9){const w=Math.min(b-u,.9);alongX?S.box(u+w/2,h,k,w-.02,.08,.5,'#beb4a2'):S.box(k,h,u+w/2,.5,.08,w-.02,'#beb4a2')}
    alongX?col(m,k,L/2,.25):col(k,m,.25,L/2)};
  wall(X0,-1.1,-7.3,true);wall(1.1,X1,-7.3,true);wall(ZB,-7.5,X1,false);
  // çıkmaz sokak: yolu kesen yüksek duvar, önünde kırmızı-beyaz bariyer
  wall(ZB,48,X0,false,5);for(let i=0;i<14;i++)S.box(X0+1.3,.62,7.1+i*.55,.07,.3,.55,i%2?'#f4f4f0':'#d63a26');for(let i=0;i<14;i+=2)S.box(X0+1.35,.72,7.1+i*.55,.05,.1,.12,'#ff5a3c',6);for(const z of[7.4,10.7,14])S.box(X0+1.22,-.4,z,.1,1.4,.1,'#8b9299');col(X0+1.3,10.7,.12,3.9);
  // arka çit
  for(let x=X0;x<X1;x+=2.2)S.box(x,-.5,ZB,.1,1.7,.1,WOOD);for(const y of[.4,.85])S.box((X0+X1)/2,y,ZB,X1-X0,.1,.05,'#8f6a47');col((X0+X1)/2,ZB,(X1-X0)/2,.1);
  // bahçe kapısı: iki taş ayak, açık ahşap kanatlar, fenerler, posta kutusu
  for(const s of[1,-1]){S.box(s*1.35,-.5,-7.3,.5,2,.5,'#a79c8a');S.box(s*1.35,1.5,-7.3,.62,.1,.62,'#beb4a2');S.box(s*1.35,1.6,-7.3,.2,.3,.2,WIN,12);S.box(s*1.35,1.9,-7.3,.28,.06,.28,'#2b2d30');for(let i=0;i<6;i++)S.box(s*1.08,.12,-7.65-i*.17,.04,.95,.11,'#3d6b5a');for(const y of[.3,.8])S.box(s*1.05,y,-8.08,.04,.08,1,'#33594b')}
  S.box(2.3,-.3,-6.85,.09,1.4,.09,WOOD);S.box(2.3,1.1,-6.8,.26,.24,.42,'#b8352a');S.box(2.3,1.34,-6.8,.2,.07,.42,'#b8352a');S.box(2.45,1.2,-6.9,.03,.22,.05,'#e9c23c');
  // taş yol, park yerinin iki yanında beyaza boyalı taşlar
  for(let z=-7.6;z>-11.6;z-=.62)for(const x of[-.62,0,.62])S.box(x+(r()-.5)*.08,-.3,z,.55+r()*.06,.32+r()*.02,.55,r.pick(ST));
  for(const s of[1,-1])for(let i=0;i<9;i++)S.blob(s*4.1,.05,-3.4+i*.72,.17,.14,.2,i%2?'#e9e5da':'#cfc8b8',1,.2);
  S.box(-4.6,-.3,-4.6,.08,2.3,.08,'#8b9299');S.box(-4.6,1.6,-4.55,.55,.55,.04,'#1f5fa8');for(const q of[[-.09,.09,.06,.38],[.02,.41,.2,.06],[.02,.24,.2,.06],[.12,.27,.06,.17]])S.box(-4.6+q[0],1.6+q[1],-4.52,q[2],q[3],.02,'#ffffff');
  house(S,r);col(0,-18.4,5.6,4);for(const x of[-4.2,-1.5,1.5,4.2])post(x,-12,.12);
  // sardunyalı saksılar ve asma
  for(const x of[-4.6,-2.9,-1.15,1.15,2.9,4.6]){S.cyl(x,.3,-12.35,.15,.21,.34,9,'#b5623c');plant('flower',x,-12.35,.75,.58);plant('bush',x,-12.35,.16,.55)}
  for(let i=0;i<13;i++)plant('bush',-4.5+i*.75,-13.2+Math.sin(i*2.1)*.7,.3+r()*.14,2.45);for(const x of[-4.2,4.2])for(const y of[.4,1.1,1.8])plant('bush',x,-12.05,.17,y);
  // çınarın altında masa
  plant('plane',-10.5,-15.5,1.35);post(-10.5,-15.5,.4);S.cyl(-9.6,0,-11.4,.05,.05,.74,6,'#5b4836');S.cyl(-9.6,.74,-11.4,.62,.62,.05,18,'#e8e2d4');S.cyl(-9.6,.79,-11.4,.17,.17,.02,12,'#c9ced4');S.cyl(-9.7,.81,-11.4,.07,.05,.13,9,'#c9ced4');for(const a of[.3,2.4,4.5]){const x=-9.6+Math.cos(a)*.95,z=-11.4+Math.sin(a)*.95;S.box(x,.42,z,.4,.05,.4,'#8a5f3c');for(const p of[-.16,.16])for(const q of[-.16,.16])S.box(x+p,0,z+q,.04,.42,.04,'#6f4b2e');S.box(x+Math.cos(a)*.18,.47,z+Math.sin(a)*.18,Math.abs(Math.sin(a))*.3+.05,.45,Math.abs(Math.cos(a))*.3+.05,'#8a5f3c')}post(-9.6,-11.4,.6);
  // ipte çamaşır
  for(const x of[8.4,14.2]){S.cyl(x,-.4,-11.2,.05,.05,2.4,6,'#6f4b2e');S.box(x,1.9,-11.2,.06,.06,.7,'#6f4b2e')}for(const z of[-11.5,-10.9])S.box(11.3,1.92,z,5.8,.015,.015,'#e8e8e4');
  [['#f4f1ea',.95,1.25],['#c8dbe8',.6,.7],['#c8453a',.5,.62],['#f4f1ea',.9,1.2],['#3f5f86',.42,.95],['#e7c76a',.5,.6]].forEach(([k,w,h],i)=>{S.box(9+i*.88,1.93-h,i%2?-10.9:-11.5,w*.85,h,.025,k);for(const q of[-.3,.3])S.box(9+i*.88+q*w,1.88,i%2?-10.9:-11.5,.03,.1,.05,'#d9a35c')});
  // sundurma ve odunluk
  for(const[x,z]of[[7.6,-15.6],[12.4,-15.6],[7.6,-19.6],[12.4,-19.6]])S.box(x,-.4,z,.14,z>-17?2.9:3.7,.14,WOOD);S.quad(V(7,2.45,-15),V(13,2.45,-15),V(13,3.45,-20.2),V(7,3.45,-20.2),'#8d4a30',0,V(10,-9,-17));S.quad(V(7,2.4,-15),V(13,2.4,-15),V(13,3.4,-20.2),V(7,3.4,-20.2),WOOD,0,V(10,30,-17));for(let i=0;i<20;i++)S.quad(V(7+i*.3,2.5,-15),V(7.1+i*.3,2.5,-15),V(7.1+i*.3,3.5,-20.2),V(7+i*.3,3.5,-20.2),'#a65a3a',0,V(10,-9,-17));
  for(let j=0;j<7;j++)for(let i=0;i<14-(j>4?j:0);i++)S.box(8+i*.3,.02+j*.2,-19,.26,.18,.9,r.pick(['#a57c50','#8f6640','#b98f60','#7d5a3a']));col(10,-19,2.4,.5);S.cyl(8.6,0,-16.4,.28,.26,.45,9,'#8f6640');S.box(8.6,.42,-16.4,.05,.55,.05,'#a57c50');S.box(8.6,.9,-16.32,.05,.13,.26,'#9aa1a8');
  // meyve ağaçları, gül tarhı, sınır ağaçları
  for(const[k,x,z,s]of[['oak',-19,-19,.75],['olive',-25,-13,.9],['oak',-26,-24,.8],['olive',14.5,-25,.8],['cypress',-6.9,-24,.8],['cypress',6.9,-24,.8]]){plant(k,x,z,s);post(x,z,.3)}
  for(let x=-14;x<15;x+=1.1)if(Math.abs(x)>1.8){plant('bush',x,-8,.24+r()*.12);if(r.chance(.7))plant('flower',x+.4,-8.3,.8)}
  for(let z=-26;z<44;z+=3.1){plant(r.pick(['pine','oak','spruce','oak']),X0-3.5-r()*4,z,.9+r()*.3);plant('bush',X0-1.4,z+1.5,.7+r()*.4)}
  // veranda yerden yüksek: yürürken basamak yerine kısa rampa gibi hissedilir
  road.deck=(x,z,y)=>{const a=H.h+Math.PI/2,dx=x-H.x,dz=z-H.z,X=dx*Math.cos(a)-dz*Math.sin(a),Z=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(X)<4.8&&Z<-11.5&&Z>-14.5?lerp(y,Math.max(y,H.y+.3),clamp((-11.5-Z)/.55)):y};
  S.m=null;pool(0,-11.6,6);pool(0,-6.6,4);pool(X0+2.5,10.7,4)}
function house(S,r){const F=-14.4,B=-22.4,D=(F+B)/2,wins=[];
  S.box(0,-1.5,D,11.3,1.8,8.3,'#8f8576');S.box(0,.3,D-.65,11,3,6.7,WALL);for(const s of[1,-1])S.box(s*3.05,.3,F-.65,4.9,3,1.3,WALL);S.box(0,2.5,F-.65,1.2,.8,1.3,WALL);
  // antre: kapı açılınca görünen aydınlık hol
  S.box(0,.31,F-1.28,1.2,2.2,.04,'#a86c34',7);S.box(-.58,.31,F-.7,.03,2.2,1.2,'#a8733c',7);S.box(.58,.31,F-.7,.03,2.2,1.2,'#a8733c',7);S.box(0,.3,F-.65,1.2,.03,1.3,'#7c4a28',7);S.box(.12,1.35,F-1.24,.42,.5,.02,'#5a3a22',7);S.box(.12,1.4,F-1.22,.34,.4,.02,'#dcc49a',7);
  // kiremit çatı: mahya x boyunca
  const e=.55,Y=3.12,R=7.05,xa=-5.5-e,xb=5.5+e,zf=F+e,zb=B-e,c=V(0,3.5,D);S.quad(V(xa,Y,zf),V(xb,Y,zf),V(xb,R,D),V(xa,R,D),TILE,0,c);S.quad(V(xa,Y,zb),V(xb,Y,zb),V(xb,R,D),V(xa,R,D),TILE,0,c);
  const u=V(0,40,D);S.quad(V(xa,Y-.1,zf),V(xb,Y-.1,zf),V(xb,R-.1,D),V(xa,R-.1,D),'#8a6446',0,u);S.quad(V(xa,Y-.1,zb),V(xb,Y-.1,zb),V(xb,R-.1,D),V(xa,R-.1,D),'#8a6446',0,u);
  for(const z of[zf,zb])S.box(0,Y-.14,z,xb-xa,.17,.07,'#6f4b2e');for(const x of[xa,xb])for(const z of[zf,zb])S.quad(V(x,Y-.14,z),V(x,Y+.03,z),V(x,R+.03,D),V(x,R-.14,D),'#6f4b2e',0,c);
  for(let x=xa;x<xb;x+=.42)S.tube(x+.21,R+.02,D,.13,.4,7,'#a14a2a');for(const s of[1,-1])S.tri(V(s*5.5,3.3,F),V(s*5.5,3.3,B),V(s*5.5,R-.12,D),WALL,0,c);
  S.tube(0,Y-.06,zf+.1,.075,xb-xa,7,'#8d9196');for(const x of[-5.4,5.4])S.cyl(x,.1,F+.1,.045,.045,2.9,6,'#8d9196');
  // çatı pencereleri
  for(const x of[-2.7,2.7]){S.box(x,3.9,F-1.35,1.7,1.35,1.7,WALL);S.gable(x,5.2,F-1.35,2.15,.95,2.1,TILE,WALL);wins.push([x,4.2,F-.5,.95,.9])}
  S.box(3.9,4.8,D-1.1,.75,3,.75,'#9b6a55');S.box(3.9,7.8,D-1.1,.92,.12,.92,'#b3aa9b');for(const q of[-.17,.17])S.cyl(3.9+q,7.92,D-1.1,.11,.09,.32,8,'#a14a2a');
  // pencereler: söve, kayıt, kepenk, denizlik
  for(const x of[-4.1,-2.15,2.15,4.1])wins.push([x,1.2,F,.95,1.3,1]);
  for(const[x,y,z,w,h,sh]of wins){S.box(x,y-.07,z+.02,w+.2,h+.14,.08,'#fbf7ee');S.box(x,y,z+.05,w,h,.05,WIN,12);S.box(x,y,z+.075,.05,h,.03,'#fbf7ee');S.box(x,y+h*.6,z+.075,w,.045,.03,'#fbf7ee');S.box(x,y-.12,z+.12,w+.34,.07,.26,'#d8cfbd');
    if(sh)for(const s of[1,-1])for(let i=0;i<9;i++)S.box(x+s*(w/2+.29),y+i*h/9,z+.05,.36,h/9-.02,.05+i%2*.012,'#3d6b5a')}
  for(const s of[1,-1])for(const z of[D-2,D+1.6]){S.box(s*5.52,1.15,z,.06,1.4,1.05,'#fbf7ee');S.box(s*5.55,1.2,z,.05,1.3,.95,WIN,12);S.box(s*5.58,1.2,z,.03,1.3,.05,'#fbf7ee')}S.box(5.52,4.3,D,.06,1,.8,'#fbf7ee');S.box(5.55,4.35,D,.05,.9,.7,WIN,12);
  // veranda: taş zemin, basamak, asma çardağı, sedir
  S.box(0,-1,-13.2,9.6,1.3,2.5,'#a89d8b');S.box(0,-1,-11.75,2.2,1.15,.5,'#b5aa97');for(const x of[-4.2,-1.5,1.5,4.2])S.box(x,.3,-12.1,.14,2.2,.14,WOOD);S.box(0,2.5,-12.1,9.4,.16,.14,WOOD);S.box(0,2.6,-14.3,9.4,.14,.1,WOOD);for(let x=-4.5;x<4.6;x+=.6)S.box(x,2.66,-13.15,.07,.1,2.8,'#8a6446');
  for(const s of[1,-1]){for(const y of[.55,.95])S.box(s*2.85,y,-12.1,2.6,.06,.05,WOOD);for(let i=0;i<9;i++)S.box(s*(1.75+i*.28),.45,-12.1,.04,.5,.04,WOOD)}
  S.box(-3,.3,-13.95,1.9,.4,.62,'#8a5f3c');S.box(-3,.7,-13.95,1.86,.12,.6,'#b0413a');S.box(-3,.8,-14.22,1.86,.42,.12,'#c25a45');for(const x of[-3.7,-2.3])S.box(x,.82,-14.08,.4,.34,.14,'#e6d9bd');
  // kapı çevresi, sundurması, fener, paspas, zil
  for(const s of[1,-1])S.box(s*.67,.3,F+.02,.14,2.28,.1,WOOD);S.box(0,2.5,F+.02,1.5,.14,.12,WOOD);S.box(.92,1.95,F+.1,.16,.26,.16,WIN,12);S.box(.92,2.21,F+.09,.22,.05,.22,'#2b2d30');S.box(.88,1.42,F+.03,.09,.14,.04,'#e9e2d0');S.box(.88,1.47,F+.055,.035,.035,.03,'#b8352a');S.box(0,.3,-13.85,.95,.025,.55,'#7b3f2c')}
export class Home{
  constructor(g){this.g=g;this.people=[];this.open=0;this.target=0;this.smokePos=null;this.grp=null}
  get H(){return this.g.road.homePos}
  // yerel nokta -> dünya; dünya -> yerel
  w(x,y,z){return toWorld(this.H,x,y,z)}
  local(p){const H=this.H,a=H.h+Math.PI/2,dx=p.x-H.x,dz=p.z-H.z;return{x:dx*Math.cos(a)-dz*Math.sin(a),z:dx*Math.sin(a)+dz*Math.cos(a)}}
  build(){const G=new Geo(),H=this.H;G.box(-.59,0,0,1.18,2.17,.06,'#2f5d50');for(const[y,h]of[[.2,.75],[1.1,.85]])for(const x of[-.86,-.32])G.box(x,y,0,.4,h,.085,'#274e43');for(const z of[.06,-.06])G.box(-1.08,1,z,.05,.16,.05,'#c9ced4');
    this.grp=new T.Group();this.grp.position.set(H.x,H.y,H.z);this.grp.rotation.y=H.h+Math.PI/2;this.door=new T.Mesh(G.build(),mat({snow:0}));this.door.castShadow=true;this.door.position.set(...DOOR);this.grp.add(this.door);
    // kapı fenerinin duvara, açık kapının verandaya vurduğu ışık (gerçek lamba yok: gölgelendirici yeniden derlenmesin)
    const wash=new T.Mesh(new T.PlaneGeometry(6.4,4.4),World.pool);wash.position.set(.6,1.75,-14.3);wash.renderOrder=3;this.grp.add(wash);this.beam=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),World.pool.clone());this.beam.position.set(0,.36,-12.6);this.beam.scale.set(2.6,1,4.6);this.beam.renderOrder=3;this.grp.add(this.beam);this.g.scene.add(this.grp);
    this.smokePos=this.w(3.9,8.35,-19.5);this.add('cat','sit',-2.3,.82,-13.9,.2)}
  add(kind,pose,x,y,z,ry){const p=this.w(x,y,z),o={x:p.x,y:p.y,z:p.z,h:this.H.h+Math.PI/2+ry,kind,pose};this.people.push(o);o.id=this.g.people?.add(o)}
  ring(){if(this.target)return;this.g.audio?.play('bell');this.wait=1.1}
  // kapı açılır, ışık vurur, aile verandaya çıkar
  welcome(){if(this.target||!this.H)return;this.target=1;this.g.audio?.play('door_open')}
  parked(){const H=this.H,c=this.g.car;if(!H||c.v>.6)return false;const p=this.local(c);return Math.abs(p.x)<7&&Math.abs(p.z)<4.6}
  // günün başladığı yer: bahçe kapısının önü, yüz sokağa dönük
  cikis(){const p=this.w(.2,0,-8.9);return[p.x,p.z,this.g.car.s,this.H.h+Math.PI/2,-.04]}
  spots(){const g=this.g,H=this.H;if(!H||g.road.net||Math.hypot(g.cam.position.x-H.x,g.cam.position.z-H.z)>40)return[];
    return[{id:'home_bell',pos:this.w(.88,1.48,-14.33),r:.3,max:2.4,label:'Zili çal',on:()=>!this.target&&!this.wait&&!g.walk?.held,act:()=>this.ring()},
      {id:'home_drop',pos:this.w(0,1.2,-14.2),r:.75,max:3,label:'Eve götür',on:()=>!!g.walk?.held,act:()=>this.deliver()}]}
  deliver(){const w=this.g.walk,m=w.held?.mesh,h=w.take();if(!h)return;const n=this.n=(this.n||0)+1;if(m){m.position.set(1.5+(n-1)%5*.55,.3,-13.9+Math.floor((n-1)/5)*.5);m.rotation.set(0,n*.7,0);m.visible=true;this.grp.add(m)}this.g.audio?.play('place');this.g.quests?.on('home',h.id);this.wait||this.ring()}
  update(dt){const g=this.g,H=this.H,road=g.road,car=g.car;
    if(car.s>road.end-3){const p=road.pose(road.end-3.2,car.d,{});car.s=road.end-3.2;car.x=p.x;car.z=p.z;car.vx=car.vz=0} // duvarın çevresinden dolaşılamaz
    if(!H)return;if(!this.grp)this.build();
    if(this.wait>0&&(this.wait-=dt)<=0){this.wait=0;this.welcome()}
    this.open=damp(this.open,this.target,2.6,dt);this.door.rotation.y=-this.open*1.75;this.beam.material.opacity=this.open*(.18+World.pool.opacity);
    if(this.open>.55&&!this.out&&!this.bos){this.out=1;this.walkOut=[];for(const[k,pose,x,y,z,ry]of[['anne','wave',-.75,.3,-12.9,.05],['baba','stand',.75,.3,-13.1,-.1],['oldwoman','stand',-1.7,.3,-13.3,.2],['child','wave',.1,.15,-11.75,0]]){
      const p0=this.w(clamp(x*.18,-.22,.22),.3,-14.9),to=this.w(x,y,z),hTo=this.H.h+Math.PI/2+ry;
      const o={x:p0.x,y:p0.y,z:p0.z,h:Math.atan2(to.x-p0.x,to.z-p0.z),kind:k,pose:'walk',len:9};
      this.people.push(o);o.id=this.g.people?.add(o);const pe=this.g.people?.l.find(q=>q.id===o.id);
      if(pe){pe.busy=1;this.walkOut.push({pe,to,pose,hTo})}}}
    if(this.walkOut?.length&&dt>0)for(let i=this.walkOut.length-1;i>=0;i--){const q=this.walkOut[i],P=q.pe.G.position,dx=q.to.x-P.x,dz=q.to.z-P.z,D=Math.hypot(dx,dz);
      if(D<.14){P.copy(q.to);q.pe.pose=q.pose;q.pe.busy=0;q.pe.sp=0;q.pe.G.rotation.y+=wrapPi(q.hTo-q.pe.G.rotation.y)*(1-Math.exp(-8*dt));if(Math.abs(wrapPi(q.hTo-q.pe.G.rotation.y))<.04){q.pe.G.rotation.y=q.hTo;this.walkOut.splice(i,1)}}
      else{q.pe.h=Math.atan2(dx,dz);q.pe.dir=1;P.y=damp(P.y,q.to.y,8,dt)}}}
}
