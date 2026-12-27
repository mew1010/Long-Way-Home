import {Geo,V,T} from './geo.js';
import {UV} from './tex.js';
import {rng} from './util.js';
import {motoModel} from './riders.js';
const GL='#22303c',DK='#1b1d21',CH='#c9ced4',RIM='#c6ccd2',BK0='#0c0d10';
// Araç yönü +z; sol = +x, sağ (kaldırım) = -x
const RG=[[.88,0],[.965,.07],[.995,.25],[1,.45],[.992,.64],[.965,.79],[.915,.9],[.83,.97],[.6,1.005]];
// Farklı araç gövde profilleri: modern yuvarlak, köşeli 80'ler, yüksek arazi, geniş spor
const PROFS={
  mod:RG,
  box:[[.92,0],[.98,.06],[1,.22],[1,.55],[1,.82],[.98,.94],[.92,.99],[.68,1.002]],
  suv:[[.86,0],[.955,.08],[.995,.24],[1,.48],[1,.74],[.975,.89],[.91,.97],[.65,1.004]],
  sport:[[.91,0],[.985,.08],[1,.28],[.99,.52],[.965,.72],[.91,.88],[.81,.96],[.56,1.004]]
};
const ring=(w,y0,y1,p='mod')=>(PROFS[p]||RG).map(([a,b])=>[w*a,y0+(y1-y0)*b]);
// taşmasız eğri: z boyunca gövde kesitlerini yumuşatır
const curve=(xs,ys)=>{const n=xs.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));for(let i=0;i<n;i++)m.push(i&&i<n-1?(d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])):d[Math.min(i,n-2)]);
  return x=>{let i=0;while(i<n-2&&x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,a=t*t*(3-2*t),b=t*(1-t)*(1-t)*h,c=t*t*(t-1)*h;return ys[i]*(1-a)+ys[i+1]*a+m[i]*b+m[i+1]*c}};
const densify=(z,k=3)=>z.flatMap((a,i)=>i<z.length-1?Array.from({length:k},(_,j)=>a+(z[i+1]-a)*j/k):[a]);
const disc=(g,x,y,z,r,z2,r2,col,ex=0,n=16)=>{for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,R,Z)=>V(x+Math.cos(t)*R,y+Math.sin(t)*R,Z);g.quad(p(a,r,z),p(b,r,z),p(b,r2,z2),p(a,r2,z2),col,ex,V(x,y,z-1))}};
// oyuncu arabası farları (rig.js / playerCar bozulmaz)
const lamps=(g,o)=>{const{L,W,yl,lw=.36,lh=.17,ty=yl,tw=lw,th=lh,round}=o,f=L/2+.012,x=W/2-lw/2-.1;
  for(const s of[1,-1]){
    if(round){g.box(s*(x-.03),yl-.045,f-.05,lw+.13,.18,.05,'#121417');for(const[i,r]of[[.085,.08],[-.105,.066]]){const X=s*(x+i),Y=yl+.045;disc(g,X,Y,f+.004,r,f+.02,r*.9,CH);disc(g,X,Y,f+.02,r*.9,f-.012,r*.8,'#8d9399');disc(g,X,Y,f-.004,r*.84,f+.012,r*.5,'#e9eef2',1);disc(g,X,Y,f+.012,r*.5,f+.016,0,'#ffffff',1)}}
    else{g.box(s*x,yl-.02,f-.045,lw+.05,lh+.04,.05,'#14161a');g.box(s*(x+lw*.02),yl+.012,f-.03,lw*.9,lh*.86,.05,'#e9eef2',1);for(const k of[-.18,.16])g.box(s*(x+lw*k),yl+.012,f-.002,.008,lh*.86,.004,'#aeb4bb')}
    g.box(s*(x-lw*.7-(round?.09:0)),yl+.01,f-.03,.1,lh*.8,.04,'#d98a2b',s>0?3:4);
    const xt=W/2-tw/2-.08;g.box(s*(xt-tw*.42),ty-.02,-f+.036,tw+.36,th+.04,.05,'#17181b');g.box(s*xt,ty,-f+.03,tw,th,.05,'#8f1a16',2);g.box(s*(xt-tw*.68),ty,-f+.03,.13,th,.05,'#c77a22',s>0?3:4);g.box(s*(xt-tw*.68-.13),ty,-f+.03,.1,th,.05,'#e6e6e6',9);
    for(let i=1;i<4;i++)g.box(s*(xt-tw*.42),ty+th*i/4-.004,-f+.002,tw+.33,.008,.006,'#4a1512')}};
// plaka sacı; yazı js/plate.js'ten gelir. Dönen liste araç yerelinde plaka yerleri
const plate=(g,L,y,o=.03,dz=0)=>[1,-1].map(e=>{const z=e*(L/2+o+dz);g.box(0,y-.012,z-e*.004,.67,.164,.02,'#17181a');g.box(0,y,z+e*.004,.64,.14,.016,'#eeeee8');return[0,y+.07,z+e*.015,e>0?0:Math.PI,.64]});
// tekerlek yuvası: o ana kadarki sacı çamurluk kemeriyle keser, içine koyu davlumbaz koyar
function wells(g,ws,W,low=.3,pad=.12){const n=12,seen=new Set();for(const w of ws){if(w.inner||seen.has(w.z))continue;seen.add(w.z);const R=w.r*1.13,cy=w.r*.95,H=[[1,0,R],[-1,0,R],...Array.from({length:n},(_,i)=>{const t=(i+.5)/n*Math.PI;return[Math.cos(t),Math.sin(t),R*Math.cos(Math.PI/n/2)]})],P=g.p,N=g.n,C=g.c,E=g.e;g.p=[];g.n=[];g.c=[];g.e=[];
    const put=(v,i)=>{for(let k=1;k<v.length-1;k++)for(const q of[v[0],v[k],v[k+1]]){g.p.push(...q);g.n.push(N[i*3],N[i*3+1],N[i*3+2]);g.c.push(C[i*3],C[i*3+1],C[i*3+2]);g.e.push(E[i])}};
    const cut=(v,[a,b,c],s)=>{const d=v.map(q=>s*(a*(q[2]-w.z)+b*(q[1]-cy)-c)),o=[];v.forEach((q,i)=>{const j=(i+1)%v.length;if(d[i]>=0)o.push(q);if(d[i]*d[j]<0){const t=d[i]/(d[i]-d[j]);o.push(q.map((x,k)=>x+(v[j][k]-x)*t))}});return o};
    for(let i=0;i<E.length;i+=3){const T0=[0,1,2].map(k=>P.slice((i+k)*3,(i+k)*3+3));let v=T0;const out=[];for(const h of H){const a=cut(v,h,1);if(a.length>2)out.push(a);v=cut(v,h,-1);if(v.length<3)break}if(v.length<3)put(T0,i);else for(const a of out)put(a,i)}}
  for(const w of ws){if(w.inner)continue;const s=Math.sign(w.x),R=w.r*1.13,cy=w.r*.95,x0=s*(W/2-.004),x1=s*(W/2-w.w-(w.dual?w.w*1.15:0)-pad),K=[[R,low-cy],...Array.from({length:n+1},(_,i)=>[Math.cos(i/n*Math.PI)*R,Math.sin(i/n*Math.PI)*R]),[-R,low-cy]],q=(k,x)=>V(x,cy+k[1],w.z+k[0]);
    for(let i=0;i<K.length-1;i++){const a=K[i],b=K[i+1];g.quad(q(a,x0),q(b,x0),q(b,x1),q(a,x1),'#0d0e10',0,q([(a[0]+b[0])*3,(a[1]+b[1])*3],x0));g.tri(V(x1,cy,w.z),q(a,x1),q(b,x1),'#0a0b0c',0,V(0,cy,w.z))}}}
const tubeZ=(g,x,y,z0,z1,r,col,n=10,ex=0)=>{disc(g,x,y,z0,r,z1,r,col,ex,n);for(const[z,o]of[[z0,1],[z1,-1]])for(let i=0;i<n;i++){const p=t=>V(x+Math.cos(t/n*6.2832)*r,y+Math.sin(t/n*6.2832)*r,z);g.tri(p(i),p(i+1),V(x,y,z),col,ex,V(x,y,z+o*Math.sign(z1-z0)))}};
const ringZ=(g,x,y,z,e,r0,r1,col,ex=0,n=12)=>{for(let i=0;i<n;i++){const p=(t,r)=>V(x+Math.cos(t/n*6.2832)*r,y+Math.sin(t/n*6.2832)*r,z);g.quad(p(i,r0),p(i+1,r0),p(i+1,r1),p(i,r1),col,ex,V(x,y,z-e))}};
// uydurma özgün amblem (markasız): krom çerçeve içinde eşkenar dörtgen / çubuk
const badge=(g,x,y,z,e,r=.05)=>{ringZ(g,x,y,z,e,0,r,'#15171a',0,12);ringZ(g,x,y,z+e*.003,e,r*.78,r,CH,0,14);ringZ(g,x,y,z+e*.004,e,0,r*.52,CH,0,4)};
// çok katmanlı mercekli far (düz beyaz daire yerine çerçeve + reflektör çanağı + parlak çekirdek)
const projLamp=(g,x,y,z,r,n=12)=>{
  ringZ(g,x,y,z,1,r*.92,r*1.16,'#111316',0,n);
  ringZ(g,x,y,z+.004,1,r*.84,r*.98,CH,0,n);
  disc(g,x,y,z+.004,r*.84,z-.018,r*.45,'#7f8c98',1,n); // yumuşak reflektör halesi
  disc(g,x,y,z-.006,r*.52,z+.014,r*.28,'#cfdce6',1,n);
  ringZ(g,x,y,z+.015,1,0,r*.32,'#ffffff',1,10); // parlak mercek çekirdeği
};
// trafik arabası farları ve stopları. eye: 0 modern mercek+DRL, 1 klasik yuvarlak krom, 2 90'lar dikdörtgen, 3 ince spor/LED şerit
const eyes=(g,{L,W,yl,ty,eye=0,lw=.36,lh=.16,tw=.42,th=.16,bar=0})=>{const f=L/2,x=W/2-lw/2-.03,xt=W/2-tw/2-.03;
  for(const s of[1,-1]){const am=s>0?3:4;
    g.box(s*x,yl-.018,f-.026,lw+.038,lh+.034,.044,'#0d0f12');
    if(eye===1){
      for(const[X,r]of[[x+.072,.066],[x-.092,.054]])projLamp(g,s*X,yl+lh*.52,f+.022,r,12);
      g.box(s*(x-lw*.44),yl+.01,f-.004,.075,lh*.42,.024,'#d98a2b',am);
    }else if(eye===2){
      g.box(s*(x-.032),yl+.002,f-.01,lw-.078,lh-.006,.028,CH);
      g.box(s*(x-.032),yl+.012,f+.002,lw-.105,lh-.026,.016,'#7d8a96',1); // yumuşak reflektör arka plan
      g.box(s*(x-.032),yl+.024,f+.011,(lw-.12)*.56,lh*.42,.008,'#ffffff',1); // parlak iç odak
      for(let i=-2;i<=2;i++)g.box(s*(x-.032+i*.042),yl+.012,f+.016,.004,lh-.028,.004,'#9aa2aa');
      g.box(s*(x+lw/2-.038),yl+.004,f-.008,.072,lh-.008,.032,'#d98a2b',am);
    }else if(eye===3){
      g.box(s*x,yl+lh*.76,f+.012,lw-.01,.02,.016,'#d8e6f0',1); // ince üst DRL
      for(const X of[x+.085,x-.04])projLamp(g,s*X,yl+lh*.4,f+.016,.038,10);
      g.box(s*(x+lw*.42),yl+.018,f+.012,.065,.032,.014,'#d98a2b',am);
    }else{
      g.box(s*x,yl+.02,f+.008,lw-.02,lh-.04,.008,'#5b6269');
      for(const X of[x+.085,x-.04])projLamp(g,s*X,yl+lh*.56,f+.017,.044,12);
      g.box(s*x,yl+.004,f+.01,lw-.012,.018,.014,'#c8d8e4',1); // alt DRL şeridi
      g.box(s*(x+lw*.42),yl+.038,f+.012,.058,lh-.052,.012,'#d98a2b',am);
    }
    // arka stop grubu: koyu yuva içinde ayrı kırmızı stop/fren, ayrı sarı sinyal, ayrı beyaz geri vites
    g.box(s*xt,ty-.014,-f+.018,tw+.034,th+.028,.05,'#0f1013');
    g.box(s*(xt+.055),ty+.002,-f+.006,tw-.11,th*.56,.042,'#6b100c',2); // dış yakut yuva
    g.box(s*(xt+.055),ty+.022,-f-.013,tw-.14,th*.22,.012,'#ff3824',2); // parlak fren/stop çekirdeği
    g.box(s*(xt+.055),ty+th*.60,-f+.006,tw-.11,th*.36,.042,'#d48022',am); // üst sarı sinyal bölmesi
    g.box(s*(xt-tw/2+.055),ty+.004,-f+.006,.098,th*.48,.042,'#edf2f5',9); // alt iç beyaz geri vites
    g.box(s*(xt-tw/2+.055),ty+th*.54,-f+.006,.098,th*.42,.042,'#7c1410',2); // iç arka sis/park
    g.box(s*xt,ty+th*.57,-f-.016,tw+.01,.008,.006,'#17181b'); // bölme çıtası
  }
  if(bar)g.box(0,ty+th*.24,-f-.01,W-tw*2-.02,.024,.014,'#b01e18',2); // tam en arka ışık şeridi
};
function wheels(L,W,r,f,b,w=.22){return[[W/2-w/2+.02,f],[-W/2+w/2-.02,f],[W/2-w/2+.02,b],[-W/2+w/2-.02,b]].map(([x,z],i)=>({x,z,r,w,front:i<2}))}
const pair=(z,W,r=.5,w=.3,front=false)=>[{x:W/2-w/2,z,r,w,front},{x:-W/2+w/2,z,r,w,front}];
// çift arka tekerlek (ağır vasıta arka dingilleri: dış + iç lastik)
const dualPair=(z,W,r=.5,w=.24)=>[
  {x:W/2-w/2,z,r,w,dual:1},{x:W/2-w*1.62,z,r,w,inner:1},
  {x:-W/2+w/2,z,r,w,dual:1},{x:-W/2+w*1.62,z,r,w,inner:1}
];
function arches(g,ws,W,lip='#ffffff',open=0,exLip=5){for(const w of ws){if(w.inner)continue;const s=Math.sign(w.x),n=12;for(let i=0;i<n;i++){const a=i/n*Math.PI,b=(i+1)/n*Math.PI,R=w.r*1.13,x=s*(W/2+.006);{const q=(t,r,X)=>V(X,w.r*.95+Math.sin(t)*r,w.z+Math.cos(t)*r),c=V(0,w.r,w.z),X=s*(W/2+.022);g.quad(q(a,R,X),q(b,R,X),q(b,R*1.11,s*(W/2-.01)),q(a,R*1.11,s*(W/2-.01)),lip,exLip,c);g.quad(q(a,R,X),q(b,R,X),q(b,R,s*(W/2-.05)),q(a,R,s*(W/2-.05)),'#121316',0,q((a+b)/2,R*3,X))}if(!open)g.tri(V(x,w.r*.95,w.z),V(x,w.r*.95+Math.sin(a)*R,w.z+Math.cos(a)*R),V(x,w.r*.95+Math.sin(b)*R,w.z+Math.cos(b)*R),'#121316',0,V(0,w.r,w.z))}}}
// sac çerçeve, fitil, saydam cam. A,B alt; C,D üst; I iç yüz, o iç merkez, th çerçeve kalınlığı
export const pane=(g,I,o,A,B,C,D,off,ix=.09,iy=.12,th=0)=>{const mix=(p,q,t)=>p.clone().lerp(q,t),p=(u,v)=>mix(mix(A,B,u),mix(D,C,u),v),r=(x,y)=>[p(x,y),p(1-x,y),p(1-x,1-y*.8),p(x,1-y*.8)],K=[A,B,C,D],S=r(ix*.45,iy*.55),N=r(ix,iy),O=S.map(v=>v.clone().add(off)),G=N.map(v=>v.clone().addScaledVector(off,.5)),w=A.clone().add(C).sub(o),tk=v=>th?v.clone().addScaledVector(off,-th/off.length()):v,mid=A.clone().add(C).multiplyScalar(.5);
  for(let k=0;k<4;k++){const j=(k+1)%4;g.quad(K[k],K[j],S[j],S[k],'#ffffff',5,o);g.quad(S[k],S[j],O[j],O[k],'#101215',0,o);g.quad(O[k],O[j],G[j],G[k],'#101215',0,o);I.quad(tk(K[k]),tk(K[j]),tk(N[j]),tk(N[k]),'#34302d',0,w);if(th){g.quad(K[k],K[j],tk(K[j]),tk(K[k]),'#ffffff',5,mid);I.quad(N[k],N[j],tk(N[j]),tk(N[k]),'#1b1918',0,mix(N[k],N[j],.5).lerp(mid,-1))}}g.quad(...G,GL,15,o)};
function cabin(g,c,W,yb,H,roofCol,roofEx,opt={}){ // c=[arka alt,arka üst,ön üst,ön alt]
  const wb=W/2*.9,wt=W/2*(opt.tw||.72),[a,b,d,e]=c,o=V(0,(yb+H)/2,(a+e)/2),P=(x,y,z)=>V(x,y,z);
  {const nx=8,nz=5,q=(i,j)=>{const u=i/nx*2-1,v=j/nz*2-1;return V(wt*u,H+.055*(1-Math.pow(Math.abs(u),3))*(1-Math.pow(Math.abs(v),3)),(b+d)/2+(d-b)/2*v)};for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)g.quad(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),roofCol,roofEx,V(0,-9,0))}
  const I=opt.cab||g,mix=(p,q,t)=>p.clone().lerp(q,t),win=(...a)=>pane(g,I,o,...a);
  const n=opt.win||2;if(!opt.rig)for(const s of[1,-1]){const A=P(s*wb,yb,a),B=P(s*wb,yb,e),C=P(s*wt,H,d),D=P(s*wt,H,b);for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n;win(mix(A,B,u),mix(A,B,v),mix(D,C,v),mix(D,C,u),V(s*.012,.003,0),.06,.1)}}
  win(P(wb,yb,e),P(-wb,yb,e),P(-wt,H,d),P(wt,H,d),V(0,.01,.012),.06,.07);win(P(wb,yb,a),P(-wb,yb,a),P(-wt,H,b),P(wt,H,b),V(0,.01,-.012),.08,.11);
  // sileceklerin iki kolu, ön camın dibinde
  {const q=(u,v)=>mix(mix(P(wb,yb,e),P(-wb,yb,e),u),mix(P(wt,H,d),P(-wt,H,d),u),v).add(V(0,.02,.026));for(const[u,t]of[[.28,.6],[.6,.92]]){const A=q(u,.05),B=q(t,.1);g.quad(A,B,B.clone().add(V(0,.016,-.008)),A.clone().add(V(0,.016,-.008)),'#0e0f11',0,o)}}
  if(opt.rwiper){const q=(u,v)=>mix(mix(P(wb,yb,a),P(-wb,yb,a),u),mix(P(wt,H,b),P(-wt,H,b),u),v).add(V(0,.015,-.022));const A=q(.5,.08),B=q(.2,.16);g.quad(A,B,B.clone().add(V(0,.015,.006)),A.clone().add(V(0,.015,.006)),'#0e0f11',0,o)}
  if(opt.rig)return;const X=wt*.98,c0='#47413c',c1='#5a5149';I.quad(P(-X,H-.03,b),P(X,H-.03,b),P(X,H-.03,d),P(-X,H-.03,d),'#9b9388',0,V(0,9,0));I.quad(P(-wb,yb+.026,a),P(wb,yb+.026,a),P(wb,yb+.026,e),P(-wb,yb+.026,e),'#252321',0,V(0,-9,0));
  const zf=d-.62,top=H-yb;for(const s of[1,-1]){I.box(s*.36,yb,zf,.46,top*.42,.13,c0,0,.86,.7);I.box(s*.36,yb+top*.47,zf-.01,.23,top*.26,.09,c1,0,.85,.8)}if(b<zf-.5)I.box(0,yb,Math.max(a+.42,b-.05),wb*1.6,top*.3,.14,c0,0,.95,.6);
  I.box(0,yb,e-.3,wb*1.8,.05,.34,'#262423',0,.96,.7);I.box(.36,yb,e-.44,.3,.12,.12,'#262423',0,.8,.6);
  // gece içerisi zifiri siyah delik olmasın diye çok hafif konsol ışığı
  if(!opt.cab&&!opt.oyuncu){I.box(.36,yb+.04,e-.42,.2,.05,.04,'#6b583e',6);I.box(0,yb+.03,e-.35,.18,.04,.04,'#4f6678',6)}
}
const seatOf=(o,yb)=>{const zf=o.c[2]-.62,b=o.c[1];return{x:.36,y:o.H-.035,z:zf+.17,belt:yb,rear:b<zf-.5&&!o.rig?Math.max(o.c[0]+.42,b-.05)+.2:undefined}};
// trafik arabasının parçaları: aralıklar, kollar, aynalar, ızgara, tampon, egzoz, anten
function detail(g,o){const{L,W,H,h,yl,trunk,belt,clear,c,r,f,b,body,strip}=o,BK='#0b0c0d',RR=r*1.13*1.15,cy=r*.95;
  const sx=(z,y)=>{const R=body(z);for(let i=0;i<R.length-1;i++)if(y<=R[i+1][1])return R[i][0]+(R[i+1][0]-R[i][0])*Math.max(0,(y-R[i][1])/(R[i+1][1]-R[i][1]));return R.at(-1)[0]},S=(s,z,y,e)=>V(s*(sx(z,y)+e),y,z);
  const patch=(s,z0,z1,y0,y1,col,ex,e=.008,n=4,m=1)=>{for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=z0+(z1-z0)*i/n,d=z0+(z1-z0)*(i+1)/n,p=y0+(y1-y0)*j/m,q=y0+(y1-y0)*(j+1)/m;g.quad(S(s,a,p,e),S(s,d,p,e),S(s,d,q,e),S(s,a,q,e),col,ex,V(0,p,a))}};
  const line=(s,P,w=.011)=>{for(let i=0;i<P.length-1;i++){const[a,p]=P[i],[d,q]=P[i+1],l=Math.hypot(d-a,q-p),n=Math.max(1,Math.ceil(l/.16)),u=-(q-p)/l*w/2,v=(d-a)/l*w/2;for(let k=0;k<n;k++){const A=a+(d-a)*k/n,B=p+(q-p)*k/n,C=a+(d-a)*(k+1)/n,D=p+(q-p)*(k+1)/n;g.quad(S(s,A+u,B+v,.005),S(s,C+u,D+v,.005),S(s,C-u,D-v,.005),S(s,A-u,B-v,.005),BK,0,V(0,B,A))}}};
  const top=belt-.045,sill=clear+.13,zf=Math.min(c[3]-.14,f-RR-.02),two=o.win!==1&&!o.door2,zm=(c[0]+c[3])/2-.1,ze=two?Math.max(c[0]+.3,b-.05):zm-.12,arc=t=>[b+Math.cos(t)*RR,cy+Math.sin(t)*RR],t0=Math.acos(Math.max(-1,Math.min(1,(ze-b)/RR))),rear=ze-b<RR?[[ze,top],...Array.from({length:6},(_,i)=>arc(t0*(1-i/5))),[b+RR,sill]]:[[ze,top],[ze,sill]];
  for(const s of[1,-1]){line(s,[[zf,top],[zf,sill],[rear.at(-1)[0],sill],...rear.slice(0,-1).reverse()]);if(two)line(s,[[zm,top],[zm,sill]]);
    for(const z of two?[zm+.15,ze+.14]:[ze+.16]){patch(s,z-.09,z+.09,belt-.17,belt-.115,'#141517',0,.003,2);const x=sx(z,belt-.14);g.box(s*(x+.02),belt-.15,z,.018,.024,.17,o.chrome?CH:'#ffffff',o.chrome?0:5);for(const k of[-.075,.075])g.box(s*(x+.008),belt-.148,z+k,.02,.02,.016,'#141517');g.box(s*(x+.004),belt-.148,z+.11,.006,.02,.02,CH)}
    // yan çıta, marşpiyel, bel çizgisi
    patch(s,b+RR+.04,f-RR-.04,clear+.24,clear+(o.clad?.33:.28),o.chrome?CH:'#18191c',0,.014,5);
    g.box(s*(W/2-.012),clear-.015,(f+b)/2,.055,o.clad?.14:.1,f-b-2*RR+.04,'#18191c');
    if(o.step)g.box(s*(W/2+.055),clear-.02,(f+b)/2,.14,.045,f-b-2*RR+.05,'#25272b');
    if(o.chrome)patch(s,c[0]+.05,c[3]-.05,belt-.035,belt-.022,CH,0,.012,5);
    // ayna: ayak, gövde, cam, sinyal
    const mz=c[3]-.26,mx=W/2*.9;g.box(s*(mx+.05),belt+.005,mz,.14,.03,.06,'#141517');g.box(s*(mx+.16),belt+.025,mz+.01,.2,.135,.11,o.clad?DK:'#ffffff',o.clad?0:5,.9,.6);g.box(s*(mx+.16),belt+.038,mz-.05,.18,.108,.012,'#0e0f11');g.box(s*(mx+.16),belt+.046,mz-.056,.162,.092,.006,CH);g.box(s*(mx+.175),belt+.07,mz+.056,.13,.014,.01,'#d98a2b',s>0?3:4);
    // köşeyi dönen far ve stop
    patch(s,h-.15,h,yl+.01,yl+.11,'#8d9aa6',1,.012,2,3);patch(s,-h,-h+.1,trunk-.39,trunk-.27,'#7c1510',2,.012,2,3)}
  {const s=-1,z=Math.max(-h+.28,b-.3);line(s,[[z-.075,belt-.22],[z+.075,belt-.22],[z+.075,belt-.09],[z-.075,belt-.09],[z-.075,belt-.22]],.007)}
  strip(-W*.4,W*.4,h-.27,h-.26,BK,0,1);strip(-W*.41,W*.41,c[3]+.035,c[3]+.075,'#141517',0,1);
  const zb=-h-.004,tl=(x0,x1,y0,y1)=>g.quad(V(x0,y0,zb),V(x1,y0,zb),V(x1,y1,zb),V(x0,y1,zb),BK,0,V(0,y0,0));tl(-W*.4,W*.4,trunk-.45,trunk-.44);for(const s of[1,-1]){tl(s*W*.4-.005,s*W*.4+.005,trunk-.45,trunk-.16);if(c[0]>-h+.35)strip(s*W*.4-.005,s*W*.4+.005,-h+.05,c[0]-.03,BK,0,3)}
  // ızgara: özgün desenler (dikey, yatay, petek/ince)
  const gw=W*(o.eye===1?.39:o.eye===3?.44:.42),gy=yl-.035,gh=o.tallG?.24:.175,G=(x,y,w,q,z,col)=>g.box(x,y,z,w,q,.02,col);G(0,gy,gw,gh,h,'#070809');for(const y of[gy,gy+gh-.014])G(0,y,gw,.014,h+.018,o.clad?'#2a2d32':CH);for(const s of[1,-1])G(s*(gw/2-.007),gy,.014,gh,h+.018,o.clad?'#2a2d32':CH);
  if(o.vert)for(let i=1;i<10;i++)G(-gw/2+i*gw/10,gy+.014,.013,gh-.028,h+.011,o.clad?'#3b3f46':CH);
  else for(let i=1;i<5;i++)G(0,gy+i*gh/5-.006,gw-.028,.012,h+.011,o.chrome?CH:'#34383d');
  badge(g,0,gy+gh/2,h+.034,1,.052);badge(g,0,trunk-.3,-h-.012,-1,.042);
  // tampon: alt hava girişi, sis farı, reflektör, arazi koruma plakası
  const bz=h+.103;for(const e of[1,-1])g.box(0,clear-.03,e*(h-.01),W*.84,.07,.18,'#141517');
  if(o.clad)for(const e of[1,-1])g.box(0,clear-.025,e*(h+.055),W*.52,.09,.08,'#a3aab0'); // ön-arka karter/koruma plakası
  if(o.diffuser){g.box(0,clear-.02,-h-.045,W*.76,.11,.12,'#141518');for(let i=-2;i<=2;i++)g.box(i*W*.13,clear-.015,-h-.095,.02,.09,.05,'#23262b')}
  if(o.pushbar){for(const s of[1,-1])g.box(s*.36,clear+.08,h+.16,.06,.48,.06,'#181a1e');for(const y of[clear+.24,clear+.46])g.box(0,y,h+.17,.82,.045,.045,'#181a1e')}
  for(const s of[1,-1]){const x=s*W*.345,y=clear+.13;ringZ(g,x,y,bz,1,0,.06,'#0d0e10',0,10);ringZ(g,x,y,bz+.004,1,.04,.05,CH,0,10);ringZ(g,x,y,bz+.005,1,0,.04,'#d8e2e8',1,10);g.box(x,clear+.1,-bz,.16,.035,.012,'#a01c15',2)}
  if(!o.chrome)for(const e of[1,-1])g.box(0,clear+.005,e*bz,W*.7,.05,.012,'#141517');
  for(const x of o.pipe||[-W*.27]){tubeZ(g,x,clear-.025,-h+.05,-h-.13,.035,CH,8);ringZ(g,x,clear-.025,-h-.133,-1,0,.027,'#050506',0,8)}
  if(!o.taxi&&!o.police){const z=c[1]+.16;if(o.chrome)g.quad(V(W*.36,belt,c[3]+.1),V(W*.36+.007,belt,c[3]+.1),V(W*.36+.004,belt+.75,c[3]-.12),V(W*.36,belt+.75,c[3]-.12),CH,0,V(0,belt,0)).quad(V(W*.36,belt,c[3]+.1),V(W*.36,belt,c[3]+.107),V(W*.36,belt+.75,c[3]-.113),V(W*.36,belt+.75,c[3]-.12),CH,0,V(0,belt,0));else g.box(0,H+.045,z,.035,.06,.16,'#17181a',0,.4,.35)}
  eyes(g,{L,W:W*.925,yl,ty:trunk-.41,eye:o.eye,lh:o.eye===3?.1:.13,lw:Math.min(o.lw||.36,(W*.925-gw)/2-.05),bar:o.bar});
  return plate(g,L,clear+.045,.095)}
export function car(o){
  const g=new Geo(),N=!o.rig&&!o.cab&&!o.oyuncu,{L,W,H,hood,belt,trunk=belt,clear=.24,c,r=.32,f=L*.31,b=-L*.29,roof='#ffffff'}=o,h=L/2;
  const roofEx=o.roofEx!==undefined?o.roofEx:(N?16:5),prof=N?(o.prof||'mod'):'mod';
  const st=[[-h,.93,trunk-.15],[-h+.1,.975,trunk-.03],[-h+.45,1,trunk],[c[0],1,belt],[c[3],1,belt],[h-.75,.99,hood],[h-.16,.97,hood-.06],[h,.925,hood-.17]];
  const zs=st.map(s=>s[0]),fk=curve(zs,st.map(s=>s[1])),fy=curve(zs,st.map(s=>s[2])),f0=curve(zs,st.map((s,i)=>i==0||i==7?clear+.1:clear)),body=z=>ring(W/2*fk(z),f0(z),fy(z),prof);
  const ws=wheels(L,W,r,f,b,o.ww);ws.forEach(w=>w.k=o.rim||0);g.loft(densify(zs).map(z=>({z,ring:body(z)})),'#ffffff',5);wells(g,ws,W,clear+.02,o.rig?-.01:.12);
  // kapı, kaput ve bagaj aralıkları
  if(o.rig)for(const z of[c[3]-.16,(c[0]+c[3])/2-.12,...(o.win===1?[]:[c[0]+.34])]){const A=body(z-.007),B=body(z+.007);for(const s of[1,-1])for(let k=1;k<6;k++)g.quad(V(s*(A[k][0]+.004),A[k][1],z-.007),V(s*(A[k+1][0]+.004),A[k+1][1],z-.007),V(s*(B[k+1][0]+.004),B[k+1][1],z+.007),V(s*(B[k][0]+.004),B[k][1],z+.007),'#0e0f11',0,V(0,A[k][1],z))}
  const strip=(x0,x1,z0,z1,col,ex=0,n=6)=>{for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n,b=z0+(z1-z0)*(i+1)/n,y=z=>fy(z)+.012;g.quad(V(x0,y(a),a),V(x1,y(a),a),V(x1,y(b),b),V(x0,y(b),b),col,ex,V(0,-9,0))}};
  for(const s of[1,-1])strip(s*W*.4-.006,s*W*.4+.006,c[3]+.04,h-.3,'#0e0f11');
  cabin(g,c,W,belt-.02,H,roof,roofEx,o);
  arches(g,ws,W,o.clad?'#1b1d21':'#ffffff',1,o.clad?0:5);
  const bc=o.chrome?CH:o.clad?'#222428':N?'#ffffff':'#2a2d31',bx5=N&&!o.chrome&&!o.clad?5:0;
  for(const e of[1,-1]){const pr=[[-.02,-.06],[.045,0],[.05,.07],[.04,.13],[-.02,.165]],bx=(u,k)=>{const a=Math.abs(u),q=Math.max(0,a-.8)/.2;return V(Math.sign(u)*W/2*(Math.min(a,.8)*1.03+.2*Math.sin(q*1.4)*1.03),clear+.04+pr[k][1],e*(h+.05+pr[k][0]-.36*q*q*q))},n=14,ctr=V(0,clear+.1,0);
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i/n*2-1,b=(i+1)/n*2-1;g.quad(bx(a,k),bx(b,k),bx(b,k+1),bx(a,k+1),bc,bx5,ctr)}
    for(let i=0;i<n;i++){const a=i/n*2-1,b=(i+1)/n*2-1,t=e*.16;g.quad(bx(a,4),bx(b,4),bx(b,4).add(V(0,0,-t)),bx(a,4).add(V(0,0,-t)),bc,bx5,V(0,-9,0))}}
  const yl=hood-(N?.34:.31);let plates;
  if(!N){g.box(0,yl-.01,h-.02,W*.5,.17,.05,'#0d0e10');for(let i=0;i<5;i++)g.box(0,yl+.008+i*.031,h+.004,W*.48,.008,.014,o.grille?CH:'#3a3d41');if(o.grille){g.box(0,yl-.02,h,W*.53,.014,.05,CH);g.box(0,yl+.165,h,W*.53,.014,.05,CH);g.box(0,yl+.045,h+.015,.1,.07,.015,CH)}for(const s of[1,-1])g.box(s*(W/2-.004),clear+.33,(c[0]+c[3])/2,.022,.035,c[3]-c[0]+.5,o.chrome?CH:'#1d1f22');for(const s of[1,-1])g.box(s*.19,clear+.075,h+.105,.045,.1,.03,'#17181a');g.box(0,trunk-.2,-h-.012,.05,.05,.02,CH);
  lamps(g,{L,W:W*.94,yl,lw:o.lw||.34,ty:trunk-.36,tw:o.tw2||.34,th:.16,round:o.grille});plates=[];
  for(const s of[1,-1]){if(!o.rig){g.box(s*(W/2+.07),belt+.02,c[3]-.28,.16,.13,.1,'#ffffff',5);g.box(s*(W/2+.07),belt+.035,c[3]-.335,.135,.1,.012,'#9fb4c4')}g.box(s*(W/2+.005),clear+.02,(f+b)/2,.03,.07,(f-b)-2*r*1.2,'#24262a');if(o.rig)continue;g.box(s*W/2*.985,belt-.14,-.35,.03,.035,.16,CH);if(o.win!==1)g.box(s*W/2*.985,belt-.14,.55,.03,.035,.16,CH)}}
  else plates=detail(g,{...o,L,W,H,h,yl,trunk,belt,clear,c,r,f,b,body,f0,fy,fk,strip});
  if(o.stripe)for(const x of[-.22,.22])strip(x-.12,x+.12,c[3]+.05,h-.22,'#efeadc');
  if(o.rails){const rl=c[2]-c[1]-.24,rz=(c[1]+c[2])/2,rx=W/2*(o.tw||.72)*.82;for(const s of[1,-1]){g.box(s*rx,H+.06,rz,.035,.035,rl,DK);for(const q of[-rl*.42,0,rl*.42])g.box(s*rx,H+.01,rz+q,.03,.06,.07,DK)}}
  if(o.rack){const rl=Math.min(1.6,c[2]-c[1]-.15),rz=(c[1]+c[2])/2;for(const x of[-.48,.48])g.box(x,H+.04,rz,.04,.06,rl,DK);g.box(0,H+.1,rz,1.02,.26,rl*.75,'#8a5a34');g.box(.15,H+.36,rz+.08,.56,.18,.68,'#3c6e71')}
  if(o.spare){g.tube(0,trunk+.02,-h-.14,r*.92,o.ww||.24,14,'#191b1e');g.tube(0,trunk+.02,-h-.14,r*.55,(o.ww||.24)+.02,12,CH)}
  if(o.taxi){g.box(0,H+.04,.1,.52,.17,.22,'#ffe9a0',6);g.box(0,H+.02,.1,.56,.03,.24,DK);for(const s of[1,-1])for(let i=0;i<9;i++)g.box(s*(W/2+.006),belt-.3,-1.3+i*.3,.015,.09,.15,'#17181a')}
  if(o.police){g.box(0,H+.02,0,1.06,.04,.24,DK);g.box(.29,H+.06,0,.46,.12,.21,'#1d4ed8',6);g.box(-.29,H+.06,0,.46,.12,.21,'#c81e1e',6);g.box(0,H+.06,0,.14,.11,.2,'#eef2f6');for(const s of[1,-1])g.box(s*(W/2+.006),belt-.36,0,.015,.14,L*.8,'#1e3a8a')}
  if(o.spoiler){g.box(0,trunk+(o.lip?.04:.2),-h+.26,W*.9,.045,o.lip?.16:.28,'#ffffff',5);if(!o.lip)for(const s of[1,-1])g.box(s*.6,trunk-.02,-h+.26,.05,.22,.12,DK)}
  if(o.bed){const bz=(-h+c[0])/2,bl=c[0]+h;g.box(0,belt-.02,bz-.02,W*.8,.04,bl*.88,'#1f2124');for(const s of[1,-1])g.box(s*W*.44,belt,bz,.1,.18,bl*.95,'#ffffff',5);g.box(0,belt,-h+.08,W*.88,.18,.1,'#ffffff',5);
    if(o.rollbar){const z0=c[0]-.12,z1=c[0]-.68;for(const s of[1,-1]){g.cyl(s*W*.4,belt+.15,z0,.032,.032,H-belt-.18,8,DK);g.quad(V(s*W*.4,H-.05,z0),V(s*W*.4,H-.1,z0),V(s*W*.4,belt+.15,z1),V(s*W*.4,belt+.2,z1),DK,0,V(0,H,z0))}g.tube(0,H-.05,z0,.032,W*.8,8,DK)}
    if(o.load){g.box(.2,belt+.02,-h+.68,.76,.46,.76,'#9a6b3f');g.box(-.42,belt+.02,-h+.86,.48,.34,.58,'#5a7d4a')}}
  if(o.pipe&&!N)for(const x of o.pipe)g.tube(x,clear+.02,-h-.03,.05,.05,6,'#777');
  const canRack=N&&!o.taxi&&!o.police&&!o.rack&&!o.bed&&!o.spoiler&&!o.spare&&(c[2]-c[1])>.85;
  return{seat:o.cab?null:seatOf(o,belt),geo:g,plates,wheels:ws,L,W,H:H+(o.rack?.46:0),lampY:yl,mass:o.mass||1300,beacon:o.beacon,
    canRack,roofY:H+.05,roofZ:(c[1]+c[2])/2,roofW:W*(o.tw||.72)*.74,roofL:Math.max(.75,c[2]-c[1]-.22),
    lodSpec:{k:'car',L,W,H,hood,belt,trunk,clear,c,tw:o.tw||.72,yl,bed:o.bed,taxi:o.taxi,police:o.police,spare:o.spare,spoiler:o.spoiler}}}

// --- Ortak ağır/ticari gövde yardımcıları ---
function boxBody(g,z0,z1,W,y0,y1,col,ex=5,r=.14){const w=W/2;g.loft([[z0,.955],[z0+r,1],[z1-r,1],[z1,.955]].map(([z,k])=>({z,ring:[[w*k*.96,y0],[w*k,y0+.1],[w*k,y1-r],[w*k-r,y1]]})),col,ex)}
// açık camlı üst kabin pencere paneli (aEx=15 + 4 kenar ince fitil; arkayı kapatmaz!)
const winQuad=(g,A,B,C,D,ctr)=>{g.quad(A,B,C,D,GL,15,ctr)};
function frameWin(g,A,B,C,D,ctr,bx=.05,by=.06){
  const mp=(u,v)=>A.clone().lerp(B,u).lerp(D.clone().lerp(C,u),v);
  const O=[A,B,C,D],I=[mp(bx,by),mp(1-bx,by),mp(1-bx,1-by),mp(bx,1-by)];
  for(let k=0;k<4;k++){const j=(k+1)%4;g.quad(O[k],O[j],I[j],I[k],'#101215',0,ctr)}
  g.quad(...I,GL,15,ctr);
}
// arka: bölünmüş stoplar (kırmızı stop, ayrı sarı sinyal, ayrı beyaz geri vites), plaka, reflektör şeridi, paçalıklar
function rear(g,z,W,y=.78,flap=W>2.15){
  for(const s of[1,-1]){const x=s*(W/2-.32);
    g.box(x,y-.02,z-.01,.56,.2,.05,'#0f1013');
    g.box(s*(W/2-.16),y+.01,z-.022,.2,.14,.045,'#6b100c',2);
    g.box(s*(W/2-.16),y+.04,z-.044,.16,.07,.008,'#ff3824',2); // stop çekirdeği
    g.box(s*(W/2-.36),y+.01,z-.022,.14,.14,.045,'#d48022',s>0?3:4); // ayrı sarı sinyal
    g.box(s*(W/2-.51),y+.01,z-.022,.11,.14,.045,'#edf2f5',9); // ayrı beyaz geri vites
    for(const k of[.06,.12])g.box(x,y+k,z-.048,.52,.006,.006,'#18191c');
    if(flap){g.box(s*(W/2-.32),.15,z+.24,.56,.58,.025,'#111215');g.box(s*(W/2-.32),.2,z+.226,.48,.055,.006,'#e4e4de')}
  }
  g.box(0,y-.03,z-.02,.64,.16,.03,'#101113');
  g.box(0,y-.32,z+.04,W*.96,.12,.11,'#272a2e'); // arka alt koruma tamponu
  for(let i=0;i<8;i++)g.box((i-3.5)*W*.94/8,y-.305,z-.018,W*.94/8,.085,.012,i%2?'#eceae2':'#b8221a',i%2?0:2);
  return[[0,y+.05,z-.042,Math.PI,.6]]}
// yan reflektör şeridi, yan koruma barı ve turuncu yan işaret lambaları
const sideTape=(g,x,y,z0,z1)=>{for(let z=z0,i=0;z<z1-.1;z+=.5,i++)for(const s of[1,-1])g.box(s*x,y,z+.22,.012,.052,.42,i%2?'#eceae2':'#b8221a')};
const sideGuard=(g,W,z0,z1,y=.48)=>{const l=z1-z0,m=(z0+z1)/2;if(l<.6)return;for(const s of[1,-1]){for(const dy of[0,.2])g.box(s*(W/2-.06),y+dy,m,.04,.09,l,'#9ea4aa');for(let z=z0+.3;z<z1-.2;z+=Math.max(1.2,l/3))g.box(s*(W/2-.16),y-.02,z,.24,.34,.045,DK);for(let z=z0+.5;z<z1-.3;z+=2.2)g.box(s*(W/2+.015),y+.34,z,.022,.042,.11,'#e89624',6)}};
// sarı tekerlek takozu + tutucu
const chocks=(g,x,y,z)=>{g.box(x,y,z,.14,.18,.42,'#23262b');for(const dz of[-.11,.11])g.box(x+Math.sign(x)*.04,y+.02,z+dz,.16,.13,.15,'#e5b31a',0,.65,.3)};
// arka kapı mandalları ve dikey kilit milleri
const rearDoors=(g,z,W,y0,y1,rods=4)=>{g.box(0,y0,z-.008,.014,y1-y0,.01,BK0);const xs=rods===4?[-.62,-.18,.18,.62]:[-.22,.22];
  for(const x of xs){g.box(x,y0+.06,z-.028,.028,y1-y0-.12,.028,CH);for(const y of[y0+.32,(y0+y1)/2,y1-.32])g.box(x,y,z-.036,.06,.05,.04,'#4d5258');g.box(x+Math.sign(x)*.04,y0+.55,z-.048,.11,.035,.03,DK)}
  for(const s of[1,-1])g.box(s*(W/2-.16),y0-.08,z-.032,.18,.1,.07,'#17181b')}; // lastik rampa takozları
const straps=(g,x,y0,y1,z0,z1,n)=>{for(let i=0;i<=n;i++)for(const s of[1,-1]){const z=z0+(z1-z0)*i/n;g.box(s*x,y0,z,.01,y1-y0,.028,'#5b6066');g.box(s*(x+.01),y0+.06,z,.024,.13,.072,CH)}for(const s of[1,-1])g.box(s*x,y1,(z0+z1)/2,.022,.05,z1-z0+.18,'#8d9399')};

// --- Konturlu ve içi görünür ağır kamyon/tır kabini ---
function truckCab(g,z,W,H,col=5,wz=z-1.05,opt={}){
  const w=W/2,z0=z-(opt.len||1.98),yb=opt.yb||1.56,wtop=w*.91,wt=w*.88;
  // alt gövde (eğimli ön, pahlı yan köşeler)
  g.loft([[z0,.94],[z0+.16,1],[z-.24,1],[z-.05,.97],[z,.92]].map(([Z,k])=>({z:Z,ring:[[w*k*.94,.52],[w*k,.66],[w*k,yb-.12],[w*k*.965,yb]]})),'#ffffff',col);
  // üst kabin çerçevesi: tavan kubbesi, arka duvar, köşe direkleri (pencereler boş -> aEx=15 cam arkasından kabin içi görünür!)
  g.loft([[z0,.94],[z0+.18,1],[z-.35,1],[z-.1,.95]].map(([Z,k])=>({z:Z,ring:[[wtop*k,H-.28],[wtop*k*.96,H-.08],[wtop*k*.78,H+.02]]})),'#ffffff',col);
  g.box(0,yb,z0+.12,W*.96,H-yb-.22,.22,'#ffffff',col); // kabin arka duvarı
  for(const s of[1,-1]){ // ön A-direkleri ve arka B-direkleri
    g.quad(V(s*w*.96,yb,z-.06),V(s*w*.96,yb,z-.24),V(s*wtop*.97,H-.26,z-.38),V(s*wtop*.97,H-.26,z-.16),'#ffffff',col,V(0,yb,z-.5));
    g.quad(V(s*w*.96,yb,z-.06),V(s*w*.84,yb,z-.04),V(s*wtop*.84,H-.26,z-.15),V(s*wtop*.97,H-.26,z-.16),'#ffffff',col,V(0,yb,z-.5));
    g.box(s*(w-.06),yb,z0+.46,.14,H-yb-.24,.56,'#ffffff',col);
  }
  const ws=pair(wz,W,opt.wr||.5,opt.ww||.3,true);wells(g,ws,W,.52);arches(g,ws,W,'#202226',1,0);
  // iç kabin: taban, konsol, direksiyon, iki yüksek koltuk, hafif gece konsol ışığı
  g.box(0,yb-.06,(z0+z)/2,W*.86,.08,z-z0-.26,'#1f1e1d');
  g.box(0,yb-.02,z-.38,W*.84,.16,.38,'#262524');
  g.box(.52,yb+.1,z-.42,.34,.08,.16,'#6e5838',6); // hafif gösterge ışığı
  g.cyl(.52,yb+.15,z-.58,.18,.18,.03,10,DK); // direksiyon
  for(const s of[1,-1]){g.box(s*.52,yb-.04,z-.98,.48,.62,.14,'#3c3a39');g.box(s*.52,yb+.58,z-1.0,.28,.22,.1,'#4d4945')}
  g.box(0,H-.32,(z0+z)/2,W*.82,.04,z-z0-.35,'#7f7970'); // tavan döşemesi
  // ön cam (içi görünür aEx=15 + ince fitil çerçevesi + 3 silecek)
  const ctr=V(0,(yb+H)/2,z-.8);
  frameWin(g,V(w*.90,yb,z-.03),V(-w*.90,yb,z-.03),V(-wt,H-.26,z-.16),V(wt,H-.26,z-.16),ctr,.04,.06);
  for(const x of[-.58,.02,.58])g.quad(V(x,yb+.06,z+.01),V(x+.03,yb+.06,z+.01),V(x+.34,yb+.52,z-.05),V(x+.31,yb+.52,z-.05),BK0,0,ctr);
  // yan camlar (içi görünür aEx=15 + ince fitil)
  for(const s of[1,-1])frameWin(g,V(s*(w-.002),yb+.02,z-.25),V(s*(w-.002),yb+.02,z0+.74),V(s*wtop*.975,H-.28,z0+.74),V(s*wtop*.975,H-.28,z-.38),ctr,.05,.06);
  // güneşlik + tavan işaret lambaları
  g.box(0,H-.32,z+.02,W*.92,.1,.26,'#22252a',0,1,.55);
  for(const x of[-.82,-.28,.28,.82])g.box(x,H-.01,z-.26,.13,.048,.055,'#f0a030',6);
  // kapı çizgileri, basamaklar, tutamaklar, çift bölmeli kamyon aynaları, çok katmanlı farlar
  for(const s of[1,-1]){const x=s*(w+.004);
    for(const q of[-.22,-1.32])g.box(x,.92,z+q,.01,H-1.22,.014,BK0);
    g.box(x,.92,z-.77,.01,.014,1.1,BK0);g.box(s*(w+.026),1.36,z-1.15,.03,.036,.2,CH);
    // gömme alüminyum kabin basamakları (2 kademe) + tutamaklar
    g.box(s*(w-.04),.54,z-.64,.12,.38,.52,'#14161a');
    for(const sy of[.59,.78])g.box(s*(w+.005),sy,z-.64,.08,.025,.46,CH);
    for(const q of[-.26,-.84])g.box(s*(w+.048),1.44,z+q,.024,.88,.024,CH);
    // dev dikiz aynaları (ana ayna + alt geniş açı ayna + kol)
    g.box(s*(w+.11),H-.56,z-.06,.24,.03,.03,DK);g.box(s*(w+.11),1.58,z-.06,.22,.028,.028,DK);
    g.box(s*(w+.22),1.58,z-.04,.2,.66,.13,DK);g.box(s*(w+.22),1.82,z-.108,.17,.38,.01,CH);g.box(s*(w+.22),1.64,z-.108,.17,.14,.01,CH);
    // mercekli tampon farı + ayrı sarı sinyal + sis farı
    g.box(s*(w-.34),.62,z+.02,.5,.26,.06,'#0d0f12');
    for(const X of[w-.22,w-.44])projLamp(g,s*X,.75,z+.055,.076,12);
    g.box(s*(w-.07),.65,z+.03,.075,.21,.055,'#d98a2b',s>0?3:4);
    projLamp(g,s*(w-.42),.44,z+.072,.048,10);
  }
  // ön kaldırım aynası (sağ üst)
  g.box(-(w+.06),H-.32,z+.14,.22,.11,.14,DK);
  // ızgara + özgün amblem + tampon basamağı
  g.box(0,.94,z-.01,W*.68,.56,.04,CH);g.box(0,.96,z,W*.66,.52,.04,'#08090b');
  for(let i=0;i<6;i++)g.box(0,1.0+i*.082,z+.026,W*.64,.024,.032,i%2?'#44484e':CH);
  badge(g,0,1.26,z+.052,1,.095);
  g.box(0,.34,z-.02,W*1.02,.3,.18,'#ffffff',col);g.box(0,.34,z+.07,W*.54,.1,.025,BK0);g.box(0,.46,z+.075,.64,.16,.02,BK0);
  // yakıt deposu + şeritler + hava tüpleri + sarı takoz
  if(!opt.noTank){const Z=z0-.48;
    for(const s of[1,-1]){tubeZ(g,s*(w-.32),.70,Z+.46,Z-.62,.26,'#aeb4bb',12);for(const q of[.26,-.36])tubeZ(g,s*(w-.32),.70,Z+q+.025,Z+q-.025,.268,DK,12);g.cyl(s*(w-.32),.95,Z+.12,.05,.05,.05,8,DK)}
    chocks(g,w-.22,.56,z0-1.28);
  }
  // tavan havalı kornaları
  if(!opt.noHorn){tubeZ(g,-.38,H+.06,z-.35,z-.82,.034,CH,8);disc(g,-.38,H+.06,z-.2,.082,z-.35,.034,CH,0,10);tubeZ(g,-.18,H+.06,z-.4,z-.82,.028,CH,8);disc(g,-.18,H+.06,z-.28,.066,z-.4,.028,CH,0,10)}
  return{fp:[[0,.54,z+.09,0,.6]],ws}}

// --- Panelvan / dolmuş / minibüs konturlu ön burun ve camlı kabin ---
function vanNose(g,z0,z1,W,H,opt={}){
  const w=W/2,yb=opt.yb||1.22,h=z1;
  // alt kaporta: yuvarlatılmış yanlar ve eğimli kısa burun (arka gövdeyle dikişsiz k=1)
  g.loft([[z0,1,yb],[z1-.78,.995,yb],[z1-.18,.95,1.02],[z1,.89,.86]].map(([z,k,y])=>({z,ring:ring(w*k,.32,y,'suv')})),'#ffffff',5);
  // üst kabin çerçevesi + saydam ön ve yan camlar (içerisi görünür!)
  const wTop=w*.86,zf=z1-.78,zr=z1-1.52;
  g.loft([[zr,.98],[zf-.12,1],[zf+.06,.95]].map(([z,k])=>({z,ring:[[wTop*k,H-.18],[wTop*k*.94,H-.04],[wTop*k*.76,H+.03]]})),'#ffffff',opt.roofEx??16);
  const ctr=V(0,(yb+H)/2,zf-.4);
  for(const s of[1,-1]){ // A-direkleri
    g.quad(V(s*w*.94,yb,zf+.06),V(s*w*.94,yb,zf-.1),V(s*wTop*.96,H-.16,zf-.56),V(s*wTop*.96,H-.16,zf-.42),'#ffffff',5,ctr);
    g.quad(V(s*w*.94,yb,zf+.06),V(s*w*.82,yb,zf+.08),V(s*wTop*.82,H-.16,zf-.4),V(s*wTop*.96,H-.16,zf-.42),'#ffffff',5,ctr);
    // ön kapı camı (içi görünür aEx=15 + ince fitil)
    frameWin(g,V(s*w*.965,yb,zf-.08),V(s*w*.965,yb,zr),V(s*wTop*.965,H-.16,zr),V(s*wTop*.965,H-.16,zf-.56),ctr,.05,.06);
  }
  // ön cam (içi görünür aEx=15 + ince fitil + silecekler)
  frameWin(g,V(w*.86,yb,zf+.06),V(-w*.86,yb,zf+.06),V(-wTop*.9,H-.16,zf-.42),V(wTop*.9,H-.16,zf-.42),ctr,.045,.06);
  for(const x of[-.48,.12])g.quad(V(x,yb+.08,zf+.09),V(x+.03,yb+.08,zf+.09),V(x+.36,yb+.22,zf-.02),V(x+.33,yb+.22,zf-.02),BK0,0,ctr);
  // iç kabin: konsol, direksiyon, koltuklar, hafif gece ışığı
  g.box(0,yb-.06,zf-.45,W*.84,.08,1.1,'#22201f');g.box(0,yb-.02,zf-.18,W*.82,.14,.32,'#282625');
  g.box(.42,yb+.06,zf-.24,.24,.06,.08,'#6c5838',6);g.cyl(.42,yb+.12,zf-.36,.16,.16,.03,10,DK);
  for(const s of[1,-1]){g.box(s*.42,yb-.04,zf-.74,.44,.54,.13,'#3e3b3a');g.box(s*.42,yb+.5,zf-.76,.22,.18,.09,'#524d49')}
  // ızgara, tampon, farlar, aynalar
  g.box(0,.68,h,W*.42,.18,.025,'#070809');for(let i=0;i<4;i++)g.box(0,.7+i*.042,h+.012,W*.4,.012,.014,i%3?'#3a3d41':CH);badge(g,0,.78,h+.03,1,.052);
  g.box(0,.34,h-.03,W*.96,.22,.18,'#23262a');
  for(const s of[1,-1]){
    g.box(s*(w+.03),yb+.08,zf-.28,.16,.032,.05,DK);g.box(s*(w+.14),yb+.02,zf-.28,.16,.28,.1,DK);g.box(s*(w+.14),yb+.04,zf-.333,.135,.24,.008,CH);
    projLamp(g,s*W*.33,.45,h+.072,.046,10);
  }
}

// --- Otobüs / Midibüs inşa edici (düz kutu değil: kavisli burun, ayrı cam panelleri, bagaj kapakları, klima, içi görünür koltuk+yolcu, okunur LED tabela) ---
function buildCoach({L,W,H,wf,wb,nWin,doors,busFirm=1}){
  const g=new Geo(),h=L/2,w=W/2,yb=1.42,yt=H-.56,ctr=V(0,2.1,0);
  const ws=[...pair(wf,W,.5,.3,true),...dualPair(wb,W,.5,.24)];
  // 1) Alt gövde eteği (kavisli burun, pahlı köşeler, hafif bombeli yanlar)
  const skSt=[[-h,.95,yb-.06],[-h+.18,.99,yb],[-h+.55,1,yb],[h-.75,1,yb],[h-.24,.985,yb-.05],[h,.935,yb-.16]];
  g.loft(skSt.map(([z,k,y])=>({z,ring:[[w*k*.94,.34],[w*k,.5],[w*k,y-.12],[w*k*.98,y]]})),'#ffffff',5);
  wells(g,ws,W,.34);arches(g,ws,W,'#1f2226',1,0);ws.forEach(q=>q.k=3);
  // 2) Üst tavan tacı + kavisli ön alın (düz 90 derece kutu değil, ön cam tepesiyle hizalı!)
  const rfSt=[[-h,.93],[-h+.25,.98],[-h+.7,1],[h-.75,1],[h-.32,.97],[h-.15,.92]];
  g.loft(rfSt.map(([z,k])=>({z,ring:[[w*k*.97,yt],[w*k*.94,H-.24],[w*k*.84,H-.05],[w*k*.55,H+.04]]})),'#ffffff',16);
  // 3) Köşe sütunları ve yan cam ara direkleri (pencereler gerçek boşluk -> içerisi görünür!)
  const zRear=-h+.22,zFront=h-.26,span=zFront-zRear;
  g.box(0,yb,-h+.12,W*.96,yt-yb+.04,.22,'#ffffff',5); // arka duvar alt/yan çerçeve
  for(const s of[1,-1]){
    // ön kavisli A-direği
    g.quad(V(s*w*.97,yb-.05,h-.18),V(s*w*.97,yb,h-.4),V(s*w*.94,yt+.04,h-.46),V(s*w*.94,yt+.04,h-.24),'#ffffff',5,ctr);
    g.quad(V(s*w*.97,yb-.05,h-.18),V(s*w*.86,yb-.08,h-.06),V(s*w*.84,yt+.02,h-.14),V(s*w*.94,yt+.04,h-.24),'#ffffff',5,ctr);
    // arka köşe direği
    g.box(s*(w-.12),yb,-h+.28,.24,yt-yb+.04,.38,'#ffffff',5);
    // yan cam direkleri ve ayrı saydam cam panelleri
    const step=(span-.4)/nWin;
    for(let i=0;i<=nWin;i++){
      const z=zRear+.2+i*step;
      g.box(s*(w-.04),yb,z,.09,yt-yb+.04,.095,'#16191e'); // koyu pencere arası sütun
      if(i<nWin){
        const a=z+.05,b=z+step-.05;
        winQuad(g,V(s*(w-.01),yb+.03,a),V(s*(w-.01),yb+.03,b),V(s*(w-.035),yt-.02,b),V(s*(w-.035),yt-.02,a),ctr);
      }
    }
    // alt cam fitili ve üst cam fitili
    g.box(s*(w-.015),yb,0,.05,.045,span,'#121418');
    g.box(s*(w-.03),yt-.02,0,.05,.045,span,'#121418');
  }
  // 4) Otobüs içi: zemin, koridor, sürücü, sıralı koltuklar, yolcu silüetleri ve gece yumuşak tavan aydınlatması!
  g.box(0,yb-.12,0,W*.86,.08,L-.9,'#2c2e33'); // kabin tabanı
  g.box(0,yt-.05,0,W*.82,.04,L-1.1,'#969084'); // tavan döşemesi
  g.box(0,yt-.08,-.1,W*.26,.025,L-2.0,'#9e7f52',6); // gece yumuşak sıcak kabin tavan ışığı!
  for(const s of[1,-1])g.box(s*(w-.34),yt-.22,-.2,.32,.06,L-1.8,'#4f5258'); // üst bagaj rafları
  // sürücü konsolu ve koltuğu
  g.box(0,yb-.18,h-.65,W*.82,.22,.46,'#24262b');g.box(.55,yb+.02,h-.68,.38,.08,.16,'#6e5a3b',6);
  g.cyl(.58,yb+.08,h-.86,.2,.2,.03,10,DK);g.box(.58,yb-.06,h-1.22,.48,.68,.16,'#3a4250');
  // koltuk sıraları + serpiştirilmiş yolcu silüetleri
  const rows=Math.max(4,nWin-1);
  for(let i=0;i<rows;i++){
    const zr=-h+1.2+i*((L-3.2)/Math.max(1,rows-1));
    for(const s of[1,-1]){
      g.box(s*(w-.52),yb-.08,zr,.74,.58,.14,'#3e4c64'); // çiftli koltuk sırtlığı
      g.box(s*(w-.32),yb+.5,zr,.26,.16,.1,'#c6c2b8'); // başlık kılıfı (camdan net okunur)
      g.box(s*(w-.72),yb+.5,zr,.26,.16,.1,'#c6c2b8');
      if((i*3+(s>0?1:0))%3===0){ // yolcu baş + omuz silüeti
        const px=s*(w-.34);
        g.box(px,yb+.18,zr+.14,.34,.36,.18,(i%2?'#4a3e38':'#374a58'));
        g.blob(px,yb+.68,zr+.14,.11,.13,.11,'#c89c7e',1,0);
      }
    }
  }
  // 5) Ön panoramik cam (içi görünür aEx=15 + ince fitil) + pantograf silecekler + okunur LED güzergâh tabelası yuvası
  frameWin(g,V(w*.88,yb-.08,h-.05),V(-w*.88,yb-.08,h-.05),V(-w*.84,yt+.04,h-.17),V(w*.84,yt+.04,h-.17),ctr,.035,.045);
  for(const x of[-.74,.32])g.quad(V(x,yb+.02,h-.01),V(x+.035,yb+.02,h-.01),V(x+.46,yb+.64,h-.06),V(x+.425,yb+.64,h-.06),BK0,0,ctr);
  // LED güzergâh tabelası yuvası (alnın hemen önünde, yazı plate.js firm=3 ile gelir — düz sarı dikdörtgen YOK!)
  const signY=yt+.19,signZ=h-.145;
  g.box(0,signY-.155,signZ,1.62,.31,.06,'#0d0f12');
  // 6) Sağ yan (-x) yolcu kapıları (camlı çift kanat + krom tutamak + basamak), bagaj kapakları, yan çıta ve işaret lambaları
  for(const z of doors){
    g.box(-w-.008,.42,z,.024,yt-.42,1.02,'#101215');
    for(const q of[-.24,.24]){g.box(-w-.02,.52,z+q,.022,yt-.6,.43,GL,10);g.box(-w-.034,1.05,z+q*.35,.024,.65,.024,CH)}
    g.box(-w+.04,.44,z,.14,.1,.94,'#6b583a',6); // basamak ışığı
  }
  const nLug=Math.max(3,Math.floor((wf-wb-2.2)/1.12));
  for(const s of[1,-1]){
    for(let i=0;i<nLug;i++){
      const z=wb+1.25+i*1.12;if(s<0&&doors.some(d=>Math.abs(d-z)<.95))continue;
      g.box(s*(w+.004),.46,z,.01,.72,.014,BK0);g.box(s*(w+.004),.46,z+1.08,.01,.72,.014,BK0);
      g.box(s*(w+.004),1.18,z+.54,.01,.014,1.08,BK0);g.box(s*(w+.016),.96,z+.54,.022,.032,.15,CH); // bagaj kapağı mandalı
    }
    g.box(s*(w+.008),1.26,-.2,.016,.065,L*.78,CH); // yan gövde çıtası
    for(let z=-h+1.2;z<h-1;z+=2.4)g.box(s*(w+.012),.48,z,.018,.04,.1,'#e89624',6); // yan işaret lambaları
    // uzun otobüs aynaları (tavşan kulağı kol)
    g.quad(V(s*(w-.22),yt+.14,h-.16),V(s*(w-.22),yt+.19,h-.16),V(s*(w+.18),yt-.08,h+.26),V(s*(w+.18),yt-.13,h+.26),DK,0,V(0,yt,h));
    g.box(s*(w+.18),yt-.68,h+.24,.19,.62,.13,DK);g.box(s*(w+.18),yt-.62,h+.17,.16,.52,.01,CH);
    // ön çok katmanlı mercekli farlar + sinyal + alt sis farı
    g.box(s*(w-.33),.68,h-.03,.54,.25,.06,'#0d0f12');
    for(const X of[w-.20,w-.44])projLamp(g,s*X,.805,h+.008,.076,12);
    g.box(s*(w-.33),.69,h+.004,.46,.018,.01,'#c8d8e4',1); // DRL şeridi
    g.box(s*(w-.06),.71,h-.01,.07,.19,.05,'#d98a2b',s>0?3:4);
    projLamp(g,s*(w-.34),.49,h+.05,.052,10);
  }
  badge(g,0,1.04,h+.01,1,.095);
  g.box(0,.34,h-.03,W*.98,.28,.16,'#222529');g.box(0,.42,h+.04,.66,.16,.02,BK0);
  // arka yüz: arka cam, motor havalandırma ızgaraları, dikey LED stoplar, tampon
  g.box(0,1.72,-h-.004,W*.76,yt-1.82,.025,'#101215');g.box(0,1.76,-h-.012,W*.72,yt-1.9,.02,GL,10);
  for(let i=0;i<6;i++)g.box(0,1.12+i*.065,-h-.012,W*.54,.025,.014,BK0);
  const rp=rear(g,-h,W,.82,true);
  // tavan klima ünitesi, kapaklar, üst köşe lambaları
  const acL=Math.min(2.8,L*.24);
  g.box(0,H+.02,-.8,W*.64,.24,acL,'#e2e6ea',0,.86,.9);
  for(const z of[-.8-acL*.26,-.8+acL*.26])g.cyl(0,H+.26,z,.38,.38,.03,12,'#464a50');
  g.box(0,H+.02,L*.22,W*.45,.07,.85,'#d2d6da'); // acil tavan kapağı
  for(const s of[1,-1]){g.box(s*(w-.22),H-.04,h-.32,.11,.045,.05,'#f0a030',6);g.box(s*(w-.22),H-.04,-h+.24,.11,.045,.05,'#d82820',6)}
  const plates=[
    [0,.50,h+.062,0,.6],...rp,
    [0,signY,signZ+.042,0,1.52,3,.96], // okunur LED güzergâh tabelası!
    [w+.012,yt+.16,-.8,Math.PI/2,L>10?2.8:2.1,busFirm],
    [-w-.012,yt+.16,-.8,-Math.PI/2,L>10?2.8:2.1,busFirm]
  ];
  return{geo:g,plates,wheels:ws,L,W,H:H+.26,lampY:.84,mass:L>10?11500:7800,
    lodSpec:{k:'bus',L,W,H,yb,yt}}}

// blok harfler (AMBULANCE, FIRE)
const FNT={C:'01110100011000010000100001000101110',I:'01110001000010000100001000010001110',R:'11110100011000111110101001001010001',A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',Y:'10001100010101000100001000010000100'};
const text=(g,t,at,y,mid,h,col,e,ax)=>{const p=h/7,w=(t.length*6-1)*p,r=ax?-e:e,put=(k,n,v,q)=>{const u=mid+r*(k+n/2)*p-r*w/2;ax?g.box(at,v,u,.012,q,n*p,col):g.box(u,v,at,n*p,q,.012,col)};
  [...t].forEach((c,i)=>{for(let j=0;j<7;j++)for(let k=0;k<5;k++){if(FNT[c][j*5+k]!=='1')continue;let n=1;while(k+n<5&&FNT[c][j*5+k+n]==='1')n++;put(i*6+k,n,y+(6-j)*p,p*1.03);k+=n}})};
const RED='#c4161c',BLU='#1d4ed8';

// --- Van tabanı (panelvan, dolmuş, minibüs, ambulans) ---
function buildVan({L,W,H,pass=0,sign=0,ac=0,amb=0}){
  const g=new Geo(),h=L/2,w=W/2,yb=1.22,zf=h-.78,zr=h-1.52,ws=wheels(L,W,.35,h-.95,-h+1.05,.24);ws.forEach(q=>q.k=1);
  // arka gövde alt kısım (panelvanda tam boy, yolcu versiyonunda açık pencere boşluğu!)
  const zBack=-h,yBody=pass?yb:H;
  g.loft([[zBack,.95,yBody-.04],[zBack+.16,1,yBody],[zr+.05,1,yBody]].map(([z,k,y])=>({z,ring:ring(w*k,.32,y,'suv')})),'#ffffff',5);
  vanNose(g,zr,h,W,H,{yb,roofEx:amb?5:16});
  if(pass){
    // üst tavan tacı + arka direk + yan pencere sütunları + saydam camlar + içeride koltuklar ve sıcak gece ışığı
    const wTop=w*.86,ctr=V(0,(yb+H)/2,-.4);
    g.loft([[zBack,.94],[zBack+.2,1],[zr+.06,1]].map(([z,k])=>({z,ring:[[wTop*k,H-.18],[wTop*k*.94,H-.04],[wTop*k*.76,H+.03]]})),'#ffffff',16);
    g.box(0,yb,zBack+.1,W*.92,H-yb-.18,.18,'#ffffff',5);
    const nW=L>5.6?4:3,len=zr-zBack-.32,st=len/nW;
    for(const s of[1,-1]){
      for(let i=0;i<=nW;i++){const z=zBack+.2+i*st;g.box(s*(w-.04),yb,z,.08,H-yb-.16,.09,'#16191e');
        if(i<nW)winQuad(g,V(s*(w-.01),yb+.03,z+.045),V(s*(w-.01),yb+.03,z+st-.045),V(s*(wTop+.02),H-.2,z+st-.045),V(s*(wTop+.02),H-.2,z+.045),ctr)}
      g.box(s*(w-.015),yb,(zBack+zr)/2,.05,.04,len,'#121418');
    }
    // iç yolcu koltukları ve sıcak tavan ışığı
    g.box(0,yb-.1,(zBack+zr)/2,W*.84,.08,len,'#2a2c30');
    g.box(0,H-.22,(zBack+zr)/2,W*.32,.025,len*.8,'#9c7e52',6);
    const nr=L>5.6?4:3;
    for(let i=0;i<nr;i++){const z=zBack+.65+i*((zr-zBack-1.0)/Math.max(1,nr-1));for(const s of[1,-1]){g.box(s*.45,yb-.06,z,.52,.52,.12,'#3c4756');g.box(s*.45,yb+.46,z,.24,.14,.09,'#b9b5aa')}}
  }else if(!amb){
    // kapalı panelvan: hafif kabartmalı yan sac panelleri ve arka kör cam çöküntüsü
    for(const s of[1,-1])for(let i=0;i<3;i++)g.box(s*(w+.003),1.28,zBack+.65+i*1.05,.014,.62,.92,'#ffffff',5);
  }
  wells(g,ws,W,.32);arches(g,ws,W,amb?'#ffffff':'#1e2024',1,amb?5:0);
  // yan sürgülü kapı rayı, kapı aralıkları, plastik koruma çıtası, kapı kolları
  for(const s of[1,-1]){const x=s*(w+.005);
    g.box(x,.5,zf-.15,.008,1.5,.012,BK0);g.box(x,.5,zr,.008,1.5,.012,BK0);
    g.box(s*(w+.02),1.08,zr+.14,.022,.032,.18,DK);
    if(s<0){g.box(x,.5,zr-1.15,.008,1.5,.012,BK0);g.box(s*(w+.02),1.08,zr-.16,.022,.032,.18,DK);g.box(x,1.18,zBack+.9,.022,.032,1.5,'#2a2d31');if(pass)g.box(s*(w+.03),.34,zr-.58,.08,.04,1.0,'#8d9399')}
    g.box(x,.46,-.2,.026,.22,L*.56,'#1e2024'); // alt koruma kuşağı
  }
  // arka çift kapı, arka cam, 3. stop, tampon, dikey stoplar
  g.box(0,.46,-h-.01,.014,H-.62,.012,BK0);g.box(.1,1.06,-h-.02,.05,.15,.03,DK);
  g.box(0,H-.16,-h-.01,.34,.045,.02,'#961812',2); // 3. stop
  if(!amb){for(const s of[1,-1])g.box(s*.36,1.32,-h-.01,.62,.58,.025,GL,10)}
  g.box(0,.34,-h-.02,W*.96,.18,.14,'#222529');
  eyes(g,{L,W:W*.92,yl:.68,ty:.84,tw:.22,th:.42,eye:L>5.6?0:2});
  const plates=plate(g,L,.42,.08);
  if(ac){g.box(0,H+.02,-.5,W*.54,.17,1.4,'#e4e7ea',0,.85,.88);g.cyl(0,H+.19,-.5,.26,.26,.025,10,'#464a50')}
  if(sign){const sy=H+.13,sz=zf-.42;g.box(0,sy-.12,sz,1.18,.26,.2,'#14161a',0,.93,.86);plates.push([0,sy,sz+.104,0,1.08,4,1.0])}
  if(!pass&&!amb)plates.push([w+.016,1.56,-.5,Math.PI/2,2.1,2],[-w-.016,1.56,-.5,-Math.PI/2,2.1,2]);
  return{geo:g,plates,wheels:ws,L,W,H:H+(ac?.2:sign?.24:0),lampY:.74,mass:L>5.6?2800:2300,
    lodSpec:{k:'van',L,W,H,yb,zf}}}

// --- Tüm araç modelleri (mevcut 31 + 10 yeni özgün gövde = 41 araç) ---
const D={
  // çok oyunculuda arkadaşın arabası: playerCar'ın kabinsiz hali (DOKUNULMAZ)
  oyuncu(){const v=car({oyuncu:1,rim:4,L:4.4,W:1.76,H:1.38,hood:.92,belt:.94,trunk:.95,c:[-1.42,-.88,.3,.98],r:.33,chrome:1,grille:1,roof:'#ffffff',roofEx:5,stripe:1,ww:.23,pipe:[-.5],lw:.32}),g=v.geo;
    for(const s of[1,-1])for(const z of[-.77,-.35])g.box(s*.53,1.39,z,.03,.11,.035,CH);
    for(const s of[1,-1])g.box(s*.5,1.495,-.57,.02,.07,.54,CH);for(const z of[-.84,-.3])g.box(0,1.495,z,1.0,.07,.02,CH);
    g.box(-.13,1.505,-.57,.56,.168,.42,'#7c4d2b',0,.96,.95);g.box(.3,1.505,-.57,.23,.145,.4,'#2f4f5c',0,.86,.92);
    for(const x of[-.27,.03,.3])g.box(x,1.505,-.57,.02,.175,.45,'#1d1f23');return v},
  ambulance(){const v=buildVan({L:5.45,W:2.04,H:2.42,amb:1}),g=v.geo,h=v.L/2,x=v.W/2;
    for(const s of[1,-1]){g.box(s*(x+.012),.86,-.55,.012,.22,3.8,RED);g.box(s*(x+.012),1.12,-.55,.012,.06,3.8,'#e8b820');g.box(s*(x+.006),1.32,-1.05,.03,.66,2.8,'#ffffff');text(g,'AMBULANCE',s*(x+.028),1.45,-1.05,.36,RED,s,1);g.box(s*.62,2.42,-h+.12,.32,.11,.16,BLU,6);g.box(s*(x+.01),2.22,-1.05,.02,.08,.36,'#f4f6f8',6)}
    g.box(0,1.34,-h-.026,1.5,.66,.02,'#ffffff');text(g,'AMBULANCE',-h-.046,1.52,0,.2,RED,-1);g.box(0,.86,-h-.02,1.56,.18,.02,RED);
    g.box(0,2.42,.82,1.56,.06,.32,DK);for(const s of[1,-1])g.box(s*.48,2.47,.82,.54,.13,.24,BLU,6);g.box(0,2.47,.82,.38,.11,.22,'#f4f6f8');
    return{...v,H:2.64,beacon:[[.48,2.55,.82,BLU],[-.48,2.55,.82,BLU],[.62,2.48,-h+.12,BLU],[-.62,2.48,-h+.12,BLU]]}},
  fire(){const g=new Geo(),L=8.2,W=2.44,{fp,ws:cw}=truckCab(g,4.1,W,2.78,5,3.05,{noTank:1,noHorn:1});
    boxBody(g,-4.1,2.0,W,.94,2.8,'#ffffff',5,.08);g.box(0,.58,-1.1,.92,.36,5.8,DK);sideGuard(g,W,-1.6,1.6,.46);chocks(g,1.12,.56,-1.2);
    for(const s of[1,-1]){const x=s*(W/2+.006);for(let i=0;i<4;i++){const z=1.35-i*1.08;g.box(x,1.06,z,.022,.76,.98,'#c9ced4');for(let k=0;k<7;k++)g.box(s*(W/2+.02),1.12+k*.095,z,.012,.018,.94,'#8d9399');g.box(s*(W/2+.032),1.1,z,.022,.032,.32,DK)}
      g.box(x,1.88,-1.05,.014,.11,5.9,'#eeeee8');text(g,'FIRE',s*(W/2+.014),2.08,-.95,.42,'#f7f4ea',s,1);g.box(s*(W/2+.005),.98,-1.05,.012,.07,5.9,'#e8b820');
      for(const y of[3.02,3.16])g.box(s*.32,y,-1.1,.05,.05,5.8,CH);g.box(s*.9,2.82,-1.2,.14,.22,3.8,'#5b6167');g.box(s*.62,2.8,-3.9,.26,.16,.2,BLU,6)}
    for(let i=0;i<15;i++)g.box(0,3.04,-3.8+i*.38,.62,.035,.035,CH);for(const z of[-3.5,1.35])g.box(0,2.8,z,.92,.22,.08,DK);
    g.box(0,1.06,-4.11,1.74,1.48,.02,'#c9ced4');for(let k=0;k<12;k++)g.box(0,1.12+k*.11,-4.13,1.68,.02,.014,'#8d9399');text(g,'FIRE',-4.15,2.56,0,.15,'#f7f4ea',-1);
    g.box(0,2.8,3.45,1.94,.06,.34,DK);for(const s of[1,-1])g.box(s*.62,2.86,3.45,.62,.16,.28,BLU,6);g.box(0,2.86,3.45,.5,.12,.26,'#f4f6f8');
    const rp=rear(g,-4.1,W,.8,true),ws=[...cw,...dualPair(-2.45,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp],wheels:ws,L,W,H:3.25,lampY:.85,mass:11500,beacon:[[.62,2.98,3.45,BLU],[-.62,2.98,3.45,BLU],[.62,2.94,-3.95,BLU],[-.62,2.94,-3.95,BLU]],lodSpec:{k:'truck',L,W,H:2.85,cabZ:2.0}}},

  // --- Binek otomobiller (mevcut + yeni siluetler) ---
  hatch:()=>car({eye:2,rim:2,prof:'box',rwiper:1,L:3.75,W:1.68,H:1.46,hood:.92,belt:.95,trunk:.96,c:[-1.78,-1.35,.25,.98],tw:.76}),
  hatch2:()=>car({eye:0,rim:0,prof:'mod',rwiper:1,L:4.08,W:1.78,H:1.49,hood:.98,belt:.99,trunk:1.02,c:[-1.96,-1.34,.3,1.2],r:.34,tw:.8,lw:.4}),
  hatch3:()=>car({eye:1,rim:1,vert:1,prof:'box',rwiper:1,L:3.58,W:1.58,H:1.45,hood:.88,belt:.92,trunk:.92,c:[-1.74,-1.6,.3,.8],r:.28,tw:.81,lw:.26}),
  citycar:()=>car({eye:0,rim:2,prof:'mod',rwiper:1,L:3.32,W:1.56,H:1.54,hood:.9,belt:.96,trunk:.97,c:[-1.62,-1.54,.44,1.02],r:.28,tw:.84,lw:.3,mass:950}), // YENİ 1: küçük dik şehir hatchback'i
  mini:()=>car({eye:1,rim:1,prof:'mod',rwiper:1,L:3.2,W:1.54,H:1.42,hood:.86,belt:.9,trunk:.9,c:[-1.5,-1.12,.3,.85],r:.27,chrome:1,win:1,roof:'#f7f2e4',roofEx:0}),
  sedan:()=>car({eye:0,rim:0,prof:'mod',L:4.56,W:1.79,H:1.44,hood:.93,belt:.95,trunk:.97,c:[-1.55,-.95,.35,1.15],r:.33}),
  sedan2:()=>car({eye:3,rim:2,prof:'mod',bar:1,L:4.88,W:1.85,H:1.45,hood:.98,belt:1,trunk:1.06,c:[-1.78,-.95,.35,1.35],r:.35,lw:.44,pipe:[-.52,.52]}),
  sedan3:()=>car({eye:1,rim:1,vert:1,prof:'box',L:4.3,W:1.66,H:1.42,hood:.9,belt:.92,trunk:.95,c:[-1.22,-1,.4,.95],r:.3,tw:.74,lw:.28}),
  oldsedan:()=>car({eye:1,rim:2,vert:1,prof:'box',L:4.22,W:1.64,H:1.4,hood:.95,belt:.95,trunk:.94,c:[-1.25,-.9,.35,.85],chrome:1,grille:1,tw:.78}),
  boxsedan:()=>car({eye:2,rim:1,prof:'box',L:4.48,W:1.69,H:1.43,hood:.96,belt:.96,trunk:.96,c:[-1.34,-1.04,.32,.92],r:.31,chrome:1,tw:.80,lw:.36}), // YENİ 2: klasik köşeli 80'ler sedanı
  fastback:()=>car({eye:3,rim:0,prof:'sport',bar:1,lip:1,spoiler:1,diffuser:1,L:4.74,W:1.86,H:1.35,hood:.9,belt:.94,trunk:1.01,clear:.19,c:[-2.08,-.72,.28,1.18],r:.35,tw:.74,lw:.42,pipe:[-.5,.5],mass:1480}), // YENİ 3: akıcı fastback / liftback
  wagon:()=>car({eye:2,rim:2,prof:'box',rails:1,rwiper:1,L:4.68,W:1.78,H:1.5,hood:.94,belt:.97,trunk:.97,c:[-2.2,-1.88,.35,1.12],win:3,rack:1}),
  wagon2:()=>car({eye:0,rim:0,prof:'mod',rails:1,rwiper:1,L:4.78,W:1.83,H:1.48,hood:.96,belt:.99,trunk:1,c:[-2.26,-1.68,.35,1.3],r:.34,win:3,lw:.4}),
  cross:()=>car({eye:3,rim:0,prof:'suv',clad:1,rails:1,rwiper:1,L:4.34,W:1.83,H:1.63,hood:1.05,belt:1.07,trunk:1.1,clear:.3,c:[-2.04,-1.36,.35,1.2],r:.36,win:3,tw:.79,mass:1480,lw:.38}),
  suv:()=>car({eye:0,vert:1,rim:0,prof:'suv',clad:1,rails:1,step:1,rwiper:1,L:4.68,W:1.93,H:1.78,hood:1.13,belt:1.15,trunk:1.15,clear:.34,c:[-2.18,-1.76,.4,1.1],r:.39,win:3,tw:.79,mass:1950,ww:.26}),
  jeep:()=>car({eye:1,vert:1,rim:1,prof:'box',clad:1,spare:1,tallG:1,rwiper:1,L:4.14,W:1.82,H:1.92,hood:1.18,belt:1.2,trunk:1.2,clear:.42,c:[-1.96,-1.9,.42,.72],r:.42,win:3,tw:.86,mass:1850,ww:.28}),
  big4x4:()=>car({eye:3,vert:1,rim:0,prof:'suv',clad:1,rails:1,step:1,tallG:1,spare:1,rwiper:1,L:5.08,W:2.02,H:1.96,hood:1.24,belt:1.24,trunk:1.24,clear:.4,c:[-2.38,-2.05,.46,1.16],r:.44,win:3,tw:.83,mass:2450,ww:.29,lw:.4}), // YENİ 4: büyük 4x4 arazi SUV
  mpv:()=>car({eye:0,rim:2,prof:'mod',rwiper:1,L:4.52,W:1.83,H:1.75,hood:1.06,belt:1.02,trunk:1.04,c:[-2.16,-1.92,.76,1.72],r:.33,win:3,tw:.82,mass:1620}),
  taxi:()=>car({eye:2,rim:2,prof:'mod',L:4.52,W:1.77,H:1.47,hood:.93,belt:.95,trunk:.97,c:[-1.5,-.95,.35,1.12],taxi:1,roofEx:5}),
  police:()=>car({eye:0,rim:1,prof:'mod',pushbar:1,L:4.62,W:1.81,H:1.46,hood:.93,belt:.95,trunk:.97,c:[-1.55,-.95,.35,1.15],police:1,roofEx:5,beacon:[[.29,1.58,0,'#1d4ed8'],[-.29,1.58,0,'#c81e1e']]}),
  pickup:()=>car({eye:2,rim:1,prof:'box',clad:1,L:5.2,W:1.9,H:1.78,hood:1.12,belt:1.12,trunk:1.12,clear:.38,c:[-.75,-.55,.5,1.2],r:.4,bed:1,load:1,mass:2050,ww:.27}),
  crewpickup:()=>car({eye:3,rim:0,prof:'suv',clad:1,step:1,rollbar:1,tallG:1,L:5.58,W:1.98,H:1.86,hood:1.18,belt:1.18,trunk:1.18,clear:.4,c:[-.98,-.82,.56,1.32],r:.42,bed:1,load:1,mass:2350,ww:.28,lw:.4}), // YENİ 5: çift kabin pikap
  sport:()=>car({eye:3,rim:0,prof:'sport',bar:1,diffuser:1,L:4.42,W:1.92,H:1.19,hood:.77,belt:.85,trunk:.92,clear:.16,c:[-1.62,-.65,.12,1],r:.34,win:1,ww:.28,spoiler:1,pipe:[-.42,-.32,.32,.42]}),
  coupe:()=>car({eye:3,rim:0,prof:'sport',diffuser:1,lip:1,spoiler:1,L:4.66,W:1.86,H:1.35,hood:.9,belt:.93,trunk:.98,clear:.2,c:[-1.66,-.8,.3,1.12],r:.35,grille:1,ww:.26,pipe:[-.52,.52],lw:.42}),

  // --- Ticari, minibüs, karavan, otobüs ---
  van:()=>buildVan({L:5.15,W:1.96,H:2.28}),
  dolmus:()=>buildVan({L:5.25,W:1.98,H:2.32,pass:1,sign:1}),
  minibus:()=>buildVan({L:6.18,W:2.04,H:2.56,pass:1,sign:1,ac:1}), // YENİ 6: yüksek tavanlı uzun servis minibüsü
  rv(){const g=new Geo(),L=6.6,W=2.24,h=L/2,w=W/2,fw=pair(2.25,W*.92,.37,.25,true),rw=dualPair(-1.95,W,.37,.21),ws=[...fw,...rw];ws.forEach(q=>q.k=1);
    // yaşam modülü + kavisli üst uyku alkovu (kabin üstüne taşan)
    boxBody(g,-h,1.25,W,.48,2.94,'#f3ede0',0,.14);wells(g,rw,W,.48);arches(g,rw,W,'#f3ede0',1,0);
    g.loft([[.55,1],[1.55,1],[2.15,.94],[2.42,.82]].map(([z,k])=>({z,ring:[[w*.96*k,2.04],[w*.97*k,2.52],[w*.88*k,2.92],[w*.68*k,3.0]]})),'#f3ede0',0);
    vanNose(g,1.15,h,W*.92,2.06,{yb:1.26,roofEx:0});
    wells(g,fw,W*.92,.32);arches(g,fw,W*.92,'#222428',1,0);
    for(const s of[1,-1]){
      // sıcak ışıklı perdeli karavan pencereleri + tente kutusu + çift tonlu gövde şeridi + havalandırma ızgaraları
      for(const[z,lw]of[[-1.65,1.2],[.15,.84]]){g.box(s*(w+.004),1.58,z,.024,.64,lw+.08,'#191c20');g.box(s*(w+.012),1.62,z,.02,.56,lw,'#6c583c',6);g.box(s*(w+.022),1.62,z,.012,.56,lw,GL,15)}
      g.box(s*(w+.006),2.26,1.6,.02,.42,.72,'#191c20');g.box(s*(w+.014),2.3,1.6,.016,.34,.64,GL,10); // alkov yan penceresi
      g.box(s*(w+.006),.96,-1.0,.018,.32,4.3,'#ffffff',5);g.box(s*(w+.008),.84,-1.0,.018,.09,4.3,'#384550');g.box(s*(w+.008),1.32,-1.0,.016,.07,4.3,'#c97b36');
      g.box(s*(w+.01),.58,-2.5,.018,.28,.44,'#3a3e44'); // buzdolabı menfezi
    }
    g.box(0,2.34,2.38,1.12,.38,.05,'#191c20');g.box(0,2.38,2.41,1.02,.3,.03,GL,10); // alkov ön pencere
    g.box(0,2.96,.4,.9,.08,1.1,'#27313d'); // tavan güneş paneli
    g.box(-w-.04,2.78,-1.1,.09,.12,3.4,'#d9dce0'); // sağ yanda rulo tente
    g.box(-w-.008,.56,-.35,.018,1.72,.68,'#e5dfd2');g.box(-w-.018,1.32,-.35,.018,.52,.42,GL,10);g.box(-w-.022,1.16,-.14,.024,.035,.14,DK); // karavan kapısı
    g.box(0,1.62,-h-.012,1.32,.62,.025,'#191c20');g.box(0,1.66,-h-.02,1.24,.54,.02,GL,10);
    // tavan kliması + arka merdiven
    g.box(0,2.94,-1.2,1.05,.2,1.15,'#e6e8ec',0,.86,.86);
    for(const x of[-.76,-.44])g.box(x,.9,-h-.07,.035,1.95,.035,CH);for(let i=0;i<6;i++)g.box(-.6,1.1+i*.32,-h-.08,.34,.025,.025,CH);
    eyes(g,{L,W:1.88,yl:.68,ty:.82,eye:2});const plates=plate(g,L,.44,.09);
    return{geo:g,plates,wheels:ws,L,W,H:3.14,lampY:.8,mass:3400,lodSpec:{k:'van',L,W,H:3.0,yb:1.3,zf:2.2}}},
  midibus:()=>buildCoach({L:8.15,W:2.34,H:2.96,wf:2.3,wb:-2.05,nWin:5,doors:[3.35],busFirm:1}), // YENİ 7: 27 kişilik şehirlerarası midibüs
  bus:()=>buildCoach({L:11.9,W:2.52,H:3.36,wf:3.7,wb:-3.25,nWin:8,doors:[5.1,-.55],busFirm:1}),

  // --- Kapalı kasa kamyonet, kamyonlar, damper, beton mikseri, traktör, çekici ---
  boxvan(){const g=new Geo(),L=5.8,W=2.14,h=L/2,{fp,ws:cw}=truckCab(g,h,W*.92,2.12,5,h-.88,{len:1.58,yb:1.3,wr:.38,ww:.24,noTank:1,noHorn:1});
    // kabin üstü rüzgarlık + yüksek pahlı alüminyum kasa
    g.box(0,2.1,h-.78,W*.78,.48,1.15,'#ffffff',5,.88,.55);
    boxBody(g,-h,h-1.64,W,.86,2.74,'#f1f3f2',0,.07);
    g.box(0,.52,-.75,.82,.3,3.8,DK);sideGuard(g,W,-1.55,.95,.42);sideTape(g,W/2+.006,.92,-h+.1,h-1.7);
    for(const s of[1,-1]){for(let i=0;i<5;i++)g.box(s*(W/2+.004),1.05,-h+.4+i*.82,.012,1.55,.04,'#d9dde0');g.box(s*(W/2-.22),.58,.3,.28,.24,.66,'#9ea4aa')}
    rearDoors(g,-h,W,.92,2.68,2);const rp=rear(g,-h,W,.72,true);
    const ws=[...cw,...dualPair(-1.62,W,.38,.20)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp,[W/2+.014,1.9,-.8,Math.PI/2,2.6,2],[-W/2-.014,1.9,-.8,-Math.PI/2,2.6,2]],wheels:ws,L,W,H:2.78,lampY:.74,mass:4600,lodSpec:{k:'truck',L,W,H:2.74,cabZ:h-1.64}}}, // YENİ 8: kapalı kasa kamyonet
  truck(){const g=new Geo(),L=7.7,W=2.42,h=L/2,{fp,ws:cw}=truckCab(g,h,W,2.76,5,h-1.05);
    boxBody(g,-h,h-2.06,W+.08,1.02,3.42,'#eef0ee',0,.07);
    sideTape(g,W/2+.048,1.08,-h+.1,h-2.15);straps(g,W/2+.048,1.15,3.28,-h+.2,h-2.2,8);
    g.box(0,.6,-.95,.92,.36,5.5,DK);sideGuard(g,W,-1.45,.95,.46);
    rearDoors(g,-h,W,1.08,3.34,4);const rp=rear(g,-h,W,.78,true);
    const ws=[...cw,...dualPair(-2.35,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp,[W/2+.055,2.38,-1.0,Math.PI/2,3.6,2],[-W/2-.055,2.38,-1.0,-Math.PI/2,3.6,2]],wheels:ws,L,W:W+.08,H:3.45,lampY:.85,mass:8500,lodSpec:{k:'truck',L,W:W+.08,H:3.42,cabZ:h-2.06}}},
  flatbed(){const g=new Geo(),L=7.5,W=2.38,h=L/2,{fp,ws:cw}=truckCab(g,h,W,2.72,5,h-1.05);
    // ahşap/çelik alçak kasa + kemerli branda tentesi (tenteli kamyon)
    g.box(0,.98,-1.0,W+.04,.52,5.36,'#ffffff',5);
    for(let i=0;i<7;i++)for(const s of[1,-1])g.box(s*(W/2+.028),1.02,-3.4+i*.8,.035,.46,.07,'#3d4248');
    // kemerli branda çatısı (hafif beşik formda, düz kutudan farklı siluet!)
    g.loft([[-h+.04,.98],[-h+.2,1],[h-2.18,1],[h-2.05,.98]].map(([z,k])=>({z,ring:[[W/2*k,1.5],[W/2*k,2.85],[W*.38*k,3.16],[0,3.24]]})),'#c6ccd0',0);
    for(let i=0;i<8;i++)for(const s of[1,-1]){const z=-h+.35+i*.68;g.box(s*(W/2+.014),1.48,z,.016,1.38,.03,'#7e858c');g.box(s*(W/2+.02),1.42,z,.022,.08,.045,CH)}
    g.box(0,.58,-1,.9,.35,5.3,DK);sideGuard(g,W,-1.4,.9,.46);sideTape(g,W/2+.03,1.02,-h+.1,h-2.1);
    const rp=rear(g,-h,W,.76,true),ws=[...cw,...dualPair(-2.25,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp,[W/2+.02,2.25,-1.0,Math.PI/2,3.4,2],[-W/2-.02,2.25,-1.0,-Math.PI/2,3.4,2]],wheels:ws,L,W:W+.04,H:3.26,lampY:.85,mass:7800,lodSpec:{k:'truck',L,W:W+.04,H:3.22,cabZ:h-2.05}}}, // YENİ 9: tenteli kamyon
  dump(){const g=new Geo(),L=7.4,W=2.44,h=L/2,{fp,ws:cw}=truckCab(g,h,W,2.74,5,h-1.05);
    // kabin koruma siperlikli ağır çelik damper teknesi + kaburgalar + kum/çakıl yükü
    g.box(0,1.04,-1.08,W,1.34,4.95,'#ffffff',5,1.04,1.03);
    g.box(0,2.38,1.62,W*.96,.12,1.15,'#ffffff',5,.96,1); // kabin üstü taş koruma şapkası
    for(let i=0;i<7;i++)for(const s of[1,-1])g.box(s*(W/2+.035),1.06,-3.3+i*.74,.06,1.26,.1,'#ffffff',5);
    g.box(0,2.32,-1.08,W*.9,.44,4.4,'#8f7758',0,.48,.62); // tepeleme kum/çakıl
    g.box(0,.6,-1,.92,.36,5.2,DK);sideGuard(g,W,-.65,1.05,.46);sideTape(g,W/2+.025,.98,-3.5,1.3);
    const rp=rear(g,-h,W,.78,true),ws=[...cw,...dualPair(-1.55,W),...dualPair(-2.72,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp],wheels:ws,L,W,H:2.85,lampY:.85,mass:13000,lodSpec:{k:'truck',L,W,H:2.78,cabZ:1.5}}},
  plow(){const g=new Geo(),L=8.1,W=2.48,h=L/2,{fp,ws:cw}=truckCab(g,h-.55,W,2.74,5,h-1.65);
    // şasi, yan koruma ve yüksek görünürlüklü turuncu tepe lambaları
    g.box(0,.58,-1.15,.94,.36,5.4,DK);sideGuard(g,W,-1.05,1.0,.46);sideTape(g,W/2+.02,.98,-3.55,1.25);
    g.box(0,2.76,h-1.32,1.42,.08,.24,'#26292e');
    for(const s of[1,-1])g.cyl(s*.58,2.84,h-1.32,.11,.09,.18,10,'#ff8a00',8);
    // önde sağa eğimli kar küreme bıçağı (karı sağ bankete savurur), hidrolik kollar ve kenar çubukları
    const BL=[1.44,h+.34],BR=[-1.44,h-.26],bx=(u,v)=>BL[0]+(BR[0]-BL[0])*u,bz=(u,v)=>BL[1]+(BR[1]-BL[1])*u+v;
    const prof=[[0,.12],[.06,.48],[.15,.82],[.04,1.12],[-.08,1.24]]; // kavisli kar bıçağı kesiti
    for(let i=0;i<prof.length-1;i++){const[v0,y0]=prof[i],[v1,y1]=prof[i+1],cl=i===0?'#1f2226':i===prof.length-2?'#191b1e':'#e89a1a',ctr=V(0,(y0+y1)/2,h-1.2);
      g.quad(V(bx(0,v0),y0,bz(0,v0)),V(bx(1,v0),y0,bz(1,v0)),V(bx(1,v1),y1,bz(1,v1)),V(bx(0,v1),y1,bz(0,v1)),cl,0,ctr);
      g.quad(V(bx(0,v0),y0,bz(0,v0)),V(bx(1,v0),y0,bz(1,v0)),V(bx(1,v1),y1,bz(1,v1)),V(bx(0,v1),y1,bz(0,v1)),'#2b2e33',0,V(0,(y0+y1)/2,h+2.5))}
    for(const u of[.18,.5,.82])g.box(bx(u,-.04),.42,bz(u,-.14),.1,.62,.24,'#26292e');
    for(const s of[1,-1]){g.box(s*.68,.46,h-.32,.14,.14,.74,'#2a2d32');g.cyl(s*1.42,1.18,s>0?h+.32:h-.26,.024,.024,.68,6,'#ff5a1f')}
    // arkada tuz/kum haznesi, serpme oluğu ve döner serpici + ikaz şeridi + arka tepe lambası
    g.box(0,1.02,-1.18,W*.92,1.32,4.6,'#8d949b',0,1.12,1.04);
    g.box(0,1.02,-1.18,W*.96,.38,4.64,'#ffffff',5);
    g.box(0,2.28,-1.18,W*.86,.32,4.25,'#d6dadf',0,.58,.72); // tuz/grit yükü
    g.box(0,.98,-h+.36,1.12,.92,.58,'#3a3e44');g.box(0,.52,-h+.12,.58,.46,.32,'#26292e');
    g.cyl(0,.46,-h-.04,.32,.32,.06,12,'#e3a72f'); // tuz serpme diski
    g.cyl(0,2.44,-h+.24,.10,.08,.18,10,'#ff8a00',8);
    for(let i=0;i<6;i++)g.box(-1.0+i*.4,.96,-h+.04,.38,.28,.04,i%2?'#e8eef2':'#d42c22',2);
    const rp=rear(g,-h,W,.72,true),ws=[...cw,...dualPair(-1.65,W),...dualPair(-2.82,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp],wheels:ws,L,W,H:3.04,lampY:.85,mass:14500,beacon:[[.58,2.94,h-1.32,'#ff8a00'],[-.58,2.94,h-1.32,'#ff8a00'],[0,2.56,-h+.24,'#ff8a00']],lodSpec:{k:'truck',L,W,H:2.9,cabZ:h-2.65}}},
  mixer(){const g=new Geo(),L=8.45,W=2.48,h=L/2,{fp,ws:cw}=truckCab(g,h,W,2.78,5,h-1.05);
    g.box(0,.58,-1.1,.96,.38,6.2,DK);sideGuard(g,W,-1.0,1.2,.48);
    // kabin arkası su tankı + ön mikser mesnedi
    g.cyl(0,1.55,1.7,.48,.48,1.55,12,'#d6dadf');g.box(0,.98,1.65,1.5,.62,.55,'#2a2d32');
    // eğik dönen beton mikseri tamburu (12-gen 5 kesit + göze çarpan spiral şerit!)
    const segs=[[-3.15,2.52,.42],[-2.45,2.36,.84],[-1.15,2.14,1.16],[.35,1.88,1.04],[1.32,1.68,.56]];
    const N=12;
    for(let i=0;i<segs.length-1;i++){
      const[z0,y0,r0]=segs[i],[z1,y1,r1]=segs[i+1],ctr=V(0,(y0+y1)/2,(z0+z1)/2);
      for(let k=0;k<N;k++){const a=k/N*6.2832,b=(k+1)/N*6.2832,p=(t,r,y,z)=>V(Math.cos(t)*r,y+Math.sin(t)*r,z);
        const stripe=(k+i*2)%4===0; // spiral boya şeridi!
        g.quad(p(a,r0,y0,z0),p(b,r0,y0,z0),p(b,r1,y1,z1),p(a,r1,y1,z1),stripe?'#ffffff':'#ecebe4',stripe?5:0,ctr)}
    }
    // arka dolum hunisi + boşaltma oluğu + arka merdiven platformu
    g.box(0,2.72,-3.48,.92,.72,.68,'#3a3e44',0,1.3,1.2);
    g.box(0,1.52,-3.92,.44,.22,1.1,'#c8ccd0'); // oluk
    for(const s of[1,-1])g.box(s*.56,1.0,-3.25,.08,1.8,.12,'#2a2d32');
    for(const x of[.78,1.05])g.box(x,.9,-3.85,.035,2.35,.035,CH);for(let i=0;i<7;i++)g.box(.91,1.1+i*.32,-3.85,.28,.025,.025,CH);
    const rp=rear(g,-h,W,.78,true),ws=[...cw,...dualPair(-1.65,W),...dualPair(-2.88,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp],wheels:ws,L,W,H:3.62,lampY:.85,mass:15000,lodSpec:{k:'mixer',L,W,H:3.5,cabZ:2.1}}}, // YENİ 10: 3 dingilli beton mikseri
  tractor(){const g=new Geo(),L=3.7,W=1.94;
    // konturlu daralan kaput + yan soğutma ızgarası + ön ağırlık bloğu + motor bloğu
    g.loft([[.0,.96,1.46],[1.42,.9,1.38],[1.78,.82,1.22]].map(([z,k,y])=>({z,ring:[[.42*k,.8],[.44*k,y-.12],[.35*k,y]]})),'#ffffff',5);
    g.box(0,.78,1.76,.62,.42,.08,'#15171a');for(let i=0;i<5;i++)g.box(0,.84+i*.07,1.81,.56,.024,.02,CH);
    g.box(0,.56,1.82,.56,.26,.22,'#26292e'); // ön tampon ağırlığı
    g.box(0,.52,-.25,.66,.52,2.25,'#2a2d32'); // şasi/motor
    // camlı yarı-açık ROPS kabin direkleri + tavan + çalışma lambaları + egzoz borusu
    g.box(0,2.32,-.78,1.42,.1,1.56,'#ffffff',5,.92,.94);
    for(const x of[-.64,.64])for(const z of[-1.44,-.12])g.box(x,1.1,z,.075,1.24,.075,DK);
    g.quad(V(.6,1.34,-.1),V(-.6,1.34,-.1),V(-.56,2.28,-.14),V(.56,2.28,-.14),GL,15,V(0,1.7,-.8));
    g.box(0,1.16,-.82,.54,.52,.42,'#35393e');g.cyl(.32,1.32,1.15,.048,.042,.98,8,DK);g.cyl(.32,2.28,1.15,.052,.058,.14,8,CH);
    for(const s of[1,-1]){
      projLamp(g,s*.24,1.04,1.81,.07,10);
      g.box(s*.56,2.36,-.12,.11,.08,.07,'#d8e2e8',1); // üst çalışma ışığı
      g.box(s*.74,1.26,-1.44,.18,.12,.05,'#8f1a16',2);g.box(s*.74,1.4,-1.44,.18,.1,.05,'#d48022',s>0?3:4);
      g.box(s*.8,1.22,-.85,.38,.1,1.18,'#ffffff',5);g.box(s*.8,1.22,-1.44,.36,.32,.04,'#191b1e');
    }
    g.box(0,.68,-1.56,.62,.12,.38,'#3a3f45'); // arka çekme düzeni
    return{geo:g,wheels:[{x:.64,z:1.26,r:.42,w:.24,front:true},{x:-.64,z:1.26,r:.42,w:.24,front:true},{x:.8,z:-.85,r:.78,w:.42},{x:-.8,z:-.85,r:.78,w:.42}],L,W,H:2.46,lampY:1.06,mass:3400,lodSpec:{k:'tractor',L,W,H:2.42}}},
  moto:motoModel,
  semi(){const g=new Geo(),W=2.52,{fp,ws:cw}=truckCab(g,2.95,W,3.16,5,2.0,{len:2.1});
    // aerodinamik tavan rüzgarlığı + yan kapaklar + ikiz krom egzoz bacaları + yürüme platformu + beşinci teker
    g.loft([[1.0,.96,3.72],[1.75,.94,3.52],[2.6,.86,3.14]].map(([z,k,y])=>({z,ring:[[W/2*.88*k,3.12],[W/2*.8*k,y]]})),'#ffffff',5);
    g.box(0,.64,-1.2,.96,.38,3.8,DK);g.box(0,1.02,-1.45,1.5,.04,1.9,'#969ca3'); // alüminyum yürüme platformu
    for(const s of[1,-1]){
      g.cyl(s*1.08,.96,.72,.085,.085,2.55,10,CH);g.cyl(s*1.08,1.54,.72,.13,.13,1.05,10,'#8d9399');
      g.box(s*1.12,1.06,-2.15,.36,.04,2.25,'#191b1f'); // arka teker üstü çamurluk kapağı
    }
    g.cyl(0,1.02,-1.85,.48,.48,.11,14,'#26292d'); // beşinci teker
    const rp=rear(g,-2.95,W,.72,true),ws=[...cw,...dualPair(-1.6,W),...dualPair(-2.65,W)].map(q=>({...q,k:3}));
    return{geo:g,plates:[...fp,...rp],wheels:ws,L:5.9,W,H:3.72,lampY:.85,mass:18000,lodSpec:{k:'semi',L:5.9,W,H:3.65}}},
};

// --- Dorseler / çekilenler (mevcut 5 + 4 yeni özgün dorse = 9 dorse): orijin ön bağlantı noktası, geriye (-z) uzanır ---
const triDual=zs=>zs.flatMap(z=>dualPair(z,2.52,.5,.24).map(w=>({...w,k:3})));
const legs=(g,z=-2.5)=>{for(const s of[1,-1]){g.box(s*.88,.34,z,.12,.76,.14,DK);g.box(s*.88,.32,z,.24,.04,.24,'#4a4e54')}};
export const TR={
  box(){const g=new Geo();boxBody(g,-12.6,.8,2.54,1.06,3.88,'#ffffff',5,.07);g.box(0,.7,-6,1,.36,12.2,DK);legs(g,-2.2);
    sideGuard(g,2.52,-7.6,-3.0,.48);sideTape(g,1.278,1.1,-12.4,.6);chocks(g,1.14,.62,-8.2);
    for(const s of[1,-1]){for(let z=-11.6;z<.2;z+=1.3)g.box(s*1.274,1.18,z,.012,2.6,.045,'#ffffff',5);g.box(s*1.12,3.84,-12.55,.1,.05,.05,'#d82820',6);g.box(s*1.12,3.84,.74,.1,.05,.05,'#f0a030',6)}
    rearDoors(g,-12.6,2.52,1.1,3.82,4);const plates=rear(g,-12.6,2.52,.8,true);
    for(const s of[1,-1])plates.push([s*1.29,2.65,-5.8,s*Math.PI/2,6.0,2]);
    return{geo:g,plates,wheels:triDual([-9.3,-10.5,-11.7]),len:13.4,back:12.6,lodSpec:{k:'tbox',len:13.4,back:12.6,H:3.88}}},
  reefer(){const g=new Geo();boxBody(g,-12.6,.68,2.54,1.08,3.92,'#f4f6f8',0,.07); // YENİ DORSE 1: Frigorifik (soğutuculu beyaz dorse)
    // ön soğutma ünitesi (frigo motoru, ızgara ve durum ışığı)
    g.box(0,2.38,.94,1.72,1.34,.52,'#eceff2',0,.92,.85);g.box(0,2.68,1.21,1.32,.66,.04,'#181b20');
    for(let i=0;i<6;i++)g.box(0,2.74+i*.1,1.24,1.26,.024,.02,CH);g.box(-.72,3.46,1.18,.08,.08,.04,'#38d868',6);
    g.box(0,.7,-6,1,.36,12,DK);legs(g,-2.2);sideGuard(g,2.52,-7.6,-3.0,.48);sideTape(g,1.278,1.12,-12.4,.5);chocks(g,1.14,.62,-8.2);
    for(const s of[1,-1]){g.box(s*1.274,1.08,-6,.016,.09,13.1,CH);g.box(s*1.274,3.84,-6,.016,.09,13.1,CH);g.box(s*1.276,2.45,-6,.014,.18,12.6,'#ffffff',5)} // ince marka şeridi boya renginde
    rearDoors(g,-12.6,2.52,1.12,3.86,4);const plates=rear(g,-12.6,2.52,.8,true);
    for(const s of[1,-1])plates.push([s*1.29,2.95,-5.8,s*Math.PI/2,5.6,2]);
    return{geo:g,plates,wheels:triDual([-9.3,-10.5,-11.7]),len:13.5,back:12.6,lodSpec:{k:'tbox',len:13.5,back:12.6,H:3.92}}},
  curtain(){const g=new Geo();boxBody(g,-12.6,.8,2.54,1.14,3.9,'#ffffff',5,.05); // YENİ DORSE 2: Tenteli (tautliner) dorse
    g.box(0,.98,-5.9,2.52,.18,13.4,'#2b2e33'); // açık şasi kenar kirişi
    g.box(0,.7,-6,1,.34,12.2,DK);legs(g,-2.2);sideGuard(g,2.52,-7.6,-3.0,.48);
    g.box(0,.54,-4.2,2.1,.46,2.4,'#34383e'); // palet dolabı
    sideTape(g,1.275,1.02,-12.4,.6);straps(g,1.276,1.18,3.76,-12.3,.5,18);chocks(g,1.14,.62,-8.2);
    rearDoors(g,-12.6,2.52,1.16,3.84,4);const plates=rear(g,-12.6,2.52,.8,true);
    for(const s of[1,-1])plates.push([s*1.29,2.65,-5.8,s*Math.PI/2,6.0,2]);
    return{geo:g,plates,wheels:triDual([-9.3,-10.5,-11.7]),len:13.4,back:12.6,lodSpec:{k:'tbox',len:13.4,back:12.6,H:3.9}}},
  container(){const g=new Geo(); // YENİ DORSE 3: İskelet şasi üstünde oluklu 40ft deniz konteyneri
    // siyah iskelet şasi kirişleri + köşe kilitleri (twist-lock)
    g.box(0,.76,-5.8,1.18,.34,12.8,'#1a1c20');g.box(0,.94,-12.15,2.48,.18,.36,'#1a1c20');g.box(0,.94,.35,2.48,.18,.36,'#1a1c20');
    legs(g,-2.0);sideGuard(g,2.46,-7.5,-2.8,.48);chocks(g,1.1,.6,-8.2);
    // oluklu çelik konteyner gövdesi (ayrı canlı nakliye rengi ex=5)
    g.box(0,1.12,-5.9,2.46,2.62,12.2,'#ffffff',5);
    for(let z=-11.7;z<.0;z+=.68)for(const s of[1,-1])g.box(s*1.242,1.22,z,.032,2.42,.26,'#ffffff',5); // oluklu çelik kaburgalar
    for(const z of[-11.95,.15])for(const s of[1,-1])for(const y of[1.14,3.58])g.box(s*1.2,y,z,.14,.16,.18,'#2a2d32'); // köşe döküm kilitleri
    rearDoors(g,-12.02,2.46,1.18,3.68,4);const plates=rear(g,-12.25,2.48,.76,true);
    for(const s of[1,-1])plates.push([s*1.268,2.55,-5.8,s*Math.PI/2,4.8,2]);
    return{geo:g,plates,wheels:triDual([-9.0,-10.2,-11.4]),len:13.0,back:12.3,lodSpec:{k:'tbox',len:13.0,back:12.3,H:3.75}}},
  carrier(){const g=new Geo(); // YENİ DORSE 4: Çift katlı oto taşıyıcı dorse (üstünde 3 renkli otomobil yüklü!)
    const ST='#3b4a5e',ST2='#27313d';
    g.box(0,.66,-6.2,2.46,.16,13.0,ST2);legs(g,-2.2);sideGuard(g,2.46,-7.4,-2.8,.44);
    // yan kafes direkleri ve üst güverte rampası
    for(const s of[1,-1]){
      g.box(s*1.16,2.24,-6.2,.12,.14,12.6,ST);
      for(const z of[.1,-3.0,-6.2,-9.4,-12.3]){g.box(s*1.16,.76,z,.12,2.1,.12,ST);g.box(s*1.16,.84,z-.15,.08,.08,3.0,ST2)}
    }
    g.box(0,2.24,-6.2,2.2,.1,12.4,'#5d646d'); // üst kat metal platform
    // üstte 2, altta 1 gerçekçi otomobil yükü (farklı gerçekçi boyalarda, camlı, jantlı, far/stoplu!)
    const miniCar=(y,z,col)=>{g.box(0,y+.22,z,1.72,.52,4.1,col,0,.95,.96);g.box(0,y+.72,z-.18,1.44,.48,2.15,col,0,.82,.68);
      g.box(0,y+.75,z-.18,1.47,.40,1.76,GL,10,.83,.72);g.box(0,y+.75,z+.78,1.36,.40,.14,GL,10,.84,.7);g.box(0,y+.75,z-1.15,1.36,.40,.14,GL,10,.84,.7);
      for(const s of[1,-1]){g.box(s*.64,y+.48,z+2.05,.3,.11,.04,'#dce4ec');g.box(s*.64,y+.5,z-2.05,.32,.11,.04,'#8f1a16')}
      for(const sx of[-.82,.82])for(const sz of[1.25,-1.25]){g.tube(sx,y+.26,z+sz,.26,.18,10,'#191b1e');g.tube(sx+Math.sign(sx)*.01,y+.26,z+sz,.15,.19,8,RIM)}};
    miniCar(2.34,-2.4,'#e8e7e2');miniCar(2.34,-7.9,'#2c4d75');miniCar(.82,-5.4,'#9e2620');
    // arka katlanır yükleme rampası
    g.box(0,.82,-12.75,2.2,1.5,.1,ST);
    const plates=rear(g,-12.8,2.48,.72,true);
    return{geo:g,plates,wheels:triDual([-9.4,-10.7]),len:13.5,back:12.8,lodSpec:{k:'tcar',len:13.5,back:12.8,H:3.8}}},
  tank(){const g=new Geo(),n=14,rx=1.22,ry=1.08;
    for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,z)=>V(Math.cos(t)*rx,2.32+Math.sin(t)*ry,z),o=V(0,2.32,-5.6);
      const band=i===0||i===1||i===n-1;g.quad(p(a,.6),p(b,.6),p(b,-11.7),p(a,-11.7),band?'#ffffff':'#dce2e6',band?5:11,o);
      g.tri(p(a,.6),p(b,.6),V(0,2.32,.95),'#cfd5da',11,o);g.tri(p(a,-11.7),p(b,-11.7),V(0,2.32,-12.05),'#cfd5da',11,o)}
    // takviye kemerleri, üst yürüme yolu, 3 dolum kapağı, arka merdiven, hortum boruları, vana dolabı
    for(const z of[-2.2,-5.6,-9.0]){g.cyl(0,3.38,z,.28,.28,.16,10,'#aeb4bb');g.box(0,1.16,z,2.36,.24,.28,'#2a2d32')}
    g.box(-.42,3.42,-5.6,.48,.05,11.6,'#9ea4aa');for(const x of[-.66,-.18])g.box(x,3.58,-5.6,.025,.04,11.4,CH);
    for(const s of[1,-1])tubeZ(g,s*1.12,1.22,-1.6,-8.6,.09,CH,8); // yan hortum muhafaza borusu
    g.box(0,.74,-5.9,1,.36,11.8,DK);legs(g,-2.2);sideGuard(g,2.46,-7.4,-2.9,.48);g.box(-.88,.6,-5.8,.55,.52,1.4,'#5b6066');chocks(g,1.1,.6,-8.0);
    for(const x of[.22,.54])g.box(x,1.0,-12.06,.035,2.4,.035,CH);for(let i=0;i<7;i++)g.box(.38,1.25+i*.32,-12.08,.34,.025,.025,CH);
    const plates=rear(g,-12.1,2.48,.78,true);
    return{geo:g,plates,wheels:triDual([-8.8,-10.0,-11.2]),len:12.9,back:12.1,lodSpec:{k:'ttank',len:12.9,back:12.1,H:3.55}}},
  logs(){const g=new Geo();g.box(0,.98,-5.8,2.38,.2,12.5,DK);g.box(0,1.16,.38,2.36,2.1,.14,'#3a3e44'); // ön koruma duvarı
    legs(g,-2.1);sideGuard(g,2.38,-7.4,-2.9,.48);
    for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){const x=(i-(3-r)/2)*.56,y=1.48+r*.48,o=V(x,y,-5.8);for(let k=0;k<7;k++){const a=k/7*6.2832,b=(k+1)/7*6.2832,p=(t,z)=>V(x+Math.cos(t)*.27,y+Math.sin(t)*.27,z);g.quad(p(a,-.1),p(b,-.1),p(b,-11.6),p(a,-11.6),'#724c2e',0,o);g.tri(p(a,-11.6),p(b,-11.6),V(x,y,-11.6),'#d9b382',0,o);g.tri(p(a,-.1),p(b,-.1),V(x,y,-.1),'#d9b382',0,o)}}
    for(const z of[-1.2,-4.4,-7.6,-10.8]){for(const s of[1,-1])g.box(s*1.18,1.12,z,.09,1.88,.11,'#c85220');g.box(0,2.82,z,2.36,.04,.04,CH)} // kazıklar ve gergi zinciri
    const plates=rear(g,-12.1,2.48,.78,true);return{geo:g,plates,wheels:triDual([-9.3,-10.6]),len:12.5,back:12.1,lodSpec:{k:'tbox',len:12.5,back:12.1,H:3.0}}},
  caravan(){const g=new Geo();
    // çeki oku A-çerçevesi + ön gaz tüpü dolabı + destek tekeri
    for(const s of[1,-1])g.quad(V(0,.46,0),V(s*.06,.46,0),V(s*.65,.46,-1.3),V(s*.56,.46,-1.3),DK,0,V(0,9,-.6));
    g.cyl(.08,.24,-.48,.05,.05,.38,6,CH);g.box(0,.58,-1.38,1.38,.62,.42,'#e6e0d2',0,.9,.75);
    g.loft([[-5.35,.9,1.94],[-5.15,1,2.42],[-1.85,1,2.46],[-1.45,.96,1.72],[-1.28,.9,1.12]].map(([z,k,y])=>({z,ring:ring(1.08*k,.44,y,'mod')})),'#f5efe0',0);
    for(const s of[1,-1]){
      for(const z of[-2.6,-4.2]){g.box(s*1.08,1.24,z,.024,.6,.96,'#191c20');g.box(s*1.09,1.28,z,.018,.52,.88,'#6c583c',6);g.box(s*1.098,1.28,z,.012,.52,.88,GL,15)}
      g.box(s*1.085,.84,-3.3,.02,.2,3.7,'#ffffff',5);g.box(s*1.088,.78,-3.3,.018,.06,3.7,'#3d4650');
    }
    g.box(-1.085,.56,-1.95,.018,1.62,.62,'#eae4d6');g.box(-1.095,1.38,-1.95,.018,.48,.4,GL,10);
    g.box(0,1.3,-5.33,1.14,.56,.03,'#191c20');g.box(0,1.34,-5.34,1.06,.48,.02,GL,10);
    g.box(0,2.46,-3.2,.7,.14,.7,'#e2e5e8'); // tavan havalandırma kapağı
    const plates=rear(g,-5.36,2.04,.74,false);return{geo:g,plates,wheels:pair(-3.4,2.1,.33,.21),len:5.45,back:5.36,lodSpec:{k:'tbox',len:4.2,back:5.36,H:2.46}}},
  hay(){const g=new Geo();g.box(0,.7,-2.65,2.14,.16,4.1,'#6d492c');g.box(0,.6,-.4,.1,.1,1.6,DK);
    for(const s of[1,-1]){g.box(s*1.06,.86,-2.65,.06,.34,4.0,'#7e5534');for(const z of[-.8,-2.0,-3.3,-4.5])g.box(s*1.07,.84,z,.08,.42,.08,'#3a3e44')}
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=j?.52:-.52,z=-1.3-i*1.26;g.box(x,.86,z,.98,.84,1.14,'#d9b34a',0,.96,.96);for(const dz of[-.3,.3])g.box(x,.87,z+dz,1.0,.85,.025,'#8a6a2a')}
    g.box(0,1.72,-2.55,1.12,.8,1.22,'#cfa63d',0,.95,.95);const plates=rear(g,-4.7,2.12,.56,false);
    return{geo:g,plates,wheels:pair(-3.2,2.14,.4,.24),len:4.75,back:4.7,lodSpec:{k:'tbox',len:4.1,back:4.7,H:2.4}}},
};

// --- Uzak mesafe basit geometri (LOD: ~120-260 üçgen, aynı siluet ve ışıklar) ---
function buildLod(m){
  const s=m.lodSpec;if(!s)return null;
  const g=new Geo();
  if(s.k==='car'){
    const{L,W,H,hood,belt,trunk,clear,c,tw,yl}=s,h=L/2,wb=W*.9,wt=W*tw;
    g.box(0,clear,0,W,belt-clear,L,'#ffffff',5,.96,.98);
    g.box(0,belt-.02,(c[0]+c[3])/2,wb,H-belt+.04,c[3]-c[0],'#ffffff',16,tw/.9,(c[2]-c[1])/Math.max(.3,c[3]-c[0]));
    g.box(0,belt+.02,(c[0]+c[3])/2,wb*.96,H-belt-.08,c[3]-c[0]-.08,GL,10,tw/.9,(c[2]-c[1])/Math.max(.3,c[3]-c[0]));
    if(s.taxi)g.box(0,H+.02,.1,.48,.16,.2,'#ffe9a0',6);
    if(s.police){g.box(.26,H+.03,0,.44,.12,.2,'#1d4ed8',6);g.box(-.26,H+.03,0,.44,.12,.2,'#c81e1e',6)}
    if(s.spare)g.box(0,trunk-.1,-h-.14,.55,.55,.22,'#191b1e');
    if(s.spoiler)g.box(0,trunk+.12,-h+.24,W*.86,.06,.24,'#ffffff',5);
    for(const e of[1,-1]){g.box(e*(W/2-.22),yl,h+.01,.3,.12,.04,'#eef4f8',1);g.box(e*(W/2-.22),trunk-.38,-h-.01,.32,.13,.04,'#b01a14',2)}
  }else if(s.k==='bus'||s.k==='van'){
    const{L,W,H,yb}=s,h=L/2;
    g.box(0,.34,0,W,yb-.34,L,'#ffffff',5,.98,.99);
    g.box(0,yb,0,W*.96,H-yb,L*.98,'#ffffff',16,.95,.96);
    g.box(0,yb+.06,0,W*.98,(H-yb)*.68,L*.88,GL,10);
    g.box(0,yb+.06,h-.02,W*.86,(H-yb)*.72,.06,GL,10);
    for(const e of[1,-1]){g.box(e*(W/2-.28),.72,h+.01,.36,.16,.04,'#eef4f8',1);g.box(e*(W/2-.28),.8,-h-.01,.38,.18,.04,'#b01a14',2)}
  }else if(s.k==='truck'||s.k==='mixer'||s.k==='semi'){
    const{L,W,H,cabZ=0}=s,h=L/2;
    const c0=s.k==='semi'?1.0:cabZ;
    g.box(0,.42,(c0+h)/2,W,Math.min(H,2.9)-.42,h-c0,'#ffffff',5,.96,.98);
    g.box(0,1.62,h-.02,W*.86,.9,.06,GL,10);
    if(s.k==='truck')g.box(0,.98,(-h+cabZ)/2,W,H-.98,cabZ+h,'#eef0ee',0);
    else if(s.k==='mixer')g.box(0,1.25,-1.0,W*.82,H-1.35,4.6,'#ecebe4',0,.7,.85);
    else g.box(0,.62,-1.1,W*.45,.45,3.5,DK);
    for(const e of[1,-1]){g.box(e*(W/2-.3),.68,h+.01,.4,.18,.04,'#eef4f8',1);g.box(e*(W/2-.3),.76,-h-.01,.44,.16,.04,'#b01a14',2)}
  }else if(s.k==='tractor'){
    const{L,W,H}=s;g.box(0,.6,.8,.8,.75,1.7,'#ffffff',5);g.box(0,1.1,-.8,1.35,H-1.1,1.4,'#ffffff',5);
    for(const e of[1,-1]){g.box(e*.25,1.0,1.7,.2,.14,.04,'#eef4f8',1);g.box(e*.7,1.28,-1.45,.18,.14,.04,'#b01a14',2)}
  }else if(s.k==='tbox'||s.k==='ttank'||s.k==='tcar'){
    const{len,back,H}=s,z0=-back,z1=z0+len;
    g.box(0,1.0,(z0+z1)/2,2.46,H-1.0,len,s.k==='ttank'?'#dce2e6':'#ffffff',s.k==='ttank'?11:5);
    for(const e of[1,-1])g.box(e*.92,.78,-back-.01,.48,.16,.04,'#b01a14',2);
  }
  return g.build();
}

// --- Gerçek trafik dağılımlı renk paletleri (%75 beyaz/gümüş/gri/siyah, %25 canlı tonlar) ---
const CC=[
  '#ecebe6','#ecebe6','#f2f1ec','#e2e3df','#e6e6e2','#dadbd8', // beyaz/inci (~%30)
  '#bcc2c8','#a8b0b8','#c8cdd2','#969fa8', // gümüş/açık gri (~%20)
  '#565d66','#444a52','#676e76','#202328','#2a2e35','#1b1e23', // koyu gri/siyah (~%28)
  '#233e60','#2e5078','#8e2521','#b83328','#b5a992','#2e5543','#3c6a78','#ba5d2a' // canlı/nadir (~%22)
];
const CC_OLD=['#ede7d8','#d8d2c2','#7f95a8','#c2a65a','#9e352c','#546e5a','#b2b7bc','#3c4148','#f0ece2','#445873'];
const CC_COM=['#efefef','#e8e9e6','#f2f1ec','#b8bec4','#5a616a','#284568','#8d949b','#c83b2e','#d97828'];
const CC_HVY=['#ecebe6','#243f62','#9a2620','#b6bcc2','#3b434d','#2e5b46','#e0a124','#f0ece2','#4b5263'];
const CC_SPT=['#1e2126','#ecebe6','#c4261e','#234872','#a8b0b8','#e3a624','#d95c1e','#3c424a'];
// araçtan araca değişen tavan ve dorse renkleri
export const ROOF_COLS=['#1b1e23','#f0ece2','#c2c7cc','#2b313a'];
export const TR_COLS=['#ecece8','#24446b','#9e2a22','#49525c','#b6bcc2','#2c5c49','#c96824','#e4a82c'];

// siluet ailesi: yan yana benzeyen gövdelerin arka arkaya doğmasını önler
export const FAM={
  hatch:'hatch',hatch2:'hatch',hatch3:'hatch',citycar:'hatch',mini:'hatch',
  sedan:'sedan',sedan2:'sedan',sedan3:'sedan',oldsedan:'sedan',boxsedan:'sedan',fastback:'sedan',taxi:'sedan',police:'sedan',
  wagon:'wagon',wagon2:'wagon',mpv:'wagon',
  cross:'suv',suv:'suv',jeep:'suv',big4x4:'suv',
  pickup:'pickup',crewpickup:'pickup',
  van:'van',dolmus:'van',minibus:'van',rv:'van',boxvan:'van',
  bus:'bus',midibus:'bus',
  truck:'truck',flatbed:'truck',dump:'truck',mixer:'truck',plow:'truck',
  semi:'semi',tractor:'tractor',
  coupe:'sport',sport:'sport',moto:'moto',
  ambulance:'van',fire:'truck'
};

// siren çalan araçlar: olağan trafiğe karışmaz, KINDS ile aynı satır biçimi. m.beacon: tepe lambaları [x,y,z,renk]
export const EMERGENCY=[['ambulance',0,1,1.35,['#f4f6f8']],['fire',0,1,1.15,['#c4161c']],['police',0,1,1.45,['#f4f6f8']]];
// DİKKAT: coupe ve sport her zaman son iki eleman kalır (traffic.js KINDS.at(-1/-2))
export const KINDS=[
  ['hatch',0,7,1,CC],['hatch2',0,8,1.03,CC],['hatch3',0,4,.9,CC],['citycar',0,7,.92,CC],['mini',0,5,.93,CC_OLD],
  ['sedan',0,9,1.02,CC],['sedan2',0,8,1.08,CC],['sedan3',0,5,.9,CC_OLD],['oldsedan',0,6,.88,CC_OLD],['boxsedan',0,6,.9,CC_OLD],['fastback',0,6,1.12,CC],
  ['wagon',0,5,1,CC],['wagon2',0,5,1.02,CC],['mpv',0,5,.96,CC],
  ['cross',0,8,1.02,CC],['suv',0,6,1.05,CC],['jeep',0,4,.92,CC_OLD],['big4x4',0,5,1.0,CC],
  ['taxi',0,4,1.05,['#f4b81c']],['police',0,2,1.05,['#f4f6f8']],
  ['pickup',0,5,.96,CC_COM],['crewpickup',0,6,.99,CC],
  ['van',0,6,.95,CC_COM],['dolmus',0,4,.95,['#2f7fb5','#f4b81c','#ecebe6']],['minibus',0,5,.96,CC_COM],['rv',0,3,.85,['#3f7d58','#d96f32','#2f5d8a','#9e352c']],
  ['boxvan',0,6,.9,CC_COM],['midibus',0,4,.92,CC_HVY],['bus',0,5,.94,CC_HVY],
  ['truck',0,5,.85,CC_HVY],['flatbed',0,5,.84,CC_HVY],['dump',0,3,.78,['#e3a72f','#d96f32','#2f5d8a','#ecebe6']],['mixer',0,3,.76,['#e8e7e2','#e3a72f','#c8372d','#2f5d8a']],
  ['tractor',0,2,.36,['#c8372d','#3f7d58','#2f5d8a']],['tractor','hay',2,.33,['#c8372d','#3f7d58']],
  ['moto',0,9,1.38,CC_SPT,'fast'],
  ['semi','box',5,.84,CC_HVY],['semi','reefer',5,.84,CC_HVY],['semi','curtain',5,.84,CC_HVY],['semi','container',4,.83,CC_HVY],['semi','carrier',3,.82,CC_HVY],['semi','tank',3,.82,CC_HVY],['semi','logs',2,.78,CC_HVY],
  ['suv','caravan',3,.85,CC],
  ['plow',0,0,.48,['#e06a14','#e87e1a']],
  ['coupe',0,5,1.42,CC_SPT,'fast'],['sport',0,4,1.55,CC_SPT,'fast']
];
const cache={};
export function vehicle(k){return cache[k]||(cache[k]=(()=>{const m=D[k]();m.g=m.geo.smooth().build();m.lod=buildLod(m);return m})())}
export function trailer(k){return cache['t'+k]||(cache['t'+k]=(()=>{const m=TR[k]();m.g=m.geo.smooth().build();m.lod=buildLod(m);return m})())}
// ezilebilir sürüm: sac daha sık üçgenlere bölünür
export function fine(m){if(!m.fg){const g=Object.assign(new Geo(),{p:[...m.geo.p],n:[...m.geo.n],c:[...m.geo.c],e:[...m.geo.e]});g.subdivide(m.L>6?.8:.42);m.fg=g.smooth().build();m.fp=m.fg.attributes.position.array}return m}
// araçtan araca değişen tavan aksesuarları (birim ölçek: 1m en x 1m boy; Traffic tek InstancedMesh ile çizer)
// k: 0 tavan rayı+çubuk, 1 aerodinamik portbagaj kutusu, 2 yüklü portbagaj sepeti
export function roofAccGeo(k=0){const g=new Geo();
  for(const s of[1,-1]){g.box(s*.46,0,0,.045,.045,1.0,DK);for(const z of[-.38,.38])g.box(s*.46,-.04,z,.04,.05,.07,DK)}
  for(const z of[-.34,.34])g.box(0,.035,z,.96,.03,.045,'#9ea4aa');
  if(k===1){g.loft([-.48,-.36,.15,.44,.52].map((z,i)=>{const w=[.2,.32,.33,.28,.12][i],h=[.14,.28,.3,.22,.1][i];return{z,ring:[[w,.05],[w*1.04,h*.6],[w*.75,h]]}}),'#1c2026',0)}
  else if(k===2){g.box(0,.055,0,.88,.06,.86,DK);g.box(-.14,.11,-.04,.44,.22,.56,'#8a5a34',0,.95,.95);g.box(.24,.11,.06,.28,.16,.44,'#3c606d',0,.92,.92)}
  return g.smooth(.7).build()}
// k: 0 beş kollu alaşım, 1 delikli çelik, 2 çok kollu kapak, 3 ağır vasıta, 4 klasik krom çemberli derin jant (oyuncu)
// 90 m ötesi: sade teker (lastik + jant tekeri)
export function wheelFar(){const g=new Geo();g.tube(0,0,0,1,.9,8,'#191b1e');for(const s of[1,-1])for(let i=0;i<8;i++){const q=t=>V(s*.47,Math.sin(t/8*6.2832)*.6,Math.cos(t/8*6.2832)*.6);g.tri(q(i),q(i+1),V(s*.47,0,0),'#8d9399',0,V(0,0,0))}return g.build()}
export function wheelGeo(k=0){const g=new Geo(),n=k===4?28:24,P=[[.65,.44],[.69,.505],[.76,.535],[.87,.535],[.95,.49],[.992,.4],[1,.27]],K='#191b1e',SW='#23262b',Q=[...P,...P.slice().reverse().map(([r,x])=>[r,-x])],p=([r,x],a)=>V(x,Math.sin(a)*r,Math.cos(a)*r),RC=k===1?'#8d9399':k===3?'#c4c8cc':RIM,O=V(0,0,0);
  const band=(s,A,B,col,o=O,ex=0)=>{for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;g.quad(p([A[0],s*A[1]],a),p([A[0],s*A[1]],b),p([B[0],s*B[1]],b),p([B[0],s*B[1]],a),col,ex,o)}},spot=(s,r,a,R,x,col,m=7,ex=0)=>{const y=Math.sin(a)*r,z=Math.cos(a)*r;for(let i=0;i<m;i++){const q=t=>V(s*x,y+Math.sin(t/m*6.2832)*R,z+Math.cos(t/m*6.2832)*R);g.tri(q(i),q(i+1),V(s*x,y,z),col,ex,V(0,y,z))}};
  for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,m=(a+b)/2,c=V(0,Math.sin(m)*.78,Math.cos(m)*.78);for(let j=0;j<Q.length-1;j++){const side=j===1||j===2||j===Q.length-3||j===Q.length-4;g.quad(p(Q[j],a),p(Q[j+1],a),p(Q[j+1],b),p(Q[j],b),side?SW:K,0,c)}}
  for(const s of[1,-1]){band(s,[.66,.46],[.61,.50],k===4?CH:RC,O,11);band(s,[.61,.50],[.57,.45],RC,O,11);
    for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,m=(a+b)/2;if(k!==2&&k!==4)g.quad(p([.57,s*.45],a),p([.57,s*.45],b),p([.54,s*.12],b),p([.54,s*.12],a),k?RC:'#6b7075',11,V(s*.3,Math.sin(m)*2,Math.cos(m)*2))}
    if(k===0){band(s,[.54,.12],[.06,.12],'#141517');band(s,[.44,.16],[.15,.16],'#8b9095',O,11);for(let i=0;i<5;i++){const a=i/5*6.2832,q=(r,t,x)=>V(s*x,Math.sin(a+t)*r,Math.cos(a+t)*r),A=q(.14,-.6,.44),B=q(.14,.6,.44),C=q(.58,.15,.46),D=q(.58,-.15,.46),dn=v=>v.clone().setX(s*.26),o=V(0,Math.sin(a)*.35,Math.cos(a)*.35);g.quad(A,B,C,D,RC,11,o);g.quad(B,C,dn(C),dn(B),RC,11,o);g.quad(A,D,dn(D),dn(A),RC,11,o);spot(s,.105,a+.63,.022,.47,'#4c5054',5,11)}band(s,[.16,.455],[0,.46],RC,O,11);spot(s,0,0,.065,.475,'#22252a',10)}
    else if(k===1){band(s,[.54,.2],[.42,.36],RC,O,11);band(s,[.42,.36],[.24,.3],RC,O,11);band(s,[.24,.3],[0,.32],'#7c8287',O,11);for(let i=0;i<10;i++)spot(s,.475,i*.62832,.045,.33,'#0b0c0d');for(let i=0;i<5;i++)spot(s,.17,i*1.2566,.028,.34,CH,6,11);spot(s,0,0,.1,.36,'#33373b',10)}
    else if(k===2){band(s,[.57,.45],[.16,.52],RC,O,11);for(let i=0;i<9;i++){const a=i/9*6.2832,q=(r,t,x)=>V(s*x,Math.sin(a+t)*r,Math.cos(a+t)*r);g.quad(q(.26,-.1,.508),q(.26,.1,.508),q(.54,.13,.468),q(.54,-.13,.468),'#17181b',0,O)}band(s,[.16,.52],[0,.53],RC,O,11);spot(s,0,0,.08,.545,'#22252a',10)}
    else if(k===4){ // klasik derin krom çemberli 8 delikli çelik/alaşım jant + fren diski ve kaliperi
      band(s,[.57,.45],[.53,.28],'#b8bec5',V(s*.35,0,0),11);band(s,[.53,.28],[.51,.14],'#141517');band(s,[.45,.17],[.18,.17],'#868c92',O,11);
      g.box(s*.21,.22,.28,.12,.22,.14,'#4d2420'); // fren kaliperi
      band(s,[.53,.29],[.22,.43],'#d8dde3',O,11);band(s,[.22,.43],[.18,.48],CH,O,11);band(s,[.18,.48],[0,.505],CH,O,11);
      for(let i=0;i<8;i++){const a=i/8*6.2832,q=(r,t,x)=>V(s*x,Math.sin(a+t)*r,Math.cos(a+t)*r);g.quad(q(.33,-.085,.387),q(.33,.085,.387),q(.47,.105,.324),q(.47,-.105,.324),'#15171a',0,O)}
      for(let i=0;i<5;i++)spot(s,.235,i*1.2566,.024,.445,'#646a70',6,11);spot(s,0,0,.1,.515,'#1c1e22',12);spot(s,0,0,.072,.52,CH,12,11)}
    else{band(s,[.54,.12],[.36,.14],RC,O,11);band(s,[.36,.14],[.28,.4],RC,V(s*.2,0,0),11);band(s,[.28,.4],[0,.42],RC,O,11);for(let i=0;i<8;i++){spot(s,.455,i*.7854,.05,.145,'#0b0c0d');spot(s,.225,i*.7854+.39,.026,.43,'#4c5054',6,11)}spot(s,0,0,.12,.45,'#8d9399',10,11)}}
  return g.smooth(.8).build()}
// Oyuncunun arabası: klasik kırmızı coupe-sedan, krem tavan
export function playerCar(){const cab=new Geo(),m=car({cab,L:4.4,W:1.76,H:1.38,hood:.92,belt:.94,trunk:.95,c:[-1.42,-.88,.3,.98],r:.33,chrome:1,grille:1,roof:'#ffffff',roofEx:5,stripe:1,ww:.23,pipe:[-.5],lw:.32});m.geo.subdivide(.34);{const g=m.geo,K=[];for(let i=0;i<g.e.length;i+=3){const f=k=>[g.p[(i+k)*3],g.p[(i+k)*3+1],g.p[(i+k)*3+2]],v=[f(0),f(1),f(2)];if(!(g.n[i*3+1]>.9&&v.every(a=>a[1]>.9&&a[1]<.96&&a[2]>-1.43&&a[2]<.985&&Math.abs(a[0])<.84)))K.push(i,i+1,i+2)}const c=(a,n)=>K.flatMap(i=>Array.from({length:n},(_,k)=>a[i*n+k]));g.p=c(g.p,3);g.n=c(g.n,3);g.c=c(g.c,3);g.e=c(g.e,1)}m.g=m.geo.smooth().build();m.cab=cab.smooth().build();return m}
export function interior(){ // sürücü solda (+x)
  const g=new Geo(),L='#5b3a29',B='#23201f';g.box(0,.62,.88,1.46,.3,.5,L,0,1,.72);g.box(0,.9,.82,1.44,.035,.44,B);g.box(.36,.91,.76,.46,.17,.26,B,0,.9,.8);g.box(-.3,.7,.622,.42,.13,.02,'#c9b48c');g.box(0,.74,.62,.1,.1,.02,CH);
  for(const s of[1,-1]){g.box(s*.76,.3,.1,.08,.62,1.7,L);g.box(s*.74,.9,.1,.1,.04,1.7,B);
    const A=[[s*.79,.92,.97],[s*.63,1.35,.31]],w=.035;const o=V(s*2,1.1,.6);const p=(q,dx,dz)=>V(q[0]+dx,q[1],q[2]+dz);g.quad(p(A[0],-w*s,-w),p(A[0],w*s,w),p(A[1],w*s,w),p(A[1],-w*s,-w),'#efe6d2',0,V(s*3,1.2,1.4))}
  const dn=(x0,x1,z0,z1,y,c)=>g.quad(V(x0,y,z0),V(x1,y,z0),V(x1,y,z1),V(x0,y,z1),c,0,V(0,9,0));dn(-.66,.66,-1,.3,1.35,'#8f8676');g.box(0,1.315,.29,1.24,.045,.05,'#6f675b');
  for(const x of[-.62,-.08,.08,.68]){g.box(x,.79,.625,.13,.075,.02,'#121213');for(let i=0;i<4;i++)g.box(x,.798+i*.017,.612,.115,.005,.012,'#4a4a4c')}g.box(0,.64,.612,.2,.06,.02,'#121213');for(const x of[-.085,.085])g.tube(x,.67,.6,.014,.03,8,CH);for(let i=0;i<5;i++)g.box(-.05+i*.025,.648,.6,.018,.012,.01,'#8d9399');g.box(-.3,.815,.622,.42,.006,.02,CH);g.box(-.3,.7,.61,.05,.02,.02,CH);
  g.box(-.36,.3,-.15,.5,.16,.5,L);g.box(-.36,.42,-.42,.48,.55,.13,L);g.box(0,.35,.25,.22,.2,.7,B);g.cyl(0,.55,.35,.02,.02,.16,6,CH);g.blob(0,.74,.35,.04,.04,.04,B,1,0);
  return g.build()}
export function steering(){const g=new Geo(),n=22,R=.185,r=.016;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;for(let k=0;k<6;k++){const u=k/6*6.2832,v=(k+1)/6*6.2832,p=(t,q)=>V(Math.cos(t)*(R+Math.cos(q)*r),Math.sin(t)*(R+Math.cos(q)*r),Math.sin(q)*r),m=(a+b)/2;g.quad(p(a,u),p(b,u),p(b,v),p(a,v),'#1d1a19',0,V(Math.cos(m)*R,Math.sin(m)*R,0))}}
  g.box(0,-.012,0,R*2,.03,.015,CH);g.box(0,-R,0,.03,R,.015,CH);g.box(0,-.045,-.012,.1,.09,.03,'#5b3a29');
  for(const s of[1,-1]){g.blob(s*R*.96,.05,-.01,.035,.05,.04,'#d9a27a',1,.05);g.box(s*(R*.96+.02),-.07,-.12,.06,.09,.2,'#3a5a78')}return g.build()}
// --- doğa ---
export function plants(){const o={},mk=(k,f)=>{const b=lod=>{far=lod;r=rng(k.length*31+k.charCodeAt(0));const g=new Geo();g.u=[];f(g);return g.build()};o[k]=b(false);const F=b(true);if(F.attributes.position.count<o[k].attributes.position.count)o[k].far=F};let far=false,r;
  const Z=V(0,0,0),tint=(c,k)=>new T.Color(c).multiplyScalar(k);const R=(a,b)=>a+(b-a)*r();
  // gövde -> ana dallar -> ince dallar; yaprak kartları dal uçlarında, normaller taç merkezinden yayılır
  const tree=(g,o)=>{const{h,rad,n,len,lift=.75,bark,size=.8,cards=4,uv='leaf',cols,sub=3,flat=1}=o,top=V(R(-.12,.12),h,R(-.12,.12)),C=V(0,h+len*.45,0),tips=[];g.limb(V(0,-.35,0),V(0,.25,0),rad*1.55,rad*1.08,9,bark);g.limb(V(0,.25,0),top,rad*1.08,rad*.72,9,bark);
    const cn=far?Math.ceil(cards*.4):cards,sz=far?size*1.45:size,grow=(p,d,L,w,lv)=>{const m=p.clone().addScaledVector(d,L*.5).add(V(R(-.1,.1),R(-.05,.12),R(-.1,.1)).multiplyScalar(L)),e=m.clone().addScaledVector(d,L*.42).add(V(0,L*.1*lift,0));if(!far)g.limb(p,m,w,w*.7,lv?3:5,bark);if(!far||!cards)g.limb(m,e,w*.7,w*.35,3,bark);else if(!lv)g.limb(p,e,w,w*.35,3,bark);tips.push([e,d]);
      if(lv<1)for(let i=0;i<sub;i++){const a=i/sub*6.283+R(0,1),s=V(Math.cos(a),R(-.15,.6),Math.sin(a)).multiplyScalar(.85).add(d).normalize();grow(i?m:e,s,L*R(.5,.66),w*.42,lv+1)}};
    for(let i=0;i<n;i++){const a=i*2.4+R(-.3,.3),u=i/n,q=V(Math.cos(a),lift*(.35+u*1.25)*flat,Math.sin(a)).normalize();grow(V(0,h*(.66+.34*u),0).add(top.clone().multiplyScalar(0)),q,len*R(.85,1.1)*(1-.18*u),rad*.5,0)}grow(top,V(R(-.15,.15),1,R(-.15,.15)).normalize(),len*.85*flat,rad*.55,0);
    for(const[e,d]of tips)for(let i=0;i<cn;i++){const t=d.clone().add(V(R(-.8,.8),R(-.35,.75),R(-.8,.8))).normalize(),f=V(R(-1,1),R(-.4,1),R(-1,1)).cross(t).normalize(),s=sz*1.22*R(.75,1.2),c=e.clone().addScaledVector(t,s*.62),nn=c.clone().sub(C);const out=Math.min(1,nn.length()/(len*1.25)),nY=nn.y/len;nn.normalize().multiplyScalar(.9).add(V(0,.35,0)).normalize();
      g.card(c,f.multiplyScalar(s),t.multiplyScalar(s),nn,tint(cols[Math.floor(r()*cols.length)],(uv==='fall'?.95:1.75)*(.42+.5*out+.2*nY)*R(.82,1.14)),UV[uv])}};
  const con=(g,c,H,W,N=12)=>{if(far)N=8;g.limb(V(0,-.3,0),V(0,H*.45,0),.2,.13,8,'#9a8672');g.limb(V(0,H*.45,0),V(0,H*.95,0),.13,.03,6,'#9a8672');for(let l=0;l<N;l++){const u=l/(N-1),y=H*(.13+.8*u),ln=W*(1-u*.87)*R(.86,1.1),k=far?4:u>.75?4:6;for(let i=0;i<k;i++){const a=i/k*6.283+l*1.1+R(0,.45),d=V(Math.cos(a),0,Math.sin(a)),dr=.3+.3*r()+u*.12-(l<2?.12:0),L=ln*R(.82,1.14),ax=d.clone().multiplyScalar(Math.cos(dr)).add(V(0,-Math.sin(dr),0)),side=V(-d.z,0,d.x);
        g.card(V(0,y+H*.05,0).addScaledVector(ax,L*.52),side.multiplyScalar(L*(far?.85:.6)),ax.multiplyScalar(-L*.56),d.clone().multiplyScalar(.75).add(V(0,.65,0)).normalize(),tint(c,1.75*(.6+.45*u)*R(.8,1.15)),UV.pine)}
      if(u<.8&&!far)for(let i=0;i<3;i++){const a=i*2.1+l,q=V(Math.cos(a),0,Math.sin(a));g.card(V(0,y,0),q.clone().multiplyScalar(ln*.5),V(0,H*.075,0),V(0,.6,0),tint(c,.45),UV.pine)}}
    for(const a of[0,1.05,2.1])for(const[y,w,h]of[[.94,.15,.075],[.885,.27,.06]])g.card(V(0,H*y,0),V(Math.cos(a)*w,0,Math.sin(a)*w),V(0,-H*h,0),V(0,1,0),tint(c,1.75),UV.pine)};
  mk('pine',g=>con(g,'#55683f',8.6,2.5));mk('spruce',g=>con(g,'#465c45',9.8,2.15,13));
  mk('oak',g=>tree(g,{h:2.3,rad:.27,n:6,len:2.15,bark:'#8d7d6b',cols:['#6d8038','#5f7334','#7b8a40'],size:.92}));mk('plane',g=>tree(g,{h:3.1,rad:.3,n:7,len:2.6,bark:'#a59c86',cols:['#74873f','#67793a'],size:1.05,flat:.85}));
  const au=(k,c)=>mk(k,g=>tree(g,{h:2.4,rad:.2,n:6,len:2,bark:'#7d6c5c',uv:'fall',cols:c,size:.86,lift:.95}));au('autA',['#ffe9c0','#fff0d0','#f0d09a']);au('autB',['#ff9a70','#f0805c','#ffb080']);au('autC',['#ffc890','#f2ae72','#d8a070']);
  mk('birch',g=>tree(g,{h:3.6,rad:.12,n:6,len:1.35,bark:'#f4f0e6',cols:['#8f9a44','#a3a552','#7f8d3e'],size:.62,lift:1.2}));
  mk('bare',g=>tree(g,{h:2.6,rad:.17,n:6,len:1.9,bark:'#7a6d60',cols:['#a08a5a'],size:.5,cards:0,sub:4,lift:1}));
  mk('cypress',g=>{g.limb(V(0,-.3,0),V(0,1.2,0),.15,.12,7,'#8d7d6b');for(let i=0;i<64;i++){const u=i/64,a=i*2.4,w=.62*Math.sin(Math.min(1,u*3+.3)*1.57)*(1-u*.85),d=V(Math.cos(a),0,Math.sin(a)),t=d.clone().multiplyScalar(.35).add(V(0,1,0)).normalize();g.card(V(0,.6+u*6,0).addScaledVector(d,w*.6),V(-d.z,0,d.x).multiplyScalar(.42),t.multiplyScalar(-.62),d.clone().add(V(0,.4,0)).normalize(),tint('#4d5f3b',1.75*R(.6,1.1)),UV.pine)}});
  mk('olive',g=>tree(g,{h:1.3,rad:.26,n:5,len:1.55,bark:'#9a8f7e',cols:['#8b9270','#7d8662','#9aa07f'],size:.68}));
  mk('palm',g=>{for(let i=0;i<5;i++)g.limb(V(i*i*.05,i*1.1,0),V((i+1)**2*.05,i*1.1+1.12,0),.2-.02*i,.18-.02*i,8,i%2?'#a8937a':'#b7a288');for(let k=0;k<15;k++){const a=k/15*6.283+r()*.3,d=V(Math.cos(a),0,Math.sin(a)),side=V(-d.z,0,d.x).multiplyScalar(.7),up=[.75,.35,-.05][k%3];let p=V(1.25,5.6,0);for(let j=0;j<3;j++){const ax=d.clone().add(V(0,up-j*.62,0)).normalize().multiplyScalar(.98),q=p.clone().add(ax),U=UV.palm,v0=U[1]+j/3*(U[3]-U[1]),v1=v0+(U[3]-U[1])/3;g.card(p.clone().add(q).multiplyScalar(.5),side,ax.multiplyScalar(-.5),V(d.x*.4,.9,d.z*.4).normalize(),tint(k%3===2?'#8a8450':'#6f8246',1.75*R(.85,1.15)),[U[0],v0,U[2],v1]);p=q}}});
  mk('bush',g=>tree(g,{h:.12,rad:.05,n:6,len:.72,bark:'#6f6355',cols:['#66773a','#58692f','#77823f'],size:.44,sub:2}));
  mk('shrub',g=>tree(g,{h:.1,rad:.04,n:5,len:.6,bark:'#6f6355',uv:'fall',cols:['#d8a070','#ffc890'],size:.36,sub:2}));
  mk('stone',g=>{for(let i=0;i<6;i++){const s=R(.04,.16);g.blob(R(-.6,.6),s*.3,R(-.6,.6),s*1.2,s*.7,s,['#8c867c','#76716a','#a09884'][i%3],1,.3)}g.smooth(.6)});
  mk('stick',g=>{for(let i=0;i<3;i++){const a=R(0,6),x=R(-.5,.5),z=R(-.5,.5),L=R(.35,.9),d=V(Math.cos(a),R(0,.12),Math.sin(a)),p=V(x,.03,z),e=p.clone().addScaledVector(d,L);g.limb(p,e,.022,.012,3,'#8a7763');g.limb(p.clone().lerp(e,.5),e.clone().add(V(d.z*.2,.06,-d.x*.2)),.012,.006,3,'#8a7763')}});
  mk('litter',g=>{for(let i=0;i<2;i++){const a=R(0,6);g.card(V(i*.9-.45,.04+i*.02,i*.5-.25),V(Math.cos(a),0,Math.sin(a)).multiplyScalar(.95),V(-Math.sin(a),0,Math.cos(a)).multiplyScalar(.95),V(0,1,0),'#efe2cc',UV.litter)}});
  mk('reed',g=>{for(let i=0;i<3;i++){const a=i*1.05+.4,h=.52+i*.06;g.card(V(Math.cos(a+1)*.12,h-.05,Math.sin(a+1)*.12),V(Math.cos(a)*.55,0,Math.sin(a)*.55),V(0,h,0),V(0,1,0),'#cfc39a',UV.dry)}});
  mk('rock',g=>{g.blob(0,.35,0,1,.75,.85,'#85817a',2,.34);g.smooth(.86)});
  mk('aycicek',g=>{for(let i=0;i<4;i++){const a=i*1.7,x=Math.cos(a)*.55,z=Math.sin(a)*.55,h=1.25+i*.12,N=7,f=(t,R,d)=>V(x+Math.cos(t/N*6.2832)*R,h+Math.sin(t/N*6.2832)*R*.92,z+d+Math.sin(t/N*6.2832)*R*-.35);
      for(const[u,w]of far?[[.03,0]]:[[.026,0],[0,.026]])g.tri(V(x-u,0,z-w),V(x+u,0,z+w),V(x,h,z),'#6d8a45',0,V(x-w,h,z-u));for(let q=0;q<(far?1:3);q++){const t=q*2.4+i,y=h*(.3+q*.2),L=.38-q*.03,A=V(x+Math.cos(t)*.02,y,z+Math.sin(t)*.02),T1=V(x+Math.cos(t)*L,y-.07,z+Math.sin(t)*L),s=V(-Math.sin(t)*.12,.04,Math.cos(t)*.12),M=A.clone().lerp(T1,.5);g.tri(A,M.clone().add(s),T1,q%2?'#7c9a4c':'#6c8a42',0,V(x,y-1,z));g.tri(A,T1,M.clone().sub(s).setY(M.y+.04),q%2?'#7c9a4c':'#6c8a42',0,V(x,y-1,z))}
      for(let q=0;q<N;q++){g.tri(f(q-.3,.1,.05),f(q+1.3,.1,.05),f(q+.5,.28,.03),'#ffce2e',0,V(x,h,z-1));g.tri(f(q,.125,.065),f(q+1,.125,.065),f(0,0,.075),'#5a3d25',0,V(x,h,z-1))}}});
  mk('asma',g=>{if(far){for(const z of[-1,1])g.blob(0,1.08,z,.33,.45,1.1,'#617a37',0,.3);return}g.box(0,0,-1.9,.07,1.55,.07,'#7d6a52');g.box(0,1.45,0,.015,.015,4,'#8d9197');g.box(0,0,0,.05,.9,.05,'#5f4a38');for(let i=0;i<4;i++)g.blob(0,1.02+(i%2)*.12,-1.5+i*1,.3,.42,.62,['#5f7a36','#6b853c','#56702f'][i%3],1,.3)});
  mk('hay',g=>{g.tube(0,.75,0,.75,1.3,12,'#d6ae48')});
  mk('grass',g=>{for(let i=0;i<3;i++){const a=i*1.05+.2,h=.3+i*.05;g.card(V(Math.cos(a+1)*.1,h-.04,Math.sin(a+1)*.1),V(Math.cos(a)*.5,0,Math.sin(a)*.5),V(0,h,0),V(0,1,0),tint('#ffffff',1.7),UV.grass)}});
  mk('flower',g=>{for(let i=0;i<4;i++){const a=i*1.7,x=Math.cos(a)*.2,z=Math.sin(a)*.2;g.box(x,0,z,.02,.32,.02,'#5f773a');g.box(x,.3,z,.08,.05,.08,['#f3d34a','#f2f0ea','#d95d78','#f3d34a'][i])}});
  return o}
export {person} from './people.js';
export function cone(){const g=new Geo();g.box(0,0,0,.42,.05,.42,'#d9541e');g.cyl(0,.05,0,.15,.1,.25,8,'#ef6a22');g.cyl(0,.3,0,.1,.075,.16,8,'#fafafa');g.cyl(0,.46,0,.075,.03,.24,8,'#ef6a22');return g.build()}
export function animal(kind){const g=new Geo();if(kind==='sheep'){g.blob(0,.72,0,.36,.34,.55,'#efeadd',1,.16);g.blob(0,.86,.6,.15,.17,.2,'#3b3532',1,0);for(const x of[-.17,.17])for(const z of[-.3,.3])g.box(x,0,z,.08,.45,.08,'#3b3532')}
  else if(kind==='cow'){g.box(0,.75,0,.7,.75,1.7,'#f1ece2',0,.86,.95);g.box(.2,.95,.2,.4,.5,.6,'#5b3a29');g.box(-.2,1,-.45,.4,.5,.5,'#5b3a29');g.box(0,1.05,1.1,.36,.42,.55,'#5b3a29',0,.8,.8);g.box(0,1.05,1.37,.24,.2,.1,'#e8b9a6');for(const s of[1,-1]){g.box(s*.25,1.42,1,.16,.07,.07,'#efe6d2');g.box(s*.23,0,.6,.15,.78,.15,'#f1ece2');g.box(s*.23,0,-.65,.15,.78,.15,'#f1ece2')}}
  else{g.box(0,.85,0,.42,.5,1.15,'#b0733f',0,.85,.95);g.box(0,1.15,.62,.2,.65,.24,'#b0733f');g.box(0,1.68,.78,.2,.22,.42,'#a5683a',0,.8,.9);g.box(0,1.1,-.6,.16,.2,.08,'#f5efe2');for(const s of[1,-1]){g.box(s*.12,1.88,.66,.05,.24,.05,'#6b4a33');g.box(s*.2,2.05,.62,.16,.05,.05,'#6b4a33');for(const z of[-.42,.42])g.box(s*.14,0,z,.08,.88,.08,'#8f5a30')}}
  return g.build()}
// --- yapılar: chunk Geo'suna eklenir (g.m ayarlı olmalı), ön yüz +z ---
const WIN='#ffd98a';
export {house,block,station,stationSigns,parked,merge,tab,tabMat,bench,bin,cabinet,dumpster,busStop} from './town.js';
export function townHall(g){const WL='#d8cbb2',TR='#efe8d8',RF='#5d646b';g.box(0,-2,0,13,8.2,13,WL);g.box(0,-.05,0,13.2,.75,13.2,'#9a9287');g.box(0,6.1,0,13.7,.35,13.7,TR);g.gable(0,6.4,0,13.6,2.7,13.4,RF,WL);
  for(const x of[-5,-2.9,2.9,5])for(const y of[1.3,3.9]){g.box(x,y,6.5,1.15,1.75,.1,TR);g.box(x,y+.1,6.54,.92,1.5,.1,WIN,6)}for(const s of[1,-1])for(const z of[-4,0,4])for(const y of[1.3,3.9])g.box(s*6.52,y,z,.1,1.6,1,WIN,6);
  g.box(0,.0,7.1,4.4,.3,1.3,'#a9a294');for(const x of[-1.7,1.7])g.cyl(x,.3,7.3,.17,.15,2.9,10,TR);g.box(0,3.2,7.05,4.2,.3,1.3,TR);g.box(0,.3,6.52,1.7,2.5,.1,'#4a3526');
  // saat kulesi
  g.box(0,6,3.6,3.2,6.6,3.2,WL);g.box(0,12.5,3.6,3.7,.3,3.7,TR);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a),P=(x,y,z)=>V(x*c+z*s,y,3.6-x*s+z*c),O=P(0,11,0);for(let q=0;q<16;q++){const f=t=>P(Math.cos(t*.3927)*1.05,11+Math.sin(t*.3927)*1.05,1.63);g.tri(f(q),f(q+1),P(0,11,1.63),'#f6f0dc',6,O)}
    g.tri(P(-2,12.8,2),P(2,12.8,2),P(0,16,0),RF,0,P(0,12.8,0));const el=(x0,y0,x1,y1)=>g.quad(P(x0,y0,1.65),P(x1,y0,1.65),P(x1,y1,1.65),P(x0,y1,1.65),'#1b1c1e',0,O);el(-.05,10.95,.05,11.8);el(-.05,10.95,.55,11.05)}
  return[7,7,10]}
export function barn(g){g.box(0,-1,0,9,5,13,'#a63f2f');g.gable(0,4,0,10,3.4,14,'#6c5a50','#a63f2f');g.box(0,0,6.5,3.2,3.4,.1,'#f1ece2');g.box(0,.15,6.56,2.8,3.1,.06,'#7e2d21');g.cyl(7.5,-1,-2,1.9,1.9,9,12,'#c7ccd0');g.blob(7.5,8,-2,1.9,1.2,1.9,'#aeb5ba',1,0);return[5,7,7]}
export function lampPost(g,s=1){g.cyl(0,0,0,.09,.06,6.4,6,'#59626a');g.box(s*.9,6.3,0,1.9,.09,.09,'#59626a');g.box(s*1.7,6.2,0,.7,.1,.26,'#ffe3a3',6)}
export function pole(g){g.cyl(0,-1,0,.14,.1,9,6,'#5e574d');g.box(0,7.2,0,2.2,.12,.12,'#5e574d');g.box(0,6.5,0,1.7,.1,.1,'#5e574d');for(const x of[-1,-.5,.5,1])g.box(x,7.3,0,.08,.16,.08,'#dfe6e8')}
export function boat(g,r){g.loft([[-2.4,.7,.7],[0,1,.6],[1.8,.7,.8],[3,.05,1]].map(([z,k,y])=>({z,ring:[[k*.7,-.4],[k*1.05,0],[k*1.15,y*.6],[k*1.1,y]]})),r.pick(['#fbf7ee','#2f5d8a','#c8372d']));g.cyl(0,.5,.3,.06,.04,7,5,'#8a6a4a');const o=V(4,3,0);for(const f of[o,V(-4,3,0)])g.tri(V(0,1.2,.1),V(0,7,.2),V(0,1.2,-2.5),'#fdfaf2',0,f)}
export function wreckTruck(){return vehicle('truck')}
