import {lobi,sozler,etiket,davet} from './lobi.js';
import {RENK} from './oda.js';
import {T,V,U} from './geo.js';
import {GFX,Spray,volConeGeo,volBeamMat,headlightMap} from './fx.js';
import {Rig} from './rig.js';
import {Walk} from './walk.js';
import {Care,repairCost} from './care.js';
import {Stops} from './stops.js';
import {Home} from './home.js';
import {Cargo} from './cargo.js';
import {Quests} from './quests.js';
import {Needs} from './needs.js';
import {DIL,adlar} from './dil.js';
import {People} from './people.js';
import {Yolda} from './yolda.js';
import {Phone} from './phone.js';
import {Start} from './start.js';
import {endScreen,cancelEnd} from './end.js';
import {Wallet,tl,LITRE,REPAIR,FINE} from './wallet.js';
import {Trail,Marks} from './trail.js';
import {intro,PLATE,plateOk} from './intro.js';
import {groundY,tohum,LOT,Road,W,DS} from './road.js';
import {World,wallAt,litW} from './world.js';
import {Sky} from './sky.js';
import {Car,hit,resolve} from './car.js';
import {Traffic,DENSITY} from './traffic.js';
import {Net} from './sokak.js';
import {Kasaba,Sokak} from './kasaba.js';
import {Gun} from './gunler.js';
import {basla,veri,gunBitti,kartlar,tatil} from './gun.js';
import {Audio} from './audio.js';
import {Hud,km} from './hud.js';
import {touch,release} from './touch.js';
import {clamp,lerp,damp,smooth,wrapPi,rng} from './util.js';
const $=i=>document.getElementById(i),store={get(k,d){try{return JSON.parse(localStorage.getItem('lwh.'+k))??d}catch{return d}},set(k,v){if(this.kilit)return;try{localStorage.setItem('lwh.'+k,JSON.stringify(v))}catch{}}};
const TABS=[['Oyun',['dil','traffic','weather','time','len','tut']],['Görüntü',['gfx']],['Ses',['vol','music']]];let tab=0;
const OPT=[['dil','Dil / Language',[['en','English'],['tr','Türkçe']]],['tut','Öğretici',[[true,'Açık'],[false,'Kapalı']]],['traffic','Trafik',[['az','Az'],['orta','Orta'],['yogun','Yoğun'],['cok','Çok yoğun']]],['len','Yolun uzunluğu',[[10,'10 km'],[25,'25 km'],[60,'60 km'],[150,'150 km'],[0,'Sınırsız']]],['gfx','Grafik',[['low','Düşük'],['mid','Orta'],['high','Yüksek']]],['weather','Hava durumu',[['auto','Değişken'],['clear','Güneşli'],['cloudy','Bulutlu'],['rain','Yağmur'],['snow','Kar'],['fog','Sis']]],['time','Saat',[['cycle','Değişken'],['day','Gündüz'],['dusk','Gün batımı'],['night','Gece']]]];
const opt={name:'',plate:PLATE,town:'',traffic:'yogun',len:60,gfx:touch.on?'low':'mid',weather:'snow',time:'cycle',vol:.7,music:.4,tut:true,...store.get('opt',{})};opt.plate=plateOk(opt.plate)||PLATE;opt.dil=DIL;opt.name&&adlar.add(opt.name);
if(!(opt.v>1))Object.assign(opt,{weather:'snow',traffic:'yogun'});if(opt.v!==3){opt.v=3;store.set('opt',opt)} // eski ayarla gelen de karlı ve yoğun başlar
const Q={low:{lite:true,view:4,trees:130,grass:220,shadow:touch.on?1024:0,px:touch.on?1.7:1,clouds:4,drops:700,mirror:0},mid:{view:6,trees:240,grass:520,shadow:2048,px:1.5,clouds:5,drops:1500,mirror:1},high:{view:8,trees:360,grass:950,shadow:4096,px:2,clouds:6,drops:2600,mirror:1}};
const canvas=$('c');let q=Q[opt.gfx]||Q.mid,ren,scene,cam,road,world,sky,traffic,hud,phone,car,carG,rig,spot,mirror,mcam,smoke,spray,gfx,carVol,state='menu',mode=0,trip=0,playT=0,lastSt=0,refuels=0,seed=1,camP=V(0,0,0),camH=0,camPitch=0,fov=62,t=0,saveT=0,pumpOn=0,pumpTL=0,town='',trail,marks,absT=0,spin=0,darkT=0,farT=0,arrived=false,recT=0,mAng=0,hornP=false,frame=0,shake=0,flashK=0,kamK=1,perdeK=0,tips={},lastSig=0;
const audio=new Audio();audio.vol=opt.vol;audio.music=opt.music;
const g=window.G={T,opt,store,audio,touch,toast:(t,s=3)=>hud.toast(t,s),card:o=>hud.card(o),get state(){return state},get vardi(){return endK>0},get mode(){return mode},set mode(v){mode=v},snap(){if(gfx)gfx.render(scene,cam,{sky,road,car,walk:g.walk,world,traffic,marks,tun:!!car?.road?.tun,hideRefl:[smoke?.o,carVol,spray?.mesh].filter(Boolean)});else ren.render(scene,cam);const c=document.createElement('canvas');c.width=480;c.height=320;const w=canvas.width,h=canvas.height,k=Math.min(w/480,h/320);c.getContext('2d').drawImage(canvas,(w-480*k)/2,(h-320*k)/2,480*k,320*k,0,0,480,320);return c}};
const MODS=['wallet','care','cargo','stops','home','people','needs','quests','walk','rig','yolda'];
const keys={},inp={up:0,down:0,steer:0,hand:0,sig:0,flash:false,horn:false};
function initGL(){ren=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*}/,'vec3 CustomToneMapping(vec3 c){c=ACESFilmicToneMapping(c);float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(.96,.99,1.03),vec3(1.03,1.,.96),smoothstep(.15,.8,l));c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.06);return mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.88);}');ren.toneMapping=T.CustomToneMapping;ren.toneMappingExposure=1.08;ren.setPixelRatio(Math.min(devicePixelRatio,q.px));cam=new T.PerspectiveCamera(62,1,.12,7000);size()}
function size(){ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
// three, bırakılan paylaşılan geometriyi gerekirse kendisi yeniden yükler
function free(){gfx?.dispose();gfx=null;spray?.dispose();spray=null;carVol=null;rig?.dispose();scene?.traverse(o=>{if(o.geometry&&o.geometry!==volConeGeo())o.geometry.dispose();o.material?.dispose?.();if(o.isInstancedMesh)o.dispose()});}
function setup(sd,home,s,data){
  seed=sd;if(world)world.dispose();if(traffic)traffic.dispose();free();scene=new T.Scene();q=Q[opt.gfx]||Q.mid;ren.setPixelRatio(Math.min(devicePixelRatio,q.px));ren.shadowMap.enabled=q.shadow>0;
  const net=!!data?.net;road=net?new Net(sd,town):new Road(sd,home,town);const st=sky?.t;sky?.sun.dispose();sky=new Sky(scene,q);gfx=new GFX(ren,opt.gfx);trail?.dispose();trail=new Trail(ren,q.lite,scene);marks=new Marks(scene);road.ensure(s+3000);world=new(net?Kasaba:World)(scene,road,q);if(data?.day!==undefined)sky.t=data.day;else if(st!==undefined&&!data)sky.t=.73;sky.cold=sd%5===0;sky.trip=isFinite(home)?Math.max(600,(home-800)/1000/66*3600):2500;sky.set(data?.gun?.hava||(opt.weather==='auto'?(data?.w||'clear'):opt.weather),true);world.w=sky.w;
  if(net){const k=data.konum,H=road.homePos||(road.homePos=(w=>({x:w.x,z:w.z,h:w.h,y:w.y}))(road.pose(road.homeS,road.pts[road.homeS/DS].hr+6.5,{}))),q=road.project(k?k[0]:H.x,k?k[1]:H.z,s||road.homeS);s=q.s;data.d=q.d;data.konum=k||[H.x,H.z,H.h]}
  car=new Car();car.s=s;place(s,data?.d??lane(s));if(net){const k=data.konum;car.reset(k[0],road.gy(k[0],k[1],{s,d:data.d}),k[1],k[2]);car.s=s;car.d=data.d}Object.assign(car,{sig:0,haz:false,lights:false});if(data){car.fuel=data.fuel;car.hp=data.hp}car.dents=[];buildCar();
  world.update(s,false,true);
  const kp=!net&&(data?.park||data?.lot);if(kp?.length===3&&kp.every(Number.isFinite)){const q=road.project(kp[0],kp[1],car.s,40);car.reset(kp[0],groundY(road,kp[0],kp[1],q),kp[1],kp[2]);car.s=q.s;car.d=q.d;car.road=road.at(q.s,{});carG.position.set(car.x,car.y,car.z);carG.rotation.set(0,car.h,0,'YXZ');carG.updateMatrixWorld()}
  traffic=new(net?Sokak:Traffic)(scene,road,world,q);traffic.density=DENSITY[opt.traffic];traffic.sound=(k,v,dv)=>{const lx=g.walk?.active?cam.position.x:car.x,lz=g.walk?.active?cam.position.z:car.z,D=Math.hypot(v.P?.x-lx,v.P?.z-lz)||99;if(k==='horn')audio.horn(D,v.heavy);else if(k==='skid')audio.play('skid',.4*clamp(1-D/150)*(1-sky.cover*.85),.6);else{audio.crash(dv,D);if(dv>3)shards(v.P.x,v.P.y+.6,v.P.z,v.free?.vx||0,v.free?.vz||0,dv,v.mesh.material.userData.uPaint.value)}};traffic.jamAt=s+4000;traffic.eye=cam;
  if(g.oda?.acik){rig.ext.uPaint.value.set(RENK[g.oda.no]);Object.assign(g,{traffic,car,sky,road});g.oda.bagla(g)}traffic.fill(car);
  Object.assign(g,{scene,cam,ren,road,world,traffic,sky,car,carG,gfx,hud,phone,inp,keys,setup,frame:step,go:(a,b)=>{place(a,b??lane(a));camH=car.h;world.update(a,false,true)}});
  g.wallet=new Wallet(g);g.care=car.care=new Care(g);g.cargo=new Cargo(g);g.people=new People(g);g.stops=new Stops(g);g.home=new Home(g);g.needs=new Needs(g);g.quests=net?new Gun(g,data.gun,data):new Quests(g);g.gun=net?g.quests:null;g.koltuk=1;g.walk=new Walk(g);g.yolda=new Yolda(g);
  for(const k of MODS)g[k].load?.(data?.mods?.[k]);if(data?.dent?.length)rig.restore(data.dent);phone?.toggle(false);phone=g.phone=new Phone(g);cam.near=.12;cam.zoom=1;cam.updateProjectionMatrix();
  camH=car.h;camP.set(car.x-Math.sin(car.h)*7,car.y+3,car.z-Math.cos(car.h)*7)}
const inLot=()=>road.stops[0]?.type==='parking'&&Math.abs(car.s-LOT)<42&&car.d>car.road.hr?[car.x,car.z,car.h]:undefined;
const atStop=()=>{if(road.net)return undefined;const p=car.road||road.at(car.s,{}),near=[...road.stops||[],...road.stations||[],...(road.homePad?[road.homePad]:[])].some(t=>car.s>t.s0-(t.ext||0)-40&&car.s<t.s1+40);return near&&car.d>p.hr-1&&car.d<p.hr+Math.max(p.pad||0,22)+18?[+car.x.toFixed(3),+car.z.toFixed(3),+car.h.toFixed(4)]:undefined};
// yolculuk otoparkta, park yerinde başlar
function park(p){const S=road.stops.find(t=>t.start),o=g.oda?.acik?S?.yerler[g.oda.no]:S?.start;if(!o)return;const a=p?{x:p[0],y:o.y,z:p[1],h:p[2]}:o;const q=road.project(a.x,a.z,car.s);car.reset(a.x,a.y,a.z,a.h);car.s=q.s;car.d=q.d;car.road=road.at(q.s,{});camH=a.h;camP.set(a.x-Math.sin(a.h)*7,a.y+3,a.z-Math.cos(a.h)*7)}
const lane=(s,d=1.75)=>d+(road.shift?.(s)||0); // göbek ve refüjde şerit dışa kayar
function place(s,d){const p=road.pose(s,d,{});car.s=s;car.reset(p.x,p.y,p.z,p.h);car.d=d;car.road=road.at(s,{});car.fwdRoad=0}
const eye=new T.PerspectiveCamera();let lotK=1,kerbT=0,lookY=0,lookP=0,lookT=9,ldrag=null,redL=null,fines=0,endC=0,wasFoot=false,endK=0,bits,lv,ov,ovc,tailK=0,scrape=0,farlar=[],ycam;
function arkadasFar(nt){if(!farlar.length)return;if(!g.oda){for(const G of farlar)G.spot.intensity=0;return}const l=g.oda.digerleri.map(p=>p.v).filter(v=>v?.P&&(v.isik||v.flash)&&!v.gizli).sort((a,b)=>Math.abs(a.s-car.s)-Math.abs(b.s-car.s));farlar.forEach((G,i)=>{const v=l[i];if(v){const d=Math.max(nt,road.at(v.s,{}).tun?.7:0);G.spot.intensity=((v.isik?lerp(10,72,d):0)+(v.flash?65:0))*(1-.4*sky.cover);G.position.copy(v.P);G.rotation.set(-Math.atan(v.P.g),v.P.h,0,'YXZ')}else G.spot.intensity=0})}
function buildCar(){
  carG=new T.Group();carG.rotation.order='YXZ';Object.assign(g,{scene,car,carG,road,world,sky,q});rig=g.rig=new Rig(g);
  mirror=rig.mirror;mcam=new T.PerspectiveCamera(20,384/110,.3,6000);ycam=new T.PerspectiveCamera(34,1.56,.24,2500);
  const far=()=>{const s=new T.SpotLight('#ffe9c2',0,105,.66,.48,1.08);s.map=headlightMap();s.position.set(0,.74,2.08);s.target.position.set(0,-.72,36);return s};spot=far();carG.add(spot,spot.target);
  if(!q.lite){const vm=volBeamMat('#fff0ce',.48,false);carVol=new T.Group();carVol.mat=vm;for(const x of[.61,-.61]){const c=new T.Mesh(volConeGeo(),vm);c.position.set(x,.68,2.24);c.rotation.x=.042;c.scale.set(2.9,1.75,26);c.renderOrder=5;c.layers.set(1);carVol.add(c)}carVol.visible=false;carG.add(carVol)}
  scene.add(carG);
  // arkadaşların farı da yolu aydınlatır; sayı sonradan değişmez, yoksa bütün malzemeler yeniden derlenir
  farlar=g.oda?.acik?Array.from({length:q.lite?1:3},()=>{const G=new T.Group(),s=far();G.add(s,s.target);scene.add(G);G.spot=s;return G}):[];ov=new T.Scene();ovc=new T.OrthographicCamera(-1,1,1,-1,-1,1);{const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:mirror.texture,side:T.DoubleSide,depthTest:false}));m.scale.x=-1;ov.add(m)}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(120),3));smoke={g:sg,p:[],o:new T.Points(sg,new T.PointsMaterial({color:'#9a9a9e',size:1.1,map:World.glow,transparent:true,opacity:.5,depthWrite:false}))};smoke.o.frustumCulled=false;scene.add(smoke.o);
  spray=new Spray(scene,opt.gfx);
  bits={m:new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),160),l:[]};bits.m.frustumCulled=false;bits.m.castShadow=true;scene.add(bits.m)}
// kazada saçılan parçalar: cam, plastik, boya; yolda kalır
function shards(x,y,z,vx,vz,dv,cl){const n=Math.min(34,6+dv*1.7|0),R=(a,b)=>a+(b-a)*Math.random();for(let i=0;i<n;i++){const g=Math.random();bits.l.push({p:[x,y,z],v:[vx*.6+R(-3,3),R(1,3.5)+dv*.12,vz*.6+R(-3,3)],gy:y-.6,a:[R(0,6),R(0,6)],s:g<.5?[.03,.012,.03].map(v=>v*R(.8,2)):[R(.05,.2),.015,R(.05,.26)],c:g<.5?'#cfe3ea':g<.75?'#17181b':cl})}bits.l.splice(0,bits.l.length-160)}
// süzülen yapraklar: rüzgârla düşer, araç geçince yoldan savrulur (dünya konumu, araç çevresinde 44 m'lik kutuda döner)
function flurry(dt){if(!lv){const g=new T.PlaneGeometry(.1,.08),m=new T.InstancedMesh(g,new T.MeshLambertMaterial({side:T.DoubleSide}),q.grass>300?150:70),c=new T.Color();lv={m,l:Array.from({length:m.count},(_,i)=>{m.setColorAt(i,c.set(['#d9923a','#b8622a','#e6b34c','#a06a35','#c97a35'][i%5]));return{x:Math.random()*44,y:Math.random()*7,z:Math.random()*44,vx:0,vy:0,vz:0,a:i}})};m.frustumCulled=false}
  if(lv.m.parent!==scene)scene.add(lv.m);const p=road.at(car.s,{}),k=litW(p.p)*(p.tun?0:1)*(1-U.uSnow.value)*(1-sky.w.rain),n=lv.l.length,D=new T.Object3D(),vx=Math.sin(car.h)*car.v,vz=Math.cos(car.h)*car.v,sp=Math.abs(car.v),st=g.stops;lv.m.visible=k>.2;if(!lv.m.visible)return;
  lv.l.forEach((l,i)=>{const w=(v,c)=>c-22+((v-c+22)%44+44)%44;l.x=w(l.x,car.x);l.z=w(l.z,car.z);const dx=l.x-car.x,dz=l.z-car.z,g=p.y+.03,air=l.y>g+.02,r=Math.hypot(dx,dz);if(l.y>g+9||l.y<g-3)l.y=g+Math.random()*7;
    if(dt>0){if(r<3.4&&l.y<g+1.4&&sp>5){const f=Math.min(1,sp/25)*(1-r/3.6);l.vx+=vx*f*.35+dx*f*2;l.vz+=vz*f*.35+dz*f*2;l.vy+=f*5}
    const ka=1-Math.exp(-dt*(air?1.4:5)),ky=1-Math.exp(-dt*2.2);l.vx+=((air?.9+Math.sin(t*.7+i)*.8:0)-l.vx)*ka;l.vz+=((air?Math.cos(t*.9+i*2)*.7:0)-l.vz)*ka;l.vy+=((-.75-Math.sin(t*2+i)*.45)-l.vy)*ky;
    l.x+=l.vx*dt;l.z+=l.vz*dt;l.y+=l.vy*dt;if(l.y<g){l.y=g;if(Math.random()<dt*.12)l.y=g+4+Math.random()*3}if(air)l.a+=dt*3}D.position.set(l.x,l.y,l.z);air?D.rotation.set(l.a,l.a*.7,Math.sin(l.a)):D.rotation.set(-1.57,0,i);const camD=Math.hypot(l.x-cam.position.x,l.y-cam.position.y,l.z-cam.position.z);D.scale.setScalar(i<n*Math.min(1,k*1.1)&&camD>1.4&&!st?.inRoom(l.x,l.y,l.z,.35)?1:0);D.updateMatrix();lv.m.setMatrixAt(i,D.matrix)});lv.m.instanceMatrix.needsUpdate=true}
function fly(dt){const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color();bits.l.forEach((b,i)=>{if(b.v){b.v[1]-=9.8*dt;for(let k=0;k<3;k++)b.p[k]+=b.v[k]*dt;b.a[0]+=dt*9;const gy=b.gy+.02;if(b.p[1]<gy){b.p[1]=gy;b.a[0]=0;b.v=b.v.map(v=>v*.45);b.v[1]=-b.v[1]*.6;if(Math.hypot(...b.v)<.5)b.v=null}}
    bits.m.setMatrixAt(i,m.compose(V(...b.p),q.setFromEuler(e.set(b.a[0],b.a[1],0)),V(...b.s)));bits.m.setColorAt(i,c.set(b.c))});bits.m.count=bits.l.length;bits.m.instanceMatrix.needsUpdate=true;if(bits.m.instanceColor)bits.m.instanceColor.needsUpdate=true}
// --- hasar: çarpma noktasındaki sac içeri göçer ---
function impact(k,dv,mat='metal'){if(dv<.7)return;g.oda?.ezildi(null,k,dv);audio.crash(dv,0,mat);g.gun?.on('crash',dv);if(dv>3)shards(k.px,car.y+.6,k.pz,car.vx,car.vz,dv,rig.ext.uPaint.value);shake=Math.min(1,dv/9);const rx=k.px-car.x,rz=k.pz-car.z,s=Math.sin(car.h),c=Math.cos(car.h),lx=rx*c-rz*s,lz=rx*s+rz*c,nx=k.nx*c-k.nz*s,nz=k.nx*s+k.nz*c;if(!g.oda?.bindi)g.care.hit?.(dv,lx,lz);
  if(dv>1.6)rig.dent(clamp(lx,-.88,.88),.62,clamp(lz,-2.2,2.2),nx,nz,clamp((dv-1)/12));if(dv>4)car.hp=Math.max(0,car.hp-Math.pow((dv-3.5)/24,1.5));
  if(car.hp<=0&&state==='play'){if(g.oda?.digerleri.length){if(!tips.m){tips.m=1;hud.toast('Motor sustu. Arkadaşın halatla benzinliğe çekebilir. Yol yardım için '+(touch.on?'yola dön düğmesi.':'R.'),8)}}else{state='dead';recT=0}}}
function collide(){
  const b={x:car.x,z:car.z,h:car.h,hw:car.W/2,hl:car.L/2},sync=()=>{b.x=car.x;b.z=car.z},mat=o=>o.r?(o.r<.19?'rail':o.r<.45?'tree':'wall'):o.hw<=1.2&&o.hl>=1.5&&o.hl<=3.5?'metal':Math.max(o.hw||0,o.hl||0)<=.6?'sign':'wall';
  for(const v of traffic.v)if(Math.abs(v.s-car.s)<26)for(const o of v.gizli?[]:traffic.boxes(v)){const k=hit(b,o);if(!k)continue;if(v.oy){const r=resolve(car,k,g.oda.govde(v));impact(k,r.dv);sync();continue}const pre=v.free,f=traffic.hitBy(v),r=resolve(car,k,f);if(!pre&&r.odv<1.8&&r.dv<2.4)traffic.soft(v),v.v=Math.max(0,v.v+(v.dir*(f.vx*Math.sin(car.road.h)+f.vz*Math.cos(car.road.h))-v.v)*.6);else{v.free.t=Math.min(v.free.t,4);traffic.crush(v,{...k,nx:-k.nx,nz:-k.nz},r.odv);v.wreck||=r.odv>3.5}impact(k,r.dv);sync()}
  const st=(o,m)=>{const k=hit(b,o);if(!k)return;if(o.brk){world.knock(o,car.vx,car.vz);car.vx*=.96;car.vz*=.96;shake=Math.max(shake,.22);audio.crash(clamp(car.v*.25,1.2,6),0,'sign');return}if(o.soft){car.vx*=.997;car.vz*=.997;scrape=Math.max(scrape,clamp(car.v/30));return}const r=resolve(car,k,null);impact(k,r.dv,m||mat(o));sync()};
  for(const o of world.cols(car.s,car.x,car.z))if(Math.abs(o.x-car.x)<16&&Math.abs(o.z-car.z)<16)st(o);
  for(const l of world.live.values()){if(Math.abs(l.e.s0-car.s)>190)continue;const lm=l.e.type==='tree'?'tree':l.e.type==='rock'?'wall':'metal';for(const o of l.col)st(o,lm);
    for(const c of l.cones)if(!c.v&&!c.done){const k=hit(b,{x:c.x,z:c.z,r:.16});if(k&&car.v>.5){c.done=true;c.y0=c.m.position.y-.1;c.v=V(car.vx*.9-k.nx*1.5,2+car.v*.12,car.vz*.9-k.nz*1.5);audio.crash(clamp(car.v*.2,1,4.5),0,'cone')}}
    if(l.pit&&Math.abs(car.s-l.pit.s)<4.5&&Math.abs(car.d-l.pit.d)<1.3){if(!l.pit.in){l.pit.in=true;const f=clamp(car.v*.45,1,14);car.vx*=.45;car.vz*=.45;car.vy-=3;car.pv-=1.5;impact({px:car.x+Math.sin(car.h)*2,pz:car.z+Math.cos(car.h)*2,nx:-Math.sin(car.h),nz:-Math.cos(car.h)},f,'wall')}car.vx*=.97;car.vz*=.97}else if(l.pit)l.pit.in=false}
  // tünel duvarı ve bariyer
  const p=car.road,rt=car.d>0,e=rt?p.hr:p.hl;const wall=wallAt(road,p.p,rt),ext2=Math.abs(Math.sin(car.h-p.h))*car.L/2+Math.abs(Math.cos(car.h-p.h))*car.W/2,o=Math.abs(car.d)+ext2-wall;
  if(o>0&&o<4){const n=rt?1:-1,nx=Math.cos(p.h)*n,nz=-Math.sin(p.h)*n;const f=Math.cos(car.h-p.h)>0?1:-1,al=Math.sin(car.h-p.h)*f*n<0?1:-1;const k={nx,nz,dep:o,px:car.x-nx*car.W/2+Math.sin(car.h)*car.L*.42*al*f*(Math.abs(Math.sin(car.h-p.h))>.02?1:0),pz:car.z-nz*car.W/2+Math.cos(car.h)*car.L*.42*al*f*(Math.abs(Math.sin(car.h-p.h))>.02?1:0)};const r=resolve(car,k,null,.1);impact(k,r.dv,p.p.tun||p.p.bd||wall-e>1?'wall':'rail');if(car.v>1.5)scrape=clamp(car.v/16)}
}
// çevre sesleri: bulunduğun yere, havaya ve saate göre
const amb=()=>{const p=car.road,n=U.uNight.value,q=1-sky.w.rain*.85,w=1-Math.max(p.p.coast,p.urban*.7);return{birds:w*(1-n)*q*(1-sky.cover),crickets:w*n*q*(1-sky.cover),sea:p.p.coast,town:p.urban}};
// --- girdiler ---
addEventListener('keydown',e=>{if(e.repeat){if(state==='play'&&/Space|Arrow/.test(e.code))e.preventDefault();return}keys[e.code]=1;if(/Space|Arrow|Tab/.test(e.code)&&state==='play')e.preventDefault();
  if(e.code==='Escape'||e.code==='KeyP'){if(g.cardOn){hud.card(null);return}if(state==='play')pause();else if(state==='pause'&&!$('pause').hidden)resume();return}if(state!=='play')return;
  if(g.oda?.acik&&soz(e.code)){e.preventDefault();return}
  if(g.start?.key(e.code)||g.gun?.key(e.code)){e.preventDefault();return}
  if(e.code==='Tab'){phone.toggle();if(!phone.big&&g.walk.active)g.walk.lock();return}
  g.camMode=mode;if(g.walk.key(e.code)){e.preventDefault();return}
  const s=c=>{car.sig=car.sig===c?0:c;lastSig=car.h};({KeyQ:()=>s(1),KeyE:()=>s(-1),KeyC:()=>{mode=(mode+1)%3},KeyL:()=>{car.lights=!car.lights;car.lman=true},KeyX:()=>{car.haz=!car.haz},KeyM:()=>{hud.zoom=(hud.zoom+1)%3},KeyT:()=>{audio.radio=!audio.radio;hud.toast(audio.radio?'Radyo açık':'Radyo kapalı',1.4)},Digit1:()=>phone.reply(0),Digit2:()=>phone.reply(1),Digit3:()=>phone.reply(2),KeyN:()=>rig.toggle('sunroof'),KeyV:()=>{g.care.wipe();rig.wipe()},KeyR:recover}[e.code]||(()=>{}))()});
addEventListener('keyup',e=>{keys[e.code]=0});document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&g.walk?.active&&!g.walk.own&&!phone.big&&state==='play')pause()});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;if(state==='play'&&!g.oda)pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='play')pause()}else g.oda?.uyan?.()});addEventListener('resize',size);
// fare tuşu basılıyken fareyle (dokunmatikte boş yerde sürükleyerek) kamera çevrilir, bırakınca yavaşça yola döner
canvas.addEventListener('pointerdown',e=>{if(state!=='play'||g.walk.active||ldrag||e.button===1)return;ldrag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId)}catch{}});
addEventListener('pointermove',e=>{if(ldrag?.id!==e.pointerId)return;const k=e.pointerType==='touch'?.007:.0048;lookY=clamp(lookY-(e.clientX-ldrag.x)*k,-3.1,3.1);lookP=clamp(lookP+(e.clientY-ldrag.y)*k,-.45,.9);ldrag.x=e.clientX;ldrag.y=e.clientY;lookT=0;g.looked=true});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(ldrag?.id===e.pointerId)ldrag=null});
addEventListener('contextmenu',e=>{if(state==='play')e.preventDefault()});
function recover(){if(g.oda?.pasif)return;if(car.hp<=0){if(car.v<1.5){car.hp=.3;tips.m=0;hud.toast('Yol yardım motoru çalıştırdı. İlk benzinlikte tamir ettir.',5);audio.chime()}return}if(road.net&&!(car.fuel<=0&&car.v<1.5)){if(recT>0||g.walk.active)return;recT=2.5;const b=Math.cos(car.h-road.at(car.s,{}).h)<0,p=road.pose(car.s,b?-1.75:1.75,{});for(const v of[...traffic.v])if(Math.hypot(v.P.x-p.x,v.P.z-p.z)<9){v.con?.n.in.delete(v);traffic.remove(v)}car.reset(p.x,p.y,p.z,p.h+(b?Math.PI:0));camH=car.h;return}if(car.fuel<=0&&car.v<1.5){car.fuel=14;hud.toast('Yol yardım geldi, 14 litre benzin koydu.');audio.chime();return}if(recT>0||g.walk.active)return;recT=2.5;const p=road.at(car.s,{}),d=p.R<.9?0:lane(car.s,(Math.max(1,Math.floor(p.R+.04))-.5)*W);for(const v of[...traffic.v])if(Math.abs(v.s-car.s)<22)traffic.remove(v);for(const l of world.live.values())if(!l.e.cleared&&car.s>l.e.s0-26&&car.s<l.e.s1+26)car.s=l.e.s0-46;place(car.s,d);camH=car.h}
function ceza(){fines++;$('fade').style.cssText='background:#fff;opacity:.55;transition:none';setTimeout(()=>{$('fade').style.cssText='opacity:0'},70);g.wallet.pay(FINE);audio.play('shutter',.6);hud.toast(`Kırmızıda geçtin · ${tl(FINE)} ceza`,3.5)}
// --- akış ---
const panes=['home','set','keys','pause','over','end','sec','oda'];let backTo='home';
function show(id){$('ui').hidden=!id;for(const p of panes)$(p).hidden=p!==id;$('hud').classList.toggle('on',!id);if(id)$(id).querySelector('button.main:not([hidden])')?.focus({preventScroll:true})}
function save(){if(state==='menu')return;if(car.hp<=0)return;if(road.net){if(g.gun.fin)return;const t=tatil(g);if(!t.cur)return;Object.assign(t.cur,{s:car.s,konum:[car.x,car.z,car.h],fuel:car.fuel,hp:car.hp,dent:car.dents,trip,playT,day:sky.t,w:sky.type,rep:g.gun.rep,mods:Object.fromEntries(MODS.map(k=>[k,g[k].save?.()]))});store.set('tatil',t);return}const pk=atStop();store.set('save',{v:2,town,lot:inLot(),park:pk,seed,home:isFinite(road.home)?road.home:0,s:car.s,d:pk?car.d:clamp(car.d,-3,9),fuel:car.fuel,hp:car.hp,dent:car.dents,trip,playT,day:sky.t,w:sky.type,refuels,lastSt,arrived,mods:Object.fromEntries(MODS.map(k=>[k,g[k].save?.()]))})}
function pause(){release();save();document.exitPointerLock?.();state='pause';show('pause');audio.mute(true);g.oda?.kare(0,'pause')}
function resume(){audio.start();audio.mute(false);state='play';show(null);if(g.walk.active)g.walk.lock()}
// yüklenme ekranı: dünya kurulurken ana iş parçacığı durur, araba CSS ile (compositor) akmayı sürdürür
const IPUCU=['Mavi çizgili P yerine park edersen dinlenirsin.','Önündeki yavaşsa selektör yap, yol verir.','Benzinlik marketinde kahve de var, tuvalet de.','Kar yağarken ani fren yapma, araba kayar.','Tab ile telefonu açar, aileye cevap yazarsın.','Lastiklerin havasını benzinlikte bakabilirsin.','Uykun geldiyse bir kahve, olmadı kısa bir mola.'];
function yukle(on){const y=$('yuk');if(on){$('ipucu').textContent=IPUCU[Math.random()*(touch.on?4:IPUCU.length)|0];y.hidden=false;y.className='';return}requestAnimationFrame(()=>requestAnimationFrame(()=>{y.className='bit';setTimeout(()=>{if(y.className)y.hidden=true},700)}))}
function begin(d){cancelEnd();audio.start();audio.mute(false);$('fade').style.cssText='opacity:0';yukle(true);setTimeout(()=>{try{endK=endC=0;tips={};pumpOn=0;
    town=d?d.town||'':opt.town;if(d){if(d.v!==2&&d.mods?.walk)Object.assign(d.mods.walk,{out:null,ground:[]});setup(d.seed,d.home||Infinity,d.s,d);({trip,playT,refuels,lastSt,arrived}=d);fines=0}else{setup(g.oda?.yol?.seed??tohum(),opt.len?opt.len*1000+800:Infinity,LOT,null);park();trip=playT=refuels=fines=0;lastSt=LOT+46;arrived=false}
    if(g.oda&&!d?.mods?.cargo&&g.cargo.put('halat',null,1))g.cargo.list.at(-1).a=null;
    const hasChair=g.cargo.list.some(b=>b.id==='chair')||g.walk.held?.id==='chair'||g.walk.chair||g.walk.ground.some(i=>i.id==='chair');
    if(!hasChair&&g.cargo.put('chair',null,1))g.cargo.list.at(-1).a=null;
    hud.needle=0;state='play';mode=store.get('cam',0);show(null);if(g.oda)g.oda.neredeyim=()=>{if(inLot())return{};let s=arrived?Math.max(LOT+60,road.home-120):Math.max(LOT+60,car.s-45);for(const q of road.events)if(!q.cleared&&s>q.s0-25&&s<q.s1+25)s=Math.max(LOT+60,q.s0-35);return{s,day:sky.t,w:sky.type}};yukle(false);if(d?.net){g.start=null;if(d.yeni)g.walk.load({out:g.home.cikis(),cam:mode});g.walk.lock();g.gun.basla()}else{g.start=new Start(g);d?g.start.resume():g.start.open(mode)}}catch(e){if(!d){yukle(false);throw e}console.error(e);if(d.net){yukle(false);const t=tatil(g);t.cur=null;store.set('tatil',t);return secim()}if(!d.tekrar){store.set('save.yedek',d);return begin({...d,dent:[],mods:{},tekrar:1})}store.set('save',null);begin(null);hud.toast('Eski kayıt açılamadı, yeni yolculuk başladı.',5)}},60)}
function menu(){cancelEnd();if(g.oda?.acik){release();g.oda.cik();history.replaceState(null,'',location.pathname);setTimeout(()=>location.reload(),300);return}save();g.needs?.hide();g.start?.close();g.start=null;document.documentElement.classList.remove('intro','yolcu');g.walk.unlock();g.walk.mode='drive';touch.walk=false;hud.walk(wasFoot=false);phone.toggle(false);state='menu';show('home');audio.mute(true);audio.on?.('compressor',0);audio.on?.('air_hiss',0);if(store.get('tatil')?.son){store.set('tatil',null);store.set('save',null)}const s=store.get('save');const h=store.get('tatil');$('bCont').hidden=!s;$('bNew').textContent=s?'Yeni yolculuk':'Tek oyunculu';$('bNew').className=s?'':'main';if(s)$('bCont').textContent=h?.cur?`${h.cur.no}. güne devam et`:s.arrived?`${(h?.bit.length||0)+2}. güne başla`:'Yola devam et'}
function secim(){release();document.exitPointerLock?.();state='menu';audio.mute(true);kartlar(g,id=>basla(g,id));show('sec')}
function devam(){const s=store.get('save'),h=store.get('tatil');if(h?.cur){g.begin(veri(g,h))}else if(s?.arrived)secim();else begin(s)}
g.kaydet=save;g.bitir=n=>{save();endK=n;arrived=true;if(!g.gun?.son)g.home.welcome()};
function drawOpts(){const el=$('opts'),E=(t,c,x='')=>{const e=document.createElement(t);e.className=c;e.textContent=x;return e},[name,ks]=TABS[tab];el.replaceChildren();
  $('tabs').replaceChildren(...TABS.map(([n],i)=>{const b=E('button','',n);b.setAttribute('role','tab');b.setAttribute('aria-selected',i===tab);b.onclick=()=>{tab=i;drawOpts()};return b}));$('bWho').hidden=tab>0;
  for(const k of ks){const o=OPT.find(o=>o[0]===k);if(o){const r=E('div','row'),s=E('div','seg');for(const[v,n]of o[2]){const b=E('button','',n);b.setAttribute('aria-pressed',opt[k]===v);b.onclick=()=>{opt[k]=v;if(k==='tut'&&v){store.set('tut',[]);g.start?.seen.clear()}store.set('opt',opt);apply(k);drawOpts()};s.append(b)}r.append(E('span','',o[1]),s);el.append(r)}
    else{const r=E('label','row'),i=E('input','');Object.assign(i,{type:'range',min:0,max:1,step:.05,value:opt[k],id:'o-'+k});i.oninput=()=>{opt[k]=+i.value;audio.set(opt.vol,opt.music);store.set('opt',opt)};r.append(E('span','',{vol:'Ses',music:'Radyo'}[k]),i);el.append(r)}}
  if(name==='Oyun')el.append(E('small','','Yolun uzunluğu ve memleket yeni yolculukta değişir.'));if(name==='Ses')el.append(E('small','','Lastik sesi: Tom Haigh / audible-edge, CC BY 3.0'))}
function apply(k){if(k==='dil'){if(g.oda?.acik)return;save();location.reload();return}if(k==='traffic')traffic.density=DENSITY[opt.traffic];if(k==='gfx'&&road.net){if(state==='pause'&&tatil(g).cur){save();g.begin(veri(g,tatil(g)))}return} // menüdeyken yeni ayar bir sonraki yüklemede geçerli olur
  if(k==='gfx'&&!g.oda?.bindi&&!g.oda?.surucu){const d={lot:inLot(),park:atStop(),d:car.d,fuel:car.fuel,hp:car.hp,dent:car.dents,day:sky.t,w:sky.type,mods:Object.fromEntries(MODS.map(k=>[k,g[k].save?.()]))};setup(seed,road.home,car.s,d)}if(k==='weather'&&opt.weather!=='auto')sky.set(opt.weather)}
function openSet(b){backTo=b;drawOpts();show('set')}
const soz=sozler(g),cok=lobi(g,{show,store,opt,yol:()=>openSet('oda'),begin});$('bCok').onclick=cok;
g.begin=begin;$('skip').onclick=()=>g.start?.end();$('bNew').onclick=()=>intro(opt,()=>{store.set('opt',opt);store.set('tatil',null);begin(null)});$('bWho').onclick=()=>intro(opt,()=>{store.set('opt',opt);rig.setPlate?.(opt.plate);openSet(backTo)});$('bCont').onclick=devam;$('secX').onclick=menu;$('bSet').onclick=()=>openSet('home');$('bSet2').onclick=()=>openSet('pause');$('bKeys').onclick=()=>{backTo='home';show('keys')};$('bKeys2').onclick=()=>{backTo='pause';show('keys')};$('bBack').onclick=$('bBack2').onclick=()=>show(backTo);$('bRes').onclick=resume;$('bQuit').onclick=$('bQuit2').onclick=menu;$('bDay2').onclick=()=>{if(g.oda?.acik)return menu();const t=store.get('tatil');if(t?.son){store.set('tatil',null);store.set('save',null);state='menu';menu();return}secim()};
$('bLast').onclick=()=>road.net?begin((t=>{const v=veri(g,t);return{...v,hp:1,dent:[],fuel:Math.max(20,v.fuel),konum:null,mods:{...v.mods,care:undefined,rig:undefined}}})(tatil(g))):begin({v:2,town,seed,home:isFinite(road.home)?road.home:0,s:Math.max(LOT+46,lastSt),fuel:Math.max(car.fuel,car.tank*.6),hp:1,dent:[],trip,playT,day:sky.t,w:sky.type,refuels,lastSt,arrived,mods:{...Object.fromEntries(MODS.map(k=>[k,g[k].save?.()])),care:undefined,rig:undefined,walk:{...g.walk.save(),out:null}}});
// --- kare ---
function step(dt){
  if(Math.abs(cam.aspect-innerWidth/innerHeight)>1e-4)size();
  const paused=state==='pause';
  if(paused||state==='play'&&g.start?.hold)dt=0; // duraklatma ya da öğretici açıkken tüm animasyonlar donar
  if(dt>0){frame++;t+=dt;recT-=dt}const play=state==='play',drive=play||state==='dead',foot=g.walk.active;
  if(state==='menu'&&!road.net){ // menü arkasında kendi kendine giden araba
    const p=road.at(car.s,{}),v=15;car.s+=v*dt;const d=p.R<.9?0:lane(car.s,W*.5),w=road.pose(car.s,d,{});Object.assign(car,{x:w.x,z:w.z,h:w.h,d,vf:v,v,vx:Math.sin(w.h)*v,vz:Math.cos(w.h)*v,fwdRoad:v,rpm:2200,steer:clamp(w.k*3,-.3,.3),road:w});car.spin+=v/.33*dt;car.pose(dt,road);if(road.events.some(e=>Math.abs(e.s0-car.s-60)<20))place(car.s+260,d)}
  if(drive){
    Object.assign(inp,{up:play&&!foot&&(keys.KeyW||keys.ArrowUp)?1:0,down:play&&!foot&&(keys.KeyS||keys.ArrowDown)?1:0,steer:foot?0:(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0)||touch.steer,hand:foot||!!keys.Space,sig:car.sig,flash:play&&!foot&&!!keys.KeyF&&car.v>1,horn:play&&!foot&&!!keys.KeyH});if(play&&!foot&&(g.gun?.pilot||window.BOT))g.gun.yon.sur(inp,window.BOT||undefined);if(g.gun?.son)g.gun.yon.sur(inp,15);else if(g.gun?.kara||g.gun?.fin||g.oda?.bindi?.sur&&g.oda.kisi.get(g.oda.bindi.no)?.mola)Object.assign(inp,{up:0,down:0,steer:0,hand:1});g.oda?.bir.yon(inp,car);
    if(g.oda?.pasif)g.oda.tasi(car,dt);else{car.care=g.oda?.bindi?null:g.care; // shortcut: arkadaşın arabası arızasız sürülür, patlak lastiği hissettirmek için fx de yollanmalı
      const n=Math.max(1,Math.ceil(dt*120-.01)),h=dt/n,plGrip=world.plowed?.(car.s,car.d)?1+sky.cover*.035:1;if(dt>0)for(let i=0;i<n;i++){car.step(h,inp,road,sky.grip*plGrip*(g.gun?.tutus??1));g.oda?.bir.cek(h,car);collide()}}{const y0=car.wy;car.pose(dt,road,g.oda?.pasif);if(y0&&dt>0&&!g.oda?.pasif&&car.v>.4){const j=Math.max(...car.wy.map((y,i)=>Math.abs(y-y0[i])))-car.v*dt*.16;if(j>.03&&j<.4&&t>kerbT){rig.pile.shed(j*.7);kerbT=t+.18;audio.play('kerb',clamp(.25+j*3+car.v*.02));shake=Math.max(shake,.12);car.vx*=.985;car.vz*=.985}}}g.care.step(g.oda?.bindi?0:dt);
    if(play){trip+=car.v*dt;playT+=dt;
      // kırmızı ışık: çizgi geçilince kamera çakar, ceza yazılır; yoldan taşarak dolanmak serbest
      const l=road.lights?.find(l=>Math.abs(l.s-l.hw-car.s)<30),z=l?car.s-(l.s-l.hw):0;if(l&&redL?.l===l&&redL.z<0&&z>=0&&car.fwdRoad>1.5&&car.d<car.road.hr+.4&&road.light(l,traffic.t)==='r'&&!foot){ceza()}if(road.net&&!foot&&car.fwdRoad&&world.gecti(car.x,car.z,car.h)&&car.v>1.5)ceza();redL=l?{l,z}:null;
      const m=traffic.v.find(v=>v.em&&v.dir>0&&!v.free&&car.s-v.s>5&&car.s-v.s<100);if(m&&!m.told&&car.v>3){m.told=true;hud.toast({amb:'Arkandan ambulans geliyor, sağa çekil',fire:'Arkandan itfaiye geliyor, sağa çekil',pol:'Arkandan polis geliyor, sağa çekil'}[m.em],4)}}
    if(car.sig&&Math.abs(wrapPi(car.h-car.road.h))<.05&&Math.abs(inp.steer)<.1){car.sigT=(car.sigT||0)+dt;if(car.sigT>6){car.sig=0;car.sigT=0}}else car.sigT=0;
    if(car.sig||car.haz){const b=t%.8<.42;if(b!==car.bl){car.bl=b;audio.tick(b)}}
    // farı oyuncu açar; dokunmatikte tuşu olmadığı için kendiliğinden yanar
    {const need=U.uNight.value>.25||car.road.tun||sky.w.fog>.5||sky.w.rain>.6;if(touch.on){if(!car.lman&&!g.oda?.pasif)car.lights=need}else if(need&&!car.lights&&play&&!foot&&car.v>2){if((darkT-=dt)<0){darkT=25;g.needs.think(car.road.tun?'Tünel karanlık. Farları açayım (L).':'Önümü zor görüyorum. Farları açsam iyi olur (L).')}}else darkT=Math.min(darkT,1.5)}
  }
  g.oda?.kare(dt,state);
  const dir=Math.cos(car.h-(car.road?.h||0))>=0;if(state!=='pause'&&state!=='over'&&state!=='end'){traffic.bos=state==='menu'&&!road.net;traffic.update(dt,car,inp);world.tick(dt,traffic.t,car,inp.horn);world.wet=sky.wet;world.cover=sky.cover}
  if(state!=='pause'&&state!=='over')for(const k of['wallet','cargo','home','people','needs','quests'])if(state!=='menu'||k==='people')g[k].update(dt);
  if(play){phone.update(dt);g.start?.update(dt)}if(foot!==wasFoot)hud.walk(wasFoot=foot);
  if(sky.cover>.05&&dt>0&&!car.road?.tun)trail.update(g,foot&&g.walk.mode==='out');if(trail.fp)trail.fp.visible=sky.cover>.05;world.mStatic.snow.visible=sky.cover>.04;world.mStatic.litter.visible=sky.cover<.4;
  if(frame%30===1&&!road.net){const p=road.at(Math.min(car.s+1500,road.end-10),{});sky.mh=Math.atan2(p.x-car.x,p.z-car.z)}
  road.ensure(car.s+2500);world.update(car.s,!dir);world.fall(dt);
  // kayıt noktaları: şehir giriş ve çıkışları, geçilen benzinlik ve duraklar (ilki otopark çıkışı)
  if(play&&!foot&&!road.net&&frame%12===0&&car.hp>0&&!inLot())for(let s of[...road.towns.flatMap(t=>[t.s0,t.s1]),...road.stations.map(t=>t.s1),...road.stops.map(t=>t.s1)]){s+=10;for(const q of[...road.juncs,...road.events])if(s>q.s0-30&&s<q.s1+30)s=q.s1+35;
    if(car.s>=s&&car.s<s+70&&s>lastSt+40&&s<road.home-300){lastSt=s;save();hud.toast('Kaydedildi',1.4)}}
  // benzinlik (pompa yalnız yakıt alır; tamir kasada ve sanayide ayrıdır)
  let broke=false,pump=false;if(play){const st=road.stations.find(s=>Math.abs(s.s0+64-car.s)<40&&s.pos);if(st){const x=car.x-st.pos.x,z=car.z-st.pos.z,c=Math.cos(st.pos.h),s=Math.sin(st.pos.h),lx=x*c-z*s,lz=x*s+z*c;const inb=Math.abs(lx)>1.3&&Math.abs(lx)<4.6&&[-8,0,8].some(q=>Math.abs(lz-q)<2.9);
      if(inb&&!foot&&car.v<.6&&car.fuel<car.tank-.05){const f0=car.fuel;if(!pumpOn)pumpTL=0;if(g.wallet.tl<=0){if(!pumpOn)hud.toast('Paran bitti, depo dolmuyor',3);pumpOn=1;broke=true}else{pump=true;pumpOn=1;car.fuel=Math.min(car.tank,car.fuel+7*dt);const c=(car.fuel-f0)*LITRE;g.wallet.pay(c);pumpTL+=c;if(car.fuel>=car.tank-.05){refuels++;lastSt=st.s0+64;tips.rep=1;audio.chime();hud.toast('Depo doldu · −'+tl(pumpTL)+(repairCost(g)>0?' · Tamir için kasaya uğra':''));save()}}}
      else if(inb&&!foot&&car.v<.6&&!pumpOn&&repairCost(g)>0&&!tips.rep){tips.rep=1;hud.toast('Depo dolu. Tamir için içerideki kasaya uğra.',4)}
      else if(!inb&&!pumpOn&&Math.abs(lx)<6&&!tips.p){tips.p=1;hud.toast('Yakıt almak için sarı kutuda dur.',4)}if(inb)lastSt=st.s0+64;else tips.rep=0}}if(!pump&&!broke)pumpOn=0;hud.dolum(pump,car,pumpTL);
  if(play){
    if(car.fuel<=0&&car.v<1.5){if(!tips.f){tips.f=1;hud.toast((g.oda?.digerleri.length?'Benzin bitti. Arkadaşın bidonla benzin getirebilir ya da halatla çekebilir. Yol yardım için ':'Benzin bitti. Yol yardım için ')+(touch.on?'yola dön düğmesine bas.':'R tuşuna bas.'),60)}}else if(tips.f){tips.f=0;hud.toast('',.01)}
    // yoldan uzak kalan oyuncuya hatırlatma: 25 m uzakta ya da kenarda takılı kalınca
    {const p=car.road,o=p?Math.abs(car.d)-(car.d>0?p.hr+p.pad:p.hl):0;farT=!foot&&(o>25||o>1.5&&car.v<1.5&&car.thr>.3)?farT+dt:o>4?farT:0;if(farT>2.5){farT=-14;hud.toast('Yoldan uzaklaştın. Yola dönmek için '+(touch.on?'yola dön düğmesine bas.':'R tuşuna bas.'),4)}}
    if(touch.on&&g.care.dirt>.62){g.care.wipe();rig.wipe()} // dokunmatikte silecek tuşu yok
    // eve varış: park yerinde dur, yolculuk biter
    if(isFinite(road.home)&&!arrived){if(g.home.parked()){arrived=true;g.home.welcome();g.quests.on('home');save();audio.chime();endK=6}
      else if(Math.abs(road.home-car.s)<220&&!tips.h){tips.h=1;hud.toast('Geldik! Evin önündeki park yerine çek.',6)}}
    if(endK>0&&(endK-=dt)<=0){release();document.exitPointerLock?.();state='end';g.needs.hide();audio.mute(true);{const m=Math.round(playT/60);const E=g.quests.ending();endScreen(g,E,[['🛣️',km(trip)+' km','yol'],['⏱️',m<60?m+' dk':`${m/60|0} sa ${m%60} dk`,'süre'],['🔨','%'+Math.round((1-car.hp)*100),'hasar'],['💰',tl(g.wallet.tl),'kalan']]);if(road.net){const h=g.walk.held;if(h&&g.cargo.put(h.id,null,1))g.walk.held=null;const c=car,t=gunBitti(g,E,{fuel:Math.max(c.fuel,12),hp:c.hp,dent:c.dents,konum:g.home.parked()?[c.x,c.z,c.h]:null,mods:{wallet:g.wallet.save?.(),care:g.care.save?.(),cargo:g.cargo.save?.()}});$('bDay2').textContent=t.son?'Ana menü':`${t.bit.length+2}. güne geç`}else $('bDay2').textContent=g.oda?.acik?$('bQuit').textContent:'2. güne başla'}show('end')}
    if((saveT-=dt)<0){saveT=5;save();store.set('cam',mode)}
  }
  if(state==='dead'){car.dt=(car.dt||0)+dt;if(car.dt>3){state='over';car.dt=0;g.walk.unlock();$('overT').textContent=`${km(trip)} kilometre yol yaptın. Arabayı tamir ettirip son kayıt noktasından devam edebilirsin.`;show('over');audio.mute(true)}}
  // araba görünümü
  carG.position.set(car.x,car.y,car.z);carG.rotation.set(car.gp+car.pitch,car.h,-car.gr*-1+car.roll,'YXZ');carG.updateMatrixWorld();const nt=U.uNight.value,bl=t%.8<.42,L=rig;flashK=((g.oda?.pasif?g.oda.oFlash:inp.flash)&&play)?1:0;
  rig.ext.uLamp.value.set(flashK?1.6:car.lights?1:.1,car.brk>.1&&!foot?1:car.lights?.35:0,(car.sig===1||car.haz)&&bl?1:0,(car.sig===-1||car.haz)&&bl?1:0);rig.ext.uRev.value=car.rev?1:0;carG.updateMatrixWorld();rig.update(dt);spot.intensity=((car.lights?lerp(16,210,Math.max(nt,car.road?.tun?.7:0)):0)+flashK*135)*(1-.34*sky.cover);spot.target.position.y=flashK?.15:-.72;arkadasFar(nt);
  if(carVol){const tun=!!car.road?.tun,on=(car.lights||flashK>0)&&(nt>.04||tun||sky.w.fog>.16||sky.w.rain>.18||sky.w.snow>.18);carVol.visible=on;if(on){const d=Math.max(nt,tun?.85:0);carVol.mat.uniforms.uStr.value=lerp(.22,.56,d)*(1+flashK*.85);const lz=flashK?38:26;for(const c of carVol.children)c.scale.z=lz}}
  // görünen dönüş hızı sınırlı: 60 karede jant kolları geri dönüyor gibi görünmesin
  if(dt>0)spin+=clamp(car.vf/.33,-19,19)*dt;
  // fren izi: ABS açıkken soluk ve dalgalı, el freninde düz ve koyu
  {const abs=drive&&!foot&&car.brk>.8&&car.v>5&&!car.hb&&!car.off;absT=abs?absT+dt:0;car.abs=abs&&absT>.12;const lock=drive&&car.hb&&car.v>2,sp=car.slipping&&car.v<9&&car.thr>.7,sl=car.slip>.75,on=!car.off&&dt>0,F=on&&abs?absT<.22?.7:.3+.12*Math.sin(absT*50):0,s=Math.sin(car.h),c=Math.cos(car.h);
    if(abs&&absT-dt<=0)audio.play('skid',.3,.12,1.25);if(car.abs&&(absT*8|0)!==((absT-dt)*8|0)){audio.play('kerb',.1,0,1.7);shake=Math.max(shake,.05)}
    rig.wheels.forEach((w,i)=>{const a=on?Math.max(F,!w.front&&(lock||sp)?.8:0,sl?.5:0):0,x=car.x+w.x*c+w.z*s,z=car.z-w.x*s+w.z*c;marks.add(i,x,car.wy?car.wy[i]:car.y,z,.2,a);if(dt>0&&a>.65&&!w.front&&sky.cover<.5&&frame%4===0)smoke.p.push({x,y:car.y+.15,z,l:.45})});
    for(const v of traffic.v){const P=v.P;if(!P||Math.abs(v.s-car.s)>140)continue;const a=v.v>3&&(v.free||v.a<-7)?.6:0,S=Math.sin(P.h),C=Math.cos(P.h),e=v.m.W/2-.2,l=-v.m.L*.28;for(const q of[e,-e])marks.add('v'+v.id+(q>0),P.x+q*C+l*S,P.y,P.z-q*S+l*C,v.heavy?.34:.2,a)}marks.update(cam.position)}
  const wl=rig.wheels.map((w,i)=>({...w,sp:spin*.33,st:w.front?car.steer:0,dy:clamp((car.wy?car.wy[i]:car.y)-car.y-(i<2?-1:1)*0,-.12,.12)*.6}));
  // dikiz kutusu yalnızca dış kameralarda görünür; kabinde gerçek iç dikiz ve fiziksel yan aynalar çalışır
  let close=false;for(const v of traffic.v){const x=car.s-v.s;if(v.dir>0&&!v.free&&x>2&&x<55&&Math.abs(v.d-car.d)<5){if(x<16&&v.tail>.5)close=true}}tailK=damp(tailK,close?1:0,1.6,dt);
  // kamera
  if(foot)lookY=lookP=0;else if(!ldrag&&(lookT+=dt)>.7&&car.v>2){lookY=damp(lookY,0,3,dt);lookP=damp(lookP,0,3,dt)}const look=keys.KeyB&&play&&!foot;const inside=mode===2&&state!=='menu'&&!foot||foot&&!!g.walk.cock;const mir=play&&!foot&&!inside;$('mir').classList.toggle('on',mir);document.documentElement.classList.toggle('cock',inside);if(!foot&&g.walk.easeT<=0&&inside!==rig.cockpit)rig.setCockpit(inside);const cs=Math.cos(car.h),sn=Math.sin(car.h),loc=(x,y,z)=>V(x,y,z).applyMatrix4(carG.matrixWorld);let tf=62;shake*=Math.exp(-5*dt);const sh=dt>0?shake*.12:0,sx=(Math.random()-.5)*sh,sy=(Math.random()-.5)*sh;
  if(state==='menu'){const a=car.h+Math.PI*.8+Math.sin(t*.07)*.5;cam.position.set(car.x+Math.sin(a)*8.5,car.y+2.1+Math.sin(t*.11)*.5,car.z+Math.cos(a)*8.5);cam.up.set(0,1,0);cam.lookAt(car.x+Math.cos(a)*2.6,car.y+1.3,car.z-Math.sin(a)*2.6);tf=52}
  else if(foot&&state!=='end'){g.walk.update(dt);tf=g.walk.fov}
  else if(mode===0||state==='over'||state==='end'||state==='dead'){const back=car.vf<-3;let H=car.v>3&&!back?Math.atan2(car.vx,car.vz):car.h;H=car.h+clamp(wrapPi(H-car.h),-.5,.5);camH+=wrapPi(H-camH)*(1-Math.exp(-5.5*dt));const a=camH+(look?Math.PI:0)+lookY,cy=Math.cos(lookY),lot=lotK=damp(lotK,g.start&&Math.abs(car.d)>car.road.hr+3?1:0,2,dt),R=5.7+car.v*.022+tailK*2.3-lot*1.1,D=R*Math.cos(lookP),ty=car.y+2.05+lot*.25+tailK*1.25+R*Math.sin(lookP);cam.position.set(car.x-Math.sin(a)*D+sx,0,car.z-Math.cos(a)*D);camP.y=damp(camP.y,ty+car.gp*D*(look?-1:1)*cy*.8,ldrag?20:9,dt);if(Math.abs(camP.y-ty)>4)camP.y=ty;cam.position.y=camP.y+sy;cam.up.set(0,1,0);
    // kamera binanın içine giriyorsa arabaya yaklaşır
    {let k=1;const X=cam.position.x-car.x,Z=cam.position.z-car.z;if(state==='play')for(const o of world.cols(car.s,car.x,car.z,120)){if(!(o.hw>1.8&&o.hl>1.8)||Math.abs(o.x-car.x)>40||Math.abs(o.z-car.z)>40)continue;const c=Math.cos(o.h),s=Math.sin(o.h);for(let t=.3;t<k+.01;t+=.1){const x=car.x+X*t-o.x,z=car.z+Z*t-o.z;if(Math.abs(x*c-z*s)<o.hw+.35&&Math.abs(x*s+z*c)<o.hl+.35){k=Math.max(.3,t-.1);break}}}kamK=k<kamK?damp(kamK,k,18,dt):damp(kamK,k,3,dt);cam.position.x=car.x+X*kamK;cam.position.z=car.z+Z*kamK}
    {const e=clamp(Math.abs(lookP)*2+1-cy);cam.position.y=Math.max(cam.position.y,car.y+.5);cam.lookAt(car.x+Math.sin(a)*4*(1-e),car.y+(touch.on?.15:1.15)-car.gp*3*(look?-1:1)*cy,car.z+Math.cos(a)*4*(1-e))}tf=60+car.v*.27}
  else{const p=mode===1?loc(0,1.2,cam.aspect<1?1.15:.98):loc(.36*g.koltuk+car.ay*-.004,1.15+sy*.4,-.24-car.ax*.004),A=lookY+(look?Math.PI:0),f=loc((mode===1?0:.34*g.koltuk)+Math.sin(A)*20,(mode===1?.95:cam.aspect<.75?.94:1.0)-Math.tan(lookP)*20,Math.cos(A)*20);cam.position.copy(p);if(mode===1)cam.position.y+=sy*.4;const up=V(0,1,0).applyQuaternion(carG.quaternion);cam.up.lerpVectors(V(0,1,0),up,.6).normalize();const lead=look?0:car.r*1.6;f.x+=cs*lead*2;f.z-=sn*lead*2;cam.lookAt(f);tf=mode===1?64+car.v*.22:66}
  fov=damp(fov,tf,4,dt);const vf=cam.aspect<1?clamp(2*Math.atan(.45/cam.aspect)*57.3,fov,inside?78:88):fov;if(Math.abs(cam.fov-vf)>.02){cam.fov=vf;cam.updateProjectionMatrix()}
  if(!g.walk.active){g.walk.update(dt);g.walk.ease(dt)}
  hud.mark(cam,car,play&&foot&&g.walk.mode==='out');
  // varışta kamera arabadan eve döner: kapı açılır, aile çıkar
  document.documentElement.classList.toggle('fin',endK>0||state==='end');if(endK>0||state==='end'){endC+=dt;const k=smooth(.3,3,endC),B=g.gun?.bak,P=B?V(B[0],B[1]+Math.min(endC,16)*.5,B[2]):g.home.w(0,2.1,-4.6-Math.min(endC,14)*.2),L=B?V(car.x,car.y+1+Math.min(endC,16)*.25,car.z):g.home.w(-.2,1.75,-15);cam.position.lerp(P,k);eye.position.copy(cam.position);eye.up.set(0,1,0);eye.lookAt(L);cam.quaternion.slerp(eye.quaternion,k)}else endC=0;
  if(!paused){g.stops.update(dt);g.yolda.update(dt)}
  if(frame%30===0){const bs=world.chunks?[...world.chunks.values()].flatMap(c=>c.busStops||[]):[];for(const o of[...road.stops||[],...road.stations,...world.sites||[],...bs]){const lim=bs.includes(o)?140:260,near=(road.net?Math.hypot(o.o.x-car.x,o.o.z-car.z)<150:Math.abs((o.s0??o.s)-car.s)<lim)&&o.people?.length;if(near&&o.shown!==o.people){o.pid?.forEach(i=>g.people.remove(i));o.shown=o.people;o.pid=o.people.map(x=>g.people.add(x))}else if(!near&&o.pid){o.pid.forEach(i=>g.people.remove(i));o.pid=o.shown=null}}}
  U.uCar.value.set(car.x,car.z,Math.sin(car.h),Math.cos(car.h));U.uSpeed.value=Math.abs(car.vf||0);sky.flashK=flashK;
  // gece kar yağarken yakındaki en fazla 4 sokak lambası / benzinlik ışığını kar parçacıklarına ilet
  if(sky.w.snow>.03&&nt>.05&&world.chunks){const lp=[];for(const ch of world.chunks.values()){if(!ch.pools?.length)continue;const gx=ch.grp.position.x,gz=ch.grp.position.z;for(const[px,py,pz,r]of ch.pools){const wx=gx+px,wz=gz+pz,d2=(wx-cam.position.x)**2+(wz-cam.position.z)**2;if(d2<65*65)lp.push([d2,wx,py+(r>8?4.5:6.2),wz,r])}}lp.sort((a,b)=>a[0]-b[0]);sky.setLamps(lp.slice(0,4).map(a=>a.slice(1)))}else sky.setLamps([]);
  sky.update(paused||state==='over'||state==='end'?0:dt,cam.position,car,!!road.at(car.s,{}).tun,opt,foot&&g.walk.mode==='out'?[g.walk.vx,g.walk.vz]:null);traffic.render(car,{wheels:wl,M:carG.matrixWorld,lit:car.lights||flashK,foot:g.walk.mode==='out',dim:sky.w.rain>.5||sky.w.fog>.5||sky.w.snow>.5,volDim:sky.w.fog>.16||sky.w.rain>.18||sky.w.snow>.18},nt,cam.position,dt);
  if(g.stops?.inRoom(cam.position.x,cam.position.y,cam.position.z,.15)){sky.rain.visible=sky.snow.visible=sky.snow2.visible=false;if(sky.snow3)sky.snow3.visible=false}
  flurry(dt);fly(dt);spray?.update(dt,car,rig,traffic,sky,cam.position,carG);
  // duman
  {if(dt>0){if(g.home.smokePos&&frame%9===0&&Math.abs(road.home-car.s)<400)smoke.p.push({...g.home.smokePos,l:2.2});if(frame%6===0)for(const l of world.live.values())if(l.smoke&&Math.abs(l.e.s0-car.s)<220)smoke.p.push({...l.smoke,l:1.9});if(frame%5===0){const w=traffic.v.filter(v=>v.wreck&&v.P&&!v.heavy&&Math.hypot(v.P.x-car.x,v.P.z-car.z)<160);for(const v of w)if(v.id%3)smoke.p.push({x:v.P.x+Math.sin(v.P.h)*v.m.L*.35,y:v.P.y+.95,z:v.P.z+Math.cos(v.P.h)*v.m.L*.35,l:1.6})}smoke.p=smoke.p.filter(p=>(p.l-=dt)>0).slice(-40)}smoke.p.forEach((p,i)=>{p.y+=dt*1.3;smoke.g.attributes.position.setXYZ(i,p.x-cam.position.x,p.y-cam.position.y,p.z-cam.position.z)});smoke.o.position.copy(cam.position);smoke.g.setDrawRange(0,smoke.p.length);smoke.g.attributes.position.needsUpdate=true}
  // ses (yayayken uzaklık dinleyicinin konumundan ölçülür; siren Doppler'i yaklaşırken artı, uzaklaşırken eksi)
  let nr=0,truck=0,trel=0,em=null;const lx=foot?cam.position.x:car.x,lz=foot?cam.position.z:car.z,ls=foot?g.walk.s??car.s:car.s,lv0=foot?0:(car.fwdRoad||0);
  for(const v of traffic.v){if(v.P){const D=Math.hypot(v.P.x-lx,v.P.z-lz);if(v.em&&v.v>1&&(!em||D<em.D))em={k:v.em,D,on:v.dir*(v.s-ls),rel:((v.s-ls)*(v.dir*v.v-lv0)<0?1:-1)*Math.abs(v.dir*v.v-lv0),v};const rel=Math.abs((v.free?0:v.dir*v.v)-lv0);nr=Math.max(nr,clamp(1-D/22)*clamp(rel/28)*(v.heavy?1.5:1));if(v.heavy&&!v.free&&D<9)trel=Math.max(trel,clamp(1-D/14)*clamp(rel/24)*1.4);if(v.heavy&&!v.free)truck=Math.max(truck,clamp(1-D/45))}}
  // sirenli araçla aramıza tepe girdiyse ses boğulur
  if(em&&em.D<300){const P=em.v.P;let k=0;for(const t of[.25,.5,.75]){const x=lerp(lx,P.x,t),z=lerp(lz,P.z,t);if(groundY(road,x,z,road.project(x,z,lerp(ls,em.v.s,t)))>lerp(foot?cam.position.y:car.y,P.y,t)+1.8)k=1}em.perde=perdeK=damp(perdeK,k,3,dt)}
  if(state!=='menu')audio.update(car,{dt,inside:inside,out:foot&&!inside,D:foot?cam.position.distanceTo(carG.position):0,wet:sky.wet,snow:sky.cover,rain:sky.w.rain,tun:car.road?.tun,near:nr,truck,rel:trel,derz:car.road?.br>.5?8:road.yas?.(car.s)>.35&&!car.off?19:0,siren:state==='play'?em:null,dirt:car.road?.dirt||0,cob:car.road?.cob||0,horn:inp.horn&&play,pump,scrape,...amb()});scrape*=Math.exp(-30*dt);
  if(state!=='menu')hud.update(dt,car,road,traffic,{t,pump,hi:flashK,night:nt,trip,day:sky.t,inside});
  if(inside&&rig.screenMat){rig.screenMat.color.setScalar(lerp(.92,car.lights?1.24:.32,nt));if(hud.dDirty){rig.screenTex.needsUpdate=true;hud.dDirty=0}}
  // aynalar sırayla tazelenir, her karede en çok biri çizilir (ayna geçişinde düzlemsel yansıma ve hacimsel hüzme kapalı)
  const hadPl=U.uPlanarAmt.value,hadTV=traffic.vol?.visible,carUp=V(0,1,0).applyQuaternion(carG.quaternion);U.uPlanarAmt.value=0;if(carVol)carVol.visible=false;if(traffic.vol)traffic.vol.visible=false;
  const sideOn=inside&&!!rig.sideMirrors,slot=sideOn?frame%3:(frame%2?1:0);
  if(sideOn&&(slot===1||slot===2)){const i=slot-1,s=i?-1:1,inn=rig.parts[s>0?'fl':'fr'].inn,a=ren.shadowMap.autoUpdate;inn.updateMatrixWorld();ycam.fov=i?38:34;ycam.updateProjectionMatrix();ycam.up.copy(carUp);ycam.position.set(s*.98,1.035,.61).applyMatrix4(inn.matrixWorld);ycam.lookAt(V(s*2.5,.95,-14).applyMatrix4(inn.matrixWorld));ren.shadowMap.autoUpdate=false;ren.setRenderTarget(rig.sideMirrors[i]);ren.render(scene,ycam);ren.setRenderTarget(null);ren.shadowMap.autoUpdate=a}
  else if((inside||mir)&&slot===0){mcam.up.copy(carUp);mcam.position.copy(loc(0,1.3,-.95));mcam.lookAt(loc(0,1.12,-30));rig.root.visible=false;const s=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(mirror);ren.render(scene,mcam);ren.setRenderTarget(null);ren.shadowMap.autoUpdate=s;rig.root.visible=true}
  U.uPlanarAmt.value=hadPl;if(traffic.vol)traffic.vol.visible=hadTV;if(carVol){const tun=!!car.road?.tun;carVol.visible=(car.lights||flashK>0)&&(nt>.04||tun||sky.w.fog>.16||sky.w.rain>.18||sky.w.snow>.18)}
  gfx.render(scene,cam,{sky,road,car,walk:g.walk,world,traffic,marks,tun:!!car.road?.tun,hideRefl:[smoke.o,carVol,spray?.mesh,trail?.fp].filter(Boolean),dt});
  etiket(g);
  g.gun?.yon.draw(ren,play&&endK<=0&&!g.gun.kara&&!phone.big);
  if(mir){ov.children[0].material.map=mirror.texture;const r=$('mir').getBoundingClientRect(),y=innerHeight-r.bottom;ren.setScissorTest(true);ren.setScissor(r.left,y,r.width,r.height);ren.setViewport(r.left,y,r.width,r.height);ren.render(ov,ovc);ren.setScissorTest(false);ren.setViewport(0,0,innerWidth,innerHeight)}}
let last=0,slow=0,eski=0,ilk=0,adim=0,bekle=0,iyi=0,cik=0;function loop(n){requestAnimationFrame(loop);const dt=clamp((n-last)/1000,0,.05);last=n;
  // kare hızı düşerse çözünürlüğü kademeli azalt; işe yaramadıysa (30 Hz ekran) geri al, uzun süre rahatsa yükselt
  slow=lerp(slow,dt,.02);bekle-=dt;iyi=slow<.018?iyi+dt:0;const r=ren.getPixelRatio(),en=Math.min(devicePixelRatio,q.px);
  if(eski&&bekle<=0){if(slow<=eski*.93)eski=0;else if(adim<2&&r>.6){adim=2;bekle=2.5;ren.setPixelRatio(Math.max(.6,r*.85))}else{ren.setPixelRatio(ilk);bekle=180;eski=0}}
  else if(!eski&&bekle<=0&&slow>.027&&frame>240&&r>.6){eski=slow;ilk=r;adim=1;bekle=2.5;ren.setPixelRatio(Math.max(.6,r*.85))}
  else if(iyi>20&&r<en*.99&&cik<3){cik++;iyi=0;ren.setPixelRatio(Math.min(en,r/.85))}
  if(!window.HOLD)step(dt)}
canvas.addEventListener('webglcontextlost',()=>{if(state==='play')pause()});canvas.addEventListener('webglcontextrestored',()=>setTimeout(()=>gfx?.updateEnv(sky,scene,true),0));
try{initGL();hud=g.hud=new Hud();document.fonts?.ready.then(()=>hud.drawFace());setup(20261,60800,1400,null);menu();if(davet())cok();requestAnimationFrame(n=>{last=n;loop(n);$('fade').style.opacity=0;yukle(false)})}catch(e){console.error(e);$('yuk').hidden=true;$('fade').textContent='Oyun açılamadı. Tarayıcında 3B grafik (WebGL) kapalı olabilir.'}
