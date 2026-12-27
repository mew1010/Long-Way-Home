// Yol çeşitliliğinin çizimi (yalnız yeni tohumlar): göbek süsleri, demiryolu geçidi, üst geçit, köprü üst yapıları, yol kenarı temaları.
import {T,V} from './geo.js';
import {DS} from './road.js';
import {smooth} from './util.js';
const C='#aaa598',KOYU='#59626a';
// göbek ortası; süs numarası peş peşe aynı gelmez
export function gobek(S,at,j,pool){const k=(j.id*5+j.K|0)%6,s=j.r/8.3;at(S,0,0,0,j.id*.7);
  if(k===0){S.cyl(0,.3,0,2.2*s,2.1*s,.4,18,'#a9a294');S.cyl(0,.7,0,1.8*s,1.8*s,.03,18,'#7fb0c4');S.cyl(0,.6,0,.3,.42,1.05,12,'#b7ad98');S.cyl(0,1.65,0,.45,1.2,.22,16,'#cbbfa5');S.cyl(0,1.87,0,1.08,1.08,.02,16,'#7fb0c4');S.cyl(0,1.87,0,.12,.03,1.1,8,'#dfeef4')} // çeşme
  else if(k===1){for(let h=0;h<3;h++)S.cyl(0,.2+h*.28,0,(3.1-h*.95)*s,(3-h*.95)*s,.3,20,['#8d5f4a','#96684f','#a0715a'][h]);for(let i=0;i<34;i++){const h=i%3,a=i*2.4,r=(2.75-h*.95)*s;S.blob(Math.cos(a)*r,.55+h*.28,Math.sin(a)*r,.24,.2,.24,['#d8503f','#e8b93a','#f2eee2','#b04a8c'][h===1?3:i%3],0)}} // kademeli çiçeklik
  else if(k===2){S.blob(0,1.75*s,0,1.75*s,1.5*s,1.5*s,'#d9762b',2,.03);for(let i=0;i<9;i++){const a=i*.698;S.blob(Math.cos(a)*.75*s,1.75*s,Math.sin(a)*.66*s,.86*s,1.52*s,.8*s,i%2?'#cf6a22':'#e0822f',1,.02)}S.cyl(0,3.1*s,0,.24,.14,.75,8,'#5f6b35')} // dev balkabağı
  else if(k===3){S.cyl(0,.2,0,1.3,1.1,1,14,C);S.cyl(0,1.2,0,.16,.1,5.6,10,KOYU);for(let i=0;i<4;i++){const a=i*Math.PI/2;S.box(Math.cos(a)*.55,5.9-i*.38,Math.sin(a)*.55,Math.abs(Math.cos(a))*1.3+.08,.26,Math.abs(Math.sin(a))*1.3+.08,['#c8372d','#2f6d8a','#e8b93a','#4f7a4a'][i])}S.blob(0,7,0,.28,.28,.28,'#e8b93a',1,0)} // yön direği
  else if(k===4){for(let i=0;i<5;i++){const a=i*1.257,r=i?1.5*s:0;S.blob(Math.cos(a)*r,.55,Math.sin(a)*r,.9-.08*i,.9-.1*i,.8,['#8a8579','#97917f','#7f7b71'][i%3],1,.25)}} // kaya bahçesi
  else if(k===5){S.cyl(0,.2,0,1.6,1.5,.6,8,C);S.cyl(0,.8,0,1.15,.75,5.2,10,'#e6e1d4');S.cyl(0,2.4,0,1.07,.99,.8,10,'#c8372d');S.cyl(0,4.1,0,.95,.86,.8,10,'#c8372d');S.cyl(0,6,0,1.1,1.1,.12,10,KOYU);S.cyl(0,6.12,0,.55,.55,.9,8,'#ffd98a',6);S.cyl(0,7.02,0,.75,.02,.6,8,KOYU)} // küçük fener
  S.m=null;if(pool)for(let i=0;i<4;i++){const a=i*1.571+.8,r=j.r*.55;at(S,Math.cos(a)*r,Math.sin(a)*r,.3,0);S.cyl(0,0,0,.09,.07,.35,6,KOYU);S.cyl(0,.35,0,.1,.1,.06,6,'#ffd98a',6);S.m=null;pool(Math.cos(a)*r,Math.sin(a)*r,3)}}
// demiryolu: balast, travers, ray, kol, çan direği ve portal. Kol ve lambalar hareketli ağ olarak döner
export function ray(S,R0,at,P,j,E){const dn=V(0,-1e4,0),L=j.len;
  for(const n of[1,-1]){const e=E(n)-.2;for(let v=e;v<L;v+=8){const w=Math.min(L,v+8);S.quad(P(-2,n*v,.02),P(2,n*v,.02),P(2,n*w,.02),P(-2,n*w,.02),'#6f685e',0,dn);for(const m of[1,-1])S.quad(P(m*2,n*v,.02),P(m*3.2,n*v,-.5),P(m*3.2,n*w,-.5),P(m*2,n*w,.02),'#665f55',0,dn)}
    for(let v=e+.4;v<L;v+=1.3){at(S,0,n*v,0,0);S.box(0,0,0,2.5,.07,.26,'#4c4238')}
    at(S,0,n*(L+2),0,0);for(const x of[-3.6,3.6])S.box(x,-1,0,1.4,7.2,5,C);S.box(0,5.4,0,8.6,1.6,5,C);S.box(0,-.5,n*0,6,6,.2,'#0c0c0d');S.blob(0,1,-n*9,17,11,9,'#6b7448',2,.16);S.m=null}
  const e=Math.max(E(1),E(-1));for(const x of[-.75,.75]){at(S,x,0,-.05,0);S.box(0,0,0,.075,.075,2*e+.4,'#8d8a86');S.m=null;for(const n of[1,-1]){const z0=E(n)-.2;at(S,x,n*(z0+L)/2,.05,0);S.box(0,0,0,.075,.12,L-z0,'#8d8a86');S.m=null}}
  for(const x of[-1.15,0,1.15]){at(S,x,0,-.03,0);S.box(0,0,0,x?.62:1.3,.045,E(1)+E(-1)-.4,'#3f3a36');S.m=null}
  for(const n of[1,-1]){const v=n*(E(n)+.9),u=-n*5.2;at(S,u,v,0,n>0?Math.PI:0);S.box(0,-.3,0,.14,3.9,.14,'#e4e2da');for(const a of[.78,-.78]){const m=S.m.clone();S.mat(m.clone().multiply(new T.Matrix4().makeRotationZ(a).setPosition(0,3.3,.1)));S.box(0,-.09,0,1.35,.18,.03,'#f2f0e8');S.mat(m)}S.box(0,2.2,.06,.86,.34,.06,'#17191c');S.box(.35,0,-.1,.5,1.05,.5,'#d9d6cc');S.m=null}}
// geçidin oynayan parçaları: iki yarım kol, dört lamba, lokomotif ve vagonlar
export function trenKur(mk,j,E,o,World){const P=(u,v,y=0)=>V(j.x-o.x+Math.sin(j.h)*u-Math.cos(j.h)*v,j.y+y,j.z-o.z+Math.cos(j.h)*u+Math.sin(j.h)*v),kol=[],lam=[],vag=[];
  for(const n of[1,-1]){const w=E(n)-.2,g=mk(G=>{for(let i=0;i<6;i++)G.box(-(i+.5)*w/6,-.05,0,w/6,.11,.05,i%2?'#f2f0e8':'#c8372d');G.box(.45,-.14,0,.8,.28,.12,KOYU)});g.position.copy(P(-n*5.2,n*(E(n)+.55),1.02));g.rotation.order='YXZ';g.rotation.y=j.h+(n>0?Math.PI:0);kol.push(g);
    for(const x of[-.27,.27]){const m=mk(G=>G.cyl(0,-.03,0,.13,.13,.06,12,'#ff2a1c',7),World.sig?.b[0]);const q=P(-n*(5.2+.12),n*(E(n)+.9)+x*1,2.37);m.position.copy(q);m.rotation.set(Math.PI/2,0,0);m.rotation.order='YXZ';m.rotation.y=j.h;lam.push(m)}}
  const RENK=['#9c3b2c','#55706b','#8a6a3c','#4d5a6b'];for(let i=0;i<5;i++)vag.push(mk(G=>{for(const z of[-4.4,4.4])for(const x of[-.75,.75])for(const d of[-.85,.85])G.tube(x,.46,z+d,.46,.12,10,'#2a2b2d');G.box(0,.75,0,2.3,.3,12.6,'#33363a');
    if(!i){G.box(0,1.05,-1.6,2.8,2.7,9,'#b8472f');G.box(0,1.05,4.6,2.8,1.6,3.2,'#b8472f');G.box(0,3.75,-1.6,2.5,.25,8.6,'#8d3222');G.box(0,2.75,2.95,2.3,.8,.06,'#22303c');for(const x of[-1.42,1.42])G.box(x,2.6,1.6,.04,.8,1.6,'#22303c');G.box(0,1.7,0,2.86,.3,12.4,'#e8d9b0');for(const x of[-.8,.8])G.box(x,1.6,6.24,.3,.3,.06,'#fff3cf',7)}
    else if(i%2){G.box(0,1.05,0,2.7,2.75,12.2,RENK[i-1]);G.box(0,3.8,0,2.3,.2,12,'#6c6a66');for(const x of[-1.37,1.37])G.box(x,1.15,0,.05,2.4,2.6,'#3b3d40')}else{G.cyl(0,1.05,0,.01,.01,.01,3,C);const n=14;for(let q=0;q<n;q++){const a=q/n*6.2832,b=(q+1)/n*6.2832,f=(t,z)=>V(Math.cos(t)*1.35,2.4+Math.sin(t)*1.35,z);G.quad(f(a,-5.9),f(b,-5.9),f(b,5.9),f(a,5.9),RENK[i-1],0,V(0,2.4,0));for(const z of[-5.9,5.9])G.tri(f(a,z),f(b,z),V(0,2.4,z),RENK[i-1],0,V(0,2.4,0))}}}));
  for(const m of vag){m.visible=false;m.rotation.y=j.h-Math.PI/2}return{kol,lam,vag,P,box:[]}}
// u: -3 sarı, 0 kırmızı başlar, 27 biter
export function trenOyna(t,j,u,on,o,col,car){const kap=smooth(-2,1.5,u)*(1-smooth(24.5,27,u)),yan=u>-3&&u<27;t.kol.forEach((k,i)=>k.rotation.z=-(1-kap)*1.42);t.lam.forEach((m,i)=>m.visible=yan&&(u*2.4|0)%2===i%2);
  t.vag.forEach((m,i)=>{const v=-j.len-8+(u-4)*17-i*13.6,v0=v,g=on&&Math.abs(v)<j.len+7&&u>3&&u<27,b=t.box[i]||(t.box[i]={x:0,z:-1e6,h:j.h+Math.PI/2,hw:1.4,hl:6.3},col.push(t.box[i]),t.box[i]);m.visible=g;if(g){const p=t.P(0,v,.02);m.position.copy(p);b.x=p.x+o.x;b.z=p.z+o.z}else b.z=-1e6});
  for(const[i,n]of[[0,1],[1,-1]]){const b=t.box[5+i]||(t.box[5+i]={x:0,z:-1e6,h:j.h,hw:1.6,hl:.08},col.push(t.box[5+i]),t.box[5+i]),p=t.P(-n*5.2,n*(t.e[i]*.5+.3));const X=p.x+o.x,Z=p.z+o.z;b.hw=t.e[i]*.46;if(kap>.75&&(b.z>-1e5||Math.hypot(car.x-X,car.z-Z)>4.5)){b.x=X;b.z=Z}else if(kap<.6)b.z=-1e6}}
// yolun üstünden geçen köprü: tabliye, ayaklar, iki yanda çimli dolgu
export function ustGecit(S,q,p,o,col){const s=Math.sin(p.h),c=Math.cos(p.h),Y=p.y+5.9,w=q.ray?6:9;S.at(p.x-o.x,Y,p.z-o.z,p.h);S.box(0,-.0,0,66,.95,w,'#b4afa2');for(const z of[-w/2+.15,w/2-.15]){S.box(0,.95,z,66,.75,.25,'#c2bdb0')}S.box(0,.96,0,66,.03,w-.6,q.ray?'#6f685e':'#4a4a4c');if(q.ray)for(const z of[-.75,.75])S.box(0,.99,z,66,.12,.08,'#8d8a86');
  for(const d of[-(p.hr+1.9),p.hl+1.9]){for(const z of[-w*.3,w*.3])S.box(d,-7.5,z,.95,7.5,.95,'#a7a297');S.box(d,-.55,0,1.3,.55,w*.86,'#a19c90');col.push({x:p.x+c*d,z:p.z-s*d,h:p.h,hw:.6,hl:w*.42})}
  for(const n of[1,-1]){S.box(n*58,-9,0,60,9.7,w*2.9,'#6b7448',0,.86,.36);S.box(n*30.5,-7,0,1.2,7,w,'#a7a297')}S.m=null}
// köprü üstü: 1 çelik kafes, 2 ince direkli lambalı viyadük (0 kemerli taş)
export function kopruUst(S,B,at,a,h){if(B.tip===1){const Q=(d,y,t)=>at(t,d,y),cu=(A,D,w)=>{const x=V(w,0,0).applyAxisAngle(V(0,1,0),a.h),y=V(0,w,0),m=A.clone().add(D).multiplyScalar(.5);S.quad(A.clone().sub(y),A.clone().add(y),D.clone().add(y),D.clone().sub(y),'#5d7466',0,m.clone().add(x));S.quad(A.clone().sub(y),A.clone().add(y),D.clone().add(y),D.clone().sub(y),'#4f6458',0,m.clone().sub(x))};
    const i=Math.round((a.s-B.s0)/DS),u0=(a.s-B.s0)/(B.s1-B.s0),end=u0<.01||a.s+DS>=B.s1-1;for(const e of[1,-1]){const D=e*101.05;cu(Q(D,6.1,0),Q(D,6.1,1),.17);cu(Q(D,1,0),Q(D,1,1),.14);cu(Q(D,i%2?6.1:1,0),Q(D,i%2?1:6.1,1),.12);const w=Q(D,0,0);S.at(w.x,w.y,w.z,a.h);S.box(0,-.4,0,.2,6.6,.22,'#5d7466');S.m=null}
    if(i%2===0||end){const A=Q(101.05,6.15,0),D=Q(-101.05,6.15,0),m=A.clone().add(D).multiplyScalar(.5);S.at(m.x,m.y,m.z,a.h);S.box(0,-.15,0,A.distanceTo(D),.28,.22,'#55695d');S.m=null}}
  else if(B.tip===2&&Math.round((a.s-B.s0)/DS)%8===4)for(const e of[1,-1]){const w=at(0,e*100.6,.8);S.at(w.x,w.y,w.z,a.h);S.box(0,0,0,.12,6.4,.12,KOYU);S.box(e*.75,6.3,0,1.6,.08,.12,KOYU);S.box(e*1.35,6.22,0,.5,.08,.2,'#ffd98a',6);S.m=null;h(w,e)}}
// tema: bu yol örneğinde (4 m) ekilecekler. push(tür,x,y,z,boy,dönüş,uzaklık)
export function tema(w,k,p,i,r,c,push){const road=w.road,ek=(d,n,m=3)=>{const q=w.spot(p.s,n*((n>0?p.hr+p.pad:p.hl)+d),m);return q&&!q.raised&&q.y>2.4&&p.br<.05?q:null},yz=(q)=>Math.min(q.y,w.zem(q.x,q.z,p.s)),gov=(q,R)=>c.col.push({x:q.x,z:q.z,r:R});
  if(p.pad>.1||p.tun||p.bd||p.urban>.2)return;
  for(const n of[1,-1]){if((n>0?p.cr:p.cl)>1)continue;
    if(k==='cinar'&&i%3===0){const q=ek(2.3,n,2);if(q){push(p.q.a==='autumn'?'autA':'plane',q.x,yz(q)-.15,q.z,1.1+r()*.2,r()*6.28,2);gov(q,.35)}}
    else if(k==='zeytin'&&i%2===0)for(let g=0;g<4;g++){const q=ek(9+g*7.5+(i%4?1.5:0),n);if(q){push('olive',q.x,yz(q)-.1,q.z,.85+r()*.25,r()*6.28,g*7+9);gov(q,.3)}}
    else if(k==='bag')for(let g=0;g<(w.q.lite?4:8);g++){const q=ek(8+g*2.9,n);if(q)push('asma',q.x,yz(q)-.05,q.z,1,p.h,g*3+8)}
    else if(k==='aycicek')for(let g=0;g<(w.q.lite?4:8);g++)for(const h of[0,1]){const q=ek(7.5+g*2.5+h*1.1,n);if(q)push('aycicek',q.x+Math.sin(p.h)*h*2,yz(q)-.05,q.z+Math.cos(p.h)*h*2,.9+r()*.25,2.6+r()*.7,g*2.5+8)}}}
export const TARLA={zeytin:46,bag:38,aycicek:36,cinar:9,turbin:0,bogaz:0,sanayi:62};
// tema başına bir kez: rüzgâr türbinleri ve sanayi yapıları
export function yapi(S,w,t,k,s,o,c,r,rotor){const i=Math.round((s-t.s0)/DS);if(k==='turbin'&&i%28===10){const n=(i/28|0)%2?1:-1,q=w.spot(s,n*(105+r()*50),8);if(!q||q.y<2.5)return;const y=Math.min(q.y,w.zem(q.x,q.z,s));S.at(q.x-o.x,y,q.z-o.z,0);S.cyl(0,-2,0,2.1,1.1,58,12,'#e9ebea');const a=q.h+.5;S.at(q.x-o.x,y+56,q.z-o.z,a);S.box(0,-1,-1,2.6,2.7,7.5,'#e4e6e5');S.m=null;rotor(q.x-o.x,y+56.4,q.z-o.z,a,r()*6);c.col.push({x:q.x,z:q.z,r:2.1})}
  if(k==='sanayi'&&i%13===3)for(const n of[1,-1]){const W=22+r()*10,D=16+r()*6,q=w.spot(s+DS*3,n*((n>0?1:1)*(16+D/2)+(n>0?road0(w,s).hr:road0(w,s).hl)),8);if(!q||r.chance(.25)||q.y<2.5)continue;const y=q.y,h=6+r()*3,ry=q.h+n*Math.PI/2,b=r.pick(['#8f9aa0','#a08c78','#7c8a7a','#b3ada0']);S.at(q.x-o.x,y,q.z-o.z,ry);S.box(0,-5,0,W+.6,5.15,D+.6,'#8b877e');S.box(0,0,0,W,h,D,b);S.box(0,h,0,W+.4,.35,D+.4,'#5b6166');for(let x=-W/2+3;x<W/2-2;x+=5.2)S.box(x,h*.62,-D/2-.03,3,1,.1,'#53697a'),S.box(x,h*.62,D/2+.03,3,1,.1,'#53697a');S.box(-W/4,0,-D/2-.05,4,4,.12,'#5a6268');S.box(-W/4,0,D/2+.05,4,4,.12,'#5a6268');if(r.chance(.6))S.cyl(W/2-3,h,0,.9,.7,9+r()*5,10,'#a36a55');S.m=null;c.col.push({x:q.x,z:q.z,h:ry,hw:W/2,hl:D/2})}}
const road0=(w,s)=>w.road.pts[Math.round(s/DS)];
export const rotorGeo=G=>{G.blob(0,0,3.3,1.1,1.1,1.3,'#dfe2e1',1,0);for(let i=0;i<3;i++){const a=i*2.0944,d=V(Math.sin(a),Math.cos(a),0),n=V(d.y,-d.x,0),q=(l,w)=>d.clone().multiplyScalar(l).addScaledVector(n,w).setZ(3.6);for(const z of[-40,40])G.quad(q(.8,-.6),q(6,-1.5),q(25,-.15),q(25,.15),'#f0f2f1',0,V(0,0,z)),G.quad(q(.8,-.6),q(25,.15),q(6,.5),q(.8,.6),'#f0f2f1',0,V(0,0,z))}};
