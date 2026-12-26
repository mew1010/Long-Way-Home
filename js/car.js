import {clamp,lerp,damp,smooth,wrapPi} from './util.js';
import {groundY} from './road.js';
const G=9.81,M=1280,IZ=1950,A=1.32,B=1.3,LW=A+B,WR=.33;
const GEARS=[3.5,2.05,1.42,1.08,.86,.7],FINAL=4.1,TANK=50;
const torque=r=>r<900?120:r<3200?lerp(150,225,(r-900)/2300):r<5200?lerp(225,205,(r-3200)/2000):lerp(205,120,clamp((r-5200)/1300));
const FINE={mu:1,pull:0,drag:0,vib:0,pow:1}; // bakım bağlı değilse
export class Car{
  constructor(){this.L=4.4;this.W=1.76;this.H=1.38;this.mass=M;this.I=IZ;this.fuel=TANK*.65;this.tank=TANK;this.hp=1;this.reset(0,0,0,0)}
  reset(x,y,z,h){Object.assign(this,{x,y,z,h,vx:0,vz:0,r:0,vf:0,vl:0,steer:0,gear:1,rpm:850,thr:0,brk:0,shift:0,pitch:0,roll:0,pv:0,rv:0,ax:0,ay:0,slip:0,spin:0,s:this.s||0,d:0,vy:0,off:false,rev:false,gp:0,gr:0,hb:false,v:0,hold:0})}
  step(dt,inp,road,grip){
    const f=[Math.sin(this.h),Math.cos(this.h)],l=[f[1],-f[0]];let vf=this.vx*f[0]+this.vz*f[1],vl=this.vx*l[0]+this.vz*l[1];
    const pr=road.project(this.x,this.z,this.s);this.s=pr.s;this.d=pr.d;const p=road.at(pr.s);this.road=p;
    const e=pr.d>0?p.hr+p.pad:p.hl,o=Math.abs(pr.d)-e;this.off=o>.4;const fx=this.care?.fx||FINE,mu=1.02*(this.off?.8:1)*(1-.28*(p.dirt||0)-.1*(p.cob||0))*grip*fx.mu,dead=this.hp<=0||this.fuel<=0;
    // gaz / fren / geri
    let thr=0,brk=0;const sp=Math.abs(vf),V=Math.hypot(vf,vl);
    // yön değişirken önce durulur, kısa bir an beklenir
    const go=s=>{if(vf*s>.6)this.hold=0;if(vf*s<-.6){this.hold=.3;brk=1}else if(this.hold>0){brk=1;if(sp<.15)this.hold-=dt}else{thr=1;this.rev=s<0}};
    if(inp.up)go(1);if(inp.down)go(-1);if(!inp.up&&!inp.down)this.hold=0;
    if(!inp.up&&!inp.down&&Math.abs(vf)<.5)this.rev=this.rev&&vf<-.05;
    this.thr=damp(this.thr,thr,thr>this.thr?5:9,dt);this.brk=damp(this.brk,brk,brk>this.brk?9:14,dt);this.hb=inp.hand;
    // direksiyon: hıza göre yumuşayan sınır. Denge denetimi (hs) yalnız frende devrede, normal dönüşe karışmaz
    const hs=smooth(12,28,sp)*this.brk,muL=mu*(1+.26*hs),rm=muL*G*.9*(1-.4*this.brk)/Math.max(sp,1),max=Math.min(.6,(1-.4*hs)*Math.atan(LW*mu*G*lerp(1.12,1,hs)/Math.max(sp*sp,1))+lerp(.018,.006,hs)),turn=()=>clamp(Math.abs(this.steer)/max);
    // frende direksiyon boştaysa araç yol yönüne toparlanır, sağa sola savrulmaz
    let off=wrapPi(this.h-p.h);if(Math.abs(off)>Math.PI/2)off=wrapPi(off+Math.PI);
    const al=vf>0&&!this.off&&!this.hb?-this.brk*off*1.8/rm*(1-Math.min(1,Math.abs(inp.steer)*10))*smooth(8,17,sp)*(1-smooth(.35,.6,Math.abs(off))):0;
    const tgt=clamp(inp.steer+fx.pull*clamp(sp/10)*(1-this.brk)+clamp(al,-.7,.7),-1,1)*max,rate=(inp.steer===0?2.6:Math.sign(tgt)!==Math.sign(this.steer)?3.2:1.7)*lerp(1,.42,clamp(sp/45));
    this.steer+=clamp(tgt-this.steer,-rate*dt,rate*dt);
    // motor, otomatik vites
    const ratio=(this.rev?3.3:GEARS[this.gear-1])*FINAL,wr=sp/WR*ratio*9.549;this.shift=Math.max(0,this.shift-dt);
    if(!this.rev&&this.shift<=0){const up=lerp(2500,5700,this.thr),dn=lerp(1250,3000,this.thr);if(wr>up&&this.gear<6&&!this.slipping){this.gear++;this.shift=.28}else if(wr<dn&&this.gear>1&&wr*GEARS[this.gear-2]/GEARS[this.gear-1]<up*.9){this.gear--;this.shift=.2}}
    this.rpm=dead?damp(this.rpm,0,4,dt):damp(this.rpm,clamp(Math.max(wr,850+this.thr*(this.gear===1?1500:350)),850,6500),12,dt);
    let drive=dead||wr>6450?0:this.thr*torque(this.rpm)*ratio*.88/WR*(this.shift>0?.25:1)*lerp(.55,1,smooth(0,.3,this.hp))*fx.pow;if(this.rev){drive=-drive*.7;if(vf<-11)drive=0}
    const eb=this.thr<.05&&!dead?Math.sign(vf)*Math.min(sp*60,520):0;
    // dikey yükler
    const h=.5,lt=M*this.ax*h/LW,Nf=Math.max(500,M*G*B/LW-lt),Nr=Math.max(500,M*G*A/LW+lt);
    const grade=(p.g*Math.cos(this.h-p.h))||0,sg=Math.sign(vf),near=clamp(sp/.2);
    // ABS: fren kuvveti dingil yüküyle dağılır, tekerlek kilitlenmez; durmaya yakın ivme a0'a yumuşar
    const soft=(F,a0,v0)=>lerp(Math.min(F,M*(a0+G*Math.abs(grade))),F,smooth(0,v0,V))*near;
    const rb=.8*(1-.8*turn()),bt=soft(this.brk*Math.min(M*mu*G*1.12,mu*1.2*(.93*Nf+rb*Nr)),1.6,2.8),sh=.93*Nf/(.93*Nf+rb*Nr),bf=bt*sh,br=bt*(1-sh)+(this.hb?soft(Nr*mu*.75,1.2,4.5):0);
    const slide=this.hb?0:Math.min(1,Math.abs(vl)/Math.max(sp,4));
    const maxR=Nr*mu;this.slipping=Math.abs(drive)>maxR*1.02;let Fxr=clamp(drive,-maxR*.95,maxR*.95)-sg*br,Fxf=-sg*bf;
    const rFx=clamp(Math.abs(Fxr)/(maxR*1.02)),latR=Math.sqrt(1-rFx*rFx*.8)*(this.hb?.5:1),latF=Math.sqrt(1-Math.pow(clamp(Math.abs(Fxf)/(Nf*mu*1.05)),2)*.6);
    const dir=vf<0?-1:1,want=Math.sign(this.steer)*Math.min(Math.abs(vf*Math.tan(this.steer)/LW),rm*turn())*dir;
    const af=this.steer*dir-Math.atan2(vl+this.r*A,Math.max(sp,1.2)),ar=-Math.atan2(vl-this.r*B,Math.max(sp,1.2)),py=(a,D)=>D*Math.sin(1.45*Math.atan(9.5*a));
    // yan kayarak dururken lastik tutuşu da kademeli
    const side=(this.hb?1:this.brk)*smooth(this.hb?.1:.35,this.hb?.5:.75,Math.abs(vl)/Math.max(V,.15)),ls=lerp(1,lerp(.16,1,smooth(0,this.hb?9:5,V)),side);
    const Fyf=py(af,Nf*muL*latF*ls),Fyr=py(ar,Nr*muL*1.06*latR*ls);
    const roll=sp>.05?sg*(140+(this.off?260:0)+(p.dirt||0)*(180+sp*12)+Math.max(0,this.off?sp*14:sp*3)+fx.drag*(250+28*sp)):0,drag=.44*vf*sp;
    let axl=(Fxr+Fxf*Math.cos(this.steer)-Fyf*Math.sin(this.steer)*dir-roll-drag-eb)/M-G*grade*(this.off?.7:1),ayl=(Fyr+Fyf*Math.cos(this.steer))/M;
    if(sp<.25&&!thr&&(this.hb||brk||Math.abs(grade)<.025))axl=-vf*7;
    const rd=(A*Fyf*Math.cos(this.steer)-B*Fyr)/IZ;
    // denge denetimi: sapma hızı direksiyonun istediğine çekilir; el freni bunu büyük ölçüde kapatır
    const rr=want+Math.sign(vl)*dir*Math.max(0,slide-.07)*4,esc=clamp((rr-this.r)*lerp(3,16,Math.max(hs,this.brk))*(this.hb?.12:this.brk),-lerp(5,14,hs),lerp(5,14,hs))*smooth(4,10,sp);
    vf+=(axl+this.r*vl)*dt;vl+=(ayl-this.r*vf)*dt;this.r+=(rd+esc)*dt;this.r*=1-dt*.35;
    // düşük hızda kinematik model
    const kb=(1-smooth(1.5,5,this.hb?V:sp))*(1-side);if(kb>0){const rk=vf*Math.tan(this.steer)/LW,q=lerp(kb,1-Math.exp(-kb*14*dt),this.hb?1:this.brk);this.r=lerp(this.r,rk,q);vl=lerp(vl,rk*B,q)}
    if(side>0&&V<1.5&&!thr)this.r*=1-side*3*dt;
    this.h=wrapPi(this.h+this.r*dt);const F=[Math.sin(this.h),Math.cos(this.h)],Lf=[F[1],-F[0]];this.vx=F[0]*vf+Lf[0]*vl;this.vz=F[1]*vf+Lf[1]*vl;this.x+=this.vx*dt;this.z+=this.vz*dt;
    this.ax=damp(this.ax,axl,10,dt);this.ay=damp(this.ay,ayl,10,dt);this.vf=vf;this.vl=vl;this.spin+=vf/WR*dt;const v0=this.v;this.v=Math.hypot(this.vx,this.vz);
    if(v0>=.15&&this.v<.15&&(brk||this.hb))this.pv-=.06*sg; // durunca gövde yaylanıp yerleşir
    this.slip=clamp((Math.max(Math.abs(af),Math.abs(ar))-.11)*5)*clamp(this.v/6)+(this.hb&&this.v>3?.6:0)+(this.slipping&&!this.off?.3:0);
    if(this.fuel>0&&this.hp>0)this.fuel=Math.max(0,this.fuel-(Math.abs(vf)*dt*.00148*(.55+.75*this.thr)+dt*.0006));
    this.fwdRoad=this.vx*Math.sin(p.h)+this.vz*Math.cos(p.h);
  }
  pose(dt,road,pasif){ // zemin ve gövde salınımı (düşük kare hızında titremesin diye alt adımlı)
    const F=[Math.sin(this.h),Math.cos(this.h)],l=[F[1],-F[0]],gy=(a,b)=>{const x=this.x+F[0]*a+l[0]*b,z=this.z+F[1]*a+l[1]*b,q=road.project(x,z,this.s,8);return groundY(road,x,z,q)};
    const fl=gy(A,.75),fr=gy(A,-.75),rl=gy(-B,.75),rr=gy(-B,-.75);this.wy=[fl,fr,rl,rr];if(dt<=0||pasif)return;const y=(fl+fr+rl+rr)/4;
    this.gp=damp(this.gp,Math.atan2((rl+rr)/2-(fl+fr)/2,LW),14,dt);this.gr=damp(this.gr,Math.atan2((fl+rl)/2-(fr+rr)/2,1.5),14,dt);
    const surf=Math.max(this.road?.dirt||0,(this.road?.cob||0)*.7),bump=surf&&!this.off?Math.sin(this.spin*2.1)*Math.sin(this.spin*.37+1)*.009*surf*clamp(this.v/6):this.off?Math.sin(this.x*3.1+this.z*2.3)*.012*clamp(this.v/8):0,vib=(this.care?.fx.vib||0)*Math.sin(this.spin)*.02*clamp(this.v/8); // inik lastik titretir
    for(let n=Math.max(1,Math.ceil(dt/.012)),h=Math.min(dt,.1)/n;n--;){
      this.vy+=((y-this.y)*190-this.vy*22)*h;this.y+=this.vy*h;
      this.pv+=((-this.ax*.0052-this.pitch)*95-this.pv*6)*h;this.pitch+=this.pv*h+(bump+vib)*h*8;
      this.rv+=((this.ay*.0085-this.roll)*95-this.rv*9)*h;this.roll+=this.rv*h+vib*h*8;
    }
    if(Math.abs(this.y-y)>.5){this.y=lerp(this.y,y,.5);this.vy=0}
  }
}
// --- yönlü kutu çarpışması: kutu {x,z,h,hw,hl}; daire {x,z,r} ---
export function hit(a,b){
  const fa=[Math.sin(a.h),Math.cos(a.h)],la=[fa[1],-fa[0]];
  if(b.r!==undefined){const dx=b.x-a.x,dz=b.z-a.z,u=dx*la[0]+dz*la[1],v=dx*fa[0]+dz*fa[1],cu=clamp(u,-a.hw,a.hw),cv=clamp(v,-a.hl,a.hl),du=u-cu,dv=v-cv,q=Math.hypot(du,dv);if(q>=b.r)return null;
    let nu,nv,dep;if(q>1e-4){nu=-du/q;nv=-dv/q;dep=b.r-q}else{const ex=a.hw-Math.abs(u),ez=a.hl-Math.abs(v);if(ex<ez){nu=-Math.sign(u)||1;nv=0;dep=ex+b.r}else{nu=0;nv=-Math.sign(v)||1;dep=ez+b.r}}
    return{nx:nu*la[0]+nv*fa[0],nz:nu*la[1]+nv*fa[1],dep,px:a.x+cu*la[0]+cv*fa[0],pz:a.z+cu*la[1]+cv*fa[1]}}
  const dx=a.x-b.x,dz=a.z-b.z,R=a.hl+a.hw+b.hl+b.hw;if(dx*dx+dz*dz>R*R)return null;
  const fb=[Math.sin(b.h),Math.cos(b.h)],lb=[fb[1],-fb[0]];let best=null;
  for(const n of[la,fa,lb,fb]){const c=dx*n[0]+dz*n[1],ra=a.hw*Math.abs(la[0]*n[0]+la[1]*n[1])+a.hl*Math.abs(fa[0]*n[0]+fa[1]*n[1]),rb=b.hw*Math.abs(lb[0]*n[0]+lb[1]*n[1])+b.hl*Math.abs(fb[0]*n[0]+fb[1]*n[1]),o=ra+rb-Math.abs(c);if(o<=0)return null;if(!best||o<best.dep){const s=c<0?-1:1;best={dep:o,nx:n[0]*s,nz:n[1]*s}}}
  const pts=[],cor=(o,f,l)=>[[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>[o.x+l[0]*o.hw*i+f[0]*o.hl*j,o.z+l[1]*o.hw*i+f[1]*o.hl*j]),ins=(q,o,f,l)=>Math.abs((q[0]-o.x)*l[0]+(q[1]-o.z)*l[1])<=o.hw+.05&&Math.abs((q[0]-o.x)*f[0]+(q[1]-o.z)*f[1])<=o.hl+.05;
  for(const q of cor(a,fa,la))if(ins(q,b,fb,lb))pts.push(q);for(const q of cor(b,fb,lb))if(ins(q,a,fa,la))pts.push(q);
  if(pts.length){best.px=pts.reduce((s,q)=>s+q[0],0)/pts.length;best.pz=pts.reduce((s,q)=>s+q[1],0)/pts.length}else{best.px=(a.x+b.x)/2;best.pz=(a.z+b.z)/2}return best}
// itme çöz; c ve o: {x,z,vx,vz,r,mass,I}, o null ise sabit engel. Dönen: c'nin ve o'nun hız değişimi
export function resolve(c,k,o,e=.18){
  c.x+=k.nx*k.dep;c.z+=k.nz*k.dep;const rx=k.px-c.x,rz=k.pz-c.z,ox=o?k.px-o.x:0,oz=o?k.pz-o.z:0;
  // h artışı +z'den +x'e: hız = w*(rz,-rx)
  const cvx=c.vx+c.r*rz-(o?o.vx+o.r*oz:0),cvz=c.vz-c.r*rx-(o?o.vz-o.r*ox:0),vn=cvx*k.nx+cvz*k.nz;if(vn>=0)return{dv:0,vn};
  const ca=rz*k.nx-rx*k.nz,cb=oz*k.nx-ox*k.nz,im=1/c.mass+ca*ca/c.I+(o?1/o.mass+cb*cb/o.I:0),j=-(1+e)*vn/im;
  c.vx+=j/c.mass*k.nx;c.vz+=j/c.mass*k.nz;c.r+=ca*j/c.I;
  const tx=-k.nz,tz=k.nx,vt=cvx*tx+cvz*tz,jt=clamp(-vt*c.mass*.3,-j*.28,j*.28);c.vx+=jt/c.mass*tx;c.vz+=jt/c.mass*tz;
  let odv=0;if(o){odv=j/o.mass;o.vx-=j/o.mass*k.nx;o.vz-=j/o.mass*k.nz;o.r=clamp(o.r-cb*j/o.I,-5,5)}
  c.r=clamp(c.r,-5,5);return{dv:j/c.mass,odv,vn}}
