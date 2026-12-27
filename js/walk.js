// Araçtan inme, yürüme, etkileşim ve elde taşıma. Dışarıda yalnız birinci şahıs; beden yok.
import {T,V,Geo,mat} from './geo.js';
import {groundY} from './road.js';
import {wallAt} from './world.js';
import {hit} from './car.js';
import {touch} from './touch.js';
import {itemMesh,campChairMesh,ITEMS} from './cargo.js';
import {clamp,lerp,damp,smooth,wrapPi} from './util.js';
const EYE=1.66,R=.3,FAR=120,INTO=.75,OUT=1.65,q0=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ'),face=(yaw,pitch,roll=0,q=new T.Quaternion())=>q.setFromEuler(e0.set(pitch,yaw+Math.PI,roll,'YXZ'));
// iniş: [süre payı, x,y,z (araç yereli), sola dönüş, bakış eğimi, baş yatması]; ilk ve son satır koltuk ve doorOut ile değişir
const KEYS=[[0,0,0,0,0,0,0],[.2,.37,1.1,-.23,.7,-.38,-.03],[.45,.56,1.04,-.24,1.2,-.34,-.12],[.65,.93,.99,-.3,1.4,-.42,-.1],[.84,1.34,1.32,-.5,1.2,-.24,-.03],[1,0,0,0,.72,-.06,0]];
let cur=null; // dinleyiciler bir kez kurulur, geçerli yürüyüşe iletir
const canvas=document.getElementById('c'),locked=()=>!!document.pointerLockElement;let drag=null;
const bakar=w=>w&&(w.mode==='out'||w.mode==='yolcu');
canvas.addEventListener('pointerdown',e=>{const w=cur;if(!bakar(w)||w.g.state!=='play'||e.button===1)return;if(e.pointerType==='touch'){if(drag||e.clientX<innerWidth*.35)return}else{if(locked()){if(!e.button)w.press=w.hit=true;return}if(!e.button)w.lock()}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,t:performance.now(),touch:e.pointerType==='touch',right:e.button===2};w.press=!e.button;try{canvas.setPointerCapture(e.pointerId)}catch{}});
addEventListener('pointermove',e=>{const w=cur;if(!bakar(w))return;if(locked()){w.look(e.movementX,e.movementY,.0021);return}if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);if(drag.m>14)w.press=false;w.look(dx,dy,drag.touch?.0056:.0042)});
const up=e=>{if(cur){cur.press=false;if(drag?.id===e.pointerId&&!drag.right&&drag.m<14&&performance.now()-drag.t<350&&e.type==='pointerup')cur.hit=true}if(drag?.id===e.pointerId)drag=null};addEventListener('pointerup',up);addEventListener('pointercancel',up);
export class Walk{
  constructor(g){Object.assign(this,{g,mode:'drive',x:0,y:0,z:0,s:0,d:0,yaw:0,pitch:0,vx:0,vz:0,t:0,step:0,shake:0,camMode:0,ground:[],chair:null,focus:null,press:false,hit:false,fov:69,easeT:0});this.p0=V(0,0,0);this.r0=new T.Quaternion();cur=this;touch.walk=false}
  get active(){return this.mode!=='drive'}
  // fare kilidi: tarayıcı izin vermezse sessizce sürükleyerek bakışa kalır
  lock(){if(touch.on||locked())return;try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}}
  unlock(){this.own=true;try{document.exitPointerLock?.()}catch{}setTimeout(()=>this.own=false,300)}
  look(dx,dy,k){const f=(this.focus?.hold&&this.press?.4:1)*k;this.yaw=wrapPi(this.yaw-dx*f);this.pitch=clamp(this.pitch-dy*f,-1.35,1.3)}
  // --- elde taşınan ---
  get held(){return this._h||null}
  set held(h){if(this._h&&this._h!==h)this.g.scene.remove(this._h.rig);this._h=h||null}
  give(id){if(this._h){this.g.toast?.('Ellerin dolu. Önce elindekini bagaja koy ya da yere bırak.',3);return false}
    const mesh=itemMesh(id),b=new T.Box3().setFromObject(mesh),s=b.getSize(V(0,0,0)),rig=new T.Group(),w=clamp(s.x/2,.05,.3),low=-.3-Math.max(0,s.y-.22)*.75;mesh.position.set(0,low,-.42-s.z/2);rig.add(mesh);
    // eller: iki yandan alttan kavrar
    const G=new Geo();G.u=[];for(const i of[1,-1]){const h=V(i*(w+.025),low+Math.min(.07,s.y*.4),-.4-s.z/2),e=V(i*(w+.17),low-.2,-.06),m=h.clone().lerp(e,.3);G.limb(m,e,.036,.052,7,'#35506b');G.limb(h,m,.03,.032,7,'#d9a47e');G.blob(h.x,h.y,h.z,.026,.045,.055,'#d9a47e',1,.05);for(let k=0;k<4;k++)G.limb(V(h.x,h.y-.03,h.z-.045+k*.022),V(h.x-i*.045,h.y-.045,h.z-.05+k*.022),.011,.009,5,'#d9a47e')}
    const hands=new T.Mesh(G.smooth().build(),mat({snow:0}));hands.frustumCulled=false;rig.add(hands);this.g.scene.add(rig);this.held={id,mesh,rig,t:0};this.g.audio?.play('pickup',.5);
    if(id==='chair'&&!this._chTip){this._chTip=1;this.g.toast?.('Yere kurmak için '+(touch.on?'bırak düğmesine ya da ekrana dokun.':'G tuşuna bas.'),3.5)}return true}
  // elden çıkar (bagaja koyarken): {id,pos}
  take(){const h=this._h;if(!h)return null;const pos=h.mesh.getWorldPosition(V(0,0,0));this.held=null;return{id:h.id,pos}}
  // yere bırakılanlar: kamp sandalyesi yere açılır, öteki eşyalar ground listesinde durur
  drop(){if(!this._h||this.masa)return;if(this._h.id==='chair')return this.placeChair();const h=this.take(),c=this.block(this.x+Math.sin(this.yaw)*.75,this.z+Math.cos(this.yaw)*.75,.2);this.put(h.id,c.x,h.pos.y,c.z,this.yaw);this.g.audio?.play('place',.5)}
  // kamp sandalyesini yere kurma, katlama ve uzaklaşınca bagaja toplama (kayıpsız kural)
  placeChair(){if(this._h?.id!=='chair'||this.masa)return false;const tx=this.x+Math.sin(this.yaw)*.95,tz=this.z+Math.cos(this.yaw)*.95,c=this.block(tx,tz,.34),q=this.g.road.project(c.x,c.z,this.s||this.g.car.s),gy=groundY(this.g.road,c.x,c.z,q);
    if(Math.abs(gy-this.y)>.95||gy<.32){this.g.toast?.('Buraya sandalye kurulamaz.',2.2);return false}
    this.removeChair();this.take();this.spawnChair(c.x,gy,c.z,this.yaw,0);this.g.audio?.play('place',.65);return true}
  spawnChair(x,y,z,ry,openT=1){this.removeChair();const cm=campChairMesh();cm.group.position.set(x,y,z);cm.group.rotation.y=ry;cm.setOpen(openT);this.g.scene.add(cm.group);this.chair={x,y,z,ry,openT,folding:false,cm}}
  removeChair(){if(!this.chair)return;this.chair.cm.group.removeFromParent();this.chair=null}
  foldChair(){if(!this.chair||this.chair.folding||this._h||this.masa)return;this.chair.folding=true;this.g.audio?.play('pickup',.55)}
  reclaimChair(){if(!this.chair||this.masa?.kamp)return false;const c=this.g.car;if(!c)return false;if(Math.hypot(this.chair.x-c.x,this.chair.z-c.z)<35)return false;if(!this.g.cargo?.put('chair',null,1))return false;const last=this.g.cargo.list.at(-1);if(last)last.a=null;this.removeChair();this.g.toast?.('Kamp sandalyesi bagaja toplandı.',3);return true}
  put(id,x,y,z,ry){const m=itemMesh(id),q=this.g.road.project(x,z,this.s||this.g.car.s),gy=groundY(this.g.road,x,z,q);m.position.set(x,Math.max(gy,y),z);m.rotation.y=ry;this.g.scene.add(m);this.ground.push({id,m,gy,vy:0})}
  // --- iniş, biniş ---
  exit(camMode=0){const g=this.g;if(this.active||g.car.v>=.6||g.gun?.pilot)return false;this.camMode=camMode;this.mode='exit';this.t=0;this.in=camMode===2?.3:INTO;this.p0.copy(g.cam.position);this.r0.copy(g.cam.quaternion);this.door=this.shut=false;this.cock=camMode===2;document.documentElement.classList.remove('yolcu');touch.walk=true;touch.steer=0;this.lock();g.hud?.walk?.(true);return true}
  kapida(){const p=this.g.carG.worldToLocal(V(this.x,this.y,this.z));return p.x>.5&&p.x<2.6&&Math.abs(p.z)<1.9} // sürücü kapısının yanında mı
  enter(){const g=this.g;if(this.mode!=='out')return false;if(this._h){g.toast?.('Önce elindekini bagaja koy ya da yere bırak (G).',3);return false}this.mode='enter';this.t=0;this.in=.5;this.p0.copy(g.cam.position);this.r0.copy(g.cam.quaternion);this.door=this.shut=this.cock=false;document.documentElement.classList.remove('yolcu');this.focusOff();this.unlock();return true}
  // arkadaşının arabasında yolcu (oda.js): yaw arabaya göredir
  otur(K){const g=this.g;touch.walk=true;touch.steer=0;Object.assign(this,{mode:'yolcu',koltuk:K,t:0,yaw:0,pitch:-.05,press:false,hit:false,cock:true,air:false});this.p0.copy(g.cam.position);this.r0.copy(g.cam.quaternion);document.documentElement.classList.add('yolcu');this.focusOff();g.rig.setCockpit(true);g.rig.wheel.visible=false}
  // yolcu koltuğundan direksiyona
  direksiyon(){const g=this.g;Object.assign(this,{mode:'drive',cock:false,press:false,hit:false});document.documentElement.classList.remove('yolcu');touch.walk=false;g.traffic.ped=null;g.rig.wheel.visible=true;this.focusOff();this.unlock();this.ease0()}
  // masaya oturma: q={x,y,z,yaw}
  // oturup kalkarken göz eski yerinden yenisine yumuşakça geçer
  gec(){this.k0=this.g.cam.position.clone();this.kT=.7}
  sandalye(q){if(this._h){this.g.toast?.('Önce elindekini bırak (G).',2.5);return}this.gec();this.masa={...q,x0:this.x,z0:this.z};Object.assign(this,{x:q.x,z:q.z,yaw:wrapPi(q.yaw),pitch:q.kamp||q.bank?-.06:-.18,vx:0,vz:0,sp:0,air:false});this.track();this.g.audio?.play('place',.45);this.g.toast?.('Kalkmak için '+(touch.on?'zıpla düğmesine dokun.':'Boşluk'),2.5)}
  kalkMasadan(){const m=this.masa;this.gec();this.masa=null;Object.assign(this,{x:m.x0,z:m.z0,vx:0,vz:0});this.track();this.g.audio?.play('place',.28)}
  kalk(x,z,s,yaw){const g=this.g;touch.walk=true;document.documentElement.classList.remove('yolcu');Object.assign(this,{mode:'out',cock:false,x,z,s,yaw:wrapPi(yaw),pitch:-.05,vx:0,vz:0,far:false,press:false,hit:false});g.rig.setCockpit(false);g.rig.wheel.visible=true;const q=this.track();this.y=groundY(g.road,x,z,q)}
  yolcu(dt){const g=this.g,c=g.cam,[x,y,z]=this.koltuk;this.t+=dt;this.yaw=clamp(this.yaw,-2.7,2.7);this.pitch=clamp(this.pitch,-1,.8);g.traffic.ped=null;c.up.set(0,1,0);const P=V(x,y,z).applyMatrix4(g.carG.matrixWorld),Q=g.carG.quaternion.clone().multiply(face(this.yaw,this.pitch)),k=smooth(0,1,clamp(this.t/.7));c.position.lerpVectors(this.p0,P,k);c.quaternion.slerpQuaternions(this.r0,Q,k);c.updateMatrixWorld()}
  // kapı menteşe yarıçapının (1.18 m) hemen dışında durur: kapı kapanırken kamerayı kesmez
  outPos(){const g=this.g,o=g.rig.doorOut,p=V(Math.max(o.x,1.62),0,Math.min(o.z,-.66)).applyMatrix4(g.carG.matrixWorld),q=g.road.project(p.x,p.z,g.car.s);p.y=groundY(g.road,p.x,p.z,q)+EYE;return p}
  // eğri üzerinde konum ve bakış; u: 0 koltuk, 1 dışarıda ayakta
  path(u,P,Q){const g=this.g,c=g.car,S=g.rig.seat,o=g.carG.worldToLocal(this.outPos()),K=KEYS.map(k=>k);K[0]=[0,S.x,S.y,S.z,0,-.01,0];K[5]=[1,o.x,o.y,o.z,...KEYS[5].slice(4)];
    let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const a=K[Math.max(0,i-1)],b=K[i],d=K[i+1],e=K[Math.min(K.length-1,i+2)],h=d[0]-b[0],t=clamp((u-b[0])/h),v=[];
    for(let k=1;k<7;k++){const m=i?(d[k]-a[k])/(d[0]-a[0])*h:0,n=i<K.length-2?(e[k]-b[k])/(e[0]-b[0])*h:0;v[k]=(2*t**3-3*t*t+1)*b[k]+(t**3-2*t*t+t)*m+(3*t*t-2*t**3)*d[k]+(t**3-t*t)*n}
    P.set(v[1],v[2],v[3]).applyMatrix4(g.carG.matrixWorld);this.py=v[5]-(c.gp+c.pitch)*Math.cos(v[4])*(1-u);face(c.h+v[4],this.py,v[6]+(c.gr+c.roll)*(1-u),Q);this.yy=c.h+v[4]}
  move(dt){ // iniş/biniş kareleri (dış kameradan inerken tavanı ve açılan kapıyı kesmez, kapı yayının dışından dolaşır)
    const g=this.g,cam=g.cam,P=V(0,0,0),Q=new T.Quaternion(),ex=this.mode==='exit',ext=ex&&this.camMode!==2,A=this.in;this.t+=dt;const a=clamp(this.t/A),k=smooth(0,1,a),raw=clamp((this.t-A)/OUT),u=ext?lerp(.86,1,raw):ex?raw:1-raw,set=v=>g.rig.set('fl',v);cam.up.set(0,1,0);
    this.path(ext?u:u*u*(3-2*u)*.6+u*.4,P,Q);
    if(a<1){cam.position.lerpVectors(this.p0,P,k);if(ext){const arc=Math.sin(k*Math.PI);cam.position.addScaledVector(V(Math.cos(g.car.h),0,-Math.sin(g.car.h)),arc*1.05);cam.position.y+=arc*.22}cam.quaternion.slerpQuaternions(this.r0,Q,k)}else{cam.position.copy(P);cam.quaternion.copy(Q)}
    const T0=ext?.05:ex?A+.1:.05,T1=ext?A+OUT*.62:ex?A+OUT-.25:A+OUT*.72;if(!this.door&&this.t>T0){this.door=true;set(1)}if(!this.shut&&this.t>T1){this.shut=true;set(0);g.care?.kapandi?.()}
    // iç mekân görünümü: kamera araca girerken açılır, baş dışarı çıkınca kapanır
    const l=g.carG.worldToLocal(P.copy(cam.position)),in_=Math.abs(l.x)<.86&&l.z>-1.5&&l.z<.8&&l.y<1.36;if(in_!==this.cock){this.cock=in_;g.rig.setCockpit(in_)}g.rig.elCek(in_?u:1);
    if(this.t<A+OUT)return;
    if(ex){this.mode='out';const p=cam.position;Object.assign(this,{x:p.x,z:p.z,y:p.y-EYE,s:g.car.s,yaw:wrapPi(this.yy),pitch:this.py,vx:0,vz:0,far:false,press:false,hit:false});this.track()}
    else{this.mode='drive';if(!this.ran){this.ran=true;g.care?.kontak?g.care.kontak():g.audio?.play('start',.5,0,1)}touch.walk=false;g.traffic.ped=null;g.hud?.walk?.(false);this.ease0()}}
  // sürüş kamerasına yumuşak dönüş: main kendi kamerasını kurduktan sonra ease(dt) çağırır; dış kameraya geçerken tavanı ve başlığı delmez
  ease0(){this.easeT=this.camMode===2?.25:.8;this.easeN=this.easeT;this.p0.copy(this.g.cam.position).sub(this.g.carG.position);this.r0.copy(this.g.cam.quaternion)}
  ease(dt){if(this.easeT<=0)return;this.easeT=Math.max(0,this.easeT-dt);const g=this.g,c=g.cam,k=1-smooth(0,1,this.easeT/this.easeN);c.position.lerpVectors(V(0,0,0).copy(this.p0).add(g.carG.position),c.position.clone(),k);
    if(this.camMode!==2){const arc=Math.sin(k*Math.PI);c.position.addScaledVector(V(Math.cos(g.car.h),0,-Math.sin(g.car.h)),arc*.9);c.position.y+=arc*.55}
    q0.copy(c.quaternion);c.quaternion.slerpQuaternions(this.r0,q0,k);
    const l=g.carG.worldToLocal(c.position.clone()),in_=Math.abs(l.x)<.9&&l.z>-1.6&&l.z<.85&&l.y<1.42;if(g.rig?.head&&this.camMode!==2)g.rig.head.visible=!in_}
  track(){const q=this.g.road.project(this.x,this.z,this.s);this.s=q.s;this.d=q.d;return q}
  // --- yürüme ---
  block(x,z,r=R){ // engellerden dışarı itilmiş konum
    const g=this.g,c=g.car,p={x,z,r},out=(o,v)=>{if(Math.abs(o.x-p.x)>30||Math.abs(o.z-p.z)>30)return;if(o.r!==undefined){const dx=p.x-o.x,dz=p.z-o.z,D=Math.hypot(dx,dz)||1e-3,e=o.r+r-D;if(e>0){p.x+=dx/D*e;p.z+=dz/D*e}return}
      const k=hit(o,p);if(!k)return;p.x-=k.nx*k.dep;p.z-=k.nz*k.dep;if(v&&(v.free?Math.hypot(v.free.vx,v.free.vz):v.v)>1)this.bump(k,v)};
    for(let i=0;i<2;i++){for(const q of g.people?.l||[])if(q.G.visible&&!q.elle&&Math.abs(q.G.position.y-this.y)<1.5)out({x:q.G.position.x,z:q.G.position.z,r:.2});out({x:c.x,z:c.z,h:c.h,hw:c.W/2,hl:c.L/2});for(const o of g.world.cols(this.s,p.x,p.z,150))out(o);for(const l of g.world.live.values())if(Math.abs(l.e.s0-this.s)<150)for(const o of l.col)out(o);for(const v of g.traffic.v)if(g.road.net||Math.abs(v.s-this.s)<34)for(const o of g.traffic.boxes(v))out(o,v)}return p}
  bump(k,v){this.vx-=k.nx*3;this.vz-=k.nz*3;if(this.shake<.3){this.shake=1;this.g.audio?.play('crash_light_1',.3,0,0,900);v.v=Math.min(v.v,1)}}
  walk(dt){const g=this.g;if(this.masa){this.y=this.masa.y;g.traffic.ped=null;return}const K=g.keys,rd=g.road,go=this.frozen?0:1,f=go*((K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)+(touch.ay||0)),r=go*((K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+(touch.ax||0)),n=Math.max(1,Math.hypot(f,r)),run=K.ShiftLeft||K.ShiftRight||touch.on&&touch.ay>.97,sp=(run?4.3:2)*(this._h?.8:1)*(f<0?.75:1)/n,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);
    let wx=(sn*f-cs*r)*sp,wz=(cs*f+sn*r)*sp;const cx=this.x-g.car.x,cz=this.z-g.car.z,D=Math.hypot(cx,cz)||1,o=(wx*cx+wz*cz)/D;
    if(!rd.net&&o>0&&D>FAR-14){const k=o*smooth(FAR-14,FAR,D);wx-=cx/D*k;wz-=cz/D*k;if(D>FAR-6&&!this.far){this.far=true;g.toast?.('Arabadan fazla uzaklaştın, geri dön.',3)}}else if(D<FAR-20)this.far=false;
    this.vx=damp(this.vx,wx,9,dt);this.vz=damp(this.vz,wz,9,dt);const x0=this.x,z0=this.z,d0=this.d,p=this.block(x0+this.vx*dt,z0+this.vz*dt);
    // bariyer, korkuluk, tünel duvarı; dik yamaç ve deniz
    const at=rd.at(this.s,this.a||(this.a={})),rt=this.d>0,wl=wallAt(rd,at.p,rt)-R;let q=rd.project(p.x,p.z,this.s);
    if(Math.abs(q.d)>wl&&Math.abs(q.d)<wl+1.2&&this.y>at.y-1.5){ // köprünün altındaki tabliyeye ışınlanmaz
      const w=rd.pose(q.s,Math.sign(q.d)*wl,{});p.x=w.x;p.z=w.z;q={s:q.s,d:Math.sign(q.d)*wl}}
    let gy=groundY(rd,p.x,p.z,q,true);const L=Math.hypot(p.x-x0,p.z-z0),old=groundY(rd,x0,z0,{s:this.s,d:d0},true);
    if(Math.abs(gy-old)>1.2||(Math.abs(gy-old)>L*1.15+.004||gy<.35)&&Math.abs(q.d)>Math.abs(d0)){p.x=x0;p.z=z0;q={s:this.s,d:d0};gy=old;this.vx=this.vz=0}
    this.x=p.x;this.z=p.z;const vd=(q.d-d0)/Math.max(dt,.001);this.s=q.s;this.d=q.d;gy=groundY(rd,p.x,p.z,q); // bordürün üstü dahil
    if(this.hop&&!this.air&&go){this.air=true;this.vy=3.2}this.hop=false; // ~50 cm zıplar
    if(this.air){this.vy-=9.8*dt;this.y+=this.vy*dt;if(this.y<=gy){this.y=gy;this.air=false;this.dip=clamp(-this.vy*.02,0,.09);g.audio?.play('land',.4)}}
    else this.y=Math.abs(this.y-gy)>2?gy:damp(this.y,gy,14,dt);
    g.traffic.ped={x:p.x,z:p.z,s:q.s,d:q.d,vd:clamp(vd,-4,4)};
    // adım: hız arttıkça adım boyu yumuşakça uzar (koşuyu bırakınca ritim zıplamaz)
    const v=Math.hypot(this.x-x0,this.z-z0)/Math.max(dt,.001),a=this.step;this.sp=damp(this.sp||0,Math.min(v,5),8,dt);this.step+=this.sp*dt/lerp(.72,1.15,clamp((this.sp-2)/2.3));
    if(!this.air&&this.sp>.4&&Math.floor(this.step)!==Math.floor(a)){const e=q.d>0?at.hr+at.pad:at.hl;g.audio?.play((Math.abs(q.d)>e?'step_grass_':'step_road_')+(1+Math.floor(Math.random()*3)),run?.42:.26)}}
  // --- etkileşim ---
  focusOff(){this.focus=null;this.lab=null;this.g.hud?.focus?.(null,0)}
  gather(){const g=this.g,l=[];for(const o of[g.rig,g.stops,g.needs,g.cargo,g.home,g.gun]){const s=o?.spots?.();if(s)l.push(...s)}
    const w=g.carG.localToWorld(V(.84,1.12,-.1));if(this.kapida())l.push({id:'enter',pos:w,r:.3,max:2.3,label:'Arabaya bin',key:'F',act:()=>this.enter()});
    l.push(...g.oda?.kapilar()||[],...g.oda?.bir.spots()||[]);
    // kurulu kamp sandalyesi: oturak -> otur, sırtlık -> katla ve al
    if(this.chair&&!this.chair.folding&&this.chair.openT>.85&&!this.masa){const ch=this.chair,sn=Math.sin(ch.ry),cs=Math.cos(ch.ry);
      if(Math.hypot(ch.x-this.x,ch.z-this.z)<3.2){
        l.push({id:'chair_sit',pos:V(ch.x+sn*.04,ch.y+.42,ch.z+cs*.04),r:.3,max:2.5,label:'Sandalyeye otur',on:()=>!this._h,act:()=>this.sandalye({x:ch.x,y:ch.y,z:ch.z,yaw:ch.ry,kamp:1})});
        l.push({id:'chair_fold',pos:V(ch.x-sn*.22,ch.y+.84,ch.z-cs*.22),r:.28,max:2.5,label:'Sandalyeyi topla',on:()=>!this._h,act:()=>this.foldChair()})}}
    for(const i of this.ground){const p=i.m.position;if(Math.hypot(p.x-this.x,p.z-this.z)<3)l.push({id:'yer',pos:V(p.x,p.y+ITEMS[i.id].size[1]/2,p.z),r:.35,label:(ITEMS[i.id].acc||ITEMS[i.id].name)+' al',on:()=>!this._h,act:()=>{if(this.give(i.id)){g.scene.remove(i.m);this.ground.splice(this.ground.indexOf(i),1)}}})}return l}
  // göz ile nokta arasında duvar var mı (yalnız insan boyunu aşan düz duvarlar)
  perde(a,b){for(const o of this.g.world?.cols(this.s,a.x,a.z,150)||[]){if(!o.duvar)continue;const C=Math.cos(o.h),S=Math.sin(o.h),q=p=>{const x=p.x-o.x,z=p.z-o.z;return[x*C-z*S,x*S+z*C]},A=q(a),B=q(b);let t0=0,t1=.93;
      for(const[i,h]of[[0,o.hw],[1,o.hl]]){const d=B[i]-A[i];if(Math.abs(d)<1e-6){if(Math.abs(A[i])>h)t1=-1;continue}const u=(-h-A[i])/d,w=(h-A[i])/d;t0=Math.max(t0,Math.min(u,w));t1=Math.min(t1,Math.max(u,w))}
      if(t0<t1&&t0>0)return true}return false}
  pick(){const c=this.g.cam.position,f=V(0,0,-1).applyQuaternion(this.g.cam.quaternion),v=V(0,0,0);let best=null,bk=1;
    for(const s of this.gather()){v.copy(s.pos).sub(c);const D=v.length();if(D>(s.max||2.4)||s.on&&!s.on(this.g))continue;const al=v.dot(f);if(al<=0)continue;const k=Math.sqrt(Math.max(0,D*D-al*al))/((s.r||.35)*1.15+.04);if(k<bk&&!this.perde(c,s.pos)){bk=k;best=s}}return best}
  interact(dt){const g=this.g,down=this.press||!!g.keys.KeyE;this.n=(this.n||0)+1;
    // basılı tutarken yakın olmak yeter, nişan kaçsa da iş yarım kalmaz
    if(down&&this.holding){const c=g.cam.position,m=this.gather().find(x=>x.id===this.holding&&x.hold&&(!x.on||x.on(g))),lim=(m?.max||2.4)+1.5;
      if(m&&(m.pos.distanceTo(c)<=lim||this.holdPos&&this.holdPos.distanceTo(c)<=lim))this.focus=m;else{this.holding=null;this.focus=this.pick()}}
    else{this.holding=null;if(this.n%3===0||this.hit)this.focus=this.pick()}
    const s=this.focus;let k=0;
    if(s?.hold){if(down){if(!this.holding){this.holding=s.id;this.holdPos=s.pos.clone()}const r=s.hold(dt,g);k=typeof r==='number'?clamp(r):1;if(k>=1||s.on&&!s.on(g)){this.holding=null;this.focus=this.pick()}}}else if(s&&this.hit){s.act?.(g);if(this.mode!=='out')return;this.focus=this.pick()}
    else if(!s&&this.hit&&this._h?.id==='chair'&&!this.masa&&this.pitch<-.08){this.placeChair()}
    this.hit=false;const f=this.focus,l=f?(typeof f.label==='function'?f.label():f.label):(!this.masa&&this._h?.id==='chair'&&this.pitch<-.08?'Sandalyeyi yere kur':null),ky=f?f.key:(!this.masa&&this._h?.id==='chair'&&this.pitch<-.08?'G':undefined);if(l!==this.lab||k!==this.lk){this.lab=l;this.lk=k;g.hud?.focus?.(l,k,ky)}}
  // main'in keydown'ı çağırır; true dönerse tuş tüketildi
  key(c){if(this.mode==='drive')return c==='KeyF'&&this.g.car.v<.6?this.g.oda?.bindi?(this.g.oda.direksiyon(),true):this.exit(this.g.camMode??window.G?.mode??0):false;
    if(this.mode==='yolcu'&&c==='KeyF'){this.g.oda.in_();return true}
    if(this.mode==='out'&&this.masa&&/^(Space|KeyF|Key[WASD]|Arrow)/.test(c)){this.kalkMasadan();return true}
    if(this.mode==='out'){if(c==='KeyE'||c==='KeyF'&&this.focus?.id.startsWith('yan'))this.hit=true;else if(c==='Space')this.hop=true;else if(c==='KeyG'){if(this._h)this.drop();else if(this.focus?.id==='chair_sit'||this.focus?.id==='chair_fold')this.foldChair()}else if(c==='KeyF'){const U=k=>Math.hypot(k.pos.x-this.x,k.pos.z-this.z),yan=(this.g.oda?.kapilar()||[]).sort((a,b)=>U(a)-U(b))[0];if(this.kapida())this.enter();else if(yan&&U(yan)<1.8)yan.act();else this.g.toast?.('Binmek için sürücü kapısına git.',2)}}
    return/^(Key[QEFGCHBWASD]|Arrow|Space|Shift)/.test(c)}
  update(dt){const g=this.g;for(const i of this.ground){const p=i.m.position;if(p.y>i.gy){i.vy-=9.8*dt;p.y=Math.max(i.gy,p.y+i.vy*dt)}}
    if(this.chair&&dt>0){const ch=this.chair;if(ch.folding){ch.openT=Math.max(0,ch.openT-dt*2.8);ch.cm.setOpen(ch.openT);if(ch.openT<=.02){if(!this._h&&this.mode==='out'?this.give('chair'):this.g.cargo?.put('chair',null,1))this.removeChair();else ch.folding=false}}else if(ch.openT<1){ch.openT=Math.min(1,ch.openT+dt*2.3);ch.cm.setOpen(ch.openT)}}
    if(this.mode==='drive')return;if(this.mode==='yolcu')return this.yolcu(dt);if(this.mode!=='out'){this.move(dt);if(this.mode==='exit'&&this.t>this.in+OUT*.6||this.mode==='enter'&&this.t<this.in+OUT*.4){const p=g.cam.position,q=g.road.project(p.x,p.z,g.car.s);g.traffic.ped={x:p.x,z:p.z,s:q.s,d:q.d,vd:0}}else g.traffic.ped=null;return}
    this.walk(dt);this.shake*=Math.exp(-4*dt);this.dip=(this.dip||0)*Math.exp(-7*dt);const c=g.cam,b=clamp(this.sp/2),ph=this.step*Math.PI,sh=dt>0?this.shake*.09:0,j=()=>(Math.random()-.5)*sh,sx=Math.sin(ph)*.012*b;
    c.up.set(0,1,0);c.position.set(this.x-Math.cos(this.yaw)*sx+j(),this.y+(this.masa?(this.masa.kamp||this.masa.bank?1.12:1.2):EYE)-this.dip-(this.seatDip||0)-(this.air?0:Math.abs(Math.cos(ph))*.026*b)+j(),this.z+Math.sin(this.yaw)*sx+j());if(this.kT>0){this.kT=Math.max(0,this.kT-dt);c.position.lerp(this.k0,1-smooth(.7,0,this.kT))}face(this.yaw,this.pitch,sx*.18+j()*.6,c.quaternion);c.updateMatrixWorld();
    const h=this._h;if(h){h.t=Math.min(1,h.t+dt*2.8);const k=1-smooth(0,1,h.t),nar=c.aspect<1?clamp((1-c.aspect)/.5):0;h.lp=damp(h.lp??this.pitch,this.pitch,14,dt);h.ly=(h.ly??this.yaw)+wrapPi(this.yaw-(h.ly??this.yaw))*(1-Math.exp(-14*dt));h.rig.position.copy(c.position);h.rig.quaternion.copy(face(h.ly,h.lp*.75));h.rig.scale.setScalar(1-nar*.24);h.rig.translateY(-k*.4-nar*.12+Math.sin(ph*2)*.008*b);h.rig.translateX(Math.sin(ph)*.012*b);if(nar)h.rig.translateZ(-nar*.22)}
    this.interact(dt)}
  // --- kayıt ---
  save(){const o={ground:this.ground.map(i=>({id:i.id,p:[i.m.position.x,i.gy,i.m.position.z].map(v=>+v.toFixed(2)),ry:i.m.rotation.y})),held:this._h?.id||null,out:this.mode==='out'?[this.x,this.z,this.s,this.yaw,this.pitch]:null,cam:this.camMode};if(this.chair&&!this.chair.folding)o.chair={p:[this.chair.x,this.chair.y,this.chair.z].map(v=>+v.toFixed(2)),ry:+this.chair.ry.toFixed(3)};return o}
  load(d){if(!d)return;for(const i of d.ground||[])if(ITEMS[i.id])this.put(i.id,...i.p,i.ry);if(d.chair?.p?.length===3&&d.chair.p.every(Number.isFinite))this.spawnChair(d.chair.p[0],d.chair.p[1],d.chair.p[2],Number.isFinite(d.chair.ry)?d.chair.ry:0,1);if(d.out){[this.x,this.z,this.s,this.yaw,this.pitch]=d.out;this.mode='out';this.camMode=d.cam||0;touch.walk=true;this.y=groundY(this.g.road,this.x,this.z,this.track());this.g.rig.setCockpit(false);this.g.hud?.walk?.(true);if(d.held)this.give(d.held)}else if(d.held)this.g.cargo.put(d.held)}
}
