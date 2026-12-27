import {T,U,V,mat,crumple} from './geo.js';
import {volConeGeo,volBeamMat} from './fx.js';
import {KINDS,EMERGENCY,FAM,ROOF_COLS,TR_COLS,vehicle,trailer,wheelGeo,wheelFar,roofAccGeo,fine} from './models.js';
import {Plates} from './plate.js';
import {LOT,W,groundY} from './road.js';
import {clamp,lerp,damp,smooth,rng,wrapPi} from './util.js';
import {World,wallAt} from './world.js';
import {hit,resolve} from './car.js';
import {board,liven,warm} from './riders.js';
export const DENSITY={az:9,orta:17,yogun:26,cok:38}; // km başına araç (iki yön toplam)
const total=KINDS.reduce((s,k)=>s+k[2],0),q0=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ'),m0=new T.Matrix4(),m1=new T.Matrix4(),bc=new T.Color(),rc=new T.Color(),X=V(1,0,0);
const k0=v=>v.k==='moto';
const isHeavyKind=kind=>!!kind[1]||/^(tractor|bus|midibus|truck|flatbed|dump|mixer|semi|rv|boxvan|plow)$/.test(kind[0]);
const isBusKind=k=>/^(dolmus|minibus|midibus|bus)$/.test(k);
const glowMat=()=>new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,
  uniforms:{uFog:U.uFog,uSnow:U.uSnow,uRain:U.uRain,uNight:U.uNight},
  vertexShader:`attribute vec3 color;uniform float uFog,uSnow,uRain;varying vec3 vC;varying float vD,vH;
  void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);float d=max(-mv.z,.5);vD=d;
    float haze=clamp(uFog*1.1+uSnow*.55+uRain*.35,0.,1.5);vH=haze;
    // uzak ışıklar pusla yumuşakça genişleyip dağılır, yakında mercek detayını ezmez
    float sz=mix(1.15,2.25,smoothstep(18.,140.,d))*(1.+haze*.42);
    gl_PointSize=clamp(sz*360./d,2.5,58.);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uFog,uSnow,uRain,uNight;varying vec3 vC;varying float vD,vH;
  void main(){vec2 p=gl_PointCoord-.5;float r2=dot(p,p);if(r2>.25)discard;
    float core=exp(-r2*mix(34.,18.,clamp(vH,0.,1.)));
    float halo=exp(-r2*mix(9.5,5.5,clamp(vH,0.,1.)))*(.28+.32*clamp(vH,0.,1.));
    float nearF=smoothstep(6.,22.,vD); // yakında 3B far merceği net görünsün
    float farF=exp(-vD*(.0018+uFog*.011+uSnow*.0028+uRain*.0012));
    float a=(core*.65+halo)*nearF*farF;if(a<.004)discard;
    gl_FragColor=vec4(vC*a,a);}`
});
export class Traffic{
  constructor(scene,road,world,q){warm();Object.assign(this,{scene,road,world});this.v=[];this.pool={};this.r=rng((Math.random()*1e9)|0);this.t=0;this.density=12;this.id=0;this.jam=null;this.jamAt=4000;this.sound=()=>{};this.warnT=this.r.range(60,200);this.ansT=0;this.far=Math.min(1060,((q?.view||6)-.3)*200);this.lodSq=(q?.lite?54:q?.view>7?115:88)**2;this.rivT=this.r.range(25,45);this.emT=this.r.range(45,80);this.motT=this.r.range(15,30);this.plowT=this.r.range(35,70);
    this.wm=mat({});this.whs=[0,1,2,3,4,5].map(k=>{const m=new T.InstancedMesh(k===5?wheelFar():wheelGeo(k),this.wm,k===4?60:k===3?960:k?500:700);m.frustumCulled=false;m.castShadow=true;m.count=0;scene.add(m);return m});this.wheels=this.whs[0];this.pl=new Plates();scene.add(this.pl);
    this.racks=[0,1,2].map(k=>{const m=new T.InstancedMesh(roofAccGeo(k),this.wm,36);m.frustumCulled=false;m.castShadow=!q?.lite;m.count=0;scene.add(m);return m});
    this.beam=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),World.beam,74);this.beam.frustumCulled=false;this.beam.renderOrder=4;scene.add(this.beam);
    if(!q?.lite){this.volMat=volBeamMat('#ffefd0',.24,false);this.vol=new T.InstancedMesh(volConeGeo(),this.volMat,64);this.vol.frustumCulled=false;this.vol.renderOrder=5;this.vol.layers.set(1);this.vol.count=0;this.vol.visible=false;scene.add(this.vol)}
    this.ao=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),World.ao,90);this.ao.frustumCulled=false;this.ao.renderOrder=2;scene.add(this.ao);
    const g=new T.BufferGeometry();this.gp=new Float32Array(280*3);this.gc=new Float32Array(280*3);g.setAttribute('position',new T.BufferAttribute(this.gp,3));g.setAttribute('color',new T.BufferAttribute(this.gc,3));this.glow=new T.Points(g,glowMat());this.glow.frustumCulled=false;this.glow.renderOrder=6;scene.add(this.glow)}
  dispose(){for(const v of[...this.v])this.remove(v);for(const m of[...this.whs,...this.racks,this.pl,this.beam,this.glow,this.ao,this.vol].filter(Boolean)){this.scene.remove(m);const o=m.isObject3D?m:m.mesh;if(o!==this.vol)o?.geometry?.dispose();if(o?.isInstancedMesh)o.dispose()}this.volMat?.dispose()}
  remove(v){if(v.g0){v.mesh.geometry.dispose();v.mesh.geometry=v.g0;v.g0=null}else v.mesh.geometry=v.m.g;v.mesh.visible=false;if(v.tm){v.tm.geometry=v.tr.g;v.tm.visible=false}(this.pool[v.key]=this.pool[v.key]||[]).push([v.mesh,v.tm]);const i=this.v.indexOf(v);if(i>=0)this.v.splice(i,1)}
  make(kind,nearS=null){const[k,t]=kind,key=k+(t||''),old=this.pool[key]?.pop();let mesh,tm;const m=vehicle(k),tr=t?trailer(t):null;
    if(old){[mesh,tm]=old;mesh.visible=true;mesh.geometry=m.g;if(tm){tm.visible=true;tm.geometry=tr.g}}
    else{const mt=mat({lamp:true,snow:.78});mesh=new T.Mesh(m.g,mt);mesh.castShadow=true;this.scene.add(mesh);
      if(tr){const mt2=mat({lamp:true,snow:.85});tm=new T.Mesh(tr.g,mt2);tm.castShadow=true;this.scene.add(tm)}}
    const r=this.r;let c=r.pick(kind[4]);
    // yakındaki araçla aynı renge düşmemeye çalış
    if(nearS!==null&&kind[4].length>2)for(let i=0;i<4;i++){const h=bc.set(c).getHex();if(!this.v.some(o=>Math.abs(o.s-nearS)<110&&o.mesh.material.userData.uPaint.value.getHex()===h))break;c=r.pick(kind[4])}
    const u=mesh.material.userData;u.uPaint.value.set(c);
    const heavy=m.mass>=6500||!!tr||k==='tractor'||k==='plow',keepRight=heavy||k==='rv'||k==='boxvan';
    // araçtan araca değişen kar/kir/tohum ve kontrast tavan rengi
    u.uWear.value.set(r.range(.38,1.35),heavy?r.range(.45,1.0):r.range(.12,.76),r(),m.H||1.5);
    if(!/police|taxi|ambulance|fire|oyuncu|plow/.test(k)&&r.chance(k==='mini'?.5:.22)){rc.set(r.pick(ROOF_COLS));u.uRoof.value.set(rc.r,rc.g,rc.b,1)}else u.uRoof.value.set(0,0,0,0);
    if(tm){const tu=tm.material.userData;tu.uPaint.value.set(t==='caravan'?c:r.pick(TR_COLS));tu.uRoof.value.set(0,0,0,0);tu.uWear.value.set(r.range(.55,1.4),r.range(.52,1.0),r(),3.8)}
    // araçtan araca değişen jant ve portbagaj/tavan çubuğu
    const rim=heavy||/van|dolmus|minibus|rv|boxvan|bus|midibus|truck|flatbed|dump|mixer|semi|fire|ambulance|plow/.test(k)?null:r.pick([0,1,2,0,4]);
    const rackK=m.canRack&&r.chance(.22)?r.int(0,2):-1;
    const v={id:this.id++,kind,key,k,m,tr,mesh,tm,L:m.L+(tr?tr.back+.4:0),front:m.L/2,W:m.W,H:m.H,mass:m.mass+(tr?t==='caravan'||t==='hay'?900:16000:0),hitch:k==='semi'?1.4:m.L/2,fast:kind[5]==='fast',heavy,keepRight,mult:kind[3],sp:0,rim,rackK,leftT:0};board(v,r);return v}
  board(v,r){board(v,r)}
  // sürücü karakteri (sakin, normal, aceleci, dalgın, acemi) mevcut ag/reck üstüne kur() içinde kurulur
  kur(v,s,dir,lane){const r=this.r;let tip='normal',ag=r.range(.34,.64),reck=false;
    if(v.k==='plow'){tip='sakin';ag=.18}
    else if(v.fast){tip=r.chance(.72)?'aceleci':'normal';ag=tip==='aceleci'?r.range(.76,1):r.range(.62,.75);reck=tip==='aceleci'?r.chance(.58):r.chance(.15)}
    else if(v.keepRight){const u=r();tip=u<.35?'sakin':u<.85?'normal':u<.94?'dalgin':'acemi';ag=tip==='sakin'?r.range(.08,.28):tip==='acemi'?r.range(.1,.3):r.range(.34,.62)}
    else{const u=r();if(u<.22){tip='sakin';ag=r.range(.06,.28)}else if(u<.58){tip='normal';ag=r.range(.34,.64)}else if(u<.78){tip='aceleci';ag=r.range(.74,.98);reck=r.chance(.52)}else if(u<.90){tip='dalgin';ag=r.range(.24,.56);reck=r.chance(.08)}else{tip='acemi';ag=r.range(.08,.32)}}
    const spdMul=v.k==='plow'||v.k==='tractor'?1:v.fast?r.range(.98,1.08):tip==='sakin'?r.range(.85,.93):tip==='aceleci'?r.range(1.08,1.16)*(reck?1.04:1):tip==='acemi'?r.range(.83,.92):tip==='dalgin'?r.range(.90,1.04):r.range(.96,1.05);
    const bias=tip==='aceleci'?-dir*.14:tip==='acemi'?dir*.18:tip==='dalgin'?(r()-.5)*.28:(r()-.5)*.10;
    const wobA=tip==='dalgin'?.27:tip==='acemi'?.21:tip==='sakin'?.05:.10;
    const wobF=tip==='dalgin'?.32:tip==='acemi'?.52:tip==='aceleci'?.55:.40;
    const react=tip==='dalgin'?.42:tip==='acemi'?.28:tip==='aceleci'?.08:.16;
    return Object.assign(v,{s,dir,lane,d:dir*(lane+.5)*W,v:0,vd:0,wob:r()*9,age:0,tip,ag,reck,spdMul,bias,wobA,wobF,react,sig:0,sigT:0,brake:0,flash:0,fq:[],fcd:0,yld:0,opp:0,tail:0,ot:null,by:null,think:r(),hon:0,free:null,wait:0,a:0,hz:0,uz:null,oy:null,leftT:0,stPlan:null,bs:null,doorOpen:0,pyT:0,pyCd:r.range(12,24)})}
  // karaktere göre sinyal: dalgın bazen unutur ya da açık bırakır; zorunlu manevrada (must) mutlaka verilir
  sig(v,side,dur,must=false){if(!must){if(v.tip==='dalgin'&&this.r.chance(.42))return;if(v.tip==='aceleci'&&v.reck&&this.r.chance(.28))return}
    v.sig=side;const k=v.tip==='sakin'||v.tip==='acemi'?1.35:v.tip==='aceleci'?.68:1;
    v.sigT=Math.max(v.sigT,!must&&v.tip==='dalgin'&&this.r.chance(.38)?this.r.range(7,14):dur*k)}
  spawn(s,dir,pick,force){if(this.bos&&dir>0)return null;if(this.oda&&!this.oda.dogabilir(s))return null;
    const r=this.r,road=this.road;if(s<60||s>road.home-700)return null;const p=road.at(s,{}),n=dir>0?p.R:p.L;if(n<.9)return null;let kind=pick;
    if(!kind)for(let q=0;q<8;q++){let u=r()*total;for(const k of KINDS){if(k[2]<=0)continue;if((u-=k[2])<=0){kind=k;break}}
      const fam=FAM[kind[0]],sameK=this.v.some(o=>o.k===kind[0]&&Math.abs(o.s-s)<260);
      const sameTr=kind[1]&&this.v.some(o=>o.kind[1]===kind[1]&&Math.abs(o.s-s)<260);
      const sameFam=q<5&&kind[0]!=='moto'&&this.v.some(o=>FAM[o.k]===fam&&Math.abs(o.s-s)<95);
      if(!(kind[0]==='tractor'&&(p.farm<.5||dir>0&&n<1.6))&&(kind[0]==='moto'||(!sameK&&!sameTr&&!sameFam)))break} // yakında aynı model/dorse/siluet ailesi varsa başka araç çekilir
    if(kind[0]==='tractor'&&(p.tun||!pick&&dir>0&&n<1.6))return null;
    const f=road.at(Math.max(0,s+dir*110),{}),n1=dir>0?f.R:f.L,maxL=Math.max(0,Math.min(Math.floor(n+.01),Math.floor(n1+.01))-1);
    const hv=isHeavyKind(kind),lane=n<1.6?0:hv?maxL:kind[5]?0:r.int(0,maxL),lim=road.limitAt(s)/3.6;
    for(const o of this.v)if(o.dir===dir&&o.lane===lane&&Math.abs(o.s-s)<(force?9:24)+o.L+(force?0:Math.abs(lim-o.v)*2.5))return null;
    for(const e of road.events)if(s>e.s0-90&&s<e.s1+90)return null;
    const v=this.make(kind,s);this.kur(v,s,dir,lane);if(k0(v)){v.reck=true;v.tip='aceleci'}v.mult*=v.spdMul;v.v=lim*v.mult*.85;this.v.push(v);return v}
  target(road,s){return clamp((road.home-500-s)/3000,.1)*this.density*lerp(1.65,1.56,road.at(s,{}).urban)}
  fill(car){if(this.oda?.dolu())return;for(let i=0,k=0;i<400&&k<this.target(this.road,car.s);i++){const o=this.r.range(-160,1000);if(Math.abs(o)<55)continue;if(this.spawn(car.s+o,this.r.chance(.5)?1:-1))k++}}
  // Selektörün tek kaynağı. Yalnız oyuncuya yakılır; neden: arka | karsi | gece | uyari. fq: [bekle,yak,ara,yak...] saniye; uzunluk tekken far yanar
  blink(v,n,why,cd,wait=.02){if(v.fq.length||v.fcd>0)return false;const r=this.r;v.why=why;v.fq=[wait];for(let i=0;i<n;i++){if(i)v.fq.push(r.range(.12,.16));v.fq.push(r.range(.16,.22))}v.fcd=cd;return true}
  dark(v){v.fq.length=0;v.flash=0}
  // karşıdan gelen, geldiği yönde 300-900 m ötedeki tehlikeyi arada bir haber verir
  warn(v,car){const x=s=>v.dir*(car.s-s),e=this.road.events.find(e=>!e.cleared&&(e.type==='animal'||e.dir!==v.dir)&&x(v.dir>0?e.s1:e.s0)>300&&x(v.dir>0?e.s1:e.s0)<900)||this.v.find(o=>o.wreck&&o.v<1&&x(o.s)>300&&x(o.s)<900);
    if(e&&e!==this.warned&&this.blink(v,2,'uyari',9)){this.warned=e;this.warnT=this.r.range(200,420)}}
  // d çizgisinde önümdeki ilk engel; yan yana kalan iki araçtan yalnız gerideki bekler
  ahead(v,d,car,opp=true){let gap=1e9,vel=0,who=null;const chk=(s,od,w,fr,bk,vv,o)=>{const x=v.dir*(s-v.s);if(x<=-1||x>260)return;if(x<=0&&o.dir===v.dir&&!o.free&&(x<0||v.id<o.id))return;if(Math.abs(od-d)>(w+v.W)/2+.22)return;const g=x-v.front-(vv<0||o.dir===-v.dir?fr:bk);if(g<gap){gap=g;vel=vv;who=o}};
    for(const o of this.v){if(o===v)continue;if(o.dir!==v.dir&&!opp&&!o.free)continue;{if(o.free){const a=Math.abs(Math.sin(o.free.h-this.road.at(o.s,this._q||(this._q={})).h)),b=Math.sqrt(1-a*a),l=(o.m.L*b+o.W*a)/2;chk(o.s,o.d,o.m.L*a+o.W*b,l,o.tr?o.L-o.front+1:l,0,o)}else chk(o.s,o.d,o.W,o.front,o.L-o.front,v.dir*o.dir*o.v,o)}}
    chk(car.s,car.d,car.W,2.2,2.2,v.dir*car.fwdRoad,car);return{gap,vel,who}}
  clearLane(v,d,car,back=16,fr=10){const f=(s,od,w,L,vv)=>{if(Math.abs(od-d)>(w+v.W)/2+.1)return true;const x=v.dir*(s-v.s);return x>0?x>v.front+L+fr+Math.max(0,v.v-vv)*1.5:-x>v.L+back+Math.max(0,vv-v.v)*2.2};
    for(const o of this.v)if(o!==v&&!f(o.s,o.d,o.W,o.dir===v.dir?o.L-o.front:o.front,o.free?0:v.dir*o.dir*o.v))return false;return f(car.s,car.d,car.W,2.2,v.dir*car.fwdRoad)}
  oppFree(v,car,T,min=90){for(const o of this.v)if(o.dir!==v.dir&&!o.free){const x=v.dir*(o.s-v.s);if(x>-10&&x<Math.max(o.em?330:0,min+(v.v+o.v)*T))return false}if((car.fwdRoad*v.dir<2||car.d*v.dir<-.5)&&!(car.v<.6&&car.d*v.dir>.5)){const x=v.dir*(car.s-v.s),wrongWay=car.fwdRoad*v.dir<-2&&car.d*v.dir>.5;if(x>0&&x<Math.max(wrongWay?380:0,min+(v.v+Math.abs(car.fwdRoad))*(v.em?Math.max(T,5):T)))return false}return true}
  // göbekte şeritler dışa kayar (road.shift); trafik mantığı kaymasız d ile çalışır, oyuncu da öyle görülür
  flat(s,d){return d-(d<0?-1:1)*(this.road.shift?.(s)||0)}
  // tek şerit daralmada insan gibi sıra yönetimi: bir yönden 3-5 araç geçer, bölge boşalınca karşıya yol verilir
  narrowQ(dt,car){if(!this.world?.live)return;
    for(const l of this.world.live.values()){const e=l.e;if(e.cleared||e.n!==1||e.type==='animal'||e.type==='police')continue;
      const q=l.q||(l.q={dir:e.dir,phase:'go',t:0,passed:0,cap:3+(e.id%(e.s1-e.s0>45?2:3)),turn:0,seen:new Set(),waitOpp:0,clearT:0,inP:0,inM:0,waitP:0,waitM:0});
      let inP=0,inM=0,waitP=0,waitM=0,movIn=false;
      const z0=e.s0-30,z1=e.s1+30;
      for(const o of this.v){if(o.free||o.park)continue;
        // 2+1 yolda ışıksız daralmada dış karşı şeritteki (|d|>=3.4) araç çakışma şeridine girmez
        if(!e.light&&o.dir!==e.dir&&Math.abs(o.d)>=3.4)continue;
        if(o.dir>0){const fr=o.s+o.front,bk=o.s-(o.L-o.front);if(fr>z0&&bk<e.s1+14){inP++;if(o.v>1)movIn=true;if(q.phase==='go'&&q.dir>0&&!q.seen.has(o.id)){q.seen.add(o.id);q.passed++}}else if(fr<=z0&&o.s>e.s0-175)waitP++}
        else{const fr=o.s-o.front,bk=o.s+(o.L-o.front);if(fr<z1&&bk>e.s0-14){inM++;if(o.v>1)movIn=true;if(q.phase==='go'&&q.dir<0&&!q.seen.has(o.id)){q.seen.add(o.id);q.passed++}}else if(fr>=z1&&o.s<e.s1+175)waitM++}}
      // oyuncu yoldaysa daralma kuyruğuna katılır
      if(Math.abs(car.d)<4.5){
        const cFr=car.s+2.2,cBk=car.s-2.2;
        if(cFr>z0&&cBk<e.s1+14&&(car.v>1||car.d*e.dir<1)){if(car.v>1)movIn=true;if(car.fwdRoad<-.5){inM++;if(q.phase==='go'&&q.dir<0&&!q.seen.has('car')){q.seen.add('car');q.passed++}}else{inP++;if(q.phase==='go'&&q.dir>0&&!q.seen.has('car')){q.seen.add('car');q.passed++}}}
        else if(cFr<=z0&&car.s>e.s0-125&&car.fwdRoad>=-.5)waitP++;
        else if(cBk>=z1&&car.s<e.s1+125&&car.fwdRoad<=.5)waitM++;
      }
      q.inP=inP;q.inM=inM;q.waitP=waitP;q.waitM=waitM;
      if(q.phase==='go'){
        const curW=q.dir>0?waitP:waitM,oppW=q.dir>0?waitM:waitP,curIn=q.dir>0?inP:inM,oppIn=q.dir>0?inM:inP,longZ=e.s1-e.s0>45;
        if(oppIn===0)q.t+=dt;
        q.waitOpp=oppW>0?q.waitOpp+dt:0;
        if(oppW>0&&(q.passed>=q.cap||(!curW&&oppIn===0&&q.t>2.0)||(curIn===0&&q.passed===0&&oppIn===0&&q.t>4.8)||q.t>=(longZ?7:12.0)||q.waitOpp>=(longZ?8:13.5))){q.phase='clear';q.next=-q.dir;q.clearT=0}
        else if(!oppW){q.passed=0;q.t=Math.min(q.t,3)}
      }else{
        q.clearT+=dt;
        if((inP===0&&inM===0&&q.clearT>=.35)||q.clearT>(movIn?22:12)){q.dir=q.next;q.phase='go';q.t=0;q.passed=0;q.waitOpp=0;q.turn++;q.cap=3+((e.id+q.turn)%(e.s1-e.s0>45?2:3));q.seen.clear()}
      }
    }
  }
  // köy ve şehirde dolmuş/otobüs durağı güvenliği: viraj, kavşak, tünel, köprü, dar yol ve olay yakınında durulmaz
  busStopSafe(s,dir){const R=this.road,i=Math.round(s/4),p=R.pts[i];if(!p||p.urban<.35||p.tun||p.bd||p.j)return false;
    const n0=dir>0?p.R:p.L;if(n0<.95)return false;
    if(dir>0&&(p.pad>.1||(R.homePad&&Math.abs(s-R.home)<70)))return false;
    if(Math.abs(s-LOT)<90)return false;
    if(R.juncs?.some(j=>Math.abs(s-j.s)<(j.ring?65:48)))return false;
    if(R.events?.some(e=>!e.cleared&&s>e.s0-90&&s<e.s1+90))return false;
    for(let q=-9;q<=9;q++){const t=R.pts[i+q];if(!t||t.tun||t.bd||Math.abs(t.k)>1/260)return false}
    return true}
  // benzinlik pompa yuvaları ve yol üstü durak cepleri (totem, pompa ve çitlerden uzak)
  stopSlots(st,isSt,hr){if(isSt){const sc=st.s0+64,out=[];for(const d of[hr+7.75,hr+13.25])for(const ds of[-8,0,8])out.push({s:sc+ds,d});return{slots:out,enterS:st.s0-18,exitS:sc+26,padEnd:st.s1+10,sc}}
    const sc=st.s0+28;return{slots:[{s:sc-9,d:hr+4},{s:sc+7,d:hr+4}],enterS:st.s0-18,exitS:sc+16,padEnd:st.s1+8,sc}}
  slotFree(st,slot,v,car,isSt){
    if(Math.abs(car.s-slot.s)<14&&Math.abs(car.d-slot.d)<3.6)return false;
    if(isSt&&car.s>st.s0-12&&car.s<st.s1+12&&Math.abs(car.d-slot.d)<3.2)return false; // oyuncunun pompa şeridini kapatma
    if(car.v<1&&car.s>slot.s&&car.s<st.s1+18&&Math.abs(car.d-slot.d)<3.2)return false; // oyuncunun çıkışını kapatma
    for(const o of this.v)if(o!==v){if(o.stPlan?.st===st&&Math.abs(o.stPlan.slot.s-slot.s)<11&&Math.abs(o.stPlan.slot.d-slot.d)<2.6)return false;
      if(Math.abs(o.s-slot.s)<10&&Math.abs(o.d-slot.d)<2.6)return false}
    return true}
  planStop(v,car){if((v.age||0)<3.5||v.tail>0||v.dir<0||v.stPlan||v.bs||v.free||v.em||v.tr||v.rival>0||v.ot||v.by!==null||/tractor|plow|semi|bus|midibus|moto/.test(v.k))return;
    const road=this.road,list=[...(road.stations||[]).map(st=>[st,true]),...(road.stops||[]).filter(s=>s.type!=='parking').map(st=>[st,false])];
    for(const[st,isSt]of list){const dist=st.s0-v.s;if(dist<52||dist>145)continue;if(v.seenSt===st)continue;v.seenSt=st;
      if(!isSt&&v.heavy)continue;
      const active=this.v.filter(o=>o.stPlan?.st===st).length;if(active>=(isSt?2:1))continue;
      if(!this.r.chance(isSt?.26:.18))continue;
      const p=road.at(isSt?st.s0+64:st.s0+28,{}),info=this.stopSlots(st,isSt,p.hr);
      const free=info.slots.filter(sl=>this.slotFree(st,sl,v,car,isSt));if(!free.length)continue;
      // oyuncu istasyondaysa karşı pompa şeridini yeğle
      free.sort((a,b)=>Math.abs(b.d-car.d)-Math.abs(a.d-car.d));
      const slot=Math.abs(car.s-info.sc)<70?free[0]:this.r.pick(free);
      v.stPlan={st,isSt,slot,enterS:info.enterS,exitS:info.exitS,padEnd:info.padEnd,sc:info.sc,phase:'in',wait:0,outT:0,inT:0};return}}
  planBus(v){if(!isBusKind(v.k)||v.bs||v.stPlan||v.ot||v.by!==null||v.free||v.em)return;
    const i0=Math.round(v.s/4),step=v.dir;
    for(let k=11;k<=24;k++){const i=i0+step*k;if(((i+(step>0?0:23))%50+50)%50!==4)continue;
      const bsS=i*4;if(v.seenBs===bsS||v.lastBs===bsS)return;v.seenBs=bsS;
      if(!this.busStopSafe(bsS,v.dir))return;
      if(this.v.some(o=>o!==v&&o.bs&&Math.abs(o.bs.s-bsS)<20&&o.dir===v.dir))return;
      if(this.r.chance(v.k==='dolmus'||v.k==='minibus'?.68:.52))v.bs={s:bsS,phase:'in',wait:this.r.range(4.8,8.2),outT:0,inT:0};
      return}}
  // kar küreme aracının geçtiği şeridi world.plows ve gölgelendirici üniformlarına aktarır
  updatePlows(car){const plows=this.world?.plows;if(!plows)return;
    for(const v of this.v)if(v.k==='plow'&&!v.free&&(this.world.cover||0)>.05){
      let rec=plows.find(q=>q.id===v.id);
      if(!rec){rec={id:v.id,dir:v.dir,s0:v.s,s1:v.s,d:v.d,hw:1.85,t:this.t};plows.push(rec)}
      else{rec.s0=Math.min(rec.s0,v.s);rec.s1=Math.max(rec.s1,v.s);rec.d=lerp(rec.d,v.d,.15);rec.t=this.t;
        if(rec.s1-rec.s0>460){if(v.dir>0)rec.s0=rec.s1-460;else rec.s1=rec.s0+460}}}
    for(let i=plows.length-1;i>=0;i--)if(this.t-plows[i].t>55||Math.abs((plows[i].s0+plows[i].s1)/2-car.s)>1400)plows.splice(i,1);
    const near=plows.slice().sort((a,b)=>Math.abs((a.s0+a.s1)/2-car.s)-Math.abs((b.s0+b.s1)/2-car.s));
    for(let i=0;i<2;i++){const q=near[i],u=i?U.uPlow1?.value:U.uPlow0?.value;if(!u)continue;if(q)u.set(q.s0,q.s1,q.d,q.hw);else u.set(0,0,0,0)}}
  update(dt,car0,inp){if(dt<=0)return;let car=this.me;if(!car||Object.getPrototypeOf(car)!==car0)car=this.me=Object.create(car0);car.d=this.flat(car0.s,car0.d);
    this.carT=car.v<.6?(this.carT||0)+dt:0;this.queue=car.v<.6&&(this.v.some(o=>!o.free&&!o.park&&o.dir>0&&o.v<3&&o.s>car.s&&o.s-car.s<24+o.L&&Math.abs(o.d-car.d)<2.4)||this.road.lights?.some(l=>l.s>car.s&&l.s-car.s<45)||[...(this.world?.live?.values?.()||[])].some(l=>!l.e.cleared&&l.e.n===1&&car.s>l.e.s0-105&&car.s<l.e.s0-28)); // oyuncu kuyrukta bekliyor, engel değil
    this.t+=dt;this.warnT-=dt;this.ansT-=dt;const road=this.road,r=this.r,lo=car.s-330,hi=car.s+this.far+20;
    for(const v of[...this.v])if(!v.oy&&(v.s<lo||v.s>hi||v.park&&!v.stPlan&&!v.bs&&v.s-car.s>300||v.s<40||v.gone||(v.free&&v.free.t>40&&Math.abs(v.s-car.s)>90))){if(!v.uz)this.oda?.devret(v);this.remove(v)}
    // bos: ana menüde arkada giden arabanın yönü boş kalır, karşıdan gelen de sollayıp şeridimize girmez
    if(this.bos){this.next=9;for(const v of[...this.v])if(v.dir>0||v.free)this.remove(v);else{v.think=1;v.ot=null;v.drift=0}}
    // duran kuyruk araç sınırını doldurmaz: karşı yön akmaya devam eder; uzun kuyruğun görünmeyen ucu silinir
    let mv=0,tail=false;const T=this.target(road,car.s),n=[T*.47,T*.2,T*.33];for(const v of[...this.v]){if(v.oy)continue;const x=v.s-car.s;if((v.still||0)<4&&!v.free){mv++;n[v.dir<0?2:x>0?0:1]--}else if(x<-25)tail=true;if(v.stuck>20&&!v.uz&&!v.free&&!v.park&&!v.stPlan&&!v.bs&&(x<-90||x>260||this.unseen(v)))this.remove(v)}
    // hangi kol eksikse o doldurulur: önümüz, arkamız, karşı yön
    if((this.bos?n[2]>0:mv<T)&&this.v.length<T+16){const F=this.far;if(this.bos)n[0]=n[1]=-9;if(tail)n[1]=-9;const k=n.indexOf(Math.max(...n));if(k===1){const v=this.spawn(car.s-r.range(190,300),1,r.chance(.35)?KINDS.at(r.chance(.5)?-1:-2):null);if(v)v.v=Math.max(v.v,Math.min(v.v*1.2,car.v))}else this.spawn(car.s+r.range(F*(k?.66:.5),F),k?-1:1)}
    this.guests(dt,car);
    this.narrowQ(dt,car);
    if(!this.jam&&car.s>this.jamAt&&this.density>8){const a=car.s+650;this.jamAt=car.s+r.range(3500,6500);if(a<road.home-1500&&!road.laneBusy(a,300)&&!road.near(road.stations,a,300,150))this.jam={s0:a,s1:a+330,t:0,len:r.range(28,50)}}
    if(this.jam){const j=this.jam;if(car.s>j.s0-250)j.t+=dt;if(j.t>j.len||car.s>j.s1+200||car.s<j.s0-900)this.jam=null}
    for(const v of this.v)v.oy?0:v.uz?this.oda.uzak(v,dt):v.free?this.slide(v,dt):this.drive(v,dt,car,inp);
    this.updatePlows(car);
    this.incident(dt,car);this.clash();
  }
  // ara sıra gelenler: yarışçı, motor, acil araç ve yoğun karda kar küreme kamyonu
  guests(dt,car){const r=this.r,road=this.road,p=road.at(car.s,{}),near=road.near(road.stations,car.s,60,120)||road.lights?.some(l=>l.s-car.s>-60&&l.s-car.s<170);this.rivT-=dt;this.emT-=dt;this.motT-=dt;this.plowT-=dt;
    if(car.fwdRoad>7&&p.R>.9&&car.s>1300&&car.s<road.home-3000&&!near){
      if(this.rivT<0){const a=!this.v.some(o=>o.dir>0&&Math.abs(car.s-60-o.s)<35)&&this.spawn(car.s-r.range(60,90),1,KINDS.at(r.chance(.5)?-1:-2),true),v=a||this.v.filter(o=>o.dir>0&&!o.free&&!o.uz&&!o.oy&&!o.heavy&&!k0(o)&&!o.em&&!o.stPlan&&!o.bs&&o.s<car.s-8&&o.s>car.s-150).sort((x,y)=>y.s-x.s)[0]; // arkada yer yoksa zaten gelen araç sabırsızlanır
        this.rivT=v?r.range(60,120):3;if(v){v.rival=r.range(45,80);v.reck=true;v.ag=Math.max(v.ag,.9);v.v=Math.max(v.v,car.fwdRoad+(a?7:2))}}
      if(this.motT<0){const v=this.spawn(car.s-r.range(70,130),1,KINDS.find(k=>k[0]==='moto'),true);this.motT=v?r.range(30,75):2;if(v)v.v=car.fwdRoad+9}
      if(this.emT<0){const k=r.pick(EMERGENCY),on=r.chance(.35),v=this.spawn(on?car.s+r.range(550,750):car.s-r.range(150,240),on?-1:1,k,true);this.emT=v?r.range(75,150):2;if(v){v.em={ambulance:'amb',fire:'fire'}[v.k]||'pol';v.ag=1;v.heavy=false;v.keepRight=false;v.reck=true;if(!on)v.v=car.fwdRoad+6}}}
    // kar küreme aracı yalnızca yoğun karda seyrek çıkar
    const heavySnow=(this.world?.cover||0)>.45&&(this.world?.w?.snow||0)>.35;
    if(heavySnow&&this.plowT<0&&car.s>900&&car.s<road.home-1200&&!this.v.some(o=>o.k==='plow')){
      const kd=KINDS.find(k=>k[0]==='plow'),dir=r.chance(.75)?1:-1;
      const v=kd&&this.spawn(car.s+r.range(180,320),dir,kd,true);
      this.plowT=v?r.range(160,280):8;
    }
  }
  // sirenli araca yol ver: sağa yanaş ve yavaşla
  siren(v){return this.v.some(o=>{const x=o.dir*(v.s-o.s);return o.em&&o!==v&&!o.free&&x>-2&&x<130})}
  drive(v,dt,car,inp){
    v.age=(v.age||0)+dt;
    const r=this.r,road=this.road,p=road.at(v.s,v.p||(v.p={})),n0=v.dir>0?p.R:p.L,f=road.at(Math.max(0,v.s+v.dir*Math.max(v.keepRight?115:90,v.v*(v.keepRight?5.2:4.5))),v.f||(v.f={})),n1=v.dir>0?f.R:f.L,n=Math.max(1,Math.floor(n0+.04)),nx=Math.max(1,Math.floor(n1+.04)),shared=n0<.93||n1<.93&&false;
    let want=road.limitAt(v.s)/3.6*v.mult,stop=1e9,dT;{const h=road.rough?.(Math.floor((v.s+v.dir*20)/200)).hump,x=h?v.dir*(h-v.s):-9;if(x>-3&&x<32)want=Math.min(want,6+Math.max(0,x)*.3)} // tümsekte yavaşlar
    if(v.tip==='dalgin'&&!v.stPlan&&!v.bs)want*=1+Math.sin(v.wob*.22)*.06; // dalgın sürücünün hızı hafif dalgalanır
    if(v.k==='plow')want=Math.min(want,11.2); // kar küreme kamyonu ağır ve sabit gider
    const X=v.dir*(car.s-v.s);
    if(v.rival>0){v.rival-=dt;if(car.fwdRoad>6)want=Math.max(want,Math.min(55,car.fwdRoad+(X>0?7:X<-70?-3:2.5)))} // geçer, biraz açılır, yetişilsin diye bekler
    if(v.em&&X>0&&X<140&&(v.emB=(v.emB||0)+dt)>30)v.em=0; // yol bulamadı: sirenini kapatıp trafikle gider, dakikalarca arkada çalmaz
    if(v.em)want=Math.max(want*1.35,X>-160&&X<400&&car.fwdRoad>5?Math.min(48,car.fwdRoad+(X<0?15:11)):0);
    if(v.heavy)want*=1-clamp(p.g*v.dir*4.5,0,.55); // yüklü araç rampada ağırlaşır
    if(p.dirt>.3||p.cob>.3)want*=.72;
    const sh=road.shift?.(v.s+v.dir*Math.min(45,v.v*2.6))||road.shift?.(v.s)||0;if(sh>.3)want=Math.min(want,8.5);
    if(road.lights)for(const l of road.lights){if(v.em&&!l.ray)continue;const x=v.dir*(l.s-v.s)-l.hw-v.front-1.2;if(x<-1||x>150)continue;const c=road.light(l,this.t);if(c==='r'||c==='y'&&x>v.v*v.v/7)stop=Math.min(stop,Math.max(.1,x));break}
    const al=(v.heavy?2.1:v.rival>0||v.em?6:v.fast?5:v.reck?4.4:v.tip==='aceleci'?4.1:3.3)*(v.tip==='acemi'?.78:v.tip==='sakin'?.88:1),look=Math.max(30,v.v*4.5);
    for(let x=0;x<=look;x+=8){const i=Math.round((v.s+v.dir*x)/4),k=Math.abs(road.pts[i]?.k||0);if(k>.002){const vk=Math.sqrt(al/k);want=Math.min(want,Math.sqrt(vk*vk+4*x))}}
    const W2=this.world.w||{};if(W2.fog>.4)want*=lerp(1,.62,W2.fog);if(this.world.cover>.3&&!this.world.plowed?.(v.s,v.d))want*=.92;else if(this.world.wet>.4)want*=.9;
    const xc=v.dir*(car.s-v.s),same=car.fwdRoad*v.dir>-1&&Math.abs(car.h*0)<1;
    if(this.jam&&v.dir>0&&v.s>this.jam.s0&&v.s<this.jam.s1)want=Math.min(want,2.5+((v.id*7)%5)*.5+Math.max(0,this.jam.t-this.jam.len*.6)*.3);
    // oyuncu yan yerden yola çıkıyorsa (yola açılı ve hareketli ya da yolun üstünde) iki yön de durup bekler
    if(Math.abs(v.s-LOT)<190&&Math.abs(car.s-LOT)<75&&road.stops[0]?.type==='parking')want=Math.min(want,10); // otopark önünde herkes yavaşlar
    if(xc>0&&xc<120&&car.road&&car.v<11&&Math.abs(Math.sin(car.h-car.road.h))>.25&&Math.abs(car.d)<car.road.hr+5&&(car.v>.4||Math.abs(car.s-LOT)<75&&Math.abs(car.d)<car.road.hr+1)){const x=xc-v.front-8;if(x>v.v*v.v/14)stop=Math.min(stop,Math.max(0,x))}
    v.think-=dt;v.sigT=Math.max(0,v.sigT-dt);if(v.sigT<=0&&!v.ot&&!v.by&&!v.stPlan&&!v.bs)v.sig=0;v.hon=Math.max(0,v.hon-dt);v.hz=Math.max(0,v.hz-dt);
    if(v.tip==='dalgin'&&!v.sig&&!v.stPlan&&!v.bs&&!v.ot&&v.by===null&&r.chance(dt*.016)){v.sig=r.chance(.5)?1:-1;v.sigT=r.range(5,11)} // dalgın sürücü bazen sinyalini açık unutur
    let ev=null;
    if(shared){dT=0;v.lane=0;v.ot=null;want=Math.min(want,11);let close=false;for(const o of this.v)if(o.dir!==v.dir){const x=v.dir*(o.s-v.s);if(x>-12&&x<75)close=true}if(xc>-6&&xc<75&&car.fwdRoad*v.dir<3)close=true;if(close){dT=v.dir*2.4;want=Math.min(want,4)}}
    else{
      const max=Math.min(n,nx)-1;if(v.lane>n-1)v.lane=n-1;
      if(n>1&&v.lane<max)v.leftT=(v.leftT||0)+dt;else v.leftT=0;
      if(v.lane>max&&v.think<0){v.think=.25;this.sig(v,1,1,true);if(this.clearLane(v,v.dir*(v.lane-.5)*W,car,v.keepRight?9:5,v.keepRight?6:3))v.lane--;else want*=.7}
      // kapalı şerit / olaylar
      const evBlock=ln=>{for(const l of this.world.live.values()){const e=l.e,a=v.dir>0?e.s0:e.s1,x=v.dir*(a-v.s),len=e.s1-e.s0;if(!e.cleared&&e.type!=='animal'&&e.type!=='police'&&e.dir===v.dir&&e.lane===ln&&x>-len-16&&x<220)return true}return false};
      for(const l of this.world.live.values()){const e=l.e,a=v.dir>0?e.s0:e.s1,x=v.dir*(a-v.s),len=e.s1-e.s0;if(e.cleared||x<-len-14||x>190)continue;ev=e;
        if(e.type==='animal'){if(l.busy&&x>-2)stop=Math.min(stop,x-v.front-5);continue}if(e.type==='police'){if(x<70)want=Math.min(want,e.dir===v.dir?10:14);ev=null;continue}
        const blocked=e.dir===v.dir&&e.lane===v.lane&&e.n===n;want=Math.min(want,Math.max(14.2,Math.sqrt(190+4*Math.max(0,x))));
        if(e.n>1){if(blocked&&x>-2){this.sig(v,v.lane>0?1:-1,.6,true);const t=v.lane>0?v.lane-1:v.lane+1;if(v.think<0){v.think=.2;if(this.clearLane(v,v.dir*(t+.5)*W,car,4,2))v.lane=t}if(v.lane===e.lane)stop=Math.min(stop,x-v.front-30)}}
        else{const line=x-32-v.front,mine=e.dir===v.dir,q=l.q;
          // 2+1 yolda ışıksız daralmada iki şeritli karşı yön dış şeride kayıp çakışma şeridini açar
          if(!mine&&n>1&&!e.light){if(v.lane<n-1&&x>-len&&x<150&&v.think<0){v.think=.2;if(this.clearLane(v,v.dir*(v.lane+1.5)*W,car,4,3)){v.lane++;this.sig(v,-1,.8,true)}}
            if(v.lane>0&&Math.abs(v.d)>=3.4)continue}
          const on=q?q.phase==='go'&&q.dir===v.dir:this.world.green(e,v.dir,this.t);
          const oppIn=q?(v.dir>0?q.inM:q.inP)>0:this.v.some(o=>!o.free&&!o.park&&o.dir!==v.dir&&o.s>e.s0-30&&o.s<e.s1+30);
          if(v.by===e.id||line<-2.5){if(mine&&v.by!==e.id&&x>0)v.by=e.id}
          else if(!on||oppIn){stop=Math.min(stop,Math.max(.1,line))}
          else if(line<6&&mine)v.by=e.id;
          if(!mine&&x<0&&x>-len-30)v.zone=this.t;
          if(mine&&v.by===e.id){v.sig=x>0?1:-1;v.sigT=.4}}}
      if(v.by!==null){const e=road.events[v.by],a=v.dir>0?e.s0:e.s1,x=v.dir*(a-v.s);if(e.cleared||x<-(e.s1-e.s0)-2){v.by=null;v.byRet=2.2}else{dT=-v.dir*W*.5;if(x>28)dT=v.dir*W*.5;v.ot=null}}
      // benzinlik/durak giriş-çıkışı ve köy-şehir dolmuş/otobüs durağı planlaması
      if(!ev&&!v.by){this.planStop(v,car);this.planBus(v)}
      // önündeki yavaşsa: şerit değiştir ya da solla. Ağır vasıta hep sağ şeritte kalır, yalnızca engel/çok yavaş araçta sola çıkar ve hemen sağa döner
      const own=v.dir*(v.lane+.5)*W,L=this.ahead(v,own,car,false),st=L.who&&(L.who.free||L.who.bs?.phase==='stop'||L.who===car&&car.v<.6&&(this.carT||0)>3&&!this.queue);
      if(v.keepRight&&!v.em&&n>1&&v.lane<max&&v.leftT>0)want*=v.leftT<14?1.06:.93; // ağır araç sollamasını çabuk bitirsin; uzadıysa gerileyip sağa sığsın
      if(v.think<0&&v.by===null&&!ev&&!v.stPlan&&!v.bs){
        v.think=v.keepRight&&v.lane<max?.22:v.tip==='aceleci'?r.range(.22,.38):v.tip==='sakin'?r.range(.55,.88):v.tip==='acemi'?r.range(.62,1.02):v.tip==='dalgin'?r.range(.68,1.18):r.range(.35,.72);
        const slowGap=v.tip==='aceleci'?24+v.v*1.9:v.tip==='sakin'||v.tip==='acemi'?14+v.v*1.3:18+v.v*1.6;
        const slowDv=v.keepRight?4.2:v.tip==='aceleci'?1.4:v.tip==='sakin'||v.tip==='acemi'?3.2:2.0;
        const slow=st||(L.gap<slowGap&&L.vel<want-slowDv);
        if(n>1&&max>0){
          if(v.keepRight&&!v.em){
            // ağır vasıta sağda boşluk bulur bulmaz sağ şeride döner (şerit artışı dahil)
            if(v.lane<max&&!evBlock(v.lane+1)){
              const rd=v.dir*(v.lane+1.5)*W,R=this.ahead(v,rd,car,false),longLeft=v.leftT>6.5;
              const openR=R.gap>Math.max(22,v.v*1.35)||R.vel>=want-2.5||(longLeft&&R.gap>Math.max(14,v.v*.85));
              if(openR&&this.clearLane(v,rd,car,6,5)){v.lane++;this.sig(v,-1,1.4,true);v.pre=0}
            }else if(slow&&v.lane>0&&(st||v.lane>max-1)){
              // yalnızca önünde duran ya da belirgin yavaş araç varsa bir şerit sola çık
              const ld=v.dir*(v.lane-.5)*W,Ll=this.ahead(v,ld,car,false);
              if((st||Ll.gap>Math.max(L.gap+24,36)||Ll.vel>L.vel+3.5)&&!evBlock(v.lane-1)){
                this.sig(v,1,1.4,true);
                if(v.pre===1&&this.clearLane(v,ld,car,14,9)){v.lane--;v.pre=0}else v.pre=1
              }
            }else v.pre=0;
          }else{
            const bkM=v.reck?4:v.tip==='aceleci'?6:v.tip==='sakin'||v.tip==='acemi'?14:9,frM=v.reck?2:v.tip==='aceleci'?4:v.tip==='sakin'||v.tip==='acemi'?10:7;
            if(slow&&v.lane>0&&v.lane<=max){this.sig(v,1,1.4);if(v.pre===1&&this.clearLane(v,v.dir*(v.lane-.5)*W,car,bkM,frM)){v.lane--;v.pre=0}else v.pre=1}
            else if(slow&&v.reck&&v.lane<max&&this.clearLane(v,v.dir*(v.lane+1.5)*W,car,4,8)){v.lane++;this.sig(v,-1,1)}
            else if(v.lane<max&&!slow){const R=this.ahead(v,v.dir*(v.lane+1.5)*W,car,false);const push=v.yld>0;if((R.gap>70+v.v*1.5||push)&&this.clearLane(v,v.dir*(v.lane+1.5)*W,car,8,6)&&(push||this.r.chance(.4))){v.lane++;this.sig(v,-1,1.4,push)}}
          }
        }
        else if(n0<1.1&&(v.dir>0?p.L:p.R)<1.1&&!v.ot&&L.who&&!L.who.opp&&!L.who.stPlan&&L.gap<(st?26:34)){
          // tek şeritte sollama cesareti sürücü karakterine göre değişir; gerçek geçiş süresi hesaba katılır
          const bold=v.reck||v.fast||(v.tip==='aceleci'&&v.ag>=.7),calm=v.tip==='sakin'||v.tip==='acemi';
          const wantPass=st||(slow&&!v.keepRight&&(bold?L.vel<Math.min(want-4.5,16):calm?L.vel<6:v.tip==='dalgin'?L.vel<Math.min(want-5.5,11):v.ag>.52&&L.vel<Math.min(want-4.8,13.5)));
          if(wantPass){
            let ok=p.urban<.3||st||v.em;if(!st)for(let x=0;x<(v.em?100:bold?220:260);x+=12){const q=road.pts[Math.round((v.s+v.dir*x)/4)];if(!q||Math.abs(q.k)>(v.em?1/70:v.reck?1/220:bold?1/260:1/320)||q.tun||q.R<.95||q.R>1.2&&!v.em){ok=false;break}}
            if(road.events.some(e=>{const x=v.dir*((v.dir>0?e.s0:e.s1)-v.s);return!e.cleared&&x>-40&&x<(st?120:v.em?170:330)}))ok=false;
            const passV=Math.max(want*1.16,Math.min(v.rival>0||v.em?56:38,Math.max(0,L.vel)+8));
            const passT=st?4.5:(L.gap+(L.who.L||4.4)+v.L+10)/Math.max(4,passV-Math.max(0,L.vel))+2.8;
            if(!st&&!v.em&&passT>(v.reck?6.5:5.5))ok=false;
            const oppT=v.em?1.5:st?5.5:passT+(v.reck?1.2:bold?1.9:calm?4.2:v.tip==='dalgin'?3.0:2.4);
            const oppMin=v.em?25:st?115:v.reck?95:bold?115:calm?175:135;
            if(ok&&this.oppFree(v,car,oppT,oppMin)&&this.ahead(v,-own,car,true).gap>(st?65:95)&&this.clearLane(v,-own,car,14,0)){v.ot=L.who;this.sig(v,1,2,!!st);v.otT=0}}}}
      dT??=own;const em=!v.em&&!v.ot&&v.by===null&&!v.stPlan&&!v.bs&&this.siren(v);if(em){v.sig=-1;v.sigT=.5;if(n<2)dT=own+v.dir*clamp((v.dir>0?p.hr+p.pad:p.hl)-.15-(W+v.W)/2,.35,1.3);else if(v.lane<n-1&&this.clearLane(v,v.dir*(v.lane+1.5)*W,car,3,3))v.lane++;want=Math.min(want,Math.max(6,want*.55))}
      if(v.ot){v.otT+=dt;const o=v.ot,x=v.dir*(v.s-o.s),bk=o===car?2.2:o.front;dT=v.em?-own*.35:-own;want=Math.max(want*1.18,Math.min(v.rival>0||v.em?56:38,(o===car?car.v:o.free||o.bs?.phase==='stop'?0:o.v)+9));if(o.free||o.bs?.phase==='stop')want=9;else if(o===car&&car.v<.6)want=x<bk+v.front-v.L&&Math.abs(v.d-dT)>1.2&&x>-14?2.2:8;const past=x>v.L-v.front+bk+7;
        const near=!this.oppFree(v,car,v.em?.6:3.1,v.em?8:35),gone=!this.v.includes(o)&&o!==car;if(past||gone||v.otT>16||(near&&x<0)){this.sig(v,-1,1.4);if(this.clearLane(v,own,car,3,2)||gone){v.ot=null;dT=own}else if(near)want=Math.max(0,(o.v||0)-6)}}
      // durağa / benzinliğe girip çıkma
      if(v.stPlan){const pl=v.stPlan,st=pl.st,maxD=p.hr+p.pad-v.W/2-.35,rightLane=(n-1+.5)*W;v.ot=null;
        if(pl.phase==='in'){
          v.sig=-1;v.sigT=.6;
          if(v.s<pl.enterS){if(v.lane<n-1&&this.clearLane(v,rightLane,car,6,6))v.lane=n-1;dT=v.dir*(v.lane+.5)*W;want=Math.min(want,13.5)}
          else{
            pl.inT=(pl.inT||0)+(v.v<.6?dt:0);
            // oyuncu hedef pompaya/şeride girdiyse başka boş pompaya geç ya da temizce çık
            if(!this.slotFree(st,pl.slot,v,car,pl.isSt)||pl.inT>10){
              const info=this.stopSlots(st,pl.isSt,p.hr),alt=pl.inT<=10&&v.s<pl.sc-20?info.slots.find(sl=>sl!==pl.slot&&this.slotFree(st,sl,v,car,pl.isSt)):null;
              if(alt)pl.slot=alt;else{pl.phase='out';pl.outT=0;v.sig=1;v.sigT=1}
            }
            if(pl.phase==='in'){
              dT=Math.min(pl.slot.d,Math.max(rightLane,maxD));want=Math.min(want,8.2);
              const rem=pl.slot.s-v.s;stop=Math.min(stop,Math.max(.05,rem+1.8)); // IDM'nin 2 m minimum boşluğunu telafi et
              if((rem<2.6&&v.v<.45)||rem<-1.5){pl.phase='park';pl.wait=r.range(9,17);v.park=true;v.sig=0;v.sigT=0}
            }
          }
        }else if(pl.phase==='park'){
          dT=pl.slot.d;want=0;v.park=true;v.sig=0;
          // oyuncu arkamızda aynı pompa şeridinde bekliyorsa erken kalk
          if(car.s<v.s&&v.s-car.s<24&&Math.abs(car.d-v.d)<3.0)pl.wait=Math.min(pl.wait,1.5);
          if((pl.wait-=dt)<=0){pl.phase='out';pl.outT=0;v.park=false;v.sig=1;v.sigT=1.5}
        }else{
          pl.outT+=dt;v.sig=1;v.sigT=.6;want=Math.min(want,7.8);
          if(car.s>v.s&&car.s-v.s<18&&Math.abs(car.d-v.d)<3.4)stop=Math.min(stop,Math.max(.1,car.s-v.s-v.front-5));
          if(v.s<pl.exitS)dT=Math.min(pl.slot.d,Math.max(rightLane,maxD));
          else{
            const roadOk=(this.clearLane(v,rightLane,car,16,10)&&!(car.s>v.s-14&&car.s<v.s+18&&Math.abs(car.d-rightLane)<3.2))||pl.outT>14;
            if(roadOk){dT=rightLane;if(Math.abs(v.d-rightLane)<.45){v.lane=n-1;v.stPlan=null;v.sig=1;v.sigT=1.2}}
            else{dT=Math.min(pl.slot.d,Math.max(rightLane,maxD));stop=Math.min(stop,Math.max(.1,pl.padEnd-v.s-v.front))}
          }
        }}
      // dolmuş ve otobüs duraklama: sağa çekip dörtlü+kapı, sonra sol sinyalle yola dönüş
      if(v.bs){const bs=v.bs,edge=v.dir>0?p.hr:p.hl,dStop=v.dir*(edge-v.W/2-.12),rightLane=v.dir*(n-1+.5)*W,rem=v.dir*(bs.s-v.s);v.ot=null;
        if(bs.phase==='in'){
          bs.inT=(bs.inT||0)+(v.v<.6?dt:0);
          if(bs.inT>10){v.lastBs=bs.s;v.bs=null;v.sig=0}else{
            if(v.lane<n-1&&this.clearLane(v,rightLane,car,6,6))v.lane=n-1;
            v.sig=-1;v.sigT=.5;dT=rem<38?dStop:v.dir*(v.lane+.5)*W;want=Math.min(want,rem<45?8.5:13);
            stop=Math.min(stop,Math.max(.05,rem+1.8));
            if((rem<2.6&&v.v<.45)||rem<-1.5){bs.phase='stop';v.park=true;v.hz=1;v.sig=0;v.sigT=0;v.doorOpen=1}
          }
        }else if(bs.phase==='stop'){
          dT=dStop;want=0;v.park=true;v.hz=1;v.sig=0;v.doorOpen=1;
          if((bs.wait-=dt)<=0){bs.phase='out';bs.outT=0;v.park=false;v.hz=0;v.doorOpen=0;v.sig=1;v.sigT=1.5}
        }else{
          bs.outT+=dt;v.sig=1;v.sigT=.6;v.doorOpen=0;
          const roadOk=(bs.outT>.9&&this.clearLane(v,rightLane,car,12,6))||bs.outT>7.5;
          if(roadOk){dT=rightLane;want=Math.min(want,10);if(Math.abs(v.d-rightLane)<.35){v.lastBs=bs.s;v.bs=null;v.sig=1;v.sigT=1.0}}
          else{dT=dStop;want=0}
        }}
      // kar küreme aracı tek şeritte ara sıra sağa yanaşıp arkadaki trafiğe yol verir
      if(v.k==='plow'&&n<2&&!ev&&!p.tun&&!p.bd&&Math.abs(p.k)<1/220){
        v.pyCd=(v.pyCd||0)-dt;
        if(v.pyT>0){v.pyT-=dt;v.sig=-1;v.sigT=.5;dT=own+v.dir*clamp((v.dir>0?p.hr+p.pad:p.hl)-.1-(W+v.W)/2,.65,1.85);want=Math.min(want,5.2);if(v.pyT<=0){v.sig=1;v.sigT=1.2;v.pyCd=r.range(18,28)}}
        else if(v.pyCd<=0){const tr=(xc<-2&&xc>-42&&Math.abs(car.d-v.d)<2.5&&car.fwdRoad*v.dir>2)||this.v.some(o=>o!==v&&!o.free&&o.dir===v.dir&&v.dir*(v.s-o.s)>v.L&&v.dir*(v.s-o.s)<38&&Math.abs(o.d-v.d)<2.2);if(tr)v.pyT=r.range(6.5,9.0)}
      }
      // oyuncunun işaretleri
      if(xc>0&&xc<70&&same&&Math.abs(car.d-v.d)>1.2&&inp.sig){const to=car.d-inp.sig*W;if(Math.abs(to-v.d)<2&&!v.reck)want=Math.min(want,Math.max(4,car.v-2.5))} // yol ver
      if(xc<0&&xc>-55&&same&&!v.ot&&!v.stPlan&&!v.bs){if(inp.sig===1&&n<2&&v.dir>0&&v.by===null){dT+=.45;if(!v.reck)want=Math.min(want,Math.max(9,v.v*.93))}}
      // oyuncu arkadan selektör ya da korna yaptı. Çok şeritte sağ şeride geçer; tek şeritte karşısı doluysa ve önü açıksa hızlanır,
      // değilse sağa yanaşıp ayağını gazdan çeker. Hiç durmaz; oyuncu arkada kaldıkça yol vermeyi sürdürür
      if((inp.flash&&xc>-60||inp.horn&&xc>-38)&&xc<0&&car.fwdRoad*v.dir>2&&Math.abs(car.d-v.d)<2.4&&!v.ot&&v.by===null&&!v.em&&!v.stPlan&&!v.bs){if(!(v.yld>0)){v.yldT=r.range(.25,.7);v.hiz=0}v.yld=9;if(n>1)v.think=Math.min(v.think,.1)}
      if(v.yld>0&&(v.yldT-=dt)<0){v.yld-=dt;if(xc>v.front+5)v.yld=Math.min(v.yld,.6);else if(xc>-22&&car.fwdRoad*v.dir>v.v-1)v.yld=Math.max(v.yld,2);
        const acik=L.gap>60+v.v*1.5;if(acik&&!v.heavy&&(n>1?v.lane===max:!this.oppFree(v,car,3.5,60)||Math.abs(p.k)>1/260))v.hiz=1.2;else v.hiz-=dt;
        if(v.hiz>0)want=Math.max(want,Math.min(want*1.3,36));if(n<2&&!v.ot&&v.by===null){v.sig=-1;v.sigT=.4;dT=own+v.dir*clamp((v.dir>0?p.hr+p.pad:p.hl)-.1-(W+v.W)/2,.5,1.9);if(!(v.hiz>0))want=Math.min(want,Math.max(9,want*.72))}}
      // oyuncu karşı şeritteyse
      if(xc>0&&xc<140&&car.fwdRoad*v.dir<-3&&car.d*v.dir>.5&&Math.abs(car.d-own)<1.8){v.opp+=dt;
        const legit=road.events.some(e=>!e.cleared&&e.type!=='police'&&e.dir!==v.dir&&car.s>e.s0-60&&car.s<e.s1+60); // kapalı şeridi dolanıyor
        // yalnız en öndeki yakar: arkadakiler bizi göremez; sollamayı bitirmeye vakit varken o da sabreder
        const lead=!this.v.some(o=>o!==v&&!o.free&&o.dir===v.dir&&Math.abs(o.d-v.d)<2&&v.dir*(o.s-v.s)>0&&v.dir*(car.s-o.s)>0),near=xc<clamp((v.v+Math.abs(car.fwdRoad))*2.5,45,100);if(!lead&&v.why==='karsi')this.dark(v);
        if(v.opp>.3&&!legit&&lead&&near){if(v.why!=='karsi'){this.dark(v);v.fcd=0}this.blink(v,3,'karsi',r.range(.3,.6));if(xc<70&&v.hon<=0){v.hon=r.range(1.7,2.6);this.sound('horn',v)}}
        if(xc<100){dT=v.dir*((n-1+.5)*W+1.25);want=Math.min(want,8)}}
      else{v.opp=0;if(v.why==='karsi')this.dark(v)}
      // arkamızda takılı kaldı, geçemiyor: yol ister (önümüz doluysa istemez)
      if(!v.stPlan&&!v.bs&&(L.who===car&&same&&L.gap<34&&(n<2||v.lane===0)&&want>car.v+(v.fast||v.reck?4:6)&&car.v>4||v.rival>0&&L.who===car&&same&&L.gap<30&&car.v>4)){v.tail+=dt;if(!v.heavy)dT+=Math.sin(v.tail*.9)*.28;
        if(v.tail>(v.fast||v.reck?4:7)&&!this.v.some(o=>o!==v&&o.dir===v.dir&&Math.abs(o.d-car.d)<2.2&&v.dir*(o.s-car.s)>0&&v.dir*(o.s-car.s)<45&&o.v<car.v+3)&&this.blink(v,2,'arka',v.rival>0?r.range(5,9):r.range(12,20))&&(v.reck||v.tail>30)&&v.hon<=0&&r.chance(v.rival>0?.6:.35)){v.hon=v.rival>0?8:15;this.sound('horn',v)}}else v.tail=0;
      // motor: aracın sağından ya da çizgi üstünden sıyrılıp geçer
      if(k0(v)&&v.by===null&&!ev&&!shared){const F=v.fl;if(F){const o=F.o,x=v.dir*(o.s-v.s);dT=v.dir*F.d;want=Math.max(want,Math.min(42,Math.abs(o.v)+8));v.ot=null;if(x<-(v.L+(o.L||4.4)/2+2)||(F.t-=dt)<0||o!==car&&!this.v.includes(o))v.fl=null}
        else if(L.who&&!L.who.em&&L.gap<26&&L.vel<want-1&&L.vel>=0&&stop>25){const o=L.who,D=v.dir*o.d,w=(o.W+v.W)/2+.42,E=(v.dir>0?p.hr+p.pad:p.hl)-.25,C=[D+w,D-w].filter(d=>d<E&&d>(n0<1.1?.2:p.sh+.3)&&this.ahead(v,v.dir*d,car).gap>L.gap+16);if(C.length){v.fl={o,d:C.length>1&&r.chance(.4)?C[1]:C[0],t:9};v.sig=0}}}
      v.wob+=dt;if(!v.ot&&v.by===null&&!v.stPlan&&!v.bs&&!(v.pyT>0))dT+=(v.bias||0)+Math.sin(v.wob*(v.wobF||.4))*(v.wobA||.1);
    }
    if(v.drift>0){v.drift-=dt;if(!shared)dT=v.drift>.5?v.dir*.6:v.dir*(v.lane+.5)*W;want=Math.min(want,v.v+1)}
    // yaya: önüne çıkana dur, kenardakinin yanından yavaş geç (ped: walk.js yazar)
    const pd=this.ped;if(pd){const x=v.dir*(pd.s-v.s)-v.front,off=d=>Math.abs(d-v.d)-v.W/2,o=Math.min(off(pd.d),off(pd.d+(pd.vd||0)*.9));if(x>-v.L&&x<90){
      // yolda dikilene önce durup korna çalar, sonra karşı yön boşsa yanından yavaşça dolanır
      const out=pd.d+v.dir*(v.W/2+.95),fit=v.dir*out+v.W/2<(v.dir>0?p.hr:p.hl)+.3&&!(Math.abs(car.d-out)<v.W/2+1.1&&Math.abs(car.s-pd.s)<9);
      if(o<.8&&x>-1&&v.still>(fit?1.5:5)&&!(v.ga>0)&&(fit||n0>1.6||this.oppFree(v,car,3,50))){v.ga=9;v.gs=fit}if(v.ga>0){v.ga-=dt;v.ot=null;dT=v.gs?out:pd.d-v.dir*(v.W/2+1.15);if(v.dir*dT<-W+.6)dT=v.dir*(-W+.6);want=Math.min(want,off(pd.d)>.7?5:2);if(off(pd.d)<.25&&x>-.5&&x<1.1)stop=0}
      else if(o<.8&&x>-1){stop=Math.min(stop,Math.max(.1,x-5));if(x<34&&v.hon<=0&&(v.v>5||v.still>3)){v.hon=this.r.range(4,8);this.sound('horn',v)}}else if(o<2.8)want=Math.min(want,Math.sqrt(30+3.5*Math.max(0,x)))}else v.ga=0}else v.ga=0;
    if(car.fwdRoad*v.dir<0&&xc>8&&xc<160){if(inp.flash&&U.uNight.value>.25&&!v.ans&&this.ansT<=0&&this.blink(v,1,'gece',6,r.range(.35,.7))){v.ans=true;this.ansT=1.5}
      if(this.warnT<=0&&xc>60&&xc<150&&car.fwdRoad*v.dir<-5&&car.d*v.dir<0)this.warn(v,car)}
    if(v.fq.length){if((v.fq[0]-=dt)<=0)v.fq.shift()}else v.fcd-=dt;v.flash=v.fq.length%2;v.still=v.v<.3?(v.still||0)+dt:0;v.stuck=v.v<1.2?(v.stuck||0)+dt:v.v>3?0:v.stuck||0; // ileri geri oynayan da kilitli sayılır
    
    // yol evde bitiyor: önden gidenler son mahallede kenara park eder
    const pk=road.home-640+v.id%12*36-v.s;if(v.dir>0&&pk<40&&!shared){dT=W+v.W/2-.55;v.ot=null;want=Math.min(want,Math.max(pk,Math.abs(v.d-dT)>.3?4:0)*.5);v.park=true;if(v.v>.3){v.sig=-1;v.sigT=.3}}
    if(v.limp){v.hz=1;v.ot=null;v.pull=v.rev=0;dT=v.dir*((v.dir>0?p.hr+p.pad:p.hl)+.3);want=Math.abs(v.d-dT)>.5?3.2:0;if(!want)v.park=true}
    // burun buruna kalındıysa kenara çekilip yol ver
    if(v.pull>0){v.pull-=dt;dT=v.dir*((shared?.5:n)*W+1.5);want=Math.min(want,4);v.ot=null}
    let L=this.ahead(v,v.d,car),L2=Math.abs(dT-v.d)>.6?this.ahead(v,dT,car):null;if(L2&&L2.gap<L.gap&&!(v.ot&&L2.vel<0&&L2.gap>120))L=L2;if(L.who===car&&car.v<.6&&v.ot!==car&&(this.carT||0)>1&&Math.cos(car.h-p.h)*v.dir>0)L={...L,gap:Math.max(.5,L.gap-4.5)};
    if(v.fl&&L.who===v.fl.o&&Math.abs(v.d-v.dir*v.fl.d)<1.8&&L.gap>1)L={gap:L.gap+12,vel:L.vel+5};if(v.ot&&L.who===v.ot&&(Math.abs(v.d-dT)<2.2||v.ot===car&&car.v<.6)&&L.gap>1.2){const o=L.who,side=Math.max(0,((o.W||1.76)+v.W)/2+.25-Math.abs(v.d-o.d))/Math.max(.9,Math.abs(v.vd));if(L.gap-Math.max(0,v.v-L.vel)*side>3)L={gap:L.gap+14,vel:L.vel+4}}
    // burun buruna geliyor: iki taraf da frene basıp kendi banketine kırar
    if(L.who&&L.who!==car&&L.who.dir===-v.dir&&!L.who.free&&!shared&&v.v+L.who.v>9&&L.gap<(v.v+L.who.v)*2)v.dodge=L.who.dodge=1.3;
    if(v.dodge>0){v.dodge-=dt;v.ot=null;dT=v.dir*((n-.5)*W+1);want=Math.min(want,Math.max(5,v.v-3))}
    if(v.stuck>2.5&&v.by===null&&!ev&&!v.stPlan&&!v.bs&&L.gap<14&&L.who&&(L.who===car?car.fwdRoad*v.dir<.5&&Math.cos(car.h-p.h)*v.dir<0:!L.who.free&&L.who.dir!==v.dir))v.pull=6;
    // hâlâ kilitliyse geri gelip kendi şeridine döner
    if(v.stuck>5&&v.pull>0&&L.gap<8&&!(v.rev>0)&&(v.revC=(v.revC||0)-dt)<0){v.rev=4;v.revC=2.5}
    if(v.rev>0){v.rev-=dt;v.brake=0;const own=v.dir*(shared?.5:v.lane+.5)*W,b=v.L-v.front+2.5;if(!this.v.some(o=>o!==v&&Math.abs(o.d-v.d)<2.3&&v.dir*(v.s-o.s)>0&&v.dir*(v.s-o.s)<b+o.L)&&!(Math.abs(car.d-v.d)<2.3&&v.dir*(v.s-car.s)>0&&v.dir*(v.s-car.s)<b+3)){v.s-=v.dir*1.9*dt;v.sp-=1.9*dt;v.vd=Math.sign(own-v.d)*.05;if(!this.beside(v,car))v.d+=clamp(own-v.d,-.5*dt,.5*dt);v.vd=0}
      else if(this.clearLane(v,own,car,1,1))v.d+=clamp(own-v.d,-.45*dt,.45*dt); // arkası da dolu: olduğu yerde kendi şeridine sokulur
      return}
    // karakter bazlı takip mesafesi, tepki ve frenleme
    const push=v.tail>.8&&!v.heavy,am=(v.heavy?1.1:v.fast?4.2:2.3)*(v.tip==='aceleci'?1.16:v.tip==='acemi'?.8:v.tip==='sakin'?.9:1);
    const T=push?.32:v.reck?.62:v.fast||v.tip==='aceleci'?.82:v.tip==='acemi'?2.05:v.tip==='sakin'?1.85:v.tip==='dalgin'?1.45:lerp(1.45,1.15,v.ag);
    const bComf=v.tip==='sakin'?2.0:v.tip==='acemi'?2.4:v.tip==='aceleci'?4.5:v.tip==='dalgin'?3.8:3.0;
    const idm=(g,u)=>{const dv=v.v-u,ss=2+Math.max(0,v.v*T+v.v*dv/(2*Math.sqrt(am*bComf)));return(ss/Math.max(g,.6))**2};
    // dalgın/acemi sürücü uzaktaki hız değişimini hafif gecikmeyle algılar (yakın mesafede anında frenler)
    if(L.gap<11||v.v<3||v.pVel===undefined)v.pVel=L.vel;else v.pVel=damp(v.pVel,L.vel,1/Math.max(v.react||.16,.08),dt);
    let a=am*(1-(v.v/Math.max(want,.5))**(v.v>want?2:4));if(L.gap<200)a-=am*idm(L.gap,L.gap<11?L.vel:v.pVel);if(stop<150)a-=am*idm(Math.max(stop,.6),0);if(stop<.8&&v.v<1.5||want<.05)a=Math.min(a,want<.05?-1.5:-6); // want 0: park etti, sürünmesin
    if(v.blind>0){v.blind-=dt;a=Math.max(a,.4)}if(v.panic>0){v.panic-=dt;a=-8.4;v.hz=2}
    if(L.gap<1.2&&!(v.blind>0))a=Math.min(a,-5);a=clamp(a,-8.5,am);v.a=a;v.v=Math.max(0,v.v+a*dt);if(v.v<.05&&a<0)v.v=0;v.brake=v.park&&v.v<.2?0:a<-.7||v.v<.2?1:0;
    v.s+=v.dir*v.v*dt;v.sp+=v.v*dt;if(v.byRet>0)v.byRet-=dt;const lim=v.stPlan?Math.min(3.4,Math.max(.55,v.v*.38)):v.byRet>0?Math.min(2.8,Math.max(.8,v.v*.34)):v.v>.6&&(v.ga>0||v.ot===car&&car.v<.6)?.95:Math.min(v.fast||v.drift>0?2.6:1.9,v.v*.24),tv=clamp((dT-v.d)*1.3,-lim,lim),hot=v.fast||v.reck||v.ot||v.em||v.opp>0||v.drift>0||v.pull>0||v.ga>0||v.dodge>0||!!v.stPlan||v.byRet>0,A=(hot?3.6:1.8)*(v.tip==='acemi'?.78:1),J=((hot?18:7)*(v.tip==='acemi'?.72:1))*dt;
    // direksiyon gibi: yanal ivme birden değil, kademeli değişir
    v.la=(v.la||0)+clamp(clamp((tv-v.vd)*3.5,-A,A)-(v.la||0),-J,J);v.vd=clamp(v.vd+v.la*dt,-lim,lim);if(Math.abs(v.vd)>.02&&this.beside(v,car))v.vd=v.la=0;v.d+=v.vd*dt;
    {const y=(Math.atan2(v.vd,Math.max(v.v,.5))-(v.yaw||0))*(1-Math.exp(-v.v*dt/1.6));v.yaw=(v.yaw||0)+y;v.yr=damp(v.yr||0,dt>0&&v.v>1?y/(v.v*dt):0,8,dt)} // gövde gittiği yöne bakar, dururken dönmez
    v.nod=damp(v.nod||0,v.a,6,dt);
  }
  beside(v,car){ // yana kayarken yanındaki araca girme
    const lo=o=>o.dir>0?o.s-o.L+o.front:o.s-o.front,a=lo(v)-1.5,b=a+v.L+3,t=(l,L,d,w)=>l<b&&l+L>a&&(d-v.d)*v.vd>0&&Math.abs(d-v.d)<(w+v.W)/2+.3;
    return t(car.s-2.2,4.4,car.d,1.76)||this.v.some(o=>o!==v&&t(lo(o),o.L,o.d,o.W))}
  place(v){ // görünür konum (render ve çarpışma ortak)
    if(v.oy)return v.P;
    if(v.free){const f=v.free,P=v.P=v.P||{};Object.assign(P,{x:f.x,z:f.z,h:f.h,y:groundY(this.road,f.x,f.z,{s:v.s,d:v.d+(v.d<0?-1:1)*(this.road.shift?.(v.s)||0)}),g:0});return P}
    // yol noktaları 4 m arayla kiriş; araç yayda gitsin diye kiriş yüksekliği eklenir, yoksa virajda titrer
    const R=this.road,k=R.shift?.(v.s)||0,n=v.d<0?-1:1,u=(v.s/4)%1,p=R.pose(v.s,v.d+n*k+(R.pts[Math.floor(v.s/4)]?.k||0)*8*u*(1-u),v.q||(v.q={})),P=v.P||(v.P={});P.x=p.x;{const e=v.d>0?p.hr+p.pad:p.hl;P.y=p.y-.1*smooth(e-.6,e+.7,Math.abs(v.d))+(R.dent?.(v.s,v.d)||0)}P.z=p.z;P.g=p.g*v.dir;{const b=v.m.L*.28,h=p.h+(v.dir>0?0:Math.PI);P.h=h-(v.yaw||0)*v.dir-v.dir*b*(p.k||0);if(k){const q=v.s-v.dir*b;P.h-=n*Math.atan((R.shift(q+1)-R.shift(q-1))/2)}
      P.x+=b*(Math.sin(P.h)-Math.sin(h));P.z+=b*(Math.cos(P.h)-Math.cos(h))} // dönüş merkezi arka dingil
    return P}
  hitBy(v){ // çarpılan araç serbest kayar
    this.oda?.sahiplen(v);if(v.free)return v.free;const P=this.place(v),L=Math.min(v.L,9),I=v.mass*(L*L+v.W*v.W)/12;v.ot=null;this.dark(v);return v.free={x:P.x,z:P.z,h:P.h,vx:Math.sin(P.h)*v.v,vz:Math.cos(P.h)*v.v,r:0,mass:v.mass,I,t:0}}
  // shortcut: kilitlenen araç kamera arkasındayken silinir, bakılan kuyruk bekler; gerçek çözüm için kavşak benzeri öncelik kuralı gerekir
  unseen(v){const e=this.eye?.matrixWorld.elements,P=v.P;if(!e||!P)return false;const x=P.x-e[12],z=P.z-e[14],D=Math.hypot(x,z);return D>14&&-(x*e[8]+z*e[10])/D<.25}
  soft(v){if(v.free){const p=this.road.at(v.s,{});v.yaw=-wrapPi(v.free.h-p.h-(v.dir>0?0:Math.PI))*v.dir}v.free=null;v.hz=4}
  // sacı ez: k = {px,pz,nx,nz}, normal aracın içine bakar
  crush(v,k,dv,ag){if(dv<1.6||!v.P)return;if(!ag&&!v.oy)this.oda?.ezildi(v,k,dv);const P=v.P,s=Math.sin(P.h),c=Math.cos(P.h),rx=k.px-P.x,rz=k.pz-P.z;if(!v.g0){const m=fine(v.m);v.g0=v.m.g;v.mesh.geometry=m.fg.clone()}
    crumple(v.mesh.geometry,v.m.fp,clamp(rx*c-rz*s,-v.m.W/2,v.m.W/2),v.heavy?1.1:.65,clamp(rx*s+rz*c,-v.m.L/2,v.m.L/2),k.nx*c-k.nz*s,k.nx*s+k.nz*c,clamp((dv-1)/11))}
  clash(){ // araç-araç çarpışması
    for(const a of this.v)
      for(const b of this.v){if(a===b||a.oy||b.oy||a.uz&&b.uz||a.s<this.me.s-150||a.v<.4&&!(a.free&&b.free)||Math.abs(a.s-b.s)>a.L+b.L||Math.abs(a.d-b.d)>6+(a.free||b.free?6:0)||!a.free&&!b.free&&(Math.abs(a.dir*a.v-b.dir*b.v)<2.5||a.dir!==b.dir&&Math.abs(a.d-b.d)>(a.W+b.W)/2+.3))continue;this.place(a);this.place(b);let k,v;for(const A of this.boxes(a))for(const B of this.boxes(b))k||=hit(A,B);if(!k)continue;
        const rv=Math.abs(a.dir*a.v-b.dir*b.v);if(!a.free&&!b.free&&(a.dir===b.dir||rv<7)&&!(a.blind>0||b.blind>0)){const w=a.dir*(b.s-a.s)>0?a:b;w.v=Math.min(w.v,Math.max(0,w===a?(b.dir===a.dir?b.v-1:0):(a.dir===b.dir?a.v-1:0)));w.vd=w.la=0;continue}
        v=b.mass>a.mass*3?{k,a,b}:a.mass>b.mass*3?{k:{...k,nx:-k.nx,nz:-k.nz},a:b,b:a}:{k,a,b};const was=[v.a.free,v.b.free],fa=this.hitBy(v.a),fb=this.hitBy(v.b),r=resolve(fa,v.k,fb);if(r.vn>=0||Math.max(r.dv,r.odv)<1.5){if(!was[0])this.soft(v.a);if(!was[1])this.soft(v.b)}fa.t=Math.min(fa.t,4);fb.t=Math.min(fb.t,4);if(r.vn>=0)continue;
        const dv=Math.max(r.dv,r.odv);this.place(v.a);this.place(v.b);this.crush(v.a,v.k,r.dv);this.crush(v.b,{...v.k,nx:-v.k.nx,nz:-v.k.nz},r.odv);v.a.blind=v.b.blind=0;if(dv>3){v.a.wreck||=r.dv>3;v.b.wreck||=r.odv>3}if(dv>.7)this.sound('crash',v.a,dv)}}
  slide(v,dt){const f=v.free;f.t+=dt;const F=[Math.sin(f.h),Math.cos(f.h)],l=[F[1],-F[0]];let a=f.vx*F[0]+f.vz*F[1],b=f.vx*l[0]+f.vz*l[1];const dec=(x,d)=>Math.abs(x)<d*dt?0:x-Math.sign(x)*d*dt;a=dec(a,5);b=dec(b,7);f.r*=Math.exp(-1.7*dt);f.h+=f.r*dt;f.vx=F[0]*a+l[0]*b;f.vz=F[1]*a+l[1]*b;f.x+=f.vx*dt;f.z+=f.vz*dt;v.sp+=a*dt;if(v.tr&&v.TP)v.TP.h+=wrapPi(f.h-v.TP.h)*(1-Math.exp(-1.2*dt));const q=this.road.project(f.x,f.z,v.s);v.s=q.s;v.d=this.flat(q.s,q.d);v.v=Math.hypot(a,b);v.brake=1;v.hz=1;
    // kazadan birkaç sn sonra yürüyebilen araç dörtlüyle bankete çekilir; ters dönen, bakılmazken çekiciyle gider
    if(v.v<.3){if(f.t>7){const p=this.road.at(v.s,{});if(Math.cos(f.h-p.h)*v.dir>.35&&!v.limp){this.soft(v);v.limp=true;v.lane=0;v.v=.5}else if(f.t>14&&this.unseen(v))v.gone=true}return}
    // bariyer, tünel duvarı; yoldan çıktıysa ağaç ve binalar
    const p=this.road.at(v.s,v.p||(v.p={})),rt=v.d>0,n=rt?1:-1,W=wallAt(this.road,p.p,rt),e=Math.abs(Math.sin(f.h-p.h))*v.m.L/2+Math.abs(Math.cos(f.h-p.h))*v.m.W/2,o=Math.abs(v.d)+e-W,B={x:f.x,z:f.z,h:f.h,hw:v.m.W/2,hl:v.m.L/2},st=k=>{const r=resolve(f,k,null,.12);this.place(v);this.crush(v,k,r.dv);if(r.dv>3)v.wreck=true;if(r.dv>1)this.sound('crash',v,r.dv)};
    if(o>0&&o<4){const nx=Math.cos(p.h)*n,nz=-Math.sin(p.h)*n;let c=null;for(const i of[1,-1])for(const j of[1,-1]){const x=f.x+l[0]*B.hw*i+F[0]*B.hl*j,z=f.z+l[1]*B.hw*i+F[1]*B.hl*j,d=(f.x-x)*nx+(f.z-z)*nz;if(!c||d<c[0])c=[d,x,z]}st({nx,nz,dep:o,px:c[1],pz:c[2]})}
    else if(Math.abs(v.d)>(rt?p.hr+p.pad:p.hl)+1)for(const o of this.world.cols(v.s,f.x,f.z,130))if(Math.abs(o.x-f.x)<14&&Math.abs(o.z-f.z)<14){const k=hit(B,o);if(k)st(k)}
    for(const L of this.world.live.values())if(Math.abs(L.e.s0-v.s)<150)for(const o of L.col){const k=hit(B,o);if(k)st(k)}}
  // yolda kendiliğinden gelişen olaylar: ani fren, karşıdan şerit taşması, kontrol kaybı, arkadan çarpma
  incident(dt,car){this.next=(this.next??32)-dt;if(this.next>0||car.fwdRoad<6)return;this.next=4;const r=this.r,x=o=>o.s-car.s,A=this.v.filter(o=>!o.free&&!o.uz&&!o.oy&&!o.stPlan&&!o.bs&&o.k!=='plow'&&!this.road.at(o.s,{}).tun&&!this.road.events.some(e=>Math.abs(e.s0-o.s)<160)),S=A.filter(o=>o.dir>0&&x(o)>45&&x(o)<230),O=A.filter(o=>o.dir<0&&x(o)>130&&x(o)<330),done=()=>{this.next=r.range(70,150)};
    this.cr=(this.cr??r.range(350,800))-4;const k=this.cr<0?r.pick(['spin','rear']):r.pick(['brake','brake','brake','drift']);
    if(k==='brake'&&S.length){const v=r.pick(S);v.panic=r.range(1.3,2.4);this.sound('skid',v);done()}
    else if(k==='drift'&&O.length){const v=r.pick(O.filter(o=>!o.heavy));if(v){v.drift=r.range(1.6,2.4);done()}}
    else if(k==='spin'){const v=r.pick([...S.filter(o=>!o.tr),...O.filter(o=>!o.heavy)].filter(o=>o.v>9));if(v){const f=this.hitBy(v),q=r.chance(.5)?1:-1;f.r=q*r.range(1.8,3.2);f.vx+=Math.cos(f.h)*q*3.5;f.vz-=Math.sin(f.h)*q*3.5;v.wreck=true;this.sound('skid',v);this.cr=r.range(450,950);done()}}
    else if(k==='rear')for(const v of[...S,...O]){const o=this.ahead(v,v.d,car);if(o.who&&o.who!==car&&!o.who.free&&o.gap<45&&v.v>7){v.blind=5;o.who.panic=2.2;this.sound('skid',o.who);this.cr=r.range(450,950);done();break}}}
  boxes(v){const P=v.P;if(!P)return[];const o=[{x:P.x,z:P.z,h:P.h,hw:v.m.W/2,hl:v.m.L/2,v}];if(v.tr&&v.TP){const q=v.TP,m=v.tr.back/2-.2;o.push({x:q.x-Math.sin(q.h)*m,z:q.z-Math.cos(q.h)*m,h:q.h,hw:1.22,hl:v.tr.back/2+.3,v})}return o}
  render(car,extra,night,cam,dt=0){ // kafes yerleşimi, LOD, tekerler, aksesuar, ışıklar
    const road=this.road,bx=Math.round(cam.x/64)*64,bz=Math.round(cam.z/64)*64,sub=M=>{M.elements[12]-=bx;M.elements[14]-=bz;return M};for(const m of[...this.whs,...this.racks,this.pl,this.ao,this.beam,this.vol].filter(Boolean))m.position.set(bx,0,bz);this.pl.bx=bx;this.pl.bz=bz;this.pl.count=0;for(const m of this.whs)m.count=0;for(const m of this.racks)m.count=0;let gi=0,bi=0,ai=0,vi=0;const qv=new T.Quaternion().setFromAxisAngle(X,.065);const ao=(M,z,w,l)=>{if(ai>=90)return;m0.compose(V(0,.04,z),q0.identity(),V(w*1.5,1,l*1.22));m1.multiplyMatrices(M,m0);this.ao.setMatrixAt(ai++,sub(m1))};const put=(M,w,sp,st=0,rim=null)=>{const I=this.whs[rim??w.k??0];if(I.count>=I.instanceMatrix.count)return;e0.set(sp/w.r%6.283,st,0);m0.compose(V(w.x,w.r+(w.dy||0),w.z),q0.setFromEuler(e0),V(w.w,w.r,w.r));m1.multiplyMatrices(M,m0);I.setMatrixAt(I.count++,sub(m1))};
    const lamp=(M,x,y,z,r,g,b)=>{if(gi>=280)return;const p=V(x,y,z).applyMatrix4(M);this.gp.set([p.x,p.y,p.z],gi*3);this.gc.set([r,g,b],gi*3);gi++};
    const bl=this.t%.8<.42;this.glow.position.set(0,0,0);
    for(const v of this.v){const P=this.place(v);if(v.gizli){v.mesh.visible=false;if(v.tm)v.tm.visible=false;continue}
      const far=(P.x-cam.x)**2+(P.z-cam.z)**2,M=v.mesh;M.position.set(P.x,P.y,P.z);const inside=far<900&&!extra.foot&&this.boxes(v).some(b=>{const x=cam.x-b.x,z=cam.z-b.z,c=Math.cos(b.h),q=Math.sin(b.h);return Math.abs(x*c-z*q)<b.hw+.12&&Math.abs(x*q+z*c)<b.hl+.12&&cam.y-P.y<v.m.H+.1});const R=v.rg;M.visible=!inside&&!R;if(v.crew&&v.oy){const A=R?.box||M;if(v.crew.G.parent!==A)A.add(v.crew.G)}if(v.tm)v.tm.visible=!inside;
      // uzak araçlarda sade LOD geometrisi (ezilmiş araçlar hariç)
      if(!v.g0&&!R){const wg=far>this.lodSq&&v.m.lod?v.m.lod:v.m.g;if(M.geometry!==wg)M.geometry=wg}
      const doorOn=v.doorOpen||(v.uz&&v.park&&v.hz&&isBusKind(v.k));
      M.rotation.set(-Math.atan(P.g)+clamp(-(v.free?0:v.nod||0)*.004,-.02,.03),P.h,doorOn?-.022:0,'YXZ');const curK=v.seg?0:(road.pts[Math.round(v.s/4)]?.k||0)*v.dir,st=v.free?0:clamp(curK*3-(v.yr||0)*v.dir*2.7,-.4,.4),yon=v.st??st;liven(v,far,this.t,curK,dt,yon);M.updateMatrixWorld();if(R){R.box.visible=!inside;R.box.position.copy(M.position);R.box.rotation.copy(M.rotation)}
      if(far<230*230&&!inside)for(const w of v.m.wheels)put(M.matrixWorld,w,v.sp,w.front?yon:0,far>8100?5:v.rim);
      if(v.rackK>=0&&far<this.lodSq&&!inside&&!R){const rk=this.racks[v.rackK];if(rk.count<rk.instanceMatrix.count){m0.compose(V(0,v.m.roofY,v.m.roofZ),q0.identity(),V(v.m.roofW,1,v.m.roofL));m1.multiplyMatrices(M.matrixWorld,m0);rk.setMatrixAt(rk.count++,sub(m1))}}
      if(v.tm){const hx=P.x-Math.sin(P.h)*v.hitch,hz=P.z-Math.cos(P.h)*v.hitch;let h;const hy=P.y-P.g*v.hitch;if(v.free)h=v.TP?v.TP.h:P.h;else{const ax=road.pose(Math.max(0,v.s-v.dir*(v.hitch+v.tr.back*.85)),v.d-v.vd*.4,v.q2||(v.q2={}));h=Math.atan2(hx-ax.x,hz-ax.z)}v.TP={x:hx,z:hz,h};v.tm.position.set(hx,hy,hz);v.tm.rotation.set(-Math.atan(P.g),h,0,'YXZ');const wt=far>this.lodSq&&v.tr.lod?v.tr.lod:v.tr.g;if(v.tm.geometry!==wt)v.tm.geometry=wt;v.tm.updateMatrixWorld();if(far<230*230)for(const w of v.tr.wheels)put(v.tm.matrixWorld,w,v.sp,0,far>8100?5:null)}
      if(far<170*170&&!inside&&!v.g0&&!R){if(v.m.plates)this.pl.put(M.matrixWorld,v.m.plates,v.id*7);if(v.tr?.plates)this.pl.put(v.tm.matrixWorld,v.tr.plates,v.id*7+3)}
      if(far<260*260&&!inside){ao(M.matrixWorld,0,v.m.W,v.m.L);if(v.tm)ao(v.tm.matrixWorld,-v.tr.back/2,2.5,v.tr.back)}
      const on=v.isik??(night>.25||extra.dim),fl=v.flash>0,hz=v.hz>0,u=M.material.userData.uLamp.value;u.set(fl?2.3:on?.9:.12,v.brake?1:on?.35:0,(v.sig===1||hz)&&bl?1:0,(v.sig===-1||hz)&&bl?1:0);M.material.userData.uRev.value=v.rev?1:0;if(v.tm){v.tm.material.userData.uLamp.value.copy(u);v.tm.material.userData.uRev.value=v.rev?1:0}if(R){R.ext.uLamp.value.copy(u);R.ext.uRev.value=v.rev?1:0}
      if(far<520*520){const y=v.m.lampY+.08,x=v.k==='moto'?0:v.k==='tractor'?.25:v.m.W/2-.28,z=v.k==='moto'?.85:v.m.L/2+.12,B=v.tm?v.tm.matrixWorld:M.matrixWorld,bz=v.tm?-v.tr.back-.12:v.k==='moto'?-.95:-v.m.L/2-.12,yb=v.k==='moto'?.87:y,bS=U.uBloom.value>.5?.58:1,k=(fl?1.45:on?v.oy?.72:.5:0)*bS,hale=fl;if(k)for(const q of hale&&x?[x,-x,x,-x]:x?[x,-x]:[0])lamp(M.matrixWorld,q,y,z,k,k*.92,k*.7);if(hale)for(const q of x?[x,-x]:[0])for(const[i,j]of[[.22,0],[-.22,0],[0,.22],[0,-.22]])lamp(M.matrixWorld,q+i,y+j,z+.1,1.2*bS,1.1*bS,.88*bS); // selektör halesi: yalnız selektörde
        const t=v.brake?.8:on?.3:0;if(t&&(on||far<120*120))for(const q of x?[x,-x]:[0])lamp(B,q,yb,bz,t*(night*.7+.3),t*.06,t*.04)}
      if((v.em||v.k==='plow')&&v.m.beacon)v.m.beacon.forEach(([x,y,z,c],i)=>{if(((this.t*(v.k==='plow'?3.5:5)|0)+i)%2)return;const q=bc.set(c);for(let j=0;j<3;j++)lamp(M.matrixWorld,x,y,z,q.r*2,q.g*2,q.b*2)});
      if(doorOn&&far<240*240)lamp(M.matrixWorld,-v.m.W/2-.04,1.15,v.m.L*.24,.95,.76,.42);
      if(on&&night>.1&&bi<70&&far<300*300){m0.compose(V(0,.07,v.m.L/2+7.5),q0.identity(),V(6.5,1,17));m1.multiplyMatrices(M.matrixWorld,m0);this.beam.setMatrixAt(bi++,sub(m1))}
      const inTun=v.oy&&!!road.at(v.s,v.p||(v.p={})).tun;if(this.vol&&(on||fl)&&(night>.06||extra.volDim||inTun)&&vi<62&&far<135*135&&!inside){const y=v.m.lampY+.04,x=v.k==='moto'?0:v.k==='tractor'?.25:v.m.W/2-.28,z=v.k==='moto'?.85:v.m.L/2+.06,len=fl?23:15;for(const q of x?[x,-x]:[0]){if(vi>=64)break;m0.compose(V(q,y,z),qv,V(1.75,1.25,len));m1.multiplyMatrices(M.matrixWorld,m0);this.vol.setMatrixAt(vi++,sub(m1))}}}
    if(night>.1&&extra.lit)for(const[z,w,l]of[[10,7,20]]){m0.compose(V(0,.08,z),q0.identity(),V(w,1,l));m1.multiplyMatrices(extra.M,m0);this.beam.setMatrixAt(bi++,sub(m1))}
    if(extra.wheels)for(const w of extra.wheels)put(extra.M,w,w.sp,w.st);
    ao(extra.M,0,1.76,4.4);this.ao.count=ai;this.ao.instanceMatrix.needsUpdate=true;for(const m of this.whs)m.instanceMatrix.needsUpdate=true;for(const m of this.racks){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}this.pl.end();this.beam.count=bi;this.beam.visible=night>.05;this.beam.instanceMatrix.needsUpdate=true;if(this.vol){this.vol.count=vi;this.vol.visible=vi>0;this.vol.instanceMatrix.needsUpdate=true}
    // parlamalar kameraya göre: uzak konumda kayan nokta titremesi olmasın
    for(let i=0;i<gi;i++){this.gp[i*3]-=cam.x;this.gp[i*3+1]-=cam.y;this.gp[i*3+2]-=cam.z}this.glow.position.copy(cam);const g=this.glow.geometry;g.setDrawRange(0,gi);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}
}
