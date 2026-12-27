// Yol gösterme: ekranın üstündeki 3 boyutlu ok, hedef halkası, sokak haritası ve direksiyona başkası geçince arabayı süren kılavuz.
import {YEREL} from './dil.js';
import {T,V} from './geo.js';
import {DS,W} from './road.js';
import {LIGHT} from './kasaba.js';
import {clamp,damp,wrapPi} from './util.js';
const far=D=>D>=1000?(D/1000).toLocaleString(YEREL,{minimumFractionDigits:1,maximumFractionDigits:1})+' km':Math.max(0,Math.round(D/10)*10)+' m',$=i=>document.getElementById(i);
export class Yon{
  constructor(g){this.g=g;this.to=null;this.r=null;this.t=0;this.a=0;this.k=0;
    const s=new T.Shape();for(const[i,[x,y]]of[[0,1.7],[1,.45],[.4,.45],[.4,-1.6],[-.4,-1.6],[-.4,.45],[-1,.45]].entries())i?s.lineTo(x,y):s.moveTo(x,y);s.closePath();
    const G=new T.ExtrudeGeometry(s,{depth:.34,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2}).translate(0,0,-.17).rotateX(-Math.PI/2);
    this.sc=new T.Scene();this.m=new T.Mesh(G,new T.MeshStandardMaterial({color:'#ffb020',roughness:.38,metalness:.15,emissive:'#6a3a00',emissiveIntensity:.55}));const o=new T.Mesh(G,new T.MeshBasicMaterial({color:'#17120a',side:T.BackSide}));o.scale.set(1.09,1.25,1.07);this.m.add(o);this.sc.add(this.m,new T.HemisphereLight('#ffffff','#a87830',1.6));const L=new T.DirectionalLight('#fff',2.4);L.position.set(-2,5,3);this.sc.add(L);
    this.cm=new T.PerspectiveCamera(28,1.5,.1,30);this.cm.position.set(0,5.4,6.2);this.cm.lookAt(0,-.05,.12);
    // hedefte yerde halka, üstünde inip kalkan ok
    const M=new T.MeshBasicMaterial({color:'#ffb020',transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide,fog:false});this.ring=new T.Group();this.ring.add(new T.Mesh(new T.RingGeometry(.94,1,56).rotateX(-Math.PI/2),M));this.pin=new T.Mesh(G,this.m.material);this.pin.rotation.x=-Math.PI/2;this.ring.visible=false;g.scene.add(this.ring,this.pin)}
  get p(){const{walk:w,car:c}=this.g;return w.mode==='out'?{x:w.x,z:w.z,h:w.yaw,s:w.s,foot:true}:{x:c.x,z:c.z,h:c.h,s:c.s}}
  // hedef: {x,z,ad,r,yaya}; null: yön gösterilmez
  hedef(t){this.to=t;this.t=0;this.r=null;this.ring.visible=this.pin.visible=!!t&&!t.gizli;if(t){const N=this.g.road,y=N.gy(t.x,t.z,N.project(t.x,t.z));this.ring.position.set(t.x,y+.07,t.z);this.ring.scale.setScalar(Math.min(t.r||6,6));this.py=y+(t.yaya?2.5:3.4)}}
  uzak(x,z){return this.g.road.route(this.p,{x,z}).len}
  update(dt){const g=this.g,p=this.p,t=this.to;if(!t){this.txt='';return}
    // yaya ve hedef uzaksa önce arabaya
    const D=Math.hypot(t.x-p.x,t.z-p.z),c=g.car,toCar=p.foot&&!t.yaya&&D>95&&!t.hep;this.car=toCar;this.D=D;
    if((this.t-=dt)<=0){this.t=.6;this.r=g.road.route(p,t)}const R=this.r;let ax,az;
    if(toCar){ax=c.x;az=c.z}else if(p.foot||D<26||R.pts.length<3){ax=t.x;az=t.z}
    else{ // rotada ilerideki nokta
      let i=0,b=1e9;for(let k=0;k<R.pts.length&&R.pts[k].u<140;k++){const q=Math.hypot(R.pts[k].x-p.x,R.pts[k].z-p.z);if(q<b){b=q;i=k}}this.i=i;const L=R.pts[i].u+clamp(14+Math.abs(c.v)*1.3,16,38);while(i<R.pts.length-1&&R.pts[i].u<L)i++;ax=R.pts[i].x;az=R.pts[i].z}
    const e=g.cam.matrixWorld.elements,H=Math.atan2(-e[8],-e[10]),want=wrapPi(Math.atan2(ax-p.x,az-p.z)-H);this.a=wrapPi(this.a+wrapPi(want-this.a)*(1-Math.exp(-7*dt)));this.k+=dt;
    this.m.rotation.y=this.a;this.m.position.y=Math.sin(this.k*3)*.05;this.pin.position.set(t.x,this.py+Math.sin(this.k*3)*.22,t.z);this.pin.rotation.z=this.k*1.4;{const s=t.yaya?.32:.7;this.pin.scale.setScalar(s)}this.ring.visible=!t.gizli&&D<170&&D>1.2;this.pin.visible=this.ring.visible&&D>(t.yaya?1.6:9);
    const u0=R.pts[this.i||0]?.u||0,n=R.turns.find(q=>q.at>u0-4);this.len=p.foot?D:Math.max(D,R.len-u0);
    this.txt=toCar?'Arabaya bin':p.foot?far(D):R.rev&&D>40?'Geri dön':n&&n.at-u0<170?(n.at-u0<18?'Şimdi ':far(n.at-u0)+' sonra ')+n.text:far(this.len)}
  // ana görüntüden sonra çizilir; yeri #ok kutusundan okunur
  draw(ren,on){const b=$('ok');b.hidden=!(on=on&&!!this.to);if(!on)return;const r=b.getBoundingClientRect();if(!r.width)return;const y=innerHeight-r.bottom,A=ren.autoClear,S=ren.shadowMap.autoUpdate;ren.autoClear=false;ren.shadowMap.autoUpdate=false;ren.setScissorTest(true);ren.setScissor(r.left,y,r.width,r.height);ren.setViewport(r.left,y,r.width,r.height);ren.clearDepth();ren.render(this.sc,this.cm);ren.setScissorTest(false);ren.setViewport(0,0,innerWidth,innerHeight);ren.autoClear=A;ren.shadowMap.autoUpdate=S}
  // --- harita: sokaklar, rota, işyerleri ---
  map(hud,x,w,h,stroke,STOP){const g=this.g,N=g.road,p=this.p,R=[420,1500,220][hud.zoom],k=h*.72/R,cx=w/2,cy=h*.62,sn=Math.sin(p.h),cs=Math.cos(p.h),P=(X,Z)=>{const a=X-p.x,b=Z-p.z;return[cx-(a*cs-b*sn)*k,cy-(a*sn+b*cs)*k]},far=(X,Z)=>Math.abs(X-p.x)+Math.abs(Z-p.z)>R*2.2;
    x.clearRect(0,0,w,h);x.lineCap=x.lineJoin='round';const st=hud.zoom===1?6:3;
    for(const[c,add]of[['#0b0d1090',8],['#ffffffb8',0]]){x.strokeStyle=c;for(const e of N.edges){if(far(N.pts[(e.i0+e.i1)>>1].x,N.pts[(e.i0+e.i1)>>1].z)&&e.len<R*2)continue;x.lineWidth=(e.tur==='cadde'?13:8)*(hud.zoom===1?.6:1)+add;x.beginPath();for(let i=e.i0;;i=Math.min(e.i1,i+st)){const q=N.pts[i];x.lineTo(...P(q.x,q.z));if(i===e.i1)break}x.stroke()}}
    for(const n of Object.values(N.nodes))if(n.k==='ring'&&!far(n.x,n.z)){x.fillStyle='#5f8f4e';x.beginPath();x.arc(...P(n.x,n.z),Math.max(4,9*k),0,7);x.fill()}
    if(this.to&&this.r&&!this.car){x.strokeStyle='#ffb340';x.lineWidth=10;x.beginPath();x.moveTo(...P(p.x,p.z));for(const q of this.r.pts)if(q.u>=(this.r.pts[this.i||0]?.u||0))x.lineTo(...P(q.x,q.z));x.stroke()}
    const pin=(X,Z,c,ic,r)=>{const q=P(X,Z);if(q[0]<-20||q[0]>w+20||q[1]<-20||q[1]>h+20)return;x.fillStyle=c;x.beginPath();x.arc(...q,r,0,7);x.fill();if(ic)stroke(x,ic,q[0],q[1],r*1.4,'#fff',2.4)},H='M12 4L4 11h2v8h12v-8h2z';
    for(const t of N.stops)pin(t.o.x,t.o.z,(STOP[t.type]||STOP.rest)[0],(STOP[t.type]||STOP.rest)[1],14);for(const t of N.stations)pin(t.o.x,t.o.z,'#2b66b1','M6 20V5h8v15M14 10h3v7h2V9l-2-2M8 8h4',14);if(N.homePos)pin(N.homePos.x,N.homePos.z,'#24885a',H,16);
    if(p.foot)pin(g.car.x,g.car.z,'#c8372d','M4 15v-3l2-5h12l2 5v3zM7 15v2M17 15v2',13);
    if(hud.zoom===2)for(const v of g.traffic.v){const q=P(v.P.x,v.P.z);x.fillStyle='#3a4048';x.beginPath();x.arc(...q,4.5,0,7);x.fill()}
    if(this.to){let q=P(this.to.x,this.to.z);const dx=q[0]-cx,dy=q[1]-h*.55,D=Math.hypot(dx,dy),m=h*.4;if(D>m)q=[cx+dx/D*m,h*.55+dy/D*m];x.fillStyle='#ffb340';x.strokeStyle='#15181b';x.lineWidth=4;x.beginPath();x.arc(q[0],q[1]-13,11,Math.PI*.85,Math.PI*2.15);x.lineTo(...q);x.closePath();x.stroke();x.fill()}
    x.beginPath();x.moveTo(cx,cy-20);x.lineTo(cx+14,cy+15);x.lineTo(cx,cy+7);x.lineTo(cx-14,cy+15);x.closePath();x.fillStyle='#fff';x.fill();x.strokeStyle='#15181b';x.lineWidth=4;x.stroke();
    const f=x.createRadialGradient(cx,h*.55,h*.3,cx,h*.55,h*.5);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');x.globalCompositeOperation='destination-in';x.fillStyle=f;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}
  // --- sürücü: rota üzerinde sağ şeritten gider, ışıkta ve öndekinin arkasında durur, hedefte park eder ---
  sur(inp,vmax=11){const g=this.g,c=g.car,R=this.r,N=g.road;Object.assign(inp,{up:0,down:0,steer:0,hand:0});if(!R||!this.to)return;const rem=this.D;
    let i=this.i||0;const u0=R.pts[i]?.u||0,look=clamp(5+Math.abs(c.v)*.75,6,15);let j=i;while(j<R.pts.length-1&&R.pts[j].u<u0+look)j++;const a=R.pts[Math.max(0,j-1)],b=R.pts[Math.max(1,j)]||R.pts[0],h=Math.atan2(b.x-a.x,b.z-a.z),n=N.nodeAt(b.x,b.z),end=R.len-u0;let X=b.x-Math.cos(h)*1.75,Z=b.z+Math.sin(h)*1.75;
    if(n?.k==='ring'){const A=Math.atan2(X-n.x,Z-n.z),me=Math.atan2(c.x-n.x,c.z-n.z),D=Math.hypot(c.x-n.x,c.z-n.z);if(D<27){const o=R.pts.find(q=>q.u>u0&&Math.hypot(q.x-n.x,q.z-n.z)>26)||b,O=Math.atan2(o.x-n.x,o.z-n.z),left=((O-me)%6.2832+6.2832)%6.2832;if(left>.55&&left<5.9){const t=me+.62;X=n.x+Math.sin(t)*14.5;Z=n.z+Math.cos(t)*14.5}}}
    if(end<22||rem<16){X=this.to.x;Z=this.to.z}
    const e=wrapPi(Math.atan2(X-c.x,Z-c.z)-c.h);inp.steer=clamp(e*2.4,-1,1);let v=vmax;
    for(let q=j;q<R.pts.length-2&&R.pts[q].u<u0+30;q++){const d=Math.abs(wrapPi(Math.atan2(R.pts[q+1].x-R.pts[q].x,R.pts[q+1].z-R.pts[q].z)-Math.atan2(R.pts[q].x-R.pts[Math.max(0,q-1)].x,R.pts[q].z-R.pts[Math.max(0,q-1)].z)));if(d>.35)v=Math.min(v,5)}
    if(Math.abs(e)>.5)v=Math.min(v,4);v=Math.min(v,Math.sqrt(Math.max(0,2*1.8*(rem-2.5))));
    for(const q of R.turns){}for(let q=i;q<R.pts.length&&R.pts[q].u<u0+45;q++){const m=N.nodeAt(R.pts[q].x,R.pts[q].z);if(m?.k==='light'&&!N.nodeAt(c.x,c.z)){const y=Math.abs(Math.sin(c.h))>.7?0:1;if(LIGHT(m,y,g.traffic.t)!=='g')v=Math.min(v,Math.sqrt(Math.max(0,2*2.5*(R.pts[q].u-u0-9))));break}}
    for(const o of g.traffic.v){const x=o.P.x-c.x,z=o.P.z-c.z,f=x*Math.sin(c.h)+z*Math.cos(c.h),l=Math.abs(x*Math.cos(c.h)-z*Math.sin(c.h));if(f>0&&f<9+c.v*1.6&&l<1.9&&Math.cos(o.P.h-c.h)>-.3)v=Math.min(v,Math.max(0,(f-6.5-o.L/2+2)*.7))}
    if(this.dur)v=0;const s=c.vf;if(s<v-.3)inp.up=clamp((v-s)*.5,.25,1);else if(s>v+.4||v<.2)inp.down=s>.25?clamp((s-v)*.35,.2,1):0;if(v<.2&&s<.4)inp.hand=1}
}
