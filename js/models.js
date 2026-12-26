import {Geo,V,T} from './geo.js';
import {UV} from './tex.js';
import {rng} from './util.js';
import {motoModel} from './riders.js';
const GL='#22303c',DK='#1b1d21',CH='#c9ced4',RIM='#c6ccd2';
// Araç yönü +z; sol = +x
const RG=[[.88,0],[.965,.07],[.995,.25],[1,.45],[.992,.64],[.965,.79],[.915,.9],[.83,.97],[.6,1.005]],ring=(w,y0,y1)=>RG.map(([a,b])=>[w*a,y0+(y1-y0)*b]);
// taşmasız eğri: z boyunca gövde kesitlerini yumuşatır
const curve=(xs,ys)=>{const n=xs.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));for(let i=0;i<n;i++)m.push(i&&i<n-1?(d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])):d[Math.min(i,n-2)]);
  return x=>{let i=0;while(i<n-2&&x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,a=t*t*(3-2*t),b=t*(1-t)*(1-t)*h,c=t*t*(t-1)*h;return ys[i]*(1-a)+ys[i+1]*a+m[i]*b+m[i+1]*c}};
const densify=(z,k=3)=>z.flatMap((a,i)=>i<z.length-1?Array.from({length:k},(_,j)=>a+(z[i+1]-a)*j/k):[a]);
const disc=(g,x,y,z,r,z2,r2,col,ex=0,n=18)=>{for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,R,Z)=>V(x+Math.cos(t)*R,y+Math.sin(t)*R,Z);g.quad(p(a,r,z),p(b,r,z),p(b,r2,z2),p(a,r2,z2),col,ex,V(x,y,z-1))}};
const lamps=(g,o)=>{const{L,W,yl,lw=.36,lh=.17,ty=yl,tw=lw,th=lh,round}=o,f=L/2+.012,x=W/2-lw/2-.1;
  for(const s of[1,-1]){
    if(round){g.box(s*(x-.03),yl-.045,f-.05,lw+.13,.18,.05,'#121417');for(const[i,r]of[[.085,.08],[-.105,.066]]){const X=s*(x+i),Y=yl+.045;disc(g,X,Y,f+.004,r,f+.02,r*.9,CH);disc(g,X,Y,f+.02,r*.9,f-.012,r*.8,'#8d9399');disc(g,X,Y,f-.004,r*.84,f+.012,r*.5,'#e9eef2',1);disc(g,X,Y,f+.012,r*.5,f+.016,0,'#ffffff',1)}}
    else{g.box(s*x,yl-.02,f-.045,lw+.05,lh+.04,.05,'#14161a');g.box(s*(x+lw*.02),yl+.012,f-.03,lw*.9,lh*.86,.05,'#e9eef2',1);for(const k of[-.18,.16])g.box(s*(x+lw*k),yl+.012,f-.002,.008,lh*.86,.004,'#aeb4bb')}
    g.box(s*(x-lw*.7-(round?.09:0)),yl+.01,f-.03,.1,lh*.8,.04,'#d98a2b',s>0?3:4);
    const xt=W/2-tw/2-.08;g.box(s*(xt-tw*.42),ty-.02,-f+.036,tw+.36,th+.04,.05,'#17181b');g.box(s*xt,ty,-f+.03,tw,th,.05,'#8f1a16',2);g.box(s*(xt-tw*.68),ty,-f+.03,.13,th,.05,'#c77a22',s>0?3:4);g.box(s*(xt-tw*.68-.13),ty,-f+.03,.1,th,.05,'#e6e6e6',9);
    for(let i=1;i<4;i++)g.box(s*(xt-tw*.42),ty+th*i/4-.004,-f+.002,tw+.33,.008,.006,'#4a1512')}};
// plaka sacı; yazı js/plate.js'ten gelir. Dönen liste araç yerelinde plaka yerleri
const plate=(g,L,y,o=.03,dz=0)=>[1,-1].map(e=>{const z=e*(L/2+o+dz);g.box(0,y-.012,z-e*.004,.67,.164,.02,'#17181a');g.box(0,y,z+e*.004,.64,.14,.016,'#eeeee8');return[0,y+.07,z+e*.0145,e>0?0:Math.PI,.64]});
// tekerlek yuvası: o ana kadarki sacı çamurluk kemeriyle keser, içine koyu davlumbaz koyar
function wells(g,ws,W,low=.3,pad=.12){const n=12,seen=new Set();for(const w of ws){if(seen.has(w.z))continue;seen.add(w.z);const R=w.r*1.13,cy=w.r*.95,H=[[1,0,R],[-1,0,R],...Array.from({length:n},(_,i)=>{const t=(i+.5)/n*Math.PI;return[Math.cos(t),Math.sin(t),R*Math.cos(Math.PI/n/2)]})],P=g.p,N=g.n,C=g.c,E=g.e;g.p=[];g.n=[];g.c=[];g.e=[];
    const put=(v,i)=>{for(let k=1;k<v.length-1;k++)for(const q of[v[0],v[k],v[k+1]]){g.p.push(...q);g.n.push(N[i*3],N[i*3+1],N[i*3+2]);g.c.push(C[i*3],C[i*3+1],C[i*3+2]);g.e.push(E[i])}};
    const cut=(v,[a,b,c],s)=>{const d=v.map(q=>s*(a*(q[2]-w.z)+b*(q[1]-cy)-c)),o=[];v.forEach((q,i)=>{const j=(i+1)%v.length;if(d[i]>=0)o.push(q);if(d[i]*d[j]<0){const t=d[i]/(d[i]-d[j]);o.push(q.map((x,k)=>x+(v[j][k]-x)*t))}});return o};
    for(let i=0;i<E.length;i+=3){const T0=[0,1,2].map(k=>P.slice((i+k)*3,(i+k)*3+3));let v=T0;const out=[];for(const h of H){const a=cut(v,h,1);if(a.length>2)out.push(a);v=cut(v,h,-1);if(v.length<3)break}if(v.length<3)put(T0,i);else for(const a of out)put(a,i)}}
  for(const w of ws){const s=Math.sign(w.x),R=w.r*1.13,cy=w.r*.95,x0=s*(W/2-.004),x1=s*(W/2-w.w-pad),K=[[R,low-cy],...Array.from({length:n+1},(_,i)=>[Math.cos(i/n*Math.PI)*R,Math.sin(i/n*Math.PI)*R]),[-R,low-cy]],q=(k,x)=>V(x,cy+k[1],w.z+k[0]);
    for(let i=0;i<K.length-1;i++){const a=K[i],b=K[i+1];g.quad(q(a,x0),q(b,x0),q(b,x1),q(a,x1),'#0d0e10',0,q([(a[0]+b[0])*3,(a[1]+b[1])*3],x0));g.tri(V(x1,cy,w.z),q(a,x1),q(b,x1),'#0a0b0c',0,V(0,cy,w.z))}}}
const tubeZ=(g,x,y,z0,z1,r,col,n=10,ex=0)=>{disc(g,x,y,z0,r,z1,r,col,ex,n);for(const[z,o]of[[z0,1],[z1,-1]])for(let i=0;i<n;i++){const p=t=>V(x+Math.cos(t/n*6.2832)*r,y+Math.sin(t/n*6.2832)*r,z);g.tri(p(i),p(i+1),V(x,y,z),col,ex,V(x,y,z+o*Math.sign(z1-z0)))}};
const ringZ=(g,x,y,z,e,r0,r1,col,ex=0,n=14)=>{for(let i=0;i<n;i++){const p=(t,r)=>V(x+Math.cos(t/n*6.2832)*r,y+Math.sin(t/n*6.2832)*r,z);g.quad(p(i,r0),p(i+1,r0),p(i+1,r1),p(i,r1),col,ex,V(x,y,z-e))}};
// uydurma amblem: krom halka içinde eşkenar dörtgen
const badge=(g,x,y,z,e,r=.05)=>{ringZ(g,x,y,z,e,0,r,'#15171a');ringZ(g,x,y,z+e*.003,e,r*.8,r,CH,0,18);ringZ(g,x,y,z+e*.004,e,0,r*.55,CH,0,4)};
// trafik arabası farları ve stopları. eye: 0 mercekli ince, 1 yuvarlak krom, 2 eski dikdörtgen
const eyes=(g,{L,W,yl,ty,eye=0,lw=.36,lh=.16,tw=.4,th=.16})=>{const f=L/2,x=W/2-lw/2-.03,xt=W/2-tw/2-.03;for(const s of[1,-1]){const am=s>0?3:4;
    g.box(s*x,yl-.015,f-.03,lw+.03,lh+.03,.045,'#0f1113');
    if(eye===1){for(const[X,r,ex]of[[x+.075,.07,1],[x-.1,.058,1]]){ringZ(g,s*X,yl+lh/2,f+.03,1,r*.9,r+.008,CH,0,18);disc(g,s*X,yl+lh/2,f+.028,r*.9,f+.017,r*.4,'#aeb4bb',0,18);ringZ(g,s*X,yl+lh/2,f+.024,1,0,r*.62,'#f2f6f8',ex,14)}}
    else if(eye===2){g.box(s*(x-.04),yl+.005,f-.012,lw-.09,lh-.01,.03,CH);g.box(s*(x-.04),yl+.015,f+.004,lw-.12,lh-.03,.018,'#dfe7ea',1);for(let i=-3;i<4;i++)g.box(s*(x-.04+i*.034),yl+.015,f+.013,.005,lh-.03,.004,'#aeb4bb');g.box(s*(x+lw/2-.035),yl+.005,f-.012,.065,lh-.01,.034,'#d98a2b',am)}
    else{g.box(s*x,yl+.03,f+.012,lw-.02,lh-.05,.006,CH);for(const X of[x+.09,x-.035]){ringZ(g,s*X,yl+lh*.6,f+.02,1,.034,.052,'#15171a',0,16);ringZ(g,s*X,yl+lh*.6,f+.022,1,.03,.038,CH,0,16);disc(g,s*X,yl+lh*.6,f+.018,.032,f+.03,0,'#eef6fb',1,12)}g.box(s*x,yl+.002,f+.008,lw-.01,.02,.014,'#f4f8fa',1);g.box(s*(x-.135),yl+.045,f+.012,.05,lh-.055,.012,'#d98a2b',am)}
    g.box(s*xt,ty-.012,-f+.02,tw+.03,th+.024,.05,'#101113');g.box(s*(xt+.06),ty,-f+.012,tw-.12,th*.6,.05,'#8f1610',2);g.box(s*(xt+.06),ty+th*.6,-f+.012,tw-.12,th*.36,.05,'#c77a22',am);
    g.box(s*(xt-tw/2+.055),ty,-f+.012,.1,th*.5,.05,'#e3e5e6',9);g.box(s*(xt-tw/2+.055),ty+th*.52,-f+.012,.1,th*.44,.05,'#7a1410',2);for(let i=1;i<6;i++)g.box(s*(xt+.06),ty+th*.1*i,-f-.015,tw-.13,.004,.006,'#c4241b',2)}};
function wheels(L,W,r,f,b,w=.22){return[[W/2-w/2+.02,f],[-W/2+w/2-.02,f],[W/2-w/2+.02,b],[-W/2+w/2-.02,b]].map(([x,z],i)=>({x,z,r,w,front:i<2}))}
function arches(g,ws,W,lip='#ffffff',open=0){for(const w of ws){const s=Math.sign(w.x),n=14;for(let i=0;i<n;i++){const a=i/n*Math.PI,b=(i+1)/n*Math.PI,R=w.r*1.13,x=s*(W/2+.006);{const q=(t,r,X)=>V(X,w.r*.95+Math.sin(t)*r,w.z+Math.cos(t)*r),c=V(0,w.r,w.z),X=s*(W/2+.018);g.quad(q(a,R,X),q(b,R,X),q(b,R*1.1,s*(W/2-.01)),q(a,R*1.1,s*(W/2-.01)),lip,5,c);g.quad(q(a,R,X),q(b,R,X),q(b,R,s*(W/2-.05)),q(a,R,s*(W/2-.05)),'#121316',0,q((a+b)/2,R*3,X))}if(!open)g.tri(V(x,w.r*.95,w.z),V(x,w.r*.95+Math.sin(a)*R,w.z+Math.cos(a)*R),V(x,w.r*.95+Math.sin(b)*R,w.z+Math.cos(b)*R),'#121316',0,V(0,w.r,w.z))}}}
// sac çerçeve, fitil, saydam cam. A,B alt; C,D üst; I iç yüz, o iç merkez, th çerçeve kalınlığı
export const pane=(g,I,o,A,B,C,D,off,ix=.09,iy=.12,th=0)=>{const mix=(p,q,t)=>p.clone().lerp(q,t),p=(u,v)=>mix(mix(A,B,u),mix(D,C,u),v),r=(x,y)=>[p(x,y),p(1-x,y),p(1-x,1-y*.8),p(x,1-y*.8)],K=[A,B,C,D],S=r(ix*.45,iy*.55),N=r(ix,iy),O=S.map(v=>v.clone().add(off)),G=N.map(v=>v.clone().addScaledVector(off,.5)),w=A.clone().add(C).sub(o),tk=v=>th?v.clone().addScaledVector(off,-th/off.length()):v,mid=A.clone().add(C).multiplyScalar(.5);
  for(let k=0;k<4;k++){const j=(k+1)%4;g.quad(K[k],K[j],S[j],S[k],'#ffffff',5,o);g.quad(S[k],S[j],O[j],O[k],'#101215',0,o);g.quad(O[k],O[j],G[j],G[k],'#101215',0,o);I.quad(tk(K[k]),tk(K[j]),tk(N[j]),tk(N[k]),'#34302d',0,w);if(th){g.quad(K[k],K[j],tk(K[j]),tk(K[k]),'#ffffff',5,mid);I.quad(N[k],N[j],tk(N[j]),tk(N[k]),'#1b1918',0,mix(N[k],N[j],.5).lerp(mid,-1))}}g.quad(...G,GL,15,o)};
function cabin(g,c,W,yb,H,roofCol,roofEx,opt={}){ // c=[arka alt,arka üst,ön üst,ön alt]
  const wb=W/2*.9,wt=W/2*(opt.tw||.72),[a,b,d,e]=c,o=V(0,(yb+H)/2,(a+e)/2),P=(x,y,z)=>V(x,y,z);
  const pc='#ffffff',pe=5;
  {const nx=8,nz=5,q=(i,j)=>{const u=i/nx*2-1,v=j/nz*2-1;return V(wt*u,H+.055*(1-Math.pow(Math.abs(u),3))*(1-Math.pow(Math.abs(v),3)),(b+d)/2+(d-b)/2*v)};for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)g.quad(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),roofCol,roofEx,V(0,-9,0))}
  const I=opt.cab||g,mix=(p,q,t)=>p.clone().lerp(q,t),win=(...a)=>pane(g,I,o,...a);
  const n=opt.win||2;if(!opt.rig)for(const s of[1,-1]){const A=P(s*wb,yb,a),B=P(s*wb,yb,e),C=P(s*wt,H,d),D=P(s*wt,H,b);for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n;win(mix(A,B,u),mix(A,B,v),mix(D,C,v),mix(D,C,u),V(s*.012,.003,0),.06,.1)}}
  win(P(wb,yb,e),P(-wb,yb,e),P(-wt,H,d),P(wt,H,d),V(0,.01,.012),.06,.07);win(P(wb,yb,a),P(-wb,yb,a),P(-wt,H,b),P(wt,H,b),V(0,.01,-.012),.08,.11);
  // sileceklerin iki kolu, ön camın dibinde
  {const q=(u,v)=>mix(mix(P(wb,yb,e),P(-wb,yb,e),u),mix(P(wt,H,d),P(-wt,H,d),u),v).add(V(0,.02,.026));for(const[u,t]of[[.3,.62],[.62,.94]]){const A=q(u,.05),B=q(t,.1);g.quad(A,B,B.clone().add(V(0,.016,-.008)),A.clone().add(V(0,.016,-.008)),'#0e0f11',0,o)}}
  if(opt.rig)return;const X=wt*.98,c0='#3a3532',c1='#4a423b';I.quad(P(-X,H-.03,b),P(X,H-.03,b),P(X,H-.03,d),P(-X,H-.03,d),'#8d857a',0,V(0,9,0));I.quad(P(-wb,yb+.026,a),P(wb,yb+.026,a),P(wb,yb+.026,e),P(-wb,yb+.026,e),'#1d1b1a',0,V(0,-9,0));
  const zf=d-.62,top=H-yb;for(const s of[1,-1]){I.box(s*.36,yb,zf,.46,top*.42,.13,c0,0,.86,.7);I.box(s*.36,yb+top*.47,zf-.01,.23,top*.26,.09,c0,0,.85,.8)}if(b<zf-.5)I.box(0,yb,Math.max(a+.42,b-.05),wb*1.6,top*.3,.14,c0,0,.95,.6);
  I.box(0,yb,e-.3,wb*1.8,.05,.34,'#232120',0,.96,.7);I.box(.36,yb,e-.44,.3,.12,.12,'#232120',0,.8,.6);
  }
const seatOf=(o,yb)=>{const zf=o.c[2]-.62,b=o.c[1];return{x:.36,y:o.H-.035,z:zf+.17,belt:yb,rear:b<zf-.5&&!o.rig?Math.max(o.c[0]+.42,b-.05)+.2:undefined}};
// trafik arabasının parçaları: aralıklar, kollar, aynalar, ızgara, tampon, egzoz, anten
function detail(g,o){const{L,W,H,h,yl,trunk,belt,clear,c,r,f,b,body,f0,fy,strip}=o,BK='#0b0c0d',RR=r*1.13*1.15,cy=r*.95;
  const sx=(z,y)=>{const R=body(z);for(let i=0;i<R.length-1;i++)if(y<=R[i+1][1])return R[i][0]+(R[i+1][0]-R[i][0])*Math.max(0,(y-R[i][1])/(R[i+1][1]-R[i][1]));return R.at(-1)[0]},S=(s,z,y,e)=>V(s*(sx(z,y)+e),y,z);
  const patch=(s,z0,z1,y0,y1,col,ex,e=.008,n=4,m=1)=>{for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=z0+(z1-z0)*i/n,d=z0+(z1-z0)*(i+1)/n,p=y0+(y1-y0)*j/m,q=y0+(y1-y0)*(j+1)/m;g.quad(S(s,a,p,e),S(s,d,p,e),S(s,d,q,e),S(s,a,q,e),col,ex,V(0,p,a))}};
  const line=(s,P,w=.011)=>{for(let i=0;i<P.length-1;i++){const[a,p]=P[i],[d,q]=P[i+1],l=Math.hypot(d-a,q-p),n=Math.max(1,Math.ceil(l/.13)),u=-(q-p)/l*w/2,v=(d-a)/l*w/2;for(let k=0;k<n;k++){const A=a+(d-a)*k/n,B=p+(q-p)*k/n,C=a+(d-a)*(k+1)/n,D=p+(q-p)*(k+1)/n;g.quad(S(s,A+u,B+v,.005),S(s,C+u,D+v,.005),S(s,C-u,D-v,.005),S(s,A-u,B-v,.005),BK,0,V(0,B,A))}}};
  const top=belt-.045,sill=clear+.13,zf=Math.min(c[3]-.14,f-RR-.02),two=o.win!==1&&!o.door2,zm=(c[0]+c[3])/2-.1,ze=two?Math.max(c[0]+.3,b-.05):zm-.12,arc=t=>[b+Math.cos(t)*RR,cy+Math.sin(t)*RR],t0=Math.acos(Math.max(-1,Math.min(1,(ze-b)/RR))),rear=ze-b<RR?[[ze,top],...Array.from({length:7},(_,i)=>arc(t0*(1-i/6))),[b+RR,sill]]:[[ze,top],[ze,sill]];
  for(const s of[1,-1]){line(s,[[zf,top],[zf,sill],[rear.at(-1)[0],sill],...rear.slice(0,-1).reverse()]);if(two)line(s,[[zm,top],[zm,sill]]);
    for(const z of two?[zm+.15,ze+.14]:[ze+.16]){patch(s,z-.09,z+.09,belt-.17,belt-.115,'#141517',0,.003,2);const x=sx(z,belt-.14);g.box(s*(x+.02),belt-.15,z,.018,.024,.17,o.chrome?CH:'#ffffff',o.chrome?0:5);for(const k of[-.075,.075])g.box(s*(x+.008),belt-.148,z+k,.02,.02,.016,'#141517');g.box(s*(x+.004),belt-.148,z+.11,.006,.02,.02,CH)}
    // yan çıta, marşpiyel, bel çizgisi
    patch(s,b+RR+.04,f-RR-.04,clear+.25,clear+.29,o.chrome?CH:'#191a1c',0,.014,6);g.box(s*(W/2-.012),clear-.015,(f+b)/2,.05,.1,f-b-2*RR+.03,'#1a1b1d');if(o.chrome)patch(s,c[0]+.05,c[3]-.05,belt-.035,belt-.022,CH,0,.012,6);
    // ayna: ayak, gövde, cam, sinyal
    const mz=c[3]-.26,mx=W/2*.9;g.box(s*(mx+.05),belt+.005,mz,.14,.03,.06,'#141517');g.box(s*(mx+.16),belt+.025,mz+.01,.2,.135,.11,'#ffffff',5,.9,.6);g.box(s*(mx+.16),belt+.038,mz-.05,.18,.108,.012,'#0e0f11');g.box(s*(mx+.16),belt+.046,mz-.056,.162,.092,.006,CH);g.box(s*(mx+.175),belt+.07,mz+.056,.13,.014,.01,'#d98a2b',s>0?3:4);
    // köşeyi dönen far ve stop, çamurluk sinyali
    patch(s,h-.16,h,yl+.005,yl+.12,'#dfe7ea',1,.012,3,5);patch(s,-h,-h+.1,trunk-.4,trunk-.27,'#8f1610',2,.012,3,5)}
  {const s=-1,z=Math.max(-h+.28,b-.3);line(s,[[z-.075,belt-.22],[z+.075,belt-.22],[z+.075,belt-.09],[z-.075,belt-.09],[z-.075,belt-.22]],.007)}
  strip(-W*.4,W*.4,h-.27,h-.26,BK,0,1);strip(-W*.41,W*.41,c[3]+.035,c[3]+.075,'#141517',0,1);
  const zb=-h-.004,tl=(x0,x1,y0,y1)=>g.quad(V(x0,y0,zb),V(x1,y0,zb),V(x1,y1,zb),V(x0,y1,zb),BK,0,V(0,y0,0));tl(-W*.4,W*.4,trunk-.45,trunk-.44);for(const s of[1,-1]){tl(s*W*.4-.005,s*W*.4+.005,trunk-.45,trunk-.16);if(c[0]>-h+.35)strip(s*W*.4-.005,s*W*.4+.005,-h+.05,c[0]-.03,BK,0,4)}
  // ızgara: krom çerçeve, koyu derinlik, dilimler
  const gw=W*(o.eye===1?.4:.42),gy=yl-.035,gh=.175,G=(x,y,w,q,z,col)=>g.box(x,y,z,w,q,.02,col);G(0,gy,gw,gh,h,'#070809');for(const y of[gy,gy+gh-.014])G(0,y,gw,.014,h+.018,CH);for(const s of[1,-1])G(s*(gw/2-.007),gy,.014,gh,h+.018,CH);
  if(o.vert)for(let i=1;i<12;i++)G(-gw/2+i*gw/12,gy+.014,.012,gh-.028,h+.011,CH);else for(let i=1;i<6;i++)G(0,gy+i*gh/6-.006,gw-.028,.012,h+.011,o.chrome?CH:'#33363a');badge(g,0,gy+gh/2,h+.034,1,.055);badge(g,0,trunk-.3,-h-.012,-1,.045);
  // tampon: alt hava girişi, sis farı, reflektör, park algılayıcı
  const bz=h+.103;for(const e of[1,-1])g.box(0,clear-.03,e*(h-.01),W*.84,.07,.18,'#141517');
  for(const s of[1,-1]){const x=s*W*.345,y=clear+.13;ringZ(g,x,y,bz,1,0,.062,'#0d0e10');ringZ(g,x,y,bz+.004,1,.042,.052,CH);ringZ(g,x,y,bz+.005,1,0,.042,'#eaf0f2',1);g.box(x,clear+.1,-bz,.16,.035,.012,'#a01c15',2);if(!o.chrome)for(const e of[1,-1])ringZ(g,s*W*.235,clear+.15,e*(bz+.002),e,0,.013,'#17181a',0,8)}
  if(!o.chrome)for(const e of[1,-1])g.box(0,clear+.005,e*bz,W*.7,.05,.012,'#141517');
  for(const x of o.pipe||[-W*.27]){tubeZ(g,x,clear-.025,-h+.05,-h-.13,.036,CH);ringZ(g,x,clear-.025,-h-.133,-1,0,.028,'#050506',0,10)}
  if(!o.taxi&&!o.police){const z=c[1]+.16;if(o.chrome)g.quad(V(W*.36,belt,c[3]+.1),V(W*.36+.007,belt,c[3]+.1),V(W*.36+.004,belt+.75,c[3]-.12),V(W*.36,belt+.75,c[3]-.12),CH,0,V(0,belt,0)).quad(V(W*.36,belt,c[3]+.1),V(W*.36,belt,c[3]+.107),V(W*.36,belt+.75,c[3]-.113),V(W*.36,belt+.75,c[3]-.12),CH,0,V(0,belt,0));else g.box(0,H+.045,z,.035,.06,.16,'#17181a',0,.4,.35)}
  eyes(g,{L,W:W*.925,yl,ty:trunk-.41,eye:o.eye,lh:.13,lw:Math.min(o.lw||.36,(W*.925-gw)/2-.05)});return plate(g,L,clear+.045,.095)}
export function car(o){
  const g=new Geo(),{L,W,H,hood,belt,trunk=belt,clear=.24,c,r=.32,f=L*.31,b=-L*.29,roof='#ffffff',roofEx=5}=o,h=L/2;
  const st=[[-h,.93,trunk-.15],[-h+.1,.975,trunk-.03],[-h+.45,1,trunk],[c[0],1,belt],[c[3],1,belt],[h-.75,.99,hood],[h-.16,.97,hood-.06],[h,.925,hood-.17]];
  const zs=st.map(s=>s[0]),fk=curve(zs,st.map(s=>s[1])),fy=curve(zs,st.map(s=>s[2])),f0=curve(zs,st.map((s,i)=>i==0||i==7?clear+.1:clear)),body=z=>ring(W/2*fk(z),f0(z),fy(z));
  const ws=wheels(L,W,r,f,b,o.ww),N=!o.rig;ws.forEach(w=>w.k=o.rim||0);g.loft(densify(zs).map(z=>({z,ring:body(z)})),'#ffffff',5);wells(g,ws,W,clear+.02,o.rig?-.01:.12);
  // kapı, kaput ve bagaj aralıkları
  if(o.rig)for(const z of[c[3]-.16,(c[0]+c[3])/2-.12,...(o.win===1?[]:[c[0]+.34])]){const A=body(z-.007),B=body(z+.007);for(const s of[1,-1])for(let k=1;k<6;k++)g.quad(V(s*(A[k][0]+.004),A[k][1],z-.007),V(s*(A[k+1][0]+.004),A[k+1][1],z-.007),V(s*(B[k+1][0]+.004),B[k+1][1],z+.007),V(s*(B[k][0]+.004),B[k][1],z+.007),'#0e0f11',0,V(0,A[k][1],z))}
  const strip=(x0,x1,z0,z1,col,ex=0,n=8)=>{for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n,b=z0+(z1-z0)*(i+1)/n,y=z=>fy(z)+.012;g.quad(V(x0,y(a),a),V(x1,y(a),a),V(x1,y(b),b),V(x0,y(b),b),col,ex,V(0,-9,0))}};
  for(const s of[1,-1])strip(s*W*.4-.006,s*W*.4+.006,c[3]+.04,h-.3,'#0e0f11');
  cabin(g,c,W,belt-.02,H,roof,roofEx,o);
  arches(g,ws,W,'#ffffff',1);
  const bc=o.chrome?CH:N?'#ffffff':'#2a2d31',bx5=N&&!o.chrome?5:0;for(const e of[1,-1]){const pr=[[-.02,-.06],[.045,0],[.05,.07],[.04,.13],[-.02,.165]],bx=(u,k)=>{const a=Math.abs(u),q=Math.max(0,a-.8)/.2;return V(Math.sign(u)*W/2*(Math.min(a,.8)*1.03+.2*Math.sin(q*1.4)*1.03),clear+.04+pr[k][1],e*(h+.05+pr[k][0]-.36*q*q*q))},n=16,o=V(0,clear+.1,0);
    for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i/n*2-1,b=(i+1)/n*2-1;g.quad(bx(a,k),bx(b,k),bx(b,k+1),bx(a,k+1),bc,bx5,o)}
    for(let i=0;i<n;i++){const a=i/n*2-1,b=(i+1)/n*2-1,t=e*.16;g.quad(bx(a,4),bx(b,4),bx(b,4).add(V(0,0,-t)),bx(a,4).add(V(0,0,-t)),bc,bx5,V(0,-9,0))}}
  const yl=hood-(N?.34:.31);let plates;if(!N){g.box(0,yl-.01,h-.02,W*.5,.17,.05,'#0d0e10');for(let i=0;i<5;i++)g.box(0,yl+.008+i*.031,h+.004,W*.48,.008,.014,o.grille?CH:'#3a3d41');if(o.grille){g.box(0,yl-.02,h,W*.53,.014,.05,CH);g.box(0,yl+.165,h,W*.53,.014,.05,CH);g.box(0,yl+.045,h+.015,.1,.07,.015,CH)}for(const s of[1,-1])g.box(s*(W/2-.004),clear+.33,(c[0]+c[3])/2,.022,.035,c[3]-c[0]+.5,o.chrome?CH:'#1d1f22');for(const s of[1,-1])g.box(s*.19,clear+.075,h+.105,.045,.1,.03,'#17181a');g.box(0,trunk-.2,-h-.012,.05,.05,.02,CH);
  lamps(g,{L,W:W*.94,yl,lw:o.lw||.34,ty:trunk-.36,tw:o.tw2||.34,th:.16,round:o.grille});plates=[];
  for(const s of[1,-1]){if(!o.rig){g.box(s*(W/2+.07),belt+.02,c[3]-.28,.16,.13,.1,'#ffffff',5);g.box(s*(W/2+.07),belt+.035,c[3]-.335,.135,.1,.012,'#9fb4c4')}g.box(s*(W/2+.005),clear+.02,(f+b)/2,.03,.07,(f-b)-2*r*1.2,'#24262a');if(o.rig)continue;g.box(s*W/2*.985,belt-.14,-.35,.03,.035,.16,CH);if(o.win!==1)g.box(s*W/2*.985,belt-.14,.55,.03,.035,.16,CH)}}else plates=detail(g,{...o,L,W,H,h,yl,trunk,belt,clear,c,r,f,b,body,f0,fy,fk,strip});
  if(o.stripe)for(const x of[-.22,.22]){strip(x-.12,x+.12,c[3]+.05,h-.22,'#efeadc')}
  if(o.rack){for(const x of[-.5,.5])g.box(x,H+.04,-.3,.04,.06,1.6,DK);g.box(0,H+.1,-.3,1.05,.28,1.2,'#8a5a34');g.box(.15,H+.38,-.2,.6,.18,.7,'#3c6e71')}
  if(o.taxi){g.box(0,H+.04,.1,.5,.17,.2,'#ffe9a0',6);for(const s of[1,-1])for(let i=0;i<9;i++)g.box(s*(W/2+.006),belt-.3,-1.3+i*.3,.015,.09,.15,'#17181a')}
  if(o.police){g.box(.28,H+.04,0,.5,.12,.22,'#1d4ed8',6);g.box(-.28,H+.04,0,.5,.12,.22,'#c81e1e',6);for(const s of[1,-1])g.box(s*(W/2+.006),belt-.36,0,.015,.14,L*.8,'#1e3a8a')}
  if(o.spoiler){g.box(0,trunk+.2,-h+.28,W*.9,.04,.3,'#ffffff',5);for(const s of[1,-1])g.box(s*.6,trunk-.02,-h+.28,.05,.22,.12,DK)}
  if(o.bed){g.box(0,belt+.0,(-h+c[0])/2-.02,W*.76,.02,(c[0]+h)*.86,'#26282b');for(const s of[1,-1])g.box(s*W*.43,belt,(-h+c[0])/2,.1,.16,(c[0]+h)*.95,'#ffffff',5);g.box(0,belt,-h+.08,W*.88,.16,.1,'#ffffff',5);if(o.load){g.box(.2,belt+.02,-h+.8,.8,.5,.8,'#9a6b3f');g.box(-.45,belt+.02,-h+1,.5,.35,.6,'#5a7d4a')}}
  if(o.pipe&&!N)for(const x of o.pipe)g.tube(x,clear+.02,-h-.03,.05,.05,6,'#777');
  return{seat:o.cab?null:seatOf(o,belt),geo:g,plates,wheels:ws,L,W,H:H+(o.rack?.5:0),lampY:yl,mass:o.mass||1300,beacon:o.beacon}}
// panelvan/karavan burnu: ızgara, aynalar, silecek, kapı aralıkları
function vanBits(g,L,W,side){const h=L/2;g.box(0,.68,h,W*.38,.17,.02,'#070809');for(let i=0;i<4;i++)g.box(0,.7+i*.04,h+.012,W*.36,.011,.012,i%3?'#3a3d41':CH);badge(g,0,.77,h+.03,1,.055);
  for(const s of[1,-1]){const z=side?1.32:1.95;g.box(s*(W/2+.03),1.3,z,.16,.03,.05,DK);g.box(s*(W/2+.14),1.24,z,.16,.27,.1,DK);g.box(s*(W/2+.14),1.255,z-.053,.135,.24,.008,CH);ringZ(g,s*W*.33,.45,h+.07,1,0,.05,'#eaf0f2',1);g.box(s*W*.4,.5,-h-.03,.12,.05,.02,'#a01c15',2)}
  g.box(0,.36,-h-.01,W*.94,.16,.12,'#2a2d31');if(!side)return;
  for(const s of[1,-1]){const x=s*(W/2+.004);for(const z of[1.12,.3,s<0?-1:.3])g.box(x,.5,z,.008,1.55,.012,'#0b0c0d');g.box(x,.5,s<0?.06:.7,.008,.012,s<0?2.1:.84,'#0b0c0d');g.box(s*(W/2+.02),1.12,.42,.022,.03,.18,DK);if(s<0){g.box(s*(W/2+.02),1.12,.15,.022,.03,.18,DK);g.box(x,1.24,-1.6,.02,.03,1.5,'#2a2d31')}g.box(x,.72,-.1,.022,.06,2.4,'#1d1f22')}
  g.box(0,.55,-h-.012,.012,1.55,.01,'#0b0c0d');g.box(.09,1.08,-h-.02,.05,.14,.03,DK)}
function boxBody(g,z0,z1,W,y0,y1,col,ex=5,r=.12){const w=W/2;g.loft([[z0,.97],[z0+r,1],[z1-r,1],[z1,.97]].map(([z,k])=>({z,ring:[[w*k*.98,y0],[w*k,y0+.12],[w*k,y1-r],[w*k-r,y1]]})),col,ex)}
function truckCab(g,z,W,H,col=5,wz=z-1){const w=W/2,BK='#0b0c0d';boxBody(g,z-1.9,z,W,.55,H,'#ffffff',col,.16);const ws=pair(wz,W);wells(g,ws,W,.55);arches(g,ws,W,'#24262a',1);
  g.quad(V(w*.93,1.66,z+.008),V(-w*.93,1.66,z+.008),V(-w*.88,H-.3,z+.008),V(w*.88,H-.3,z+.008),'#101215',0,V(0,1.5,z-1));g.quad(V(w*.9,1.72,z+.015),V(-w*.9,1.72,z+.015),V(-w*.85,H-.35,z+.015),V(w*.85,H-.35,z+.015),GL,0,V(0,1.5,z-1));
  for(const x of[-.55,.05,.6])g.quad(V(x,1.73,z+.03),V(x+.03,1.73,z+.03),V(x+.34,2.2,z+.03),V(x+.32,2.2,z+.03),BK,0,V(0,1.5,z-1));
  g.box(0,H-.33,z+.1,W*.9,.09,.24,'#2a2d31',0,1,.5);for(const x of[-.8,-.27,.27,.8])g.box(x,H-.02,z-.25,.12,.045,.05,'#e8a13a',6);
  for(const s of[1,-1]){const x=s*(w+.004);g.box(x,1.64,z-.8,.012,H-2.08,1.02,'#101215');g.box(s*(w+.012),1.7,z-.8,.012,H-2.2,.9,GL);for(const q of[-.24,-1.36])g.box(x,1.08,z+q,.01,H-1.3,.014,BK);g.box(x,1.08,z-.8,.01,.014,1.12,BK);g.box(s*(w+.025),1.42,z-1.18,.03,.035,.2,CH);
    for(const q of[-.3,-.75])g.box(s*(w+.05),1.5,z+q,.025,.9,.025,CH); // tutamak
    g.box(s*(w+.1),2.12,z+.06,.22,.03,.03,DK);g.box(s*(w+.2),1.62,z+.06,.2,.6,.13,DK);g.box(s*(w+.2),1.8,z-.008,.17,.38,.01,CH);g.box(s*(w+.2),1.65,z-.008,.17,.12,.01,CH);
    g.box(s*(w-.34),.66,z+.05,.46,.25,.05,'#0f1113');for(const X of[w-.24,w-.42]){ringZ(g,s*X,.785,z+.078,1,.075,.088,CH,0,16);ringZ(g,s*X,.785,z+.077,1,0,.075,'#eef2f4',1,16)}g.box(s*(w-.08),.68,z+.05,.07,.2,.06,'#d98a2b',s>0?3:4);ringZ(g,s*(w-.4),.47,z+.09,1,0,.055,'#eef2f4',1)}
  g.box(0,.98,z+.01,W*.66,.6,.04,CH);g.box(0,1,z+.02,W*.64,.56,.04,'#070809');for(let i=0;i<7;i++)g.box(0,1.03+i*.076,z+.045,W*.62,.022,.03,i%3?'#4a4e53':CH);badge(g,0,1.3,z+.07,1,.1);
  g.box(0,.36,z,W*1.01,.3,.16,'#ffffff',5);g.box(0,.36,z+.075,W*.5,.1,.02,BK);g.box(0,.468,z+.08,.6,.15,.02,BK);
  for(const s of[1,-1]){const Z=z-1.9-.42;tubeZ(g,s*(w-.3),.72,Z+.42,Z-.55,.27,'#aeb4bb',16);for(const q of[.25,-.35])tubeZ(g,s*(w-.3),.72,Z+q+.02,Z+q-.02,.276,'#1b1d21',16);g.cyl(s*(w-.3),.97,Z+.1,.05,.05,.05,8,DK)}
  tubeZ(g,-.35,H+.07,z-.35,z-.8,.035,CH,10);disc(g,-.35,H+.07,z-.2,.085,z-.35,.035,CH,0,12);tubeZ(g,-.15,H+.07,z-.4,z-.8,.03,CH,10);disc(g,-.15,H+.07,z-.27,.07,z-.4,.03,CH,0,12);return[[0,.543,z+.092,0]]}
// arka: dilimli stoplar, plaka, tampon, reflektör şeridi, paçalıklar
function rear(g,z,W,y=.75,flap=W>2.2){for(const s of[1,-1]){const x=s*(W/2-.3);g.box(x,y-.02,z-.01,.52,.2,.05,'#101113');g.box(s*(W/2-.17),y,z-.02,.2,.16,.05,'#8f1a16',2);g.box(s*(W/2-.35),y,z-.02,.13,.16,.05,'#c77a22',s>0?3:4);g.box(s*(W/2-.48),y,z-.02,.1,.16,.05,'#e3e5e6',9);for(const k of[.05,.1])g.box(x,y+k,z-.046,.48,.005,.006,'#1a1a1a');
    if(flap)g.box(s*(W/2-.28),.16,z+.22,.5,.55,.02,'#0f1012')}
  g.box(0,y-.03,z-.02,.6,.15,.03,'#101113');g.box(0,y-.3,z+.05,W*.95,.12,.1,'#2a2d31');for(let i=0;i<8;i++)g.box((i-3.5)*W*.95/8,y-.285,z-.004,W*.95/8,.09,.012,i%2?'#eceae2':'#b3201a',i%2?0:2);return[[0,y+.045,z-.04,Math.PI]]}
// yan reflektör şeridi ve branda kayışları
const sideTape=(g,x,y,z0,z1)=>{for(let z=z0,i=0;z<z1-.1;z+=.45,i++)for(const s of[1,-1])g.box(s*x,y,z+.2,.012,.055,.38,i%2?'#eceae2':'#b3201a')};
const straps=(g,x,y0,y1,z0,z1,n)=>{for(let i=0;i<=n;i++)for(const s of[1,-1]){const z=z0+(z1-z0)*i/n;g.box(s*x,y0,z,.01,y1-y0,.03,'#5b6066');g.box(s*(x+.008),y0+.06,z,.022,.13,.075,CH)}for(const s of[1,-1])g.box(s*x,y1,(z0+z1)/2,.02,.05,z1-z0+.2,'#8d9399')};
const pair=(z,W,r=.5,w=.3)=>[{x:W/2-w/2,z,r,w},{x:-W/2+w/2,z,r,w}];
// blok harfler: 5x7 noktadan yatay çubuklar; e bakış yönü (1 sol yan/ön, -1 sağ yan/arka), ax=1 ise z boyunca yazılır
const FNT={A:'01110100011000111111100011000110001',B:'11110100011000111110100011000111110',E:'11111100001000011110100001000011111',F:'11111100001000011110100001000010000',L:'10000100001000010000100001000011111',M:'10001110111010110101100011000110001',N:'10001110011010110011100011000110001',S:'01111100001000001110000010000111110',T:'11111001000010000100001000010000100',U:'10001100011000110001100011000101110',Y:'10001100010101000100001000010000100','İ':'00100011100010000100001000010001110'};
const text=(g,t,at,y,mid,h,col,e,ax)=>{const p=h/7,w=(t.length*6-1)*p,r=ax?-e:e,put=(k,n,v,q)=>{const u=mid+r*(k+n/2)*p-r*w/2;ax?g.box(at,v,u,.012,q,n*p,col):g.box(u,v,at,n*p,q,.012,col)};
  [...t].forEach((c,i)=>{for(let j=0;j<7;j++)for(let k=0;k<5;k++){if(FNT[c][j*5+k]!=='1')continue;let n=1;while(k+n<5&&FNT[c][j*5+k+n]==='1')n++;put(i*6+k,n,y+(6-j)*p,p*1.03);k+=n}if(c==='İ')put(i*6+2,1,y+7.5*p,p)})};
const RED='#c4161c',BLU='#1d4ed8';
const D={
  oyuncu(){const v=car({rim:4,L:4.4,W:1.76,H:1.38,hood:.92,belt:.94,trunk:.95,c:[-1.42,-.88,.3,.98],r:.33,chrome:1,grille:1,roof:'#ffffff',roofEx:5,stripe:1,ww:.23,pipe:[-.5],lw:.32}),g=v.geo;
    // uzak arkadaş arabasında da portbagaj aynı konumda görünür (60 m sınırında kaybolmaz)
    for(const s of[1,-1])for(const z of[-.77,-.35])g.box(s*.53,1.39,z,.03,.11,.035,CH);
    for(const s of[1,-1])g.box(s*.5,1.495,-.57,.02,.07,.54,CH);for(const z of[-.84,-.3])g.box(0,1.495,z,1.0,.07,.02,CH);
    g.box(-.13,1.505,-.57,.56,.168,.42,'#7c4d2b',0,.96,.95);g.box(.3,1.505,-.57,.23,.145,.4,'#2f4f5c',0,.86,.92);
    for(const x of[-.27,.03,.3])g.box(x,1.505,-.57,.02,.175,.45,'#1d1f23');return v}, // çok oyunculuda arkadaşın arabası: playerCar'ın kabinsiz hali
  ambulance(){const v=D.van(),g=v.geo,h=v.L/2,x=v.W/2;for(const s of[1,-1]){g.box(s*(x+.012),.86,-.55,.012,.2,3.6,RED);g.box(s*(x+.012),1.1,-.55,.012,.05,3.6,'#e8b820');g.box(s*(x+.006),1.3,-1.02,.03,.64,2.7,'#ffffff');text(g,'AMBULANS',s*(x+.028),1.42,-1.02,.36,RED,s,1);g.box(s*.55,2.18,-2.2,.3,.1,.16,BLU,6)}
    g.box(0,1.33,-h-.026,1.44,.64,.02,'#ffffff');text(g,'AMBULANS',-h-.045,1.5,0,.2,RED,-1);g.box(0,.86,-h-.02,1.5,.16,.02,RED);
    g.box(0,2.17,.72,1.45,.06,.3,DK);for(const s of[1,-1])g.box(s*.45,2.22,.72,.52,.13,.24,BLU,6);g.box(0,2.22,.72,.36,.11,.22,'#f4f6f8');return{...v,H:2.4,beacon:[[.45,2.3,.72,BLU],[-.45,2.3,.72,BLU],[.55,2.24,-2.24,BLU],[-.55,2.24,-2.24,BLU]]}},
  fire(){const g=new Geo(),L=8,W=2.4,fp=truckCab(g,4,W,2.75);boxBody(g,-4,1.95,W,.95,2.75,'#ffffff',5,.06);g.box(0,.6,-1.1,.9,.35,5.6,DK);
    for(const s of[1,-1]){const x=s*(W/2+.006);for(let i=0;i<4;i++){const z=1.3-i*1.05;g.box(x,1.08,z,.02,.72,.97,'#c9ced4');for(let k=0;k<7;k++)g.box(s*(W/2+.02),1.14+k*.09,z,.012,.018,.93,'#8d9399');g.box(s*(W/2+.03),1.12,z,.02,.03,.3,DK)}
      g.box(x,1.85,-1,.014,.1,5.7,'#eeeee8');text(g,'İTFAİYE',s*(W/2+.012),2.05,-.9,.42,'#f7f4ea',s,1);g.box(s*(W/2+.004),.98,-1,.012,.07,5.7,'#e8b820');
      for(const y of[2.98,3.12])g.box(s*.32,y,-1.1,.05,.05,5.6,CH);g.box(s*.9,2.78,-1.2,.12,.2,3.6,'#5b6167');g.box(s*.6,2.76,-3.8,.24,.16,.2,BLU,6)}
    for(let i=0;i<15;i++)g.box(0,3.0,-3.7+i*.37,.62,.035,.035,CH);for(const z of[-3.4,1.3])g.box(0,2.75,z,.9,.22,.08,DK);
    g.box(0,1.05,-4.01,1.7,1.45,.02,'#c9ced4');for(let k=0;k<13;k++)g.box(0,1.1+k*.105,-4.03,1.66,.02,.014,'#8d9399');text(g,'İTFAİYE',-4.05,2.53,0,.14,'#f7f4ea',-1);
    g.box(0,2.76,3.35,1.9,.06,.34,DK);for(const s of[1,-1])g.box(s*.6,2.82,3.35,.62,.16,.28,BLU,6);g.box(0,2.82,3.35,.5,.12,.26,'#f4f6f8');const rp=rear(g,-4,W);
    return{geo:g,plates:[...fp,...rp],wheels:[...pair(3,W),...pair(-2.4,W)].map(w=>({...w,k:3})),L,W,H:3.2,lampY:.85,mass:11000,beacon:[[.6,2.95,3.35,BLU],[-.6,2.95,3.35,BLU],[.6,2.9,-3.85,BLU],[-.6,2.9,-3.85,BLU]]}},
  hatch:()=>car({eye:2,rim:2,L:3.75,W:1.68,H:1.46,hood:.92,belt:.95,trunk:.96,c:[-1.78,-1.35,.25,.98],tw:.76}),
  hatch2:()=>car({eye:0,rim:0,L:4.05,W:1.77,H:1.5,hood:.98,belt:.99,trunk:1.02,c:[-1.95,-1.35,.3,1.2],r:.34,tw:.8,lw:.4}),
  hatch3:()=>car({eye:1,rim:1,vert:1,L:3.6,W:1.58,H:1.42,hood:.88,belt:.92,trunk:.92,c:[-1.76,-1.62,.3,.8],r:.28,tw:.8,lw:.26}),
  sedan2:()=>car({eye:0,rim:2,L:4.85,W:1.84,H:1.46,hood:.98,belt:1,trunk:1.06,c:[-1.78,-.95,.35,1.35],r:.35,lw:.44,pipe:[-.5,.5]}),
  sedan3:()=>car({eye:1,rim:1,vert:1,L:4.3,W:1.66,H:1.42,hood:.9,belt:.92,trunk:.95,c:[-1.22,-1,.4,.95],r:.3,tw:.74,lw:.28}),
  wagon2:()=>car({eye:0,rim:0,L:4.75,W:1.82,H:1.48,hood:.96,belt:.99,trunk:1,c:[-2.25,-1.65,.35,1.3],r:.34,win:3,lw:.4}),
  cross:()=>car({eye:0,rim:0,L:4.3,W:1.82,H:1.62,hood:1.04,belt:1.06,trunk:1.1,clear:.3,c:[-2.02,-1.35,.35,1.2],r:.36,win:3,tw:.8,mass:1450,lw:.38}),
  jeep:()=>car({eye:1,vert:1,rim:1,L:4.1,W:1.8,H:1.9,hood:1.18,belt:1.2,trunk:1.2,clear:.42,c:[-1.95,-1.88,.42,.72],r:.42,win:3,tw:.86,mass:1800,ww:.28}),
  mpv:()=>car({eye:2,rim:2,L:4.5,W:1.82,H:1.74,hood:1.06,belt:1.02,trunk:1.04,c:[-2.15,-1.9,.75,1.7],r:.33,win:3,tw:.82,mass:1600}),
  mini:()=>car({eye:1,rim:1,L:3.2,W:1.52,H:1.42,hood:.86,belt:.9,trunk:.9,c:[-1.5,-1.1,.3,.85],r:.27,chrome:1,win:1,roof:'#f7f2e4',roofEx:0}),
  sedan:()=>car({rim:0,L:4.55,W:1.78,H:1.44,hood:.93,belt:.95,trunk:.97,c:[-1.55,-.95,.35,1.15],r:.33}),
  oldsedan:()=>car({eye:1,rim:2,vert:1,L:4.2,W:1.64,H:1.4,hood:.95,belt:.95,trunk:.94,c:[-1.25,-.9,.35,.85],chrome:1,grille:1,tw:.78}),
  wagon:()=>car({rim:2,L:4.65,W:1.78,H:1.5,hood:.94,belt:.97,trunk:.97,c:[-2.18,-1.85,.35,1.12],win:3,rack:1}),
  suv:()=>car({vert:1,rim:0,L:4.65,W:1.92,H:1.76,hood:1.12,belt:1.14,trunk:1.14,clear:.34,c:[-2.15,-1.75,.4,1.1],r:.39,win:3,tw:.78,mass:1900,ww:.26}),
  sport:()=>car({rim:0,L:4.4,W:1.9,H:1.2,hood:.78,belt:.86,trunk:.92,clear:.16,c:[-1.6,-.65,.1,1],r:.34,win:1,ww:.28,spoiler:1,pipe:[-.4,-.3,.3,.4]}),
  coupe:()=>car({eye:0,rim:0,L:4.65,W:1.84,H:1.36,hood:.9,belt:.93,trunk:.98,clear:.2,c:[-1.65,-.8,.3,1.12],r:.35,grille:1,ww:.26,pipe:[-.5,.5],lw:.42}),
  taxi:()=>car({eye:2,rim:2,L:4.5,W:1.76,H:1.47,hood:.93,belt:.95,trunk:.97,c:[-1.5,-.95,.35,1.12],taxi:1}),
  police:()=>car({rim:1,L:4.6,W:1.8,H:1.46,hood:.93,belt:.95,trunk:.97,c:[-1.55,-.95,.35,1.15],police:1,beacon:[[.28,1.58,0,'#1d4ed8'],[-.28,1.58,0,'#c81e1e']]}),
  pickup:()=>car({eye:2,rim:1,L:5.2,W:1.9,H:1.78,hood:1.12,belt:1.12,trunk:1.12,clear:.38,c:[-.75,-.55,.5,1.2],r:.4,bed:1,load:1,mass:2000,ww:.27}),
  van(){const g=new Geo(),L=5.1,W=1.95,h=L/2;g.loft([[-h,.96,2.15],[-h+.1,1,2.2],[.95,1,2.2],[1.75,.99,1.25],[h-.12,.95,1.05],[h,.9,.85]].map(([z,k,y])=>({z,ring:ring(W/2*k,.32,y)})),'#ffffff',5);const ws=wheels(L,W,.35,1.6,-1.5,.24);ws.forEach(w=>w.k=1);wells(g,ws,W);
    const o=V(0,1.2,0);g.quad(V(.8,1.3,1.74),V(-.8,1.3,1.74),V(-.72,2.1,1.08),V(.72,2.1,1.08),GL,0,o);for(const s of[1,-1]){for(let i=0;i<4;i++)g.box(s*(W/2*.985),1.32,-1.95+i*.9,.04,.6,.74,GL);g.box(s*(W/2+.08),1.3,1.35,.16,.2,.1,DK)}g.box(0,1.35,-h-.01,1.4,.6,.03,GL);
    g.box(0,.34,h-.03,W*.94,.2,.18,'#2a2d31');eyes(g,{L,W:W*.92,yl:.68,ty:.95,tw:.24,th:.34,eye:2});vanBits(g,L,W,1);const plates=plate(g,L,.4,.08);arches(g,ws,W,'#ffffff',1);return{geo:g,plates,wheels:ws,L,W,H:2.25,lampY:.75,mass:2300}},
  dolmus(){const v=D.van(),g=v.geo;g.box(0,2.18,.7,1,.2,.12,'#fff3c4',6);for(const s of[1,-1])g.box(s*(v.W/2+.004),1.02,-.5,.02,.14,3.6,'#ffffff');return v},
  rv(){const g=new Geo(),L=6.4,W=2.2;boxBody(g,-3.2,1.4,W,.5,2.9,'#f4efe2',0);boxBody(g,.6,2.2,W*.95,1.95,2.95,'#f4efe2',0);g.loft([[1.3,1,1.95],[2.1,.99,1.35],[3.05,.95,1.12],[3.2,.88,.9]].map(([z,k,y])=>({z,ring:ring(W/2*.93*k,.4,y)})),'#ffffff',5);const ws=wheels(L,W,.37,2.2,-1.9,.26);ws.forEach(w=>w.k=1);wells(g,ws,W);
    g.quad(V(.85,1.38,2.12),V(-.85,1.38,2.12),V(-.85,1.95,1.45),V(.85,1.95,1.45),GL,0,V(0,1,0));for(const s of[1,-1]){g.box(s*1.1,1.6,-1.6,.03,.6,1.2,GL);g.box(s*1.1,1.6,.1,.03,.6,.8,GL);g.box(s*1.105,.85,-.9,.02,.3,4.4,'#ffffff',5)}g.box(0,1.6,-3.21,1.3,.6,.03,GL);
    eyes(g,{L,W:1.85,yl:.68,ty:.8,eye:2});vanBits(g,L,W*.93,0);g.box(0,.4,L/2,1.9,.2,.16,'#2a2d31');const plates=plate(g,L,.42,.09);arches(g,ws,W,'#f4efe2',1);return{geo:g,plates,wheels:ws,L,W,H:3,lampY:.8,mass:3300}},
  bus(){const g=new Geo(),L=11.8,W=2.5,h=L/2,BK='#0b0c0d',ws=[...pair(3.7,W),...pair(-3.2,W)];boxBody(g,-h,h,W,.32,3.3,'#ffffff',5,.18);wells(g,ws,W);arches(g,ws,W,'#24262a',1);ws.forEach(w=>w.k=3);
    for(const s of[1,-1]){const x=s*1.253,D=s<0?[5.1,-.6]:[];g.box(s*1.246,1.52,-.3,.02,1.2,10.7,'#101215');for(let i=0;i<8;i++)g.box(x,1.58,-4.9+i*1.32,.03,1.07,1.24,GL);
      for(const z of D){g.box(x,.42,z,.024,2.3,.98,'#101215');for(const q of[-.235,.235]){g.box(s*1.26,.5,z+q,.03,2.14,.43,GL);g.box(s*1.28,1.1,z+q*.35,.03,.7,.025,CH)}}
      for(let i=0;i<5;i++){const z=-2.2+i*1.15;if(D.some(d=>Math.abs(d-z)<1))continue;g.box(x,.5,z,.01,.62,.012,BK);g.box(x,.5,z+1.13,.01,.62,.012,BK);g.box(x,1.12,z+.565,.01,.012,1.13,BK);g.box(s*1.262,.95,z+.565,.02,.03,.14,CH)}
      g.box(s*1.255,1.24,-1.2,.012,.07,8.6,CH);g.quad(V(s*1.0,3.0,h-.05),V(s*1.0,3.05,h-.05),V(s*1.42,2.75,h+.3),V(s*1.42,2.7,h+.3),DK,0,V(0,0,h));g.box(s*1.42,2.1,h+.28,.2,.66,.13,DK);g.box(s*1.42,2.14,h+.21,.17,.56,.01,CH);
      g.box(s*.95,.72,h-.01,.5,.24,.05,'#0f1113');for(const X of[1.06,.86]){ringZ(g,s*X,.84,h+.042,1,.08,.094,CH,0,16);ringZ(g,s*X,.84,h+.041,1,0,.08,'#eef2f4',1,16)}g.box(s*.68,.74,h,.06,.2,.05,'#d98a2b',s>0?3:4);ringZ(g,s*.95,.52,h+.075,1,0,.055,'#eef2f4',1)}
    g.box(0,1.3,h-.01,2.34,1.52,.03,'#101215');g.box(0,1.35,h,2.24,1.42,.03,GL);g.box(0,1.36,h+.02,.02,1.38,.01,BK);for(const x of[-.75,.35])g.quad(V(x,1.38,h+.03),V(x+.035,1.38,h+.03),V(x+.5,2,h+.03),V(x+.47,2,h+.03),BK,0,V(0,1,0));g.box(0,2.83,h+.005,1.6,.29,.02,BK);g.box(0,2.87,h+.01,1.5,.21,.025,'#ffb347',6);badge(g,0,1.12,h+.03,1,.1);g.box(0,.36,h,W*.98,.27,.13,'#2a2d31');g.box(0,.42,h+.06,.6,.15,.02,BK);
    g.box(0,1.7,-h,1.98,1.08,.02,'#101215');g.box(0,1.74,-h-.005,1.9,1,.03,GL);const rp=rear(g,-h,W,.85);for(let i=0;i<7;i++)g.box(0,1.12+i*.06,-h-.006,1.3,.025,.012,BK);g.box(0,3.3,-1.5,1.6,.22,2.4,'#dfe3e6');for(const z of[-2.1,-.9])g.cyl(0,3.52,z,.4,.4,.03,14,'#4a4e53');
    return{geo:g,plates:[[0,.495,h+.075,0],...rp,[1.262,2.9,-1.2,Math.PI/2,2.6,1],[-1.262,2.9,-1.2,-Math.PI/2,2.6,1]],wheels:ws,L,W,H:3.4,lampY:.9,mass:11000}},
  truck(){const g=new Geo(),L=7.6,W=2.35,fp=truckCab(g,3.8,W,2.7);boxBody(g,-3.8,1.75,W+.08,1.03,3.35,'#eef0ee',0,.06);sideTape(g,1.222,1.08,-3.7,1.6);straps(g,1.222,1.15,3.2,-3.6,1.55,8);g.box(0,.6,-1,.9,.35,5.4,DK);for(const x of[-.02,.02])g.box(x,1.1,-3.81,.01,2.1,.01,'#0b0c0d');for(const s of[1,-1]){g.box(s*.2,1.1,-3.83,.03,2.15,.03,CH);g.box(s*1.1,.55,-.35,.05,.35,2.1,'#3b3f45')}const rp=rear(g,-3.8,W);
    return{geo:g,plates:[...fp,...rp,[1.232,2.35,-1,Math.PI/2,3.6,2],[-1.232,2.35,-1,-Math.PI/2,3.6,2]],wheels:[...pair(2.8,W),...pair(-2.3,W)].map(w=>({...w,k:3})),L,W:2.43,H:3.4,lampY:.85,mass:8000}},
  dump(){const g=new Geo(),L=7.2,W=2.4,fp=truckCab(g,3.6,W,2.7);g.box(0,1.03,-1.05,W,1.27,4.8,'#ffffff',5,1.04,1.03);for(let i=0;i<7;i++)for(const s of[1,-1])g.box(s*1.235,1.05,-3.2+i*.72,.05,1.2,.09,'#ffffff',5);g.box(0,2.28,-1.05,W*.9,.35,4.4,'#8c7355',0,.5,.6);g.box(0,.6,-1,.9,.35,5,DK);sideTape(g,1.225,.95,-3.4,1.3);const rp=rear(g,-3.6,W);
    return{geo:g,plates:[...fp,...rp],wheels:[...pair(2.6,W),...pair(-1.5,W),...pair(-2.6,W)].map(w=>({...w,k:3})),L,W,H:2.8,lampY:.85,mass:12000}},
  tractor(){const g=new Geo(),L=3.6,W=1.9;g.box(0,.75,.85,.75,.7,1.7,'#ffffff',5,.92,.96);g.box(0,.55,-.3,.6,.5,2.2,'#2c2f33');g.box(0,2.3,-.75,1.35,.08,1.5,'#ffffff',5);for(const x of[-.6,.6])for(const z of[-1.4,-.1])g.box(x,1.1,z,.07,1.2,.07,DK);g.box(0,1.15,-.8,.5,.5,.4,'#3a3f45');g.cyl(.28,1.4,1.2,.05,.05,.8,6,DK);
    for(const s of[1,-1]){g.box(s*.25,1.05,1.7,.2,.16,.05,'#eef2f4',1);g.box(s*.72,1.3,-1.3,.16,.12,.05,'#8f1a16',2);g.box(s*.72,1.45,-1.3,.16,.1,.05,'#c77a22',s>0?3:4);g.box(s*.78,1.2,-.85,.34,.08,1.1,'#ffffff',5)}
    return{geo:g,wheels:[{x:.62,z:1.25,r:.42,w:.24},{x:-.62,z:1.25,r:.42,w:.24},{x:.78,z:-.85,r:.78,w:.4},{x:-.78,z:-.85,r:.78,w:.4}],L,W,H:2.4,lampY:1.1,mass:3000}},
  moto:motoModel,
  semi(){const g=new Geo(),W=2.5,fp=truckCab(g,2.9,W,3.1,5,2);g.box(0,3.05,1.8,W*.85,.55,1.5,'#ffffff',5,.95,.5);g.box(0,.65,-1.2,.9,.35,3.6,DK);for(const s of[1,-1]){g.cyl(s*1.05,.98,.75,.09,.09,2.4,10,CH);g.cyl(s*1.05,1.5,.75,.13,.13,1,10,'#8d9399');g.box(s*1.1,1.04,-2.1,.32,.03,2.1,'#17181a')}g.cyl(0,1,-1.9,.45,.45,.1,14,'#2a2d31');const rp=rear(g,-2.9,W);return{geo:g,plates:[...fp,...rp],wheels:[...pair(2,W),...pair(-1.6,W),...pair(-2.6,W)].map(w=>({...w,k:3})),L:5.8,W,H:3.6,lampY:.85,mass:18000}},
};
// dorseler / çekilenler: orijin ön bağlantı noktası, geriye (-z) uzanır
export const TR={
  box(){const g=new Geo();boxBody(g,-12.6,.8,2.52,1.05,3.85,'#ffffff',5,.05);g.box(0,.7,-6,1,.35,12,DK);sideTape(g,1.268,1.08,-12.4,.6);straps(g,1.268,1.15,3.7,-12.3,.5,16);for(const s of[1,-1]){g.box(s*1.1,.55,-4.4,.05,.5,3.2,'#3b3f45')}const plates=rear(g,-12.6,2.5,.8);for(const s of[1,-1]){plates.push([s*1.28,2.6,-6,s*Math.PI/2,6,2]);g.box(s*.22,1.1,-12.63,.035,2.6,.035,CH)}g.box(0,1.1,-12.61,.014,2.7,.01,'#0b0c0d');return{geo:g,plates,wheels:[-9.3,-10.5,-11.7].flatMap(z=>pair(z,2.5).map(w=>({...w,k:3}))),len:13.4,back:12.6}},
  tank(){const g=new Geo(),n=12,w=1.2;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=(t,z)=>V(Math.cos(t)*w,2.35+Math.sin(t)*w,z),o=V(0,2.35,-5.6);g.quad(p(a,.6),p(b,.6),p(b,-11.8),p(a,-11.8),i%n<2||i>9?'#ffffff':'#e4e8ea',i%n<2?5:0,o);g.tri(p(a,.6),p(b,.6),V(0,2.35,.9),'#d5dadd',0,o);g.tri(p(a,-11.8),p(b,-11.8),V(0,2.35,-12.1),'#d5dadd',0,o)}g.box(0,.75,-6,1,.35,11.6,DK);const plates=rear(g,-11.9,2.45,.8);return{geo:g,plates,wheels:[-8.8,-10,-11.2].flatMap(z=>pair(z,2.5).map(w=>({...w,k:3}))),len:12.7,back:11.9}},
  logs(){const g=new Geo();g.box(0,1,-5.8,2.3,.18,12.4,DK);for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){const x=(i-(3-r)/2)*.56,y=1.46+r*.48,o=V(x,y,-5.8);for(let k=0;k<7;k++){const a=k/7*6.2832,b=(k+1)/7*6.2832,p=(t,z)=>V(x+Math.cos(t)*.27,y+Math.sin(t)*.27,z);g.quad(p(a,-.3),p(b,-.3),p(b,-11.5),p(a,-11.5),'#7a5232',0,o);g.tri(p(a,-11.5),p(b,-11.5),V(x,y,-11.5),'#d9b382',0,o);g.tri(p(a,-.3),p(b,-.3),V(x,y,-.3),'#d9b382',0,o)}}for(const z of[-1,-6,-11])for(const s of[1,-1])g.box(s*1.15,1.1,z,.08,1.7,.1,'#5b6168');const plates=rear(g,-12,2.45,.8);return{geo:g,plates,wheels:[-9.3,-10.6].flatMap(z=>pair(z,2.5).map(w=>({...w,k:3}))),len:12.4,back:12}},
  caravan(){const g=new Geo();g.box(0,.45,-.6,.1,.1,1.6,DK);g.loft([[-5.3,.9,1.9],[-5.1,1,2.35],[-1.7,1,2.4],[-1.3,.95,1.6],[-1.25,.9,1.2]].map(([z,k,y])=>({z,ring:ring(1.05*k,.45,y)})),'#f5efe0');for(const s of[1,-1]){g.box(s*1.05,1.25,-2.6,.03,.55,.9,GL);g.box(s*1.05,1.25,-4.2,.03,.55,.9,GL);g.box(s*1.06,.85,-3.3,.02,.16,3.6,'#ffffff',5)}g.box(0,1.3,-5.27,1.1,.55,.03,GL);const plates=rear(g,-5.3,2,.75);return{geo:g,plates,wheels:pair(-3.4,2.05,.32,.2),len:5.4,back:5.3}},
  hay(){const g=new Geo();g.box(0,.7,-2.6,2.1,.14,4,'#7a5232');g.box(0,.6,-.4,.1,.1,1.6,DK);for(let i=0;i<3;i++)for(let j=0;j<2;j++)g.box(j?.52:-.52,.84+(i===1?0:0),-1.3-i*1.25,1,.85,1.15,'#d9b34a',0,.97,.97);g.box(0,1.7,-2.5,1.1,.8,1.2,'#cfa63d');const plates=rear(g,-4.6,2.1,.55);return{geo:g,plates,wheels:pair(-3.2,2.1,.4,.24),len:4.7,back:4.6}},
};
// ağırlıklar: [model, dorse, sıklık, hız çarpanı, renkler, karakter]
const CC=['#c8372d','#f0ece2','#2f5d8a','#e3a72f','#3f7d58','#8d959c','#25292e','#7c3f58','#d96f32','#6aa7b8','#efd9a7','#4b4e6d'];
// siren çalan araçlar: olağan trafiğe karışmaz, KINDS ile aynı satır biçimi. m.beacon: tepe lambaları [x,y,z,renk]
export const EMERGENCY=[['ambulance',0,1,1.35,['#f4f6f8']],['fire',0,1,1.15,['#c4161c']],['police',0,1,1.45,['#f4f6f8']]];
export const KINDS=[['hatch',0,8,1,CC],['hatch2',0,9,1.03,CC],['hatch3',0,6,.9,CC],['sedan2',0,9,1.08,CC],['sedan3',0,7,.9,CC],['wagon2',0,5,1.02,CC],['cross',0,9,1.02,CC],['jeep',0,4,.92,CC],['mpv',0,6,.96,CC],['mini',0,7,.93,['#e3a72f','#6aa7b8','#c8372d','#8fb996','#efd9a7']],['sedan',0,9,1.02,CC],['oldsedan',0,9,.88,CC],['wagon',0,8,1,CC],['suv',0,7,1.05,CC],['taxi',0,5,1.05,['#f4b81c']],['police',0,2,1.05,['#f4f6f8']],['pickup',0,7,.96,CC],['van',0,7,.95,['#f0ece2','#8d959c','#2f5d8a','#d96f32']],['dolmus',0,5,.95,['#2f7fb5','#f4b81c']],['rv',0,3,.86,['#3f7d58','#d96f32','#2f5d8a']],['bus',0,6,.94,['#c8372d','#2f5d8a','#f0ece2','#3f7d58']],['truck',0,7,.85,CC],['dump',0,4,.78,['#e3a72f','#d96f32','#3f7d58']],
  ['tractor',0,2,.36,['#c8372d','#3f7d58','#2f5d8a']],['tractor','hay',2,.33,['#c8372d','#3f7d58']],['moto',0,11,1.38,CC,'fast'],['semi','box',9,.84,CC],['semi','tank',4,.82,CC],['semi','logs',3,.78,CC],['suv','caravan',3,.85,CC],
  ['coupe',0,6,1.42,['#25292e','#f4f6f8','#2f5d8a','#8d959c'],'fast'],['sport',0,5,1.55,['#d42a20','#f4b81c','#25292e','#e86a1f'],'fast']];
const cache={};
export function vehicle(k){return cache[k]||(cache[k]=(()=>{const m=D[k]();m.g=m.geo.smooth().build();return m})())}
export function trailer(k){return cache['t'+k]||(cache['t'+k]=(()=>{const m=TR[k]();m.g=m.geo.smooth().build();return m})())}
// ezilebilir sürüm: sac daha sık üçgenlere bölünür
export function fine(m){if(!m.fg){const g=Object.assign(new Geo(),{p:[...m.geo.p],n:[...m.geo.n],c:[...m.geo.c],e:[...m.geo.e]});g.subdivide(m.L>6?.8:.42);m.fg=g.smooth().build();m.fp=m.fg.attributes.position.array}return m}
// k: 0 beş kollu alaşım, 1 delikli çelik, 2 çok kollu kapak, 3 ağır vasıta, 4 klasik krom çemberli derin jant (oyuncu)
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
export function mosque(g){g.box(0,-2,0,13,8,13,'#ece4d4');g.blob(0,6,0,5.4,4.3,5.4,'#8fa7ad',2,0);g.cyl(0,10.1,0,.08,.03,1.4,5,'#d9b34a');for(let i=0;i<4;i++)g.box(-4.5+i*3,1,6.5,1.4,3,.1,WIN,6);g.cyl(8.6,-2,4,1.1,1,18,10,'#ece4d4');g.cyl(8.6,14,4,1.5,1.5,.5,10,'#dcd2bf');g.cyl(8.6,16,4,.8,.75,3,10,'#ece4d4');g.cyl(8.6,19,4,1.05,0,4,10,'#6f8a92');return[7,7,10]}
export function barn(g){g.box(0,-1,0,9,5,13,'#a63f2f');g.gable(0,4,0,10,3.4,14,'#6c5a50','#a63f2f');g.box(0,0,6.5,3.2,3.4,.1,'#f1ece2');g.box(0,.15,6.56,2.8,3.1,.06,'#7e2d21');g.cyl(7.5,-1,-2,1.9,1.9,9,12,'#c7ccd0');g.blob(7.5,8,-2,1.9,1.2,1.9,'#aeb5ba',1,0);return[5,7,7]}
export function homeHouse(g,r){g.box(0,-2,0,12.4,2.2,9.4,'#9a9287');g.box(0,0,0,12,3.2,9,'#f3e9d6');g.gable(0,3.15,0,13,3,10.2,'#b5512f','#f3e9d6');g.box(0,3.6,2.6,3,2,3,'#f3e9d6');g.gable(0,5.5,2.7,3.8,1.4,3.8,'#a14328','#f3e9d6');g.box(0,4,4.12,1.2,1.1,.06,WIN,7);g.box(3.6,3.6,-1.5,.8,3.4,.8,'#a08a7a');
  g.box(0,.05,5.6,8.4,.2,2.4,'#b78c5f');g.box(0,2.75,5.6,8.8,.14,2.8,'#a14328');for(const x of[-4,-1.3,1.3,4])g.box(x,.2,6.7,.16,2.6,.16,'#fbf7ee');for(const x of[-3.6,3.6]){g.box(x,.95,4.5,1.8,1.35,.1,'#fbf7ee');g.box(x,1.02,4.54,1.6,1.2,.1,WIN,7)}g.box(0,.2,4.5,1.15,2.15,.1,'#2f5d50');g.box(.9,2.1,4.6,.18,.28,.18,'#ffd98a',7);g.box(-6,1.1,0,.08,1.2,1.6,WIN,7);g.box(6,1.1,0,.08,1.2,1.6,WIN,7);return[6.2,5,6]}
export function lampPost(g,s=1){g.cyl(0,0,0,.09,.06,6.4,6,'#59626a');g.box(s*.9,6.3,0,1.9,.09,.09,'#59626a');g.box(s*1.7,6.2,0,.7,.1,.26,'#ffe3a3',6)}
export function pole(g){g.cyl(0,-1,0,.14,.1,9,6,'#5e574d');g.box(0,7.2,0,2.2,.12,.12,'#5e574d');g.box(0,6.5,0,1.7,.1,.1,'#5e574d');for(const x of[-1,-.5,.5,1])g.box(x,7.3,0,.08,.16,.08,'#dfe6e8')}
export function boat(g,r){g.loft([[-2.4,.7,.7],[0,1,.6],[1.8,.7,.8],[3,.05,1]].map(([z,k,y])=>({z,ring:[[k*.7,-.4],[k*1.05,0],[k*1.15,y*.6],[k*1.1,y]]})),r.pick(['#fbf7ee','#2f5d8a','#c8372d']));g.cyl(0,.5,.3,.06,.04,7,5,'#8a6a4a');const o=V(4,3,0);for(const f of[o,V(-4,3,0)])g.tri(V(0,1.2,.1),V(0,7,.2),V(0,1.2,-2.5),'#fdfaf2',0,f)}
export function wreckTruck(){return vehicle('truck')}
