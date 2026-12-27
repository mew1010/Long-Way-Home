import {T,V,Geo,mat,U,crumple} from './geo.js';
import {volConeGeo,volBeamMat} from './fx.js';
import * as M from './models.js';
import {platesFor} from './plate.js';
import {DS,LOT,W,terrainY,mouthW} from './road.js';
import {rng,clamp,lerp,smooth,noise,fbm} from './util.js';
import {signTex} from './signs.js';
import * as Y3 from './yolsus.js';
import {leaf,litter} from './tex.js';
import {buildStop,buildAir,BAY} from './stops.js';
import {buildHome} from './home.js';
export const CH=50; // parça başına örnek (200 m)
const COLS=[0,2,4,6.5,9.5,13,17,22,28,36,46,60,78,100,130,170,230,310,420,560,780];
const UC=[...COLS.slice(1).reverse().map(x=>-x),...COLS];
const GR={forest:['#66733f','#546238'],autumn:['#857745','#736b3e'],farm:['#87874d','#6d7841'],coast:['#8f8a5e','#77794c'],mountain:['#6c734b','#5d6744']};
const LITTER={forest:.42,autumn:1,mountain:.3,farm:.1,coast:.12};export const litW=p=>lerp(LITTER[p.q.a],LITTER[p.q.b],p.q.t);
const MIX={forest:['pine','spruce','oak','birch','pine','oak','bush','bush','plane'],autumn:['autA','autB','autC','autA','pine','birch','autC','shrub','bare','shrub'],farm:['oak','cypress','bush','oak','hay','olive'],coast:['olive','olive','palm','cypress','bush','bush','palm'],mountain:['pine','spruce','spruce','rock','pine','bush','rock']};
const DENS={forest:1,autumn:1,farm:.28,coast:.5,mountain:.8};
export function railAt(road,p,right){if(p.j&&Math.abs(p.s-p.j.s)<18||p.tun||p.bd||(right?p.cr:p.cl)>1||(right&&p.pad>.3)||p.urban>.3||p.R<.9)return false;const sea=p.coast>.7&&right===(road.sideSeed%2<1);const up=(right?1:-1)*(p.side>=0?1:-1);return sea||(p.mt>.5&&up<0&&Math.abs(p.side)>.08)}
// yanal sınır: tünel duvarı, bariyer, köprü korkuluğu, kaya duvarı (yoksa sonsuz)
export const wallAt=(road,p,rt)=>{const e=rt?p.hr:p.hl;return p.tun?e+.55:p.bd?e+.32:railAt(road,p,rt)?e+.35:(rt?p.cr:p.cl)>1.6?e+2.2:1e9};
const c1=new T.Color(),c2=new T.Color(),c3=new T.Color();
export class World{
  constructor(scene,road,q){this.falls=[];
    this.scene=scene;this.road=road;this.q=q;this.chunks=new Map();this.queue=[];
    this.mStatic=World.mats||(World.mats={terrain:mat({ex:false,det:'ground'}),stat:mat({det:'stat'}),road:mat({ex:false,snow:.12,wet:.45,det:'road'}),hole:mat({ex:false,snow:0,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),line:mat({ex:false,snow:.25,det:'line',polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),plant:mat({ex:false,snow:.8,sway:.012,leaf:true,map:World.leaf=leaf.value,alphaTest:.42,alphaToCoverage:true,side:T.DoubleSide}),plantD:new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:World.leaf,alphaTest:.4,side:T.DoubleSide}),litter:mat({side:T.DoubleSide,ex:false,snow:.8,leaf:true,map:litter.value,alphaTest:.4,alphaToCoverage:true,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),rock:mat({ex:false,det:'rock'}),snow:mat({ex:false,snow:0,det:'snow',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),wire:new T.LineBasicMaterial({color:'#4a4f57'}),cone:mat({}),pit:mat({ex:false,snow:0,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5})});
    this.plants=World.pl||(World.pl=M.plants());World.cone=World.cone||M.cone();
    World.anim=World.anim||{sheep:M.animal('sheep'),cow:M.animal('cow'),deer:M.animal('deer')};
    road.tepe=(x,z,p,d)=>this.tv(x,z,p,d).y;this.live=new Map();this.plows=[]; // olay id -> canlı durum; plows: kar küreme şeritleri
    // cep kenarındaki kar yığını araba ve yürüyeni taşır (ilk 6 cm'ye batılır); snowRoad ağıyla aynı köşeler
    road.karY=(s,d)=>{const i=Math.floor(s/DS),a=road.pts[i],b=road.pts[i+1];if(!(U.uSnow.value>.05)||d<0||!b||!(a.pad>1&&b.pad>1)||a.tun||b.tun||!this.near([...road.stations,...road.stops],a.s,40,40))return 0;
      const v=d-lerp(a.hr,b.hr,s/DS-i),w=lerp(a.pad,b.pad,s/DS-i);if(v<=0||v>=w)return 0;const m=Math.ceil(Math.max(a.pad,b.pad)/1.2),t=v/w*m,j=Math.floor(t),h=(q,j)=>Math.max(0,this.kar(q.s,q.pad*j/m,q.pad)[1]);
      return Math.max(0,lerp(lerp(h(a,j),h(a,j+1),t-j),lerp(h(b,j),h(b,j+1),t-j),s/DS-i)*.3*U.uSnow.value-.06)};
    // alçak bordürler: noktadaki en yüksek üst yüz, kenarda 20 cm yumuşak rampa
    road.low=(x,z,y,s)=>{let m=y;const k=s===undefined?NaN:Math.floor(s/DS/CH),one=c=>{for(const b of c.low||[]){const X=x-b.x,Z=z-b.z;if(Math.abs(X)+Math.abs(Z)>24)continue;let e,t=b.t;
          if(b.r)e=Math.hypot(X,Z)-b.r;else{const S=Math.sin(b.h),C=Math.cos(b.h),w=X*C-Z*S,l=X*S+Z*C;e=Math.max(Math.abs(w)-b.hw,Math.abs(l)-b.hl);t+=(b.g||0)*l}
          if(e<.2&&t>m)m=Math.max(m,e<=0?t:lerp(t,y,smooth(0,.2,e)))}};
      if(k===k){for(let q=k-1;q<=k+1;q++){const c=this.chunks.get(q);if(c)one(c)}}else for(const c of this.chunks.values())one(c);return m};
  }
  dispose(){for(const[k]of this.chunks)this.drop(k);for(const id of[...this.live.keys()])this.dropLive(id)}
  // paylaşılan geometriyi three gerekince yeniden yükler
  // tabela ve şantiye levhası: ortak ağın i..j köşeleri; çarpınca o parça ağdan ayrılıp devrilir
  breakable(col,mesh,own){for(const c of col)if(c.brk)Object.assign(c.brk,{mesh,own})}
  knock(c,vx,vz){const{mesh,i,j,x,y,z,face,own}=c.brk,g=new T.BufferGeometry(),f=new T.Group(),v=Math.hypot(vx,vz)||1;
    for(const[k,a]of Object.entries(mesh.geometry.attributes)){const n=a.itemSize;g.setAttribute(k,new T.Float32BufferAttribute(a.array.slice(i*n,j*n),n));if(k==='position'){a.array.fill(0,i*3,j*3);a.needsUpdate=true}}
    g.translate(-x,-y,-z);const m=new T.Mesh(g,mesh.material);m.castShadow=true;f.position.set(x,y,z);mesh.parent.add(f);f.add(m);own?.push(g);if(face){f.updateWorldMatrix(true,false);f.attach(face)}
    c.x=1e9;c.brk=null;this.falls.push({f,ax:V(vz/v,0,-vx/v),a:.05,w:1.5+v*.3,vx:vx*.55,vz:vz*.55})}
  fall(dt){this.falls=this.falls.filter(q=>{q.w+=8*Math.sin(q.a)*dt;q.a+=q.w*dt;if(q.a>1.5){q.a=1.5;q.w*=-.25}const k=Math.exp(-3*dt);q.vx*=k;q.vz*=k;q.f.position.x+=q.vx*dt;q.f.position.z+=q.vz*dt;q.f.quaternion.setFromAxisAngle(q.ax,q.a);return q.a<1.49||Math.abs(q.w)>.1||Math.hypot(q.vx,q.vz)>.2})}
  dropLive(id){const l=this.live.get(id);this.scene.remove(l.grp);l.grp.traverse(o=>o.geometry?.dispose());this.live.delete(id)}
  drop(k){const c=this.chunks.get(k);this.scene.remove(c.grp);c.own.forEach(g=>g.dispose());c.inst.forEach(i=>i.dispose());this.chunks.delete(k)}
  update(s,back,all){
    const c=Math.floor(s/DS/CH),A=this.q.view,lo=Math.max(0,c-(back?A:2)),hi=c+(back?2:A);
    for(const k of this.chunks.keys())if(k<lo-1||k>hi+1)this.drop(k);
    const want=[];for(let k=lo;k<=hi;k++)if(!this.chunks.has(k))want.push(k);want.sort((a,b)=>Math.abs(a-c)-Math.abs(b-c));
    for(const k of all?want:want.slice(0,1))this.build(k);
    for(const[k,h]of this.chunks)for(const i of h.inst){const g=i.near||(i.near=i.geometry),D=Math.abs(k-c);if(g.far)i.geometry=this.q.lite||i.off||D>1?g.far:g;if(i.small)i.visible=D<(this.q.lite?2:3)}
    for(const[k,h]of this.chunks)for(const m of h.near)m.visible=Math.abs(k-c)<=1; // ayrıntı yalnız yakında
    for(const[id,l]of this.live)if(Math.abs(l.e.s0-s)>1900)this.dropLive(id)
  }
  // s çevresindeki engeller (x,z: aynı yer; Kasaba konuma göre arar)
  *cols(s,x,z,m=230){for(const c of this.chunks.values())if(Math.abs(c.k*200+100-s)<m)yield*c.col}
  near(list,s,m){return list.some(t=>s>t.s0-m&&s<t.s1+m)}
  tv(x,z,p,d){ // arazi köşesi (tünel tepesi dahil)
    const road=this.road;let y=terrainY(road,x,z,d,p),e=d>0?p.hr+p.pad:p.hl,a=Math.abs(d),raised=false;
    for(const t of road.tunnels){if(p.s<t.s0-160||p.s>t.s1+160)continue;const hill=smooth(t.s0-150,t.s0+20,p.s)*(1-smooth(t.s1-20,t.s1+150,p.s))*(22+noise(x/60,z/60)*8);
      if(p.s>=t.s0+8&&p.s<=t.s1-8){raised=true;const on=smooth(4,64,Math.min(p.s-t.s0,t.s1-p.s));y=lerp(p.y+9.7+on*(hill*.45+noise(x/20,z/20)*1.5),Math.max(y,p.y+hill),smooth(e+8,e+70,a))}else y+=hill*smooth(e+14,e+80,a)*(p.coast>.5?.4:1)}
    return{y,raised}}
  kose(p,ci){const u=-UC[ci],x=p.x+u,z=p.z;let d,pp=p;if(Math.abs(u)<150){const q=this.road.project(x,z,p.s,50);d=q.d;pp=this.road.pts[Math.round(q.s/DS)]}else d=-u*Math.cos(p.h);const t=this.tv(x,z,pp,d);t.y=lerp(t.y,Math.min(t.y,-6),smooth(520,780,Math.abs(u))*p.coast);return{x,z,d,pp,t}} // kıyıda arazi denize iner, ucu duvar gibi kesilmez
  // çizilen (seyrek örülü) arazinin yüksekliği: vadi üstünde gerçek yükseklikle arası açılır, ağaç havada kalmasın
  zem(x,z,s){const P=this.road.pts;let i=Math.max(2,Math.round(s/DS/2)*2-60),n=0;while(n++<60&&P[i+2]&&(P[i].z-z)*(P[i+2].z-z)>0)i+=2;if(!P[i+2])return 1e9;
    const y=p=>{for(let c=1;c<UC.length;c++){const a=p.x-UC[c-1],b=p.x-UC[c];if((a-x)*(b-x)<=0)return lerp(this.kose(p,c-1).t.y,this.kose(p,c).t.y,(x-a)/(b-a))}return 1e9},k=(z-P[i].z)/(P[i+2].z-P[i].z||1);return k<0||k>1?1e9:lerp(y(P[i]),y(P[i+2]),k)}
  build(k){
    const road=this.road,i0=k*CH,i1=i0+CH;road.ensure(i1*DS+800);const P=road.pts,o=P[i0],r=rng(road.seed*31+k*977);
    const grp=new T.Group();grp.position.set(o.x,0,o.z);const c={grp,own:[],inst:[],col:[],low:[],k};this.chunks.set(k,c);
    const add=(g,m,sh=1,rc=1)=>{const h=new T.Mesh(g,m);h.castShadow=!!sh;h.receiveShadow=!!rc;grp.add(h);c.own.push(g);return h};
    // arazi
    {const nR=CH/2+3,nC=UC.length,draw=[],pos=new Float32Array(nR*nC*3),col=new Float32Array(nR*nC*3),flag=new Uint8Array(nR*nC),mix=new Float32Array(nR*nC*2),idx=[];
      // ilk ve son sıra çizilmez: parça sınırında ışık kırılmasın diye normallere katılır
      for(let ri=0;ri<nR;ri++){const p=P[Math.max(0,i0+(ri-1)*2)];for(let ci=0;ci<nC;ci++){const{x,z,d,pp,t}=this.kose(p,ci),j=ri*nC+ci,a=Math.abs(d),e=d>0?pp.hr+pp.pad:pp.hl;pos[j*3]=x-o.x;pos[j*3+1]=t.y;pos[j*3+2]=z-o.z;flag[j]=(t.raised?1:0)|(a<e+6?2:0);
          this.groundCol(pp,x,z,t.y,a-e);const L=litW(pp);mix[j*2]=clamp(L*.75+.1+noise(x/23,z/23)*.35);mix[j*2+1]=Math.max(pp.mt*.35+noise(x/31,z/31)*.3,smooth(3.6,2,t.y)*pp.coast,pp.br,.5*smooth(5,1,a-e));col[j*3]=c1.r;col[j*3+1]=c1.g;col[j*3+2]=c1.b;
          if(ri&&ci){const A=j-nC-1,B=j-nC,C=j-1,D=j,f=[flag[A],flag[B],flag[C],flag[D]];if(f.some(v=>v&2)&&f.some(v=>v&1)&&f.some(v=>!(v&1)))continue;idx.push(A,D,B,A,C,D);if(ri>1&&ri<nR-1)draw.push(A,D,B,A,C,D)}}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('aG',new T.BufferAttribute(mix,2));g.setIndex(idx);g.computeVertexNormals();
      const n=g.attributes.normal;if(n.getY(nC*3+5)<0){for(const q of[idx,draw])for(let i=0;i<q.length;i+=3){const t=q[i+1];q[i+1]=q[i+2];q[i+2]=t}g.setIndex(idx);g.computeVertexNormals()}g.setIndex(draw);add(g,this.mStatic.terrain,0,1)}
    // yol
    const R=new Geo(),LN=new Geo(),S=new Geo(),RK=new Geo(),LT=new Geo(),GR=new Geo(),up=V(0,-1e4,0),wires=[];LT.u=[];
    const pt=(p,d,y=0)=>V(p.x-Math.cos(p.h)*d-o.x,p.y+y,p.z+Math.sin(p.h)*d-o.z);
    const rib=(G,a,b,d0,d1,e0,e1,y,cl)=>G.quad(pt(a,d0,y),pt(a,d1,y),pt(b,e1,y),pt(b,e0,y),cl,0,up);
    const gc=p=>{this.groundCol(p,p.x,p.z,p.y,4);return'#'+c1.getHexString()};
    for(let i=i0;i<i1;i++){const a=P[i],b=P[i+1],s=a.s,sd=gc(a),city=a.urban>.5,hp=s>=road.homeS-32;if(s>=road.end)break;
      const J=a.j,ds=J?s-J.s:1e4,m8=ds>=-8&&ds<8,m12=ds>=-12&&ds<12,wa=this.isle(a),wb=this.isle(b),isl=wa>.4&&wb>.4||J?.ring&&Math.max(wa,wb)>.4&&(road.v3?Math.abs(ds+2)>=20:ds===-32||ds===28);
      if(hp&&a.pad+b.pad>0)rib(R,a,b,a.hr,a.hr+a.pad,b.hr,b.hr+b.pad,0,'#94866f'); // evin çakıl park yeri
      const tone=a.dirt>.01||a.cob>.01||b.dirt>.01||b.cob>.01?.092:(a.urban>.8?.042:.034)+noise(s/300,7)*.008+(a.dirt+a.cob+b.dirt+b.cob>.01?0:(road.yas?.(s)||0)*.013),asp='#5b5b5d',yas=road.yas?.(s)||0;
      {const l=Math.min(a.hl-a.sh,b.hl-b.sh),rr=hp?Math.min(a.hr,b.hr):Math.min(a.hr-a.sh+a.pad,b.hr-b.sh+b.pad),mt=a.dirt>.5?[1.75,1.36,.95]:a.cob>.5?[1.35,1.35,1.62]:[1,1,1.03],cs=[[-1e3,.96]],one=a.R<.9;for(let q=one?0:-Math.floor(a.L+.05);q<(one?1:Math.floor(a.R+.05));q++)for(const[u,c]of[[.06,1.06],[.95,.8],[1.75,1.02],[2.55,.8],[3.44,1.06]]){const d=(one?-W/2:q*W)+u;if(d>-l+.1&&d<rr-.1)cs.push([d,c])}cs.push([1e3,.96]);
        for(let j=0;j<cs.length-1;j++){const[d0,c0]=cs[j],[d1,c1]=cs[j+1],e=(d,p)=>d<-900?-p.hl:d>900?p.hr+(hp?0:p.pad):d+(d>0?p.sh:-p.sh),A=pt(a,e(d0,a)),B=pt(a,e(d1,a)),C=pt(b,e(d1,b)),D=pt(b,e(d0,b));for(const[v,c]of[[A,c0],[B,c1],[C,c1],[A,c0],[C,c1],[D,c0]]){R.p.push(v.x,v.y,v.z);R.n.push(0,1,0);const t=tone*(a.cob>.5?1-(1-c)*.3:c);R.c.push(t*mt[0],t*mt[1],t*mt[2]);R.e.push(0)}}}
      const sk=(d,e,n,city=a.urban>.5)=>{const f=n*(city?3:.5),y=city?.14:-.04;R.quad(pt(a,d,city?.14:0),pt(a,d+f,y),pt(b,e+f,y),pt(b,e,city?.14:0),city?'#96908a':'#7d735f',0,up);if(city)R.quad(pt(a,d),pt(a,d,.14),pt(b,e,.14),pt(b,e),'#bab4a9',0,pt(a,d+n*9));R.quad(pt(a,d+f,y),pt(a,d+f+n*2.7,-.8),pt(b,e+f+n*2.7,-.8),pt(b,e+f,y),sd,0,up)};
      if(a.bd)this.bridgeSeg(S,a,b,pt,road,c);else{if(!m8||J.yan>0)sk(-a.hl,-b.hl,-1);if(!m8||J.yan<0)sk(a.hr+a.pad,b.hr+b.pad,1,city&&!hp)}
      if(isl)this.island(c,S,GR,a,b,wa,wb,pt,o,r,road);
      for(const n of[1,-1])if(!m8||J.yan===-n)this.edge(LT,RK,a,b,n,o,road);
      // teker izleri, yamalar
      if(r.chance(yas>.2?.02+yas*.16:.025)&&a.dirt+a.cob+a.sh===0){const x=r.range(-a.hl+1,a.hr-2.5);rib(LN,a,b,x,x+1.6,x,x+1.6,.006,'#262628')}
      // çizgiler
      const Y='#e0a92f',Wt='#e4e4de',dash=i%3===0,bare=a.dirt>.3||a.cob>.3;
      if(!bare){      if(!m8||J.koy&&J.yan<0){rib(LN,a,b,a.hr-.5,a.hr-.36,b.hr-.5,b.hr-.36,.012,a.pad>1&&i%2?asp:Wt)}if(!m8||J.koy&&J.yan>0){rib(LN,a,b,-a.hl+.36,-a.hl+.5,-b.hl+.36,-b.hl+.5,.012,Wt)}
      if(a.R>.9&&!(J&&(J.ring?ds>=-16&&ds<16:m12))){const sa=a.sh,sb=b.sh,pass=!sa&&!sb&&a.R<1.1&&a.L<1.1&&Math.abs(a.k)<1/420&&a.urban<.3&&!a.tun&&!road.hillAt(s)&&!(J&&ds>-64&&ds<64);if(pass){if(dash)rib(LN,a,b,-.08,.08,-.08,.08,.012,Y)}else for(const n of[1,-1])rib(LN,a,b,n*(sa+.08),n*(sa+.2),n*(sb+.08),n*(sb+.2),.012,Y);
        if(dash)for(const[n,q]of[[a.R,1],[a.L,-1]])for(let l=1;l<n-.3;l++)rib(LN,a,b,q*(l*W+sa)-.07,q*(l*W+sa)+.07,q*(l*W+sb)-.07,q*(l*W+sb)+.07,.012,Wt)}
      if(a.urban>.35&&i%50===20&&!a.bd&&!a.tun&&!a.sh&&!(ds>-32&&ds<32))for(let d=-a.hl+.7;d<a.hr-.9;d+=1)rib(LN,a,b,d,d+.5,d,d+.5,.014,Wt); // yaya geçidi
      }
      // bariyer
      for(const rt of[true,false])if(railAt(road,a,rt)){const n=rt?1:-1,d=n*((rt?a.hr:a.hl)+.45),e=n*((rt?b.hr:b.hl)+.45);for(const[y0,y1]of[[.45,.75]]){const q=[pt(a,d,y0),pt(a,d,y1),pt(b,e,y1),pt(b,e,y0)];S.quad(...q,'#c3c9ce',0,pt(a,d+9));S.quad(...q,'#a9b0b6',0,pt(a,d-9))}const w=pt(a,d+n*.08);S.m=null;S.box(w.x,w.y-.5,w.z,.1,1.2,.1,'#8b9299')}
      if(a.tun)this.tunnelSeg(S,a,b,pt,i,road);
      // elektrik direkleri
      if(i%12===5&&a.urban<.7&&a.mt<.5&&!a.tun&&!a.bd&&a.cr<1&&a.pad<.1&&a.coast<.6){const q=P[i+12],U0=p=>p.urban>.3?2.7:8,d=a.hr+U0(a),e=q.hr+U0(q),w=this.spot(a.s,d,2),z=this.spot(q.s,e,2);if(w&&z&&!q.tun&&q.pad<.1&&q.urban<.7){S.at(w.x-o.x,w.y,w.z-o.z,a.h);M.pole(S);S.m=null;c.col.push({x:w.x,z:w.z,r:.2});for(const x of[-1,-.5,.5,1])for(let t=0;t<6;t++){const f=u=>{const X=lerp(w.x+Math.cos(a.h)*x,z.x+Math.cos(q.h)*x,u)-o.x,Z=lerp(w.z-Math.sin(a.h)*x,z.z-Math.sin(q.h)*x,u)-o.z;return[X,lerp(w.y,z.y,u)+7.45-Math.sin(u*Math.PI)*1.1,Z]};wires.push(...f(t/6),...f((t+1)/6))}}}
      if(i%8===2&&a.urban>.35&&!a.tun&&!(ds>-15&&ds<15)&&!(i%16===2&&Math.abs(a.s-road.homeS)<14))for(const n of i%16===2?[1]:[-1]){const d=n*((n>0?a.hr+a.pad:a.hl)+1),w=pt(a,d);S.at(w.x,w.y,w.z,a.h);M.lampPost(S,n);S.m=null;c.col.push({x:w.x+o.x,z:w.z+o.z,r:.15});this.pool(c,w.x+Math.cos(a.h)*n*1.7,w.y+.05,w.z-Math.sin(a.h)*n*1.7,7)}
    }
    // çukurlar ve tümsek (yüksekliği road.dent verir)
    {const q=road.rough(i0*DS/200),HG=new Geo(),dn=V(0,-1e4,0),A=(s,d,y)=>{const w=road.pose(s,d,{});return V(w.x-o.x,w.y+y,w.z-o.z)};
      for(const h of q.holes)for(const[k,y,cl]of[[1.35,.007,'#3a3a3a'],[1,.01,'#0b0b0c'],[.6,.012,'#1f1c18']]){const n=11,f=t=>{const a=t/n*6.2832,e=h.r*k*(.86+.2*Math.sin(a*3+h.s)+.1*Math.sin(a*5+h.d*9));return A(h.s+Math.cos(a)*e,h.d+Math.sin(a)*e,y)};for(let t=0;t<n;t++)HG.tri(f(t),f((t+1)%n),A(h.s,h.d,y),cl,0,dn)}
      if(q.hump){const n=8,H=u=>road.dent(q.hump+u*.999,0)+.006;for(let t=0;t<n;t++)for(let l=-7;l<7;l++){const a=(t/n*2-1)*1.3,b=((t+1)/n*2-1)*1.3;HG.quad(A(q.hump+a,l*.55,H(a)),A(q.hump+a,(l+1)*.55,H(a)),A(q.hump+b,(l+1)*.55,H(b)),A(q.hump+b,l*.55,H(b)),(l&1)?'#c9a227':'#1b1b1d',0,dn)}}
      if(HG.p.length)add(HG.build(),this.mStatic.hole,0,1).renderOrder=2}
    // yol kenar dikmeleri: 48 m'de bir, reflektörlü
    for(let i=i0;i<i1;i++){const p=road.pts[i];if(i%12||p.urban>.3||p.tun||p.bd||p.pad>.05||p.j)continue;for(const n of[1,-1]){if(railAt(road,p,n>0))continue;const w=road.pose(p.s,n*((n>0?p.hr:p.hl)+.5),{});S.at(w.x-o.x,p.y-.3,w.z-o.z,p.h);S.box(0,0,0,.11,1.15,.05,'#e8e8e2');S.box(0,.95,0,.115,.16,.055,'#1b1c1e');for(const e of[1,-1])S.box(0,.98,e*.028,.05,.1,.006,e<0===n>0?'#ff5a3c':'#f4f4ee',2);S.m=null}}
    this.towns(c,S,r,i0,i1,o);for(const q of road.ustler||[])if(q.s>=i0*DS&&q.s<i1*DS)Y3.ustGecit(S,q,P[q.s/DS],o,c.col);
    for(let i=i0;i<i1;i++){const s=i*DS,t=road.temalar?.find(t=>s>=t.s0&&s<t.s1-60);if(t&&(t.k==='turbin'||t.k==='sanayi'))Y3.yapi(S,this,{s0:Math.ceil(t.s0/DS)*DS},t.k,s,o,c,r,(x,y,z,a,f)=>{if(!World.rot){const G=new Geo();Y3.rotorGeo(G);World.rot=G.build()}const m=new T.Mesh(World.rot,this.mStatic.stat);m.position.set(x,y,z);m.rotation.set(0,a,f,'YXZ');grp.add(m);(c.rotor||=[]).push(m)})}
    for(const j of road.juncs)if(j.s>=i0*DS&&j.s<i1*DS)this.junction(c,R,LN,S,GR,o,j);
    if(GR.p.length){const g=GR.build(),n=g.attributes.position.count,m=new Float32Array(n*2).fill(.12);g.setAttribute('aG',new T.BufferAttribute(m,2));add(g,this.mStatic.terrain,0,1)}this.stations(c,S,LN,r,i0,i1,o,pt);
    add(R.build(),this.mStatic.road,0,1);if(LN.p.length)add(LN.build(),this.mStatic.line,0,1).renderOrder=1;
    this.snowRoad(P,i0,i1,pt,add);
    if(wires.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(wires,3));grp.add(new T.LineSegments(g,this.mStatic.wire));c.own.push(g)}
    {const G=new Geo();this.signs(c,G,i0,i1,o,pt);if(G.p.length)this.breakable(c.col,add(G.build(),this.mStatic.stat,1,1),c.own)}
    {const M0=this.mStatic;c.near=[];if(c.base.length)add(M.merge(c.base),M0.stat);const dt=[...c.det,...c.lot];if(dt.length)c.near.push(add(M.merge(dt),M0.stat));if(c.cars.length)c.near.push(add(M.merge(c.cars),M0.cone));if(c.gl)add(c.gl.build(),M0.glass||(M0.glass=mat({transparent:true,opacity:.2,depthWrite:false,snow:0})),0,0);if(c.tab.p.length)add(c.tab.build(),M.tabMat(),0,1)}
    if(S.p.length)add(S.build(),this.mStatic.stat,1,1);
    if(RK.p.length)add(RK.smooth(.55).build(),this.mStatic.rock,1,1);if(LT.u.length){const m=add(LT.build(),this.mStatic.litter,0,1);m.renderOrder=1}
    if(c.pools)this.addPools(c);if(this.tunP){this.addPools({pools:this.tunP,grp,own:c.own},World.poolT||=Object.assign(World.pool.clone(),{opacity:.15}));this.tunP=null}
    this.plant(c,r,i0,i1,o);this.scene.add(grp);
    for(const e of road.events)if(e.s0>=i0*DS&&e.s0<i1*DS&&!e.cleared&&!this.live.has(e.id))this.event(e);
  }
  // yolun üstündeki kar örtüsü ve kürenmiş kenar birikintileri (yalnız kar varken görünür)
  // cep ve otoparkların karı: v yol kenarından uzaklık. [aşınma payı, yükseklik]; -1 çıplak (saçak altı, kürenmiş park yeri)
  kar(s,v,pad){const N=noise(s/7,v/3)*.5+.5,G=(a,b)=>noise(a,b)*.5+.5,R=this.road,bay=(t,u,z)=>{const B=BAY[t];return B&&Math.abs(-u-B[1])<B[0]*1.35+.5&&z<B[2]+.4&&z>B[2]-5.4},yig=(k,l)=>smooth(pad-l,pad-.3,v)*k*(.6+1.6*G(s/5,9)),B=z=>z/(1+z*.35); // en yüksek yığın ~60 cm
    for(const st of R.stations){const u=s-st.s0-64;if(Math.abs(u)>70)continue;if(Math.abs(u)<13.5&&v>5.4&&v<15.6||bay('station',u,10.5-v))return[2,-1];const on=Math.abs(u)<15;const hava=smooth(3.5,6.5,Math.abs(u-24)+Math.max(0,12-v)); // hava-su ünitesinin önü küreli
      return[v<5.5||on?1.5:.2,on?0:hava*B(.12+N*.5+yig(2.6,3.4)+2.6*smooth(17,23,Math.abs(u))*smooth(41,36,Math.abs(u))*smooth(1.2,2.6,v)*smooth(5.4,3.8,v)*(.5+G(s/4,3))*(u>0?1:0))]}
    for(const st of R.stops){const u=s-(st.s0+st.s1)/2;if(Math.abs(u)>(st.s1-st.s0)/2+32)continue;if(st.type==='parking')return v>8&&v<14.5||v>24.5&&v<31||v<3?[1.6,0]:[.35,.15*N];if(bay(st.type,u,-v))return[2,-1];return[v<3.6?1.6:.3,v<3.6?0:B(.08+N*.3+(Math.abs(u)>10?yig(2.2,2):0))]}
    return[.5,.1*N]}
  // kar küreme aracının geçtiği şeritte karı azalt ve tutuşu hafif artır
  plowed(s,d){for(const q of this.plows)if(s>=q.s0&&s<=q.s1&&Math.abs(d-q.d)<q.hw)return 1;return 0}
  snowRoad(P,i0,i1,pt,add){const p=[],e=[],nrm=[];
    for(let i=i0;i<i1;i++){const a=P[i],b=P[i+1];if(a.s>=this.road.end)break;if(a.tun||b.tun)continue;const J=a.j&&Math.abs(a.s-a.j.s)<20||b.j&&Math.abs(b.s-b.j.s)<20,adali=this.isle(a)>0&&this.isle(b)>0; // ada yoksa kar orta çizgiyi de örter
      for(const n of[1,-1]){const f=(q,k)=>{const E=n>0?q.hr:q.hl,L=n>0?q.R:q.L,off=(1-clamp((L-.5)*2))*W/2,bank=!J&&!(n>0&&a.pad+b.pad>.1),lim=q.bd||q.urban>.5?-.04:.95,h=bank?.55+.45*noise(q.s/9,n*7+3):0,In=adali?this.isle(q)+.03:0;
            return[[In,0],[Math.max(In,E-1),0],...(bank?[[E-.45,h*.45],[E-.12,h],[E+Math.max(lim,.05)*.45,h*.8],[E+lim,0]]:[[E,0]])].map(([d,z])=>[pt(q,n*d,.018),d-q.sh+off,Math.max(0,E+(n>0?q.pad:0)-d),z,q.s*n])},A=f(a),B=f(b);
        for(let j=0;j<Math.min(A.length,B.length)-1;j++)for(const v of n>0?[A[j],A[j+1],B[j+1],A[j],B[j+1],B[j]]:[A[j],B[j+1],A[j+1],A[j],B[j],B[j+1]]){p.push(v[0].x,v[0].y,v[0].z);e.push(v[1],v[2],v[3],v[4]);nrm.push(0,1,0)}
        // yol kenarındaki cep: benzinlik, durak, otopark
        if(n>0&&a.pad>1&&b.pad>1&&this.near([...this.road.stations,...this.road.stops],a.s,40,40)){const m=Math.ceil(Math.max(a.pad,b.pad)/1.2),V3=(q,j)=>{const v=q.pad*j/m,[y,z]=this.kar(q.s,v,q.pad),w=pt(q,q.hr+v,.018),D=.8,h=(ds,dv)=>Math.max(0,this.kar(q.s+ds,v+dv,q.pad)[1])*.24,gs=(h(D,0)-h(-D,0))/D/2,gd=(h(0,D)-h(0,-D))/D/2,sn=Math.sin(q.h),cs=Math.cos(q.h),k=1/Math.hypot(1,gs,gd);return[w,q.hr+v,y,z,q.s,-(gs*sn-gd*cs)*k,k,-(gs*cs+gd*sn)*k]};
          for(let j=0;j<m;j++){const A=V3(a,j),A1=V3(a,j+1),B=V3(b,j),B1=V3(b,j+1);if(Math.max(A[3],A1[3],B[3],B1[3])<0)continue;for(const v of[A,A1,B1,A,B1,B]){p.push(v[0].x,v[0].y,v[0].z);e.push(v[1],v[2],v[3],v[4]);nrm.push(v[5],v[6],v[7])}}}}}
    if(!p.length)return;const g=new T.BufferGeometry(),k=p.length;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aS',new T.Float32BufferAttribute(e,4));g.setAttribute('color',new T.BufferAttribute(new Float32Array(k).fill(1),3));const nr=new Float32Array(nrm);g.setAttribute('normal',new T.BufferAttribute(nr,3));
    if(k>=9){const y=(p[8]-p[2])*(p[3]-p[0])-(p[6]-p[0])*(p[5]-p[2]);if(y>0)for(const t of['position','aS','normal']){const at=g.attributes[t],q=at.array,s=at.itemSize,nv=k/3;for(let i=0;i<nv;i+=3)for(let c=0;c<s;c++){const a0=(i+1)*s+c,b0=(i+2)*s+c,v=q[a0];q[a0]=q[b0];q[b0]=v}}}
    const m=add(g,this.mStatic.snow,0,1);m.renderOrder=1}
  groundCol(p,x,z,y,off){const q=p.q,n=clamp(.5+fbm(x/55,z/55,2)*1.1);const f=b=>c2.set(GR[b][0]).lerp(c3.set(GR[b][1]),n);c1.copy(f(q.a)).lerp(f(q.b),q.t);
    if(p.farm>.3&&off>14&&p.urban<.3){const cx=Math.floor(x/70+noise(z/200,1)),cz=Math.floor(z/95),h=noise(cx*7.7+.5,cz*3.3+.5);c1.lerp(c2.set(h>.35?'#c9ae5c':h>0?'#b39d50':h>-.4?'#728f45':'#8a7050'),.75*p.farm)}
    if(p.mt>.2||y>55){const st=clamp((noise(x/30,z/30)+.25+(y-p.y)/60)*Math.max(p.mt,smooth(45,90,y)));c1.lerp(c2.set('#8b8274'),st*.85)}
    if(y>105)c1.lerp(c2.set('#f3f6fa'),smooth(105,135,y+noise(x/40,z/40)*12));
    if(p.coast>.2&&y<4.2)c1.lerp(c2.set('#cdb98c'),clamp((4.2-y)/1.8));
    if(p.urban>.4&&off<26)c1.lerp(c2.set('#8a9058'),.6*p.urban);
    if(off<7)c1.lerp(c2.set('#a39a6c'),.22)}
  // ada yarı eni: refüj ve dönel kavşağın ayırıcı adası
  isle(p){if(p.tun||p.bd||p.dirt||p.cob)return 0;const a=p.j?Math.abs(p.s-p.j.s):1e3;return p.j?.ring&&a<36?(a<16?0:Math.max(0,p.sh-.55)):a>13&&p.med>1.45?p.sh-.55:0}
  // alçak ada parçası: bordür, çim, seyrek çalı
  island(c,S,GR,a,b,wa,wb,pt,o,r,road){const K='#cfc9bd',T0=.15,dn=V(0,-1e4,0),i=p=>Math.max(0,p-.22);for(const n of[1,-1]){S.quad(pt(a,n*wa,-.05),pt(a,n*wa,T0),pt(b,n*wb,T0),pt(b,n*wb,-.05),a.s%8?K:'#d8b13a',0,pt(a,0));S.quad(pt(a,n*wa,T0),pt(a,n*i(wa),T0),pt(b,n*i(wb),T0),pt(b,n*wb,T0),K,0,dn)}
    GR.quad(pt(a,-i(wa),T0),pt(a,i(wa),T0),pt(b,i(wb),T0),pt(b,-i(wb),T0),'#66733f',0,dn);
    const P=road.pts,q=a.s/DS,w0=this.isle(P[q-1]||a),w3=this.isle(P[q+2]||b);if(w0<.4||a.j?.ring&&b.s-a.j.s===0)S.quad(pt(a,-wa,-.05),pt(a,-wa,T0),pt(a,wa,T0),pt(a,wa,-.05),K,0,pt(b,0));if(w3<.4||wb<.4)S.quad(pt(b,-wb,-.05),pt(b,-wb,T0),pt(b,wb,T0),pt(b,wb,-.05),K,0,pt(a,0));
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(a.y+b.y)/2;c.low.push({x,z,h:a.h,hw:Math.max(.2,(wa+wb)/2),hl:2.03,t:y+T0,g:(b.y-a.y)/DS});
    if(r.chance(.4)&&Math.min(wa,wb)>.7){(c.homeP=c.homeP||[]).push([litW(a)>.8?'shrub':'bush',x,y+.1,z,.3+r()*.22,r()*6.28]);c.col.push({x,z,r:.45,soft:true})}}
  // kavşak: iki yan yol, çizgiler, ışık direkleri ya da orta ada
  junction(c,R,LN,S,GR,o,j){const road=this.road,p=road.pts[j.s/DS],r=rng(road.seed+j.s),sh=Math.sin(j.h),ch=Math.cos(j.h),P=(u,v,y=0)=>V(j.x-o.x+sh*u-ch*v,j.y+y,j.z-o.z+ch*u+sh*v),dn=V(0,-1e4,0),Wt='#e4e4de',Y='#e0a92f',city=p.urban>.5,E=n=>n>0?p.hr:p.hl;
    const asp=(a,b,C,D)=>{const k=.038;for(const v of[a,b,C,a,C,D]){R.p.push(v.x,v.y,v.z);R.n.push(0,1,0);R.c.push(k,k,k*1.03);R.e.push(0)}},face=(a,b,C,D)=>{const s=b.clone().sub(a).cross(C.clone().sub(a)).y;s>0?asp(a,b,C,D):asp(D,C,b,a)},ln=(u0,u1,v0,v1,cl=Wt)=>LN.quad(P(u0,v0,.012),P(u1,v0,.012),P(u1,v1,.012),P(u0,v1,.012),cl,0,dn);
    const at=(G,u,v,y,ry)=>{const q=P(u,v,y);G.at(q.x,q.y,q.z,j.h+ry)};
    if(j.ray){Y3.ray(S,R,at,P,j,E);const mk=(f,m)=>{const G=new Geo();f(G);const h=new T.Mesh(G.build(),m||this.mStatic.stat);h.castShadow=!m;h.receiveShadow=true;c.grp.add(h);c.own.push(h.geometry);return h},t=Y3.trenKur(mk,j,E,o,World);t.e=[E(1),E(-1)];c.tren={t,j,o};for(const n of[1,-1])LN.quad(P(-n*7,n*.3,.013),P(-n*7.45,n*.3,.013),P(-n*7.45,n*(E(n)-.5),.013),P(-n*7,n*(E(n)-.5),.013),Wt,0,dn);return}
    for(const n of j.yan?[j.yan]:[1,-1]){const e=E(n),V0=[-3,0,.4,.9,1.5,2.2,3,4];for(let q=10;q<j.len-e;q+=9)V0.push(q);V0.push(j.len-e);
      for(let i=0;i<V0.length-1;i++){const a=V0[i],b=V0[i+1],wa=mouthW(Math.max(0,a)),wb=mouthW(Math.max(0,b)),va=n*(e+a),vb=n*(e+b),y=a<0?-.012:0;face(P(-wa,va,y),P(wa,va,y),P(wb,vb,0),P(-wb,vb,0));if(a<0)continue;
        const f=city?3:.5,h=city?.14:-.04;for(const m of[1,-1]){S.quad(P(m*wa,va,city?h:0),P(m*(wa+f),va,h),P(m*(wb+f),vb,h),P(m*wb,vb,city?h:0),city?'#96908a':'#7d735f',0,dn);if(city)S.quad(P(m*wa,va),P(m*wa,va,h),P(m*wb,vb,h),P(m*wb,vb),'#bab4a9',0,P(m*30,va));S.quad(P(m*(wa+f),va,h),P(m*(wa+f+1.2),va,-.6),P(m*(wb+f+1.2),vb,-.6),P(m*(wb+f),vb,h),city?'#96908a':'#6f6a48',0,dn)}}
      // uçtaki sokak ve arkasındaki binalar
      const L=n*j.len;face(P(-46,L),P(46,L),P(46,L+n*7),P(-46,L+n*7));
      for(const u of city?[-21,0,21]:[0]){const q=(road.seed+j.s*5+n*3+u)>>>0,b=city?M.block(q,road.theme(j.s)):M.house(q),v=L+n*(7+(city?3.4+(b.zg||0):6+b.d/2)),w={x:j.x+sh*u-ch*v,z:j.z+ch*u+sh*v},ry=j.h+n*Math.PI/2,put=(k,g)=>c[k].push({g,x:w.x-o.x,y:j.y-.05,z:w.z-o.z,ry});put('base',b.base);put('det',b.det);for(const g of b.signs)M.tab(c.tab,g,w.x-o.x,j.y-.05,w.z-o.z,ry);c.col.push({x:w.x,z:w.z,h:ry,hw:b.w/2,hl:b.d/2})}
      for(let q=j.ring?6:10;q<j.len-e-4;q+=6)ln(-.07,.07,n*(e+q),n*(e+q+2.6),Y);
      if(j.ring){for(let u=.4;u<3.8;u+=.85)LN.quad(P(n*u,n*(e+1.6),.013),P(n*(u+.6),n*(e+1.6),.013),P(n*(u+.3),n*(e+.9),.013),P(n*(u+.3),n*(e+.9),.013),Wt,0,dn)}
      else{for(let u=-3.7;u<3.6;u+=1)ln(u,u+.5,n*(e+4.6),n*(e+7.4));ln(n*.2,n*3.8,n*(e+8.4),n*(e+8.8))}}
    if(j.koy)return;
    // yol eksenine oturan işaretler
    const Q=(s,d,y=.013)=>{const q=road.pose(s,d,{});return V(q.x-o.x,q.y+y,q.z-o.z)},st=(s0,s1,d0,d1)=>LN.quad(Q(s0,d0),Q(s0,d1),Q(s1,d1),Q(s1,d0),Wt,0,dn),arrow=(s,n,d)=>{const f=(l,w)=>Q(s+n*l,n*(d+road.shift(s+n*l)+w));LN.quad(f(-2,-.08),f(-2,.08),f(.6,.08),f(.6,-.08),Wt,0,dn);LN.tri(f(.6,-.36),f(.6,.36),f(2,0),Wt,0,dn)};
    const lanes=n=>Math.round(n>0?p.R:p.L);
    for(const n of[1,-1])for(let l=0;l<lanes(n);l++)for(const q of j.ring?[0,46]:[24,44])arrow(j.s-n*q,n,(l+.5)*W);
    if(j.ring){for(const n of[1,-1])for(let d=.5;d<lanes(n)*W;d+=.9){const s=j.s-n*17,k=road.shift(s);LN.quad(Q(s,n*(k+d)),Q(s,n*(k+d+.6)),Q(s+n*.9,n*(k+d+.3)),Q(s+n*.9,n*(k+d+.3)),Wt,0,dn)}
      // orta ada: bordür, çim kubbe, ortada anıt, serviler
      const N=28,k='#cfc9bd',A=(i,q,y)=>P(Math.cos(i/N*6.2832)*q,Math.sin(i/N*6.2832)*q,y),g=j.r;for(let i=0;i<N;i++){S.quad(A(i,g,-.05),A(i,g,.15),A(i+1,g,.15),A(i+1,g,-.05),i%2?k:'#d8b13a',0,P(0,0));S.quad(A(i,g,.15),A(i,g-.35,.15),A(i+1,g-.35,.15),A(i+1,g,.15),k,0,dn);LN.quad(A(i,g+.55,.012),A(i,g+.7,.012),A(i+1,g+.7,.012),A(i+1,g+.55,.012),Wt,0,dn);for(const[q,y,q2,y2]of[[g-.35,.15,g*.6,.3],[g*.6,.3,road.v3?0:2.2,.36]])GR.quad(A(i,q,y),A(i,q2,y2),A(i+1,q2,y2),A(i+1,q,y),'#66733f',0,dn)}
      c.low.push({x:j.x,z:j.z,r:g,t:j.y+.15});const col=(u,v,q)=>c.col.push({x:j.x+sh*u-ch*v,z:j.z+ch*u+sh*v,r:q});
      col(0,0,2.1);if(road.v3)Y3.gobek(S,at,j,j.id%2?(u,v,R)=>{const q=P(u,v,.35);this.pool(c,q.x,q.y,q.z,R)}:0);else{at(S,0,0,0,j.id*.7);S.cyl(0,.2,0,2.3,2.2,.35,16,'#a9a294');
      if(j.id%2){S.box(0,.55,0,1.5,1.1,1.5,'#b7ad98');S.box(0,1.65,0,1.15,5.2,1.15,'#cbbfa5',0,.92,.92);S.box(0,6.8,0,1.45,.18,1.45,'#a59a84');S.box(0,6.98,0,1.05,1.3,1.05,'#cbbfa5');for(let i=0;i<4;i++){const a=i*Math.PI/2;at(S,0,0,0,j.id*.7+a);for(let q=0;q<14;q++){const f=t=>V(Math.cos(t/14*6.2832)*.4,7.63+Math.sin(t/14*6.2832)*.4,.535);S.tri(f(q),f(q+1),V(0,7.63,.535),'#f6f0dc',6,V(0,7.63,0))}S.box(0,7.63,.54,.05,.28,.02,'#1b1c1e');S.box(.1,7.61,.54,.2,.05,.02,'#1b1c1e')}at(S,0,0,0,j.id*.7);S.cyl(0,8.28,0,.85,.02,1.3,4,'#7c3f2c')} // saat kulesi
      else{S.cyl(0,.55,0,1.95,1.95,.03,20,'#7fb0c4');S.cyl(0,.55,0,.3,.42,1.05,12,'#b7ad98');S.cyl(0,1.55,0,.45,1.2,.22,18,'#cbbfa5');S.cyl(0,1.77,0,1.08,1.08,.02,18,'#7fb0c4');S.cyl(0,1.77,0,.16,.22,.8,12,'#b7ad98');S.cyl(0,2.52,0,.2,.6,.16,16,'#cbbfa5');S.cyl(0,2.68,0,.1,.03,.45,8,'#dfeef4')}} // fıskiye
      S.m=null;for(let i=0;i<5;i++){const a=i*1.257+.5,R5=road.v3?g*.68:5.2,u=Math.cos(a)*R5,v=Math.sin(a)*R5;(c.homeP=c.homeP||[]).push([i%2?'cypress':'bush',j.x+sh*u-ch*v,j.y+.25,j.z+ch*u+sh*v,i%2?.42:.5,i]);col(u,v,i%2?.2:.4);if(!(i%2))c.col.at(-1).soft=true}return}
    for(const n of[1,-1]){const e=E(n),k=p.sh;for(let d=k+.3;d<e-.5;d+=1)st(j.s-7.4,j.s-10.4,n*d,n*(d+.5)),st(j.s+7.4,j.s+10.4,n*d,n*(d+.5));st(j.s-n*12,j.s-n*12.45,n*(k+.2),n*(e-.5))}
    // direkler ve lambalar: ana yol (0..2) ve yan yol (3..5) için kırmızı, sarı, yeşil
    const B=[0,1,2,3,4,5].map(()=>new Geo()),GL=[0,1,2,3,4,5].map(()=>({p:[],u:[]})),CL=['#ff2a1c','#ffb01f','#2bf08a'];
    const head=(u,v,y,ry,g)=>{at(S,u,v,y,ry);S.box(0,-.5,0,.36,1.04,.2,'#17191c');for(let i=0;i<3;i++){const Y0=.33-i*.31;S.box(0,Y0+.13,.17,.27,.02,.17,'#17191c');at(B[g+i],u,v,y,ry);const f=(t,z)=>V(Math.cos(t/12*6.2832)*.115,Y0+Math.sin(t/12*6.2832)*.115,z);for(let t=0;t<12;t++){S.tri(f(t,.102),f(t+1,.102),V(0,Y0,.102),['#3a1210','#33260c','#0d2c1c'][i],0,V(0,Y0,-1));B[g+i].tri(f(t,.108),f(t+1,.108),V(0,Y0,.108),CL[i],0,V(0,Y0,-1))}
        const m=S.m;for(const[X,Y1]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const w=V(X*.55,Y0+Y1*.55,.2).applyMatrix4(m);GL[g+i].p.push(w.x,w.y,w.z);GL[g+i].u.push((X+1)/2,(Y1+1)/2)}}S.m=null};
    const post=(u,v,h)=>{const q=P(u,v,0);S.m=null;S.cyl(q.x,q.y-.3,q.z,.09,.07,h+.3,8,'#59626a');c.col.push({x:q.x+o.x,z:q.z+o.z,r:.14})};
    // direk türü ışıktan ışığa değişir: 0 yol üstü kollu, 1 yalnız iki yan direk ve sarı pano, 2 boydan boya LED'li direk
    const kind=j.id%3,led=(u,v,g)=>{for(let i=0;i<3;i++){const q=P(u,v,0);B[g+i].at(q.x,q.y,q.z,j.h);B[g+i].box(0,3.25,0,.2,2.3,.2,CL[i]);B[g+i].m=null}};
    if(kind)for(const n of[1,-1]){const v=n*(E(n)+1.1),ry=n>0?Math.PI:0,f=n*9.8;for(const u of[-n*12.4,f]){post(u,v,kind===2?5.7:3.4);if(kind===1){at(S,u,v,2.75,ry);S.box(0,-.62,-.12,.62,1.3,.03,'#e3b52f');S.m=null}head(u,v,2.75-(kind===2?.3:0),ry,0);if(kind===2)led(u,v,0)}
      if(E(n)-p.sh>5)head(f,n*(p.sh>.4?.15:E(n)+1.6),kind===2?2.45:2.75,ry,0),p.sh>.4&&post(f,n*.15,3.4);if(p.sh>.9){at(S,f,0,.02,0);S.box(0,0,0,2*p.sh-.9,.24,2.2,'#cfc9bd');S.box(0,.125,0,2*p.sh-1.2,.03,1.9,'#a7a197');S.m=null}head(f-n*.02,v+n*.16,3.9,-n*Math.PI/2,3)}
    else for(const n of[1,-1]){const v=n*(E(n)+1.1),ry=n>0?Math.PI:0,f=n*9.8;post(-n*12.4,v,3);head(-n*12.4,v,2.75,ry,0);post(f,v,6.1);const w=E(n)-p.sh>5?4.4:2.9;at(S,f,v-n*w/2,5.95,0);S.box(0,0,0,w,.1,.1,'#59626a');S.m=null;head(f,v-n*w,5.45,ry,0);head(f,v,2.75,ry,0);head(f-n*.02,v+n*.16,3.9,-n*Math.PI/2,3)}
    const A=World.sig||(World.sig={b:CL.map(q=>new T.MeshBasicMaterial({color:new T.Color(q).multiplyScalar(2.4)})),g:CL.map(q=>new T.MeshBasicMaterial({color:q,map:World.glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))});
    c.sig={l:j,p,m:B.map((G,i)=>{const m=new T.Mesh(G.build(),A.b[i%3]),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(GL[i].p,3));g.setAttribute('uv',new T.Float32BufferAttribute(GL[i].u,2));const h=new T.Mesh(g,A.g[i%3]);h.renderOrder=5;m.add(h);c.grp.add(m);c.own.push(m.geometry,g);return m}),cars:[]};
    // yan yoldan geçen arabalar
    for(let i=0;i<(this.q.lite?2:4);i++){const v=M.vehicle(r.pick(['hatch','sedan','oldsedan','wagon','suv','van'])),m=new T.Mesh(v.g,mat({lamp:true}));m.material.userData.uPaint.value.set(r.pick(['#8d959c','#c8372d','#e9e6df','#2f5d8a','#25292e','#5c7a57']));m.castShadow=m.receiveShadow=true;if(v.plates){const q=platesFor(v,j.s+i*17);m.add(q);c.own.push(q.geometry)}
      const ws=[];for(const w of v.wheels){const h=new T.Mesh(World.wg||(World.wg=M.wheelGeo()),this.mStatic.stat);h.rotation.order='YXZ';h.scale.set(w.w,w.r,w.r);h.position.set(w.x,w.r,w.z);m.add(h);ws.push([h,w.r,w.front])}const s=new T.Mesh(World.quad||(World.quad=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)),World.ao);s.position.y=.04;s.scale.set(v.W*1.5,1,v.L*1.22);s.renderOrder=2;m.add(s);m.visible=false;c.grp.add(m);
      const b={x:0,z:-1e6,h:0,hw:v.W/2,hl:v.L/2};c.col.push(b);c.sig.cars.push({m,b,ws,sp:0,n:i%2?-1:1,q:i<2?70+i*8:20+i*5,v:0,wait:0,L:v.L,t1:r.chance(.5)?1:-1,t2:r.chance(.5)?1:-1})}c.sig.o=o}
  // yan yol ışığı: ana yol kırmızıdayken 2 sn boşalma, 10 sn yeşil
  signal(c,dt,t,car){const g=c.sig,l=g.l,u=this.road.phase(l,t),w=this.road.light(l,t),k={r:0,y:1,g:2}[w],k2=u>=27&&u<36?2:u>=36&&u<39?1:0,road=this.road;g.m.forEach((m,i)=>{m.visible=i<3?i===k:i-3===k2});for(const m of World.sig.g)m.opacity=.22+U.uNight.value*.6;
    const near=!globalThis.G?.traffic?.bos&&Math.abs(car.s-l.s)<420,X=40,Lc=l.len+3.5,sh=Math.sin(l.h),ch=Math.cos(l.h);
    const raw=(a,q)=>q<X?[a.n*2+a.t1*(X-q),a.n*Lc]:q<X+2*Lc?[a.n*2,a.n*(Lc-q+X)]:[a.n*2+a.t2*(q-X-2*Lc),-a.n*Lc],pos=(a,q)=>{const A=raw(a,q-4),B=raw(a,q+4);return[(A[0]+B[0])/2,(A[1]+B[1])/2,Math.atan2(-(B[1]-A[1]),B[0]-A[0])]};
    const ob=near?[car,...(globalThis.G?.traffic?.v.map(v=>v.P).filter(Boolean)||[])].filter(o=>Math.abs(o.x-l.x)+Math.abs(o.z-l.z)<130).map(o=>road.arm(l,o.x,o.z)):[],ee=Math.max(g.p.hr,g.p.hl);
    for(const a of g.cars){a.m.visible=near;if(!near){a.b.z=-1e6;continue}
      const e=a.n>0?g.p.hr:g.p.hl,qs=X+Lc-(e+9+a.L/2);let vt=9,gap=1e3;if((a.wait-=dt)>0)vt=0;
      if(a.q<=qs+.3&&(k2!==2||ob.some(o=>Math.abs(o.u)<7.5&&Math.abs(o.v)<ee+3)))vt=Math.min(vt,Math.sqrt(Math.max(0,2*2.6*(qs-a.q))));
      for(const b of g.cars)if(b!==a&&b.n===a.n&&b.q>a.q)gap=Math.min(gap,b.q-a.q-(a.L+b.L)/2);
      const[pu,pv]=pos(a,a.q);for(const o of ob){const f=a.n*(pv-o.v);if(Math.abs(o.u-pu)<3.6&&f>0&&f<16)gap=Math.min(gap,f-a.L/2-2.4)}
      vt=Math.min(vt,Math.sqrt(Math.max(0,2*3.2*(gap-1.6))));a.v+=clamp(vt-a.v,-7*dt,2.2*dt);if(a.v<.03&&vt<.05)a.v=0;a.q+=a.v*dt;a.sp=(a.sp||0)+a.v*dt;
      if(a.q>X*2+2*Lc-6){a.q=5;a.v=0;a.wait=2+(l.s*a.L)%9}
      const[U0,V0,y]=pos(a,a.q),x=l.x+sh*U0-ch*V0,z=l.z+ch*U0+sh*V0;Object.assign(a.b,{x,z,h:l.h+y});a.m.position.set(x-g.o.x,l.y,z-g.o.z);a.m.rotation.y=l.h+y;const y2=pos(a,a.q+2)[2],st=clamp(Math.atan2(Math.sin(y2-y),Math.cos(y2-y))*1.2,-.42,.42);for(const[h,wr,fr]of a.ws){h.rotation.x=a.sp/wr%6.2832;if(fr)h.rotation.y=st}a.m.material.userData.uLamp.value.set(U.uNight.value,vt<a.v-.2||a.v<.1?1:.25*U.uNight.value,0,0)}}
  tren(c,t,car){const{t:k,j,o}=c.tren,u=this.road.tren(j,t),D=Math.abs(car.s-j.s),A=globalThis.G?.audio;Y3.trenOyna(k,j,u,D<600,o,c.col,car);const n=Math.floor(u/.7);if(u>-3&&u<27&&n!==k.n&&D<160)A?.play('bell',.3*(1-D/160),0,1.3);k.n=n;if(u>4&&u<5&&!k.du&&D<400){k.du=1;A?.play('horn_truck',.5*(1-D/400),2.2,.8)}if(u>10)k.du=0}
  // köprü: beton korkuluk, kemerli yan yüz, ayaklar
  bridgeSeg(S,a,b,pt,road,c){const B=road.bridges.find(q=>a.s>=q.s0&&a.s<q.s1);if(!B)return;const K='#aaa598',lo=p=>-Math.min(p.y-p.low+3,46),mid=(q,w,t)=>q.clone().lerp(w,t),n=2,U=32;
    const at=(t,d,y)=>mid(pt(a,d<0?-a.hl+d+1e2:a.hr+a.pad+d-1e2,y),pt(b,d<0?-b.hl+d+1e2:b.hr+b.pad+d-1e2,y),t); // d: ±(100+kenardan uzaklık)
    const arc=s=>{const u=((s-B.s0)%U)/U*2-1,H=Math.min(10,a.y-a.low-3);return-1.5-H*(1-Math.sqrt(Math.max(0,1-u*u*.985)))};
    for(let j=0;j<n;j++){const t0=j/n,t1=(j+1)/n,s0=a.s+t0*DS,s1=a.s+t1*DS-.01,y0=arc(s0),y1=arc(s1);
      for(const e of[1,-1]){const D=x=>e*(100+x),c=at(.5,e*100,.4),q=(d,ya,yb,d2=d,yc=ya,yd=yb,col=K,o)=>S.quad(at(t0,D(d),ya),at(t0,D(d2),yb),at(t1,D(d2),yd),at(t1,D(d),yc),col,0,o);
        q(-.3,-.02,-.02,.4,-.02,-.02,'#a7a297',at(.5,e*100,-9));q(.36,-.05,.82,.42,-.05,.82,'#b9b4a7',at(.5,e*103,.4));q(.42,.82,.86,.74,.82,.86,'#c2bdb0',at(.5,e*100.5,-9));q(.78,-.35,.86,.74,-.35,.86,K,c);q(1,-.75,-.35,1,-.75,-.35,'#b4afa2',c);q(.78,-.35,-.35,1,-.35,-.35,'#c2bdb0',at(.5,e*100.8,-9));q(.8,y0,-.75,.8,y1,-.75,K,c)}
      S.quad(at(t0,100.8,y0),at(t0,-100.8,y0),at(t1,-100.8,y1),at(t1,100.8,y1),'#8f8a7e',0,at(.5,100,9))}
    for(const e of[1,-1]){const w=at(0,e*100.58,.86),v=at(1,e*100.58,.86);S.m=null;S.box(w.x,w.y,w.z,.07,.42,.07,'#8b9299');const y=V(0,.36,0),h=V(0,.1,0);S.quad(w.clone().add(y),v.clone().add(y),v.clone().add(y).add(h),w.clone().add(y).add(h),'#a9b0b6',0,at(.5,e*103,1.2));S.quad(w.clone().add(y),v.clone().add(y),v.clone().add(y).add(h),w.clone().add(y).add(h),'#a9b0b6',0,at(.5,e*98,1.2))}
    if(B.tip)Y3.kopruUst(S,B,at,a,(w,e)=>{const q=at(0,e*97,.05);this.pool(c,q.x,q.y,q.z,7)});
    if((a.s-B.s0)%U===0){const y=lo(a),w=at(0,100,0),v=at(0,-100,0),L=w.distanceTo(v)+1.7,c=w.add(v).multiplyScalar(.5);S.at(c.x,c.y+y,c.z,a.h);S.box(0,0,0,L,-y-9,2.3,'#a19c90',0,.97,.86);S.box(0,-y-9.02,0,L,7.6,2.05,K);S.m=null}}
  // yol kenarı: kaya duvarı ve dökülmüş yaprak şeridi
  edge(LT,RK,a,b,n,o,road){const rt=n>0,E=p=>rt?p.hr+p.pad:p.hl,P=(p,d,y)=>V(p.x-Math.cos(p.h)*n*d-o.x,p.y+y,p.z+Math.sin(p.h)*n*d-o.z),ca=rt?a.cr:a.cl,cb=rt?b.cr:b.cl,cs=a.coast>.5?['#b8946a','#a8835c','#c4a47c']:['#8f8372','#80766a','#9c8f7c'];
    if(ca>.6||cb>.6){const K=9,row=p=>{const h=Math.max(.05,rt?p.cr:p.cl),s=p.s;return j=>{const u=j/K,y=j?u*h+noise(s/5,j*3)*.35*Math.min(1,h/3):-1,w=Math.min(noise(y*.75+s*.006,3+a.coast)*.75+noise(s/7,y*.55+n)*.75+noise(y*2.3,s/26)*.35,.5+Math.max(0,y)*.1);return[2.5+Math.max(0,y)*.24+(j<K?w*Math.min(1,h/4):2.2),j<K?y:h+.12]}};
      const pa=row(a),pb=row(b),m={...a,x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,h:(a.h+b.h)/2,s:a.s+DS/2,hr:(a.hr+b.hr)/2,hl:(a.hl+b.hl)/2,pad:(a.pad+b.pad)/2,cr:(a.cr+b.cr)/2,cl:(a.cl+b.cl)/2},pm=row(m);
      for(const[p,f,q,g]of[[a,pa,m,pm],[m,pm,b,pb]])for(let j=0;j<K;j++){const A=f(j),B=f(j+1),C=g(j+1),D=g(j);RK.quad(P(p,E(p)+A[0],A[1]),P(p,E(p)+B[0],B[1]),P(q,E(q)+C[0],C[1]),P(q,E(q)+D[0],D[1]),cs[(j+(p.s>>5))%3],0,P(p,E(p)+40,A[1]-1))}}
    const w=litW(a)*(1-Math.min(1,a.urban*3))+noise(a.s/41,n*5)*.45;if(a.tun||w<.28||rt&&a.pad>.2)return;const u0=lerp(.36,0,clamp(w)),off=[[-1.3,.018],[0,.018],[.5,-.025],[2.9,-.7]],U=off.map(o=>Math.max(.01,1-u0-(2.9-o[0])/5.2)),v=a.s/2.6,k=a.q.t>.5?a.q.b:a.q.a,cl=k==='autumn'?1:.72;
    for(let j=0;j<(a.bd?1:3);j++){const q=[[a,j,0],[a,j+1,0],[b,j+1,DS/2.6],[a,j,0],[b,j+1,DS/2.6],[b,j,DS/2.6]];for(const i of rt?[0,2,1,3,5,4]:[0,1,2,3,4,5]){const[p,c,dv]=q[i],x=P(p,E(p)+off[c][0],off[c][1]);LT.p.push(x.x,x.y,x.z);LT.n.push(0,1,0);LT.c.push(cl,cl*.94,cl*.86);LT.e.push(0);LT.u.push(U[c],v+dv)}}}
  spot(s,d,m=3){ // yol dışı güvenli nokta
    const w=this.road.pose(s,d,{}),q=this.road.project(w.x,w.z,s,50),p=this.road.pts[Math.round(q.s/DS)],e=q.d>0?p.hr+p.pad:p.hl;if(Math.abs(q.d)<e+m)return null;const j=p.j;if(j){const a=this.road.arm(j,w.x,w.z),v=Math.abs(a.v);if(v<j.len+32&&Math.abs(a.u)<(v>j.len+8?30:v>j.len-3?47:v<e+10?9:5.5)+Math.min(m,3))return null}
    const t=this.tv(w.x,w.z,p,q.d);return{x:w.x,z:w.z,y:t.y,h:w.h,p,off:Math.abs(q.d)-e,raised:t.raised}}
  tunnelSeg(S,a,b,pt,i,road){
    const prof=p=>{const l=-(p.hl+.9),r=p.hr+.9,m=(l+r)/2,w=(r-l)/2,out=[[l,-.2],[l,3.4]];for(let k=1;k<8;k++){const t=Math.PI*(1-k/8);out.push([m+Math.cos(t)*w,3.4+Math.sin(t)*3.6])}out.push([r,3.4],[r,-.2]);return out};
    const A=prof(a),B=prof(b),ca=pt(a,(a.hr-a.hl)/2,2.5),n=A.length;
    for(let k=0;k<n-1;k++){const q=[pt(a,...A[k]),pt(a,...A[k+1]),pt(b,...B[k+1]),pt(b,...B[k])],ctr=q[0].clone().add(q[1]).add(q[2]).multiplyScalar(2/3).sub(ca);S.quad(...q,k===0||k===n-2?(i%2?'#d8cfbd':'#cfc5b2'):'#8d8a88',17,ctr)}
    if(i%3===0)for(const s of[-1,1]){const x=(a.hr-a.hl)/2+s*(a.hr+a.hl)*.28,q=y=>[pt(a,x-.3,y),pt(a,x+.3,y),pt(b,x+.3,y),pt(b,x-.3,y)];S.quad(...q(6.05),'#ffdf9e',7,pt(a,x,99));const w=pt(a,x,.05);(this.tunP||=[]).push([w.x,w.y,w.z,10])}
    if(i%6===0)for(const s of[-1,1]){const d=s>0?a.hr+.86:-a.hl-.86;const w=pt(a,d,1);S.box(w.x,w.y,w.z,.12,.12,.12,s>0?'#ff5040':'#ffd040',7)}
    for(const t of road.tunnels)for(const[S0,f]of[[t.s0,-1],[t.s1,1]]){const first=f<0?(a.s>=t.s0&&a.s-DS<t.s0):(a.s<=t.s1&&a.s+DS>t.s1);const cap=Math.abs(a.s-S0)<18;
      if(cap){const l=-(a.hl+11),r=a.hr+11,L=-(b.hl+11),R=b.hr+11;S.quad(pt(a,l,9.6),pt(a,r,9.6),pt(b,R,9.6),pt(b,L,9.6),'#5f6d45',0,V(0,-1e4,0));for(const[d,e,s]of[[l,L,-1],[r,R,1]])S.quad(pt(a,d,-2),pt(a,d,9.6),pt(b,e,9.6),pt(b,e,-2),'#a39a8c',0,pt(a,0))}
      if(first){const p=f<0?a:b,A=prof(p),h=11,l=-(p.hl+11.5),r=p.hr+11.5,fw=f<0?pt(p,0).add(V(Math.sin(p.h)*9,0,Math.cos(p.h)*9)):pt(p,0).sub(V(Math.sin(p.h)*9,0,Math.cos(p.h)*9)),Q=(d,y)=>pt(p,d,y),st='#b3a898';
        S.quad(Q(l,-2),Q(l,h),Q(A[0][0],h),Q(A[0][0],-2),st,0,fw);S.quad(Q(r,-2),Q(r,h),Q(A.at(-1)[0],h),Q(A.at(-1)[0],-2),st,0,fw);for(let k=1;k<A.length-2;k++)S.quad(Q(...A[k]),Q(A[k][0],h),Q(A[k+1][0],h),Q(...A[k+1]),st,0,fw);
        for(let k=1;k<A.length-2;k++){const u=A[k],v=A[k+1],m=(A[0][0]+A.at(-1)[0])/2,e=(q)=>[m+(q[0]-m)*1.07,3.4+(q[1]-3.4)*1.13],g=.12*f;const of=(d,y)=>pt(p,d,y).add(V(Math.sin(p.h)*g,0,Math.cos(p.h)*g));S.quad(of(...u),of(...e(u)),of(...e(v)),of(...v),'#e6dcc9',0,fw)}}}
  }
  towns(c,S,r,i0,i1,o){const road=this.road,put=(k,g,x,y,z,ry,m={})=>c[k].push({g,x:x-o.x,y,z:z-o.z,ry,...m});Object.assign(c,{base:[],det:[],cars:[],lot:[]});c.tab=new Geo();c.tab.u=[];
    for(const t of road.towns)for(const n of[1,-1]){
      const rr=rng(road.seed+Math.round(t.s0)*3+n),th=road.theme(t.s0+1),step=t.city?[17.5,19,23][th]:15.5;let hallAt=t.isHome?-1:Math.floor(rr()*((t.s1-t.s0)/step)),pv=-1;
      for(let j=0,s=t.s0+20;s<t.s1-15;s+=step,j++)for(const row of[0,1]){const v=rr(),u=rr();if(s<i0*DS||s>=i1*DS)continue;if(v<(row?t.city?.35:.6:.08))continue;
          if(n>0&&t.s0===470&&s>LOT-104&&s<LOT||(this.near(road.stations,s,45)||this.near(road.stops||[],s,30))&&n>0||(t.isHome&&n>0&&Math.abs(s-road.home)<62))continue;const p=road.pts[Math.round(s/DS)],e=n>0?p.hr+p.pad:p.hl,mq=j===hallAt&&n>0&&!row,q=(road.seed+Math.round(s)*7+row*13+n*5)>>>0,b=mq?null:t.city?M.block(q,th):M.house(q);
          if(p.j&&Math.abs(s-p.j.s)<(p.j.ring?28:t.city?21:18))continue;
          const S0=s+(u-.5)*(t.city?2:.8),w=this.spot(S0,n*(e+(mq?14:t.city?3.4+(b.zg||0):9.2+b.d/2)+row*(t.city?23:25)),mq||!t.city?5:3);if(!w||w.y<2.5||w.raised||p.tun)continue;
          const ry=w.h+(n>0?Math.PI/2:-Math.PI/2),loc=(x,z)=>({x:w.x+Math.cos(ry)*x+Math.sin(ry)*z,z:w.z-Math.sin(ry)*x+Math.cos(ry)*z}),col=(x,z,hw,hl)=>c.col.push({...loc(x,z),h:ry,hw,hl});
          if(mq){S.at(w.x-o.x,w.y,w.z-o.z,ry);M.townHall(S);S.m=null;col(0,0,7,7);continue}
          const Y=t.city&&!row?Math.max(w.y,p.y+.1):w.y;put('base',b.base,w.x,Y,w.z,ry);put('det',b.det,w.x,Y,w.z,ry);col(0,0,b.w/2,b.d/2);for(const m of b.more)col(m.x,m.z,m.hw,m.hl);if(row)continue;
          for(const g of b.signs)M.tab(c.tab,g,w.x-o.x,Y,w.z-o.z,ry);
          if(t.city){ // kaldırımdan dükkâna taş zemin, aralıkta park etmiş araba
            S.at(w.x-o.x,p.y+.12,w.z-o.z,ry);S.box(0,-1.2,b.zg+.35,19,1.2,1.5,'#a39d92');S.m=null;if(v>.45){const k=loc(9.5,b.zg-3),h=this.zem(k.x,k.z,p.s),Z=h<1e8?Math.min(Y,h+.12):Y;S.at(k.x-o.x,Z,k.z-o.z,ry);S.box(0,-1,0,2.6,1.03,8,'#6f6d69');S.m=null;put('cars',M.parked(M.vehicle,['hatch','sedan','oldsedan','mini'][q%4],q>>3),k.x,Z+.03,k.z,ry+(q&4?Math.PI:0));c.col.push({...k,h:ry,hw:.9,hl:2.2})}else{const k=loc(9.4,b.zg-1);S.at(k.x-o.x,Y,k.z-o.z,ry);M.dumpster(S,q&1?'#4c5f4c':'#6a6d6c');S.m=null}continue}
          // bahçe zemine uyar: öne ve yana eğim
          const gy=(x,z)=>{const a=loc(x,z),g=road.project(a.x,a.z,s,40);return this.tv(a.x,a.z,road.pts[Math.round(g.s/DS)],g.d).y},zf=b.d/2+2.1,zt=b.F+1,m={zf,k:(p.y+.08-w.y)/(zt-zf),kx:(gy(6,b.F)-gy(-6,b.F))/12};put('lot',b.yard,w.x,w.y,w.z,ry,m);
          for(const[k,x,z,a]of b.plants){const g=loc(x,z);(c.yard=c.yard||[]).push([k,g.x,gy(x,z)-.05,g.z,a,x+z])}
          if(b.car&&v>.3){const[x,z]=b.car,k=loc(x,z+.9);put('cars',M.parked(M.vehicle,['hatch','sedan','oldsedan','wagon','mini','suv'][q%6],q>>3),k.x,w.y+.05,k.z,ry+(q&4?Math.PI:0),q&4?{zf:-1e9}:{});const L=c.cars.at(-1);L.y=w.y+.06+Math.max(0,z+.9-zf)*m.k;L.k=0;L.zf=1e9;c.col.push({...k,h:ry,hw:.9,hl:2.2})}}}
    // sokak eşyası
    c.busStops=[];
    for(let i=i0;i<i1;i++){const p=road.pts[i];if(p.urban<.35||p.tun||p.bd||p.j&&Math.abs(p.s-p.j.s)<20)continue;for(const n of[1,-1]){if(n>0&&(p.pad>.1||road.homePad&&Math.abs(p.s-road.home)<60))continue;const k=(i+(n>0?0:23))%50,f=k===4?M.busStop:k===13||k===38?M.bench:k===15||k===30?M.bin:k===26?M.cabinet:0;if(!f)continue;
        const w=road.pose(p.s,n*((n>0?p.hr:p.hl)+(k===4?2.1:2.4)),{}),ry=w.h+(n>0?Math.PI/2:-Math.PI/2);S.at(w.x-o.x,p.y+.14,w.z-o.z,ry);f(S);S.m=null;c.col.push({x:w.x,z:w.z,h:w.h+Math.PI/2,hw:k===4?1.9:.5,hl:k===4?.6:.25});
        if(k===4){const cs=Math.cos(ry),sn=Math.sin(ry),at=(x,z)=>({x:w.x+cs*x+sn*z,y:p.y+.14,z:w.z-sn*x+cs*z}),ps=[{...at(-.55,.68),h:ry,kind:['musteri','yasliadam','yaslikadin'][(i+n+3)%3],pose:'stand'}];if((i+n)%2===0)ps.push({...at(.85,.82),h:ry-.25,kind:['musteri','yaslikadin','musteri'][(i+2)%3],pose:'stand'});c.busStops.push({s:p.s,s0:p.s,people:ps})}}}
    // çiftlikler, yelkenliler
    for(let i=i0;i<i1;i++){const p=road.pts[i];if(p.farm>.6&&p.urban<.2&&i%90===40){const n=noise(i,3)>0?1:-1,w=this.spot(p.s,n*(p.hr+32),16);if(w){const ry=w.h-n*-Math.PI/2;S.at(w.x-o.x,w.y,w.z-o.z,ry);M.barn(S);S.m=null;c.col.push({x:w.x,z:w.z,h:ry,hw:5,hl:7})}}
      if(p.coast>.8&&i%36===7){const n=road.sideSeed%2<1?1:-1,w=road.pose(p.s,n*(150+r()*260),{});S.at(w.x-o.x,.2,w.z-o.z,r()*6.28,1.6);M.boat(S,r);S.m=null}}}
  stations(c,S,LN,r,i0,i1,o,pt){const road=this.road;for(const st of road.stops){const s=(st.s0+st.s1)/2;if(s>=i0*DS&&s<i1*DS)buildStop(this,c,S,LN,st,o)}
    for(const st of road.stations){const s=st.s0+64;if(s<i0*DS||s>=i1*DS)continue;const p=road.pts[Math.round(s/DS)],w=road.pose(s,p.hr+10.5,{});st.pos={x:w.x,z:w.z,h:w.h,y:w.y};buildAir(this,c,S,LN,st,o,w);
      S.at(w.x-o.x,w.y,w.z-o.z,w.h);S.box(-14.7,-2.5,0,9.9,2.54,24,'#a9a294');{const G=S.m;c.gl=c.gl||new Geo();c.gl.m=G;M.station(S,c.gl);for(const g of M.stationSigns)M.tab(c.tab,g,w.x-o.x,w.y,w.z-o.z,w.h)}S.m=null;
      const wl=(x,z)=>({x:w.x+Math.cos(w.h)*x+Math.sin(w.h)*z,z:w.z-Math.sin(w.h)*x+Math.cos(w.h)*z});for(const z of[-8,0,8])c.col.push({...wl(0,z),h:w.h,hw:.65,hl:2.2});c.col.push({...wl(6.4,-26),h:w.h,hw:1.7,hl:.4});
      this.box(LN,w,o,[[-2.75,-8],[-2.75,0],[-2.75,8],[2.75,-8],[2.75,0],[2.75,8]],1.35,2.7,'#ffd23c');for(const z of[-8,0,8]){const q=wl(0,z);this.pool(c,q.x-o.x,w.y+.05,q.z-o.z,9)}}
    if(road.homePad){const s=road.homeS;if(s>=i0*DS&&s<i1*DS){const p=road.pts[Math.round(s/DS)],w=road.pose(s,p.hr+6.5,{});road.homePos={x:w.x,z:w.z,h:w.h,y:w.y};this.box(LN,w,o,[[0,0]],1.7,3.4,'#f0ece0');buildHome(this,c,S,o)}}}
  box(G,w,o,list,hx,hz,cl){const f=(x,z)=>V(w.x+Math.cos(w.h)*x+Math.sin(w.h)*z-o.x,w.y+.015,w.z-Math.sin(w.h)*x+Math.cos(w.h)*z-o.z),dn=V(0,-1e4,0),q=(a,b,c,d)=>G.quad(f(a,c),f(b,c),f(b,d),f(a,d),cl,0,dn);
    for(const[x,z]of list){const t=.13;q(x-hx,x+hx,z-hz,z-hz+t);q(x-hx,x+hx,z+hz-t,z+hz);q(x-hx,x-hx+t,z-hz,z+hz);q(x+hx-t,x+hx,z-hz,z+hz);q(x-.32,x+.18,z-.45,z+.45);q(x+.18,x+.42,z-.35,z-.23);q(x+.3,x+.42,z-.35,z+.3)}}
  pool(c,x,y,z,r){(c.pools=c.pools||[]).push([x,y,z,r])}
  addPools(c,M=World.pool){const g=new T.BufferGeometry(),p=[],u=[];for(const[x,y,z,r]of c.pools)for(const[a,b]of[[-1,-1],[1,1],[1,-1],[-1,-1],[-1,1],[1,1]]){p.push(x+a*r,y,z+b*r);u.push((a+1)/2,(b+1)/2)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));const m=new T.Mesh(g,M);m.renderOrder=3;c.grp.add(m);c.own.push(g);if(M!==World.pool)return; // tünel lambası: gece gündüz yanar
    // sokak lambası ve benzinlik saçağı hacimsel ışık hüzmeleri (orta/yüksek kalite)
    if(!this.q.lite&&c.pools.length){World.volLamp=World.volLamp||volBeamMat('#ffd692',.42,true);const im=new T.InstancedMesh(volConeGeo(),World.volLamp,c.pools.length),m4=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2);
      c.pools.forEach(([x,y,z,r],i)=>{const canopy=r>8,h=canopy?4.45:6.1;m4.compose(V(x,y+h,z),q,V(r*.48,r*.48,h+.15));im.setMatrixAt(i,m4)});im.instanceMatrix.needsUpdate=true;im.renderOrder=5;im.layers.set(1);im.visible=U.uNight.value>.05;c.grp.add(im);c.inst.push(im);c.vol=im}}
  plant(c,r,i0,i1,o){const road=this.road,L={},push=(k,x,y,z,s,ry)=>(L[k]=L[k]||[]).push([x-o.x,y,z-o.z,s,ry]);for(const a of c.homeP||[])push(...a);
    const N=this.q.trees;for(let i=0;i<N;i++){const s=(i0+r()*CH)*DS,p=road.pts[Math.round(s/DS)],b=r()<p.q.t?p.q.b:p.q.a,n=r.chance(.5)?1:-1,v=r(),k=r.pick(MIX[b]),big=1+(r()-.5)*.6;if(r()>DENS[b]*(1-p.urban*.75)||n>0&&v<.75&&road.stops.some(t=>t.type==='view'&&Math.abs(t.s0+28-s)<75)||this.near(road.stations,s,35)&&n>0&&v<.6||(s>road.homeS-60&&s<road.end+2&&Math.pow(v,2)*210<34))continue;
      const tm=road.v3&&road.temaAt(s),e=n>0?p.hr+p.pad:p.hl,off=(tm&&Y3.TARLA[tm]||0)+(k==='bush'||k==='rock'?3.5:6)+Math.pow(v,2)*210,w=this.spot(s,n*(e+off),k==='bush'||k==='rock'?3:4.6);if(!w||w.y<2.2||p.br>.05&&off<30||(n>0?p.cr:p.cl)>1&&off<7||(p.urban>.3&&w.off<32&&k!=='bush'))continue;if(w.raised&&w.off<12)continue;
      push(k,w.x,(w.raised?w.y:Math.min(w.y,this.zem(w.x,w.z,s)))-.15,w.z,big*(b==='mountain'&&k!=='rock'?.95:1.12),r()*6.28);L[k].at(-1)[6]=w.off;if(!this.q.lite&&w.off<120&&k!=='rock'){const Y=L[k].at(-1)[1]+.3,d=n*(e+off),t=(x,z)=>this.tv(x,z,p,d).y-w.y;(c.leke||=[]).push([w.x-o.x,Y,w.z-o.z,(k==='bush'?1.5:2.1)*big,t(w.x+2,w.z)/2,t(w.x,w.z+2)/2])}if(k!=='bush'&&w.off<40)c.col.push({x:w.x,z:w.z,r:k==='rock'?.8*big:k==='hay'?.8:.3})}
    for(let i=i0;i<i1;i++){const p=road.pts[i];{const tm=road.v3&&road.temaAt(p.s);if(tm)Y3.tema(this,tm,p,i,r,c,(k,x,y,z,s,ry,d)=>{push(k,x,y,z,s,ry);L[k].at(-1)[6]=d})}
      // kaya duvarının üstünde ve çıkıntılarında çalı
      for(const n of[1,-1]){const h=n>0?p.cr:p.cl;if(h>2&&r.chance(.5)){const u=r(),w=road.pose(p.s,n*((n>0?p.hr+p.pad:p.hl)+4.6+h*.24+u*1.2),{});push(litW(p)>.8?'shrub':'bush',w.x,p.y+h,w.z,.35+r()*.5,r()*6.28)}}
      if(p.br>.6&&p.low<0&&r.chance(.6)){const n=r.chance(.5)?1:-1,w=road.pose(p.s,n*(p.hr+5+r()*34),{});push('rock',w.x,-.5,w.z,1.2+r()*2.4,r()*6.28)}
      // yerleşimde kaldırım boyu gölgelik ağaçlar
      if(p.urban>.35&&i%4===1&&!p.tun&&!(p.j&&Math.abs(p.s-p.j.s)<36)&&!(this.near(road.stations,p.s,60)))for(const n of[1,-1]){if(r.chance(.3)||road.homePad&&n>0&&Math.abs(p.s-road.home)<60)continue;const w=this.spot(p.s,n*((n>0?p.hr+p.pad:p.hl)+(p.urban>.8?.95:4.1)),p.urban>.8?.5:3.4);if(w){push(litW(p)>.8?r.pick(['autA','autB','autC']):r.pick([['plane','oak','plane'],['cypress','olive','plane'],['birch','spruce','birch']][road.theme(p.s)]),w.x,p.urban>.8?p.y+.1:w.y-.1,w.z,(p.urban>.8?.52:.8)+r()*.18,r()*6.28);c.col.push({x:w.x,z:w.z,r:.28})}}}
    for(let i=0;i<this.q.grass;i++){const s=(i0+r()*CH)*DS,p=road.pts[Math.round(s/DS)];if(p.tun||p.urban>.5)continue;const n=r.chance(.5)?1:-1,e=n>0?p.hr+p.pad:p.hl,cl=n>0?p.cr:p.cl;if(p.bd||n>0&&road.stations.some(t=>Math.abs(t.s0+64-s)<13))continue; // market tabanında ot bitmesin
      const v=r(),lw=litW(p),g=v<.05*(1-p.mt)&&!(this.cover>.3||window.G?.opt.weather==='snow')?'flower':v<.17?'reed':v<.17+lw*.2?'litter':v<.2+lw*.24?'stick':v<.27+p.mt*.12+(cl>1?.4:0)?'stone':'grass',w=this.spot(s,n*(e+(cl>1?.9+r()*1.3:1.3+r()*r()*(g==='litter'||g==='stone'?9:22))),1);if(w&&w.y>2.2){if(g==='litter'&&w.off<3)w.y+=.12;push(g,w.x,w.y-.03,w.z,.8+r()*.8,r()*6.28);if(g==='grass'){this.groundCol(p,w.x,w.z,w.y,w.off);L[g].at(-1).push(c1.clone().multiplyScalar(1.25))}}}
    if(c.leke)this.leke(c);this.grow(c,L)}
  // ağaç dibindeki koyu temas lekesi: gölge kutusunun dışında da ağaç yere oturur
  leke(c){const g=new T.BufferGeometry(),p=[],u=[];for(const[x,y,z,r,gx,gz]of c.leke)for(const[a,b]of[[-1,-1],[1,1],[1,-1],[-1,-1],[-1,1],[1,1]]){p.push(x+a*r,y+(gx*a+gz*b)*r,z+b*r);u.push((a+1)/2,(b+1)/2)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    const m=new T.Mesh(g,World.leke||=new T.MeshBasicMaterial({map:World.glow,color:0,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.renderOrder=2;c.grp.add(m);c.own.push(g)}
  // bitki listesini öbek öbek çizer. L: tür -> [x,y,z,boy,dönüş,renk?,yola uzaklık]
  grow(c,L){const m4=new T.Matrix4(),q=new T.Quaternion(),Y=V(0,1,0),cc=new T.Color();
    // yoldan uzak bitkiler ayrı öbek: hep uzak sürüm, gölge atmaz (gölge kutusuna zaten girmezler); ufak otlar uzakta gizlenir
    for(const k in L)for(const off of[false,true]){const a=L[k].filter(e=>e[6]>58===off);if(!a.length)continue;const small=/aycicek|asma|grass|flower|reed|litter|stick|stone/.test(k),im=new T.InstancedMesh(this.plants[k],this.mStatic.plant,a.length);a.forEach(([x,y,z,s,ry,gc],i)=>{im.setMatrixAt(i,m4.compose(V(x,y,z),q.setFromAxisAngle(Y,ry),V(s,s*(1+((i*37)%10-5)*.02),s)));const h=.88+((i*53)%25)/100;im.setColorAt(i,gc?gc.multiplyScalar(h):cc.setRGB(h*(1+((i*31)%9-4)*.02),h,h*.97))});im.small=small;im.off=off;im.castShadow=!small&&!off&&!(this.q.lite&&/bush|shrub|rock/.test(k));im.receiveShadow=/litter|stone|rock|hay/.test(k);im.customDepthMaterial=this.mStatic.plantD;im.computeBoundingSphere();c.grp.add(im);c.inst.push(im)}}
  signs(c,S,i0,i1,o,pt){const road=this.road,s0=i0*DS,s1=i1*DS,used=[],put=(s,dir,type,a,w,h,y=1.9,ex=1.5,side=1)=>{ // side: sürüş yönünün sağı
      const J=road.juncs.find(j=>Math.abs(s-j.s)<16);if(J&&side)s=J.s-dir*(type==='limit'?45:19);
      // aynı tarafta üst üste binen tabelaları kaydır (ör. yön levhasının önüne hız tabelası gelmesin)
      if(type!=='chevron'&&type!=='keep'&&side)for(let k=0;k<3&&used.some(u=>u[1]===dir&&u[2]===side&&Math.abs(u[0]-s)<15);k++)s-=dir*18;
      if(s<s0||s>=s1||s<20||s>road.end)return;const p=road.pts[Math.round(s/DS)];if(p.tun)return;if(type!=='chevron'&&side)used.push([s,dir,side]);const d=dir*side,e=d>0?p.hr:p.hl,q=road.pose(s,d*(e+(p.pad>.5&&d>0?p.pad:0)+ex+w/2),{}),ry=dir>0?p.h+Math.PI:p.h,Y=p.y+(p.urban>.5?.1:-.2),i=S.e.length;
      S.at(q.x-o.x,Y,q.z-o.z,ry);for(const x of w>1.4?[-w*.35,w*.35]:[0])S.box(x,-.8,-.06,.09,y+h+.75,.09,'#8b9299');S.box(0,y,-.035,w,h,.03,'#9aa1a8');S.m=null;
      const m=new T.Mesh(World.pg||(World.pg=new T.PlaneGeometry(1,1)),signTex(type,a));m.scale.set(w,h,1);m.position.set(q.x-o.x,Y+y+h/2,q.z-o.z);m.rotation.y=ry;c.grp.add(m);c.col.push({x:q.x,z:q.z,h:ry,hw:w*.4,hl:.1,soft:!side,brk:{i,j:S.e.length,x:q.x-o.x,y:Y,z:q.z-o.z,face:m}})};
    for(const g of road.signs){if(g.type==='curve'){put(g.s,1,'curve',{left:g.left},1.15,1.15);put(g.s+230,-1,'curve',{left:g.left},1.15,1.15)}
      else if(g.type==='chevron'){{const n=clamp(Math.round(g.len*.72/14),5,9);for(let i=0;i<n;i++){const s=g.s+g.len*(.14+.72*i/(n-1));put(s,1,'chevron',{left:g.left},1.1,1.25,.85,1.1,g.left?1:-1);put(s+3,-1,'chevron',{left:!g.left},1.1,1.25,.85,1.1,g.left?-1:1)}}}
      else if(g.type!=='grade')put(g.s,g.dir,g.type,{dist:g.dist},1.35,1.35)}
    for(const j of road.juncs)if(Math.abs(j.s-s0-100)<500)for(const n of[1,-1]){put(j.s-n*(j.ring?150:110),n,j.ring?'ring':j.ray?'ray':j.koy?'ayrim':'light',{sol:j.yan===-n},1.25,1.25);
      if(j.ring){put(j.s-n*190,n,'limit',{v:50},.95,.95);put(j.s-n*37,n,'yield',{},.95,.95,1.7,.5);put(j.s-n*30,n,'keep',{},.62,.62,.55,0,0)}}
    // sollama yasağı, kaygan yol, yabani hayvan, yaya geçidi, bozuk yol, tümsek ve kilometre levhaları
    const dry=(s,m=50)=>{const p=road.pts[Math.round(s/DS)];return p&&p.urban<.2&&!p.tun&&!p.bd&&!this.near(road.stops,s,m)&&!this.near(road.stations,s,m)};
    for(const g of road.signs)if(g.type==='chevron'){put(g.s-55,1,'nopass',{},.95,.95);put(g.s+g.len+55,-1,'nopass',{},.95,.95)}
    for(let s=Math.ceil(s0/1000)*1000;s<s1;s+=1000)if(dry(s))put(s,1,'km',{v:s/1000},.6,.8,1.3,.7);
    for(let s=Math.ceil((s0-260)/1300)*1300+260;s<s1;s+=1300){const p=road.pts[Math.round(s/DS)];if(dry(s))put(s,1,p.mt>.4||p.coast>.5?'slip':p.farm>.4?'cow':'animal',{},1.15,1.15);if(dry(s+420))put(s+420,-1,p.mt>.4?'slip':'animal',{},1.15,1.15)}
    for(let i=i0;i<i1;i++){const p=road.pts[i];if(i%50===20&&p.urban>.35&&!p.bd&&!p.tun&&!p.sh&&!(p.j&&Math.abs(p.s-p.j.s)<40))for(const d of[1,-1])put(p.s-d*3,d,'yaya',{},.75,.75,2,.4)}
    for(let k=Math.floor(s0/200)-1;k<=Math.floor(s1/200)+1;k++){const q=road.rough(k);if(q.hump)for(const d of[1,-1])put(q.hump-d*38,d,'bump',{},1,1,1.9,.6);if(q.holes.length>2){put(q.holes[0].s-70,1,'rough',{},1.1,1.1);put(q.holes.at(-1).s+70,-1,'rough',{},1.1,1.1)}}
    for(const q of road.medians){put(q.s0+116,1,'keep',{},.62,.62,.55,0,0);put(q.s1-116,-1,'keep',{},.62,.62,.55,0,0)}
    for(const q of road.hills){const u=Math.round(q.up*100),d=Math.round(q.dn*100);put(q.s0-50,1,'grade',{p:u},1.25,1.25);put(q.top-30,1,'grade',{p:d,down:1},1.25,1.25);put(q.s1+50,-1,'grade',{p:d},1.25,1.25);put(q.top+30,-1,'grade',{p:u,down:1},1.25,1.25)}
    for(const q of road.surfs)if(q.k==='dirt'){put(q.s0-90,1,q.work?'works':'loose',{},1.25,1.25);put(q.s1+90,-1,q.work?'works':'loose',{},1.25,1.25);if(q.work){put(q.s0-45,1,'loose',{},1.25,1.25);put(q.s1+45,-1,'loose',{},1.25,1.25)}}
    const LP=road.lanePlan;for(let i=1;i<LP.length;i++){const a=LP[i-1],b=LP[i];if(b.s<s0-400||b.s>s1+400)continue;if(b.R<.9){put(b.s-120,1,'narrow',{},1.25,1.25);const e=LP[i+1];if(e)put(e.s+220+100,-1,'narrow',{},1.25,1.25)}else if(b.R<a.R)put(b.s-130,1,'merge',{},1.25,1.25);else if(b.R>a.R&&a.R>.9)put(b.s-30,1,'lanes',{n:b.R},1.5,1.5);if(b.L>a.L&&a.R>.9)put(b.s+220+130,-1,'merge',{},1.25,1.25)}
    for(const t of road.stations){for(const m of[1000,300])put(t.s0-m,1,'fuel',{m},2.5,1.5,2.2);put(t.s0-20,1,'fuel',{m:0},2.5,1.5,2.2,2.5)}
    for(const t of road.stops){if(t.type==='parking')continue;put(t.s0-300,1,'stop',{k:t.type,m:300},2.5,1.5,2.2);put(t.s0-24,1,'stop',{k:t.type,m:0},2.5,1.5,2.2,2.5)}
    // yön ve kilometre levhası (otoyolda yeşil, devlet yolunda mavi), otoyol giriş ve çıkışı
    const left=s=>Math.max(1,Math.round((road.home-s)/1000)),dir=(s,l)=>{const r=[...l,...(isFinite(road.home)&&road.town?[[road.town,left(s)]]:[])];if(r.length&&s<road.home-3000)put(s,1,'yon',{g:road.lanesAt(s)[0]>1.6,r},r.length>1?4:3.4,r.length>1?1.7:.85,2.2,1.8)};
    for(const t of road.towns)if(!t.isHome){dir(t.s0-1100,[[t.name,1]]);const n=road.towns.find(q=>q.s0>t.s1&&!q.isHome);dir(t.s1+190,n?[[n.name,Math.max(1,Math.round((n.s0-t.s1-190)/1000))]]:[])}
    road.lanePlan.forEach((l,i,L)=>{const m=l.R>1.6,w=L[i-1]?.R>1.6;if(!i||m===w||l.s>road.home-1500||road.urbanAt(l.s)>.3)return;put(l.s+(m?236:-30),1,'otoyol',m?{}:{end:1},1.9,1.9,1.9)});
    for(const t of road.towns){if(t.isHome){if(t.name!=='Ev')put(t.s0+20,1,'town',{name:t.name},3.2,1.1,1.8);continue}put(t.s0-10,1,'town',{name:t.name},3.2,1.1,1.8);put(t.s1+10,-1,'town',{name:t.name},3.2,1.1,1.8);put(t.s1+14,1,'townEnd',{name:t.name},3.2,1.1,1.8)}
    for(const t of road.tunnels){put(t.s0-140,1,'tunnel',{len:Math.round((t.s1-t.s0)/10)*10},1.3,1.7);put(t.s1+140,-1,'tunnel',{len:Math.round((t.s1-t.s0)/10)*10},1.3,1.7)}
    if(isFinite(road.home))for(let s=Math.ceil(s0/2000)*2000;s<Math.min(s1,road.home-2600);s+=2000){const km=Math.round((road.home-s)/1000);if(km>=1&&!road.pts[Math.round(s/DS)].tun)put(s+30,1,'home',{km,name:road.town},3.4,1.5,2.3,2)}
    if(isFinite(road.home)){for(const[m,t]of[[2000,'2 km'],[1000,'1 km'],[600,'600 m'],[300,'300 m']])put(road.home-m,1,'home',{km:0,t,name:'Ev'},3.4,1.5,2.3,2);put(road.homeS-3,1,'home',{km:0,t:'→'},1.7,.75,1.5,.05); // bahçe kapısının yanında
      put(road.homeS-130,1,'deadend',{},1.1,1.1);
      put(road.end-1,1,'deadend',{t:1},1.7,1.7,1.35,-5.5)}
    // hız sınırı: 400 m'de bir ve sınırın değiştiği yerde
    for(let s=Math.ceil(s0/400)*400;s<s1;s+=400)put(s+90,1,'limit',{v:road.limitAt(s+90)},1.15,1.15);
    for(let s=s0;s<s1;s+=DS)if(!road.pts[s/DS].j&&!road.pts[Math.max(0,s/DS-1)].j){const a=road.limitAt(s-DS),b=road.limitAt(s);if(a!==b&&s>40){put(s+8,1,'limit',{v:b},1.15,1.15);put(s-8,-1,'limit',{v:a},1.15,1.15)}}
  }
  // --- yol olayları ---
  event(e){const road=this.road,o=road.at(e.s0,{}),grp=new T.Group();grp.position.set(o.x,0,o.z);const l={e,grp,cones:[],col:[],animals:[],t:0,lights:[],haz:[]};this.live.set(e.id,l);this.scene.add(grp);
    const G=new Geo(),FG=new Geo(),r=rng(road.seed+e.id*71),lc=e.dir*(e.lane+.5)*W,put=(s,d,y=0)=>{const p=road.pose(s,d+Math.sign(d)*road.shift(s),{});return{x:p.x,y:p.y+y,z:p.z,h:p.h}};
    const cone=(s,d)=>{const p=put(s,d),m=new T.Mesh(World.cone,this.mStatic.cone);m.position.set(p.x-o.x,p.y,p.z-o.z);m.castShadow=true;grp.add(m);l.cones.push({m,x:p.x,z:p.z,v:null})};
    const start=e.dir>0?e.s0:e.s1,end=e.dir>0?e.s1:e.s0,edge=e.dir*(e.lane===e.n-1?(e.lane+1)*W+.3:e.lane*W+.2),inner=e.dir*(e.lane===e.n-1?e.lane*W+.15:(e.lane+1)*W-.15);
    const fence=(s,d,w=2.6)=>{const p=put(s,d),i0=FG.e.length;FG.at(p.x-o.x,p.y,p.z-o.z,p.h);for(let i=0;i<7;i++)FG.box(-w/2+w*(i+.5)/7,.62,0,w/7,.3,.06,i%2?'#f4f4f0':'#d63a26');for(const x of[-w*.4,w*.4]){FG.box(x,0,0,.08,1,.08,'#59626a');FG.box(x,1,0,.18,.18,.12,'#ffae2b',8)}FG.m=null;l.col.push({x:p.x,z:p.z,h:p.h,hw:w/2,hl:.15,brk:{i:i0,j:FG.e.length,x:p.x-o.x,y:p.y,z:p.z-o.z}})};
    const taper=()=>{for(let i=0;i<=5;i++)cone(start-e.dir*(28-i*5.6),lerp(edge,inner,i/5));for(let q=0;q<=e.s1-e.s0;q+=6)cone(start+e.dir*q,inner);fence(start-e.dir*1,lc);fence(end,lc)};
    const boxAt=(s,d,f,ry=0)=>{const p=put(s,d);G.at(p.x-o.x,p.y,p.z-o.z,p.h+ry);f(G);G.m=null;return p};
    const tri=(s,d)=>boxAt(s,d,g=>{g.box(0,.02,0,.7,.08,.08,'#e23a24',7);g.box(-.17,.1,0,.08,.5,.07,'#e23a24',7);g.box(.17,.1,0,.08,.5,.07,'#e23a24',7)}),person=(s,d,cl)=>boxAt(s,d,g=>M.person(g,cl),r()*6);
    // oyuncunun yerinden oynatabildiği parça: ayrı mesh
    const solo=(s,d,f,ry=0)=>{const p=put(s,d),g=new Geo();f(g);const m=new T.Mesh(g.build(),this.mStatic.stat);(l.own=l.own||[]).push(m.geometry);m.position.set(p.x-o.x,p.y,p.z-o.z);m.rotation.y=p.h+ry;m.castShadow=m.receiveShadow=true;grp.add(m);return{m,s,d,x:p.x,y:p.y,z:p.z}};
    const park=(k,s,d,yaw,cl,dents=[])=>{const v=M.vehicle(k),p=put(s,d);let geo=v.g;if(dents.length){geo=M.fine(v).fg.clone();l.own=(l.own||[]).concat(geo);for(const q of dents)crumple(geo,v.fp,q[0]*v.W/1.76,q[1],q[2]*v.L/4.4,q[3],q[4],q[5])}const m=new T.Mesh(geo,mat({lamp:true}));m.material.userData.uPaint.value.set(cl);const ry=p.h+(e.dir>0?0:Math.PI)+yaw;m.position.set(p.x-o.x,p.y,p.z-o.z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;grp.add(m);if(v.plates&&!dents.length){const q=platesFor(v,Math.abs(Math.round(s*7)));m.add(q);l.own=(l.own||[]).concat(q.geometry)}const wg=World.wg||(World.wg=M.wheelGeo()),ws=[];for(const w of v.wheels){const h=new T.Mesh(wg,this.mStatic.stat);h.scale.set(w.w,w.r,w.r);h.position.set(w.x,w.r,w.z);if(dents.length&&w.front)h.rotation.y=.35;m.add(h);ws.push([h,w.r])}l.col.push({x:p.x,z:p.z,h:ry,hw:v.W/2,hl:v.L/2});const a=new T.Mesh(World.quad||(World.quad=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)),World.ao);a.position.y=.04;a.scale.set(v.W*1.5,1,v.L*1.22);a.renderOrder=2;m.add(a);l.car={m,s,d,v,ws,col:l.col.at(-1)};return m.material};
    if(e.type==='works'){taper();const m=(start+end)/2;let p=boxAt(m,lc,g=>{g.box(0,0,0,2,.9,5,'#e3a72f',0,.9,.95);g.box(0,.9,-1,1.6,1.3,1.6,'#e3a72f');g.box(0,1.2,-1,1.64,.7,1.3,'#22303c');g.box(0,1,1.9,.5,.4,2.6,'#e3a72f');g.box(0,.1,3.4,1.9,.8,.6,'#59626a');g.box(0,2.2,-1,.2,.18,.2,'#ffae2b',8)},e.dir>0?0:Math.PI);l.col.push({x:p.x,z:p.z,h:p.h,hw:1.1,hl:3.4});
      for(const q of[-14,12])boxAt(m+q,lc+.6*(q>0?1:-1),g=>{g.blob(0,.2,0,1,.7,1.2,'#7a6a58',1,.2)});for(const q of[-9,9,16])boxAt(m+q,lc+(q%2?.4:-.5),g=>{M.person(g,'#ff8a1f');g.box(0,1.12,.0,.44,.07,.27,'#f6f3a0',7);g.blob(0,1.7,0,.15,.1,.17,'#ffd23c',1,0)},q)}
    else if(e.type==='collapse'){taper();const m=(start+end)/2,dn=V(0,-1e4,0);const H=new Geo(),n=14,ct=put(m,lc),pts=[];for(let i=0;i<n;i++){const a=i/n*6.283,k=.8+r()*.35;const p=put(m+Math.cos(a)*5.4*k,lc+Math.sin(a)*1.55*k,.02);pts.push(V(p.x-o.x,p.y,p.z-o.z))}const cc=V(ct.x-o.x,ct.y+.02,ct.z-o.z);for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],a2=a.clone().lerp(cc,.25),b2=b.clone().lerp(cc,.25);H.quad(a,b,b2,a2,i%2?'#6e5a45':'#80694f',0,dn);H.tri(a2,b2,cc,'#1a1512',0,dn)}const hm=new T.Mesh(H.build(),this.mStatic.pit);hm.renderOrder=2;grp.add(hm);
      for(let i=0;i<9;i++){const a=r()*6.28;boxAt(m+Math.cos(a)*5.6,lc+Math.sin(a)*1.5,g=>g.box(0,-.05,0,.5+r()*.6,.16,.4+r()*.6,'#4a5162'),a)}l.pit={s:m,d:lc}}
    else if(e.type==='rock'){for(let i=0;i<6;i++){const sz=i<2?1.05-.2*i:.25+r()*.3,p=solo(e.s0+7+(i<2?i*3-1.5:r.range(-6,6)),lc+(i<2?(i-.5)*1.1:r.range(-1.6,1.6)),g=>g.blob(0,sz*.5,0,sz,sz*.8,sz*.9,i%2?'#8d8a86':'#7b7772',1,.32),r()*6);p.r=sz;(l.rocks=l.rocks||[]).push(p);if(sz>.4)l.col.push(p.col={x:p.x,z:p.z,r:sz*.85})}cone(start-e.dir*22,lc);cone(start-e.dir*22.5,lc+1);cone(start-e.dir*22.5,lc-1)}
    else if(e.type==='breakdown'){const v=park(r.pick(['truck','van','dump','hatch','sedan']),e.s0+10,lc,0,r.pick(['#c8372d','#2f5d8a','#e3a72f']));l.haz.push(v);tri(start-e.dir*24,lc);l.driver=solo(e.s0+10,e.dir*(e.n*W+1.6),g=>M.person(g,'#3f7d58'),r()*6)}
    else if(e.type==='crash'){const A=r.pick(['sedan','hatch','suv','wagon']),B=r.pick(['sedan','oldsedan','van','pickup']),m=(start+end)/2,q=e.dir,sd=e.dir*(e.lane===0?1:0)*.5,x=lc+sd;const rear=r.chance(.6),a=park(A,m-q*(rear?3.1:3.4),x+(rear?-.15:.3)*q,rear?.1:.45,r.pick(['#8d959c','#c8372d','#25292e']),[[.35,.65,2.1,-.3,-1,.95],[-.5,.65,2.1,.2,-1,.8]]),b=park(B,m+q*(rear?2.6:3.2),x+(rear?.25:.5)*q,rear?-.16:-1.05,r.pick(['#2f5d8a','#f0ece2','#3f7d58']),rear?[[.4,.65,-2.1,-.1,1,.9],[-.45,.65,-2.1,.1,1,.75]]:[[.85,.65,-.6,-1,0,.95],[.85,.65,.7,-1,.2,.7]]);for(const w of[-.7,.7]){const H=new Geo(),P0=u=>{const p=put(m-q*(5+u*17),x+w-.3*q*u);return V(p.x-o.x,p.y+.016,p.z-o.z)},sd=V(Math.cos(o.h)*.09,0,-Math.sin(o.h)*.09);for(let k=0;k<5;k++){const A=P0(k/5),B=P0((k+1)/5);H.quad(A.clone().add(sd),A.clone().sub(sd),B.clone().sub(sd),B.clone().add(sd),'#1f1f21',0,V(0,-1e4,0))}const h=new T.Mesh(H.build(),this.mStatic.pit);h.renderOrder=2;grp.add(h)} // fren izi
      l.haz.push(a);l.smoke=put(m-q*1.6,x,1);
      const pc=park('police',start-q*15,lc+.5*q,.22,'#f4f6f8');boxAt(start-q*15,lc+.5*q,g=>{g.box(.28,1.49,0,.52,.13,.24,'#1d4ed8',13);g.box(-.28,1.49,0,.52,.13,.24,'#c81e1e',14)},.22+(q>0?0:Math.PI));l.haz.push(pc);for(let i=0;i<4;i++)cone(start-q*(21+i*3.5),lerp(inner,edge,i/3));tri(start-q*40,lc+q*.8);
      for(let i=0;i<26;i++)boxAt(m+r.range(-6,6),x+r.range(-1.7,1.7),g=>r.chance(.5)?g.box(0,.01,0,.05+r()*.05,.012,.05+r()*.06,'#dfeef2'):g.box(0,.01,0,.08+r()*.22,.03+r()*.04,.06+r()*.2,r.pick(['#17181b','#8d959c','#2a2d31'])),r()*6);person(start-q*18,e.dir*(e.lane===0&&e.n>1?-.2:e.n*W+1.2),'#24406e');person(m-q*2,e.dir*(e.n*W+1.9),'#7c3f58');person(m+q,e.dir*(e.n*W+2.3),'#59626a')}
    else if(e.type==='police'){const x=e.dir*(e.n*W+2.1);const pc=park('police',e.s0+12,x,0,'#f4f6f8');boxAt(e.s0+12,x,g=>{g.box(.28,1.49,0,.52,.13,.24,'#1d4ed8',13);g.box(-.28,1.49,0,.52,.13,.24,'#c81e1e',14)});park(r.pick(['hatch','sedan','van']),start+e.dir*22,x,0,r.pick(['#c8372d','#8d959c','#e3a72f']));for(let i=0;i<5;i++)cone(start-e.dir*(4+i*5),e.dir*(e.n*W+.35+i*.12));person(start+e.dir*18.6,e.dir*(e.n*W+.95),'#24406e');person(start+e.dir*7.4,e.dir*(e.n*W+1),'#24406e')}
    else if(e.type==='tree'){const p=put(e.s0+5,e.dir*(e.n*W+3.4)),q=o,k=road.at(e.s0).p.q.b==='autumn'?'autA':'pine',m=new T.Mesh(this.plants[k],this.mStatic.plant);m.position.set(p.x-o.x,p.y+.25,p.z-o.z);m.rotation.set(0,p.h+(e.dir>0?0:Math.PI)+r.range(-.2,.2),-1.5,'YXZ');m.scale.setScalar(.98);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=this.mStatic.plantD;grp.add(m);
      const t=l.trunk=put(e.s0+5,lc+e.dir*.6);l.tree=m;l.col.push({x:t.x,z:t.z,h:p.h,hw:2.6,hl:.45});boxAt(e.s0+5,e.dir*(e.n*W+3.9),g=>g.cyl(0,-.3,0,.34,.27,.8,9,'#5b4836'));for(let i=0;i<12;i++)boxAt(e.s0+5+r.range(-3.5,3.5),lc+r.range(-2.3,2.3),g=>g.box(0,.02,0,.05,.05,.3+r()*.7,'#57432f'),r()*6);cone(start-e.dir*18,lc);cone(start-e.dir*18.6,lc+1);cone(start-e.dir*18.6,lc-1)}
    else if(e.type==='animal'){const k=r.pick(['sheep','sheep','cow','deer']),n=k==='sheep'?r.int(6,10):k==='cow'?r.int(2,3):2,side=r.chance(.5)?1:-1;for(let i=0;i<n;i++){const m=new T.Mesh(World.anim[k],this.mStatic.stat);m.castShadow=true;grp.add(m);l.animals.push({m,s:e.s0+r.range(0,k==='sheep'?14:20),d:side*(12+i*(k==='sheep'?1.3:4)+r()),dir:-side,v:k==='deer'?2.2:k==='cow'?.7:.95,flee:0,ph:r()*6,end:side*-(16+r()*6)})}l.go=false}
    if(e.light){for(const dir of[1,-1]){const s=dir>0?e.s0-34:e.s1+34,p=put(s,dir*(W+1.2)),m=new T.Group();m.position.set(p.x-o.x,p.y-.3,p.z-o.z);m.rotation.y=p.h+(dir>0?Math.PI:0);const g=new Geo();g.box(0,0,0,.9,.5,.6,'#e3a72f');g.box(0,.5,0,.12,1.7,.12,'#59626a');g.box(0,2.1,0,.42,1,.24,'#1b1d21');const b=new T.Mesh(g.build(),this.mStatic.stat);b.castShadow=true;m.add(b);const bulbs=['#ff3b28','#35e07a'].map((c,i)=>{const q=new T.Mesh(World.bulb||(World.bulb=new T.CircleGeometry(.14,14)),new T.MeshBasicMaterial({color:c}));q.position.set(0,2.85-i*.45,.125);m.add(q);return q});grp.add(m);l.lights.push({dir,bulbs,s})}}
    for(const q of[G,FG])if(q.p.length){const m=new T.Mesh(q.build(),this.mStatic.stat);m.castShadow=m.receiveShadow=true;grp.add(m);if(q===FG)this.breakable(l.col,m)}l.o=o;
  }
  green(e,dir,t){const l=this.live?.get?.(e.id);if(l?.q)return l.q.phase==='go'&&l.q.dir===dir;const u=(t+e.id*13)%44;return dir>0?u<14:u>=22&&u<36} // tek şerit daralmada canlı kuyruk sırası, yoksa 44 sn döngü
  tick(dt,t,car,honk){const nv=U.uNight.value>.05;for(const c of this.chunks.values()){if(c.sig)this.signal(c,dt,t,car);if(c.tren)this.tren(c,t,car);for(const m of c.rotor||[])m.rotation.z+=dt*1.1;if(c.vol)c.vol.visible=nv}M.tabMat().emissiveIntensity=.04+U.uNight.value*(U.uBloom.value>.5?.52:.42);for(const l of this.live.values()){const e=l.e;
      for(const g of l.lights){const on=this.green(e,g.dir,t);g.bulbs[0].material.color.set(on?'#3a1512':'#ff3b28');g.bulbs[1].material.color.set(on?'#35e07a':'#12351f')}
      for(const h of l.haz)h.userData.uLamp.value.set(0,.2,t%1<.5?1:0,t%1<.5?1:0);
      for(const c of l.cones)if(c.v){c.v.y-=9.8*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=c.v.z*dt*2;c.m.rotation.z-=c.v.x*dt*2;const gy=c.y0+.1;if(c.m.position.y<gy){c.m.position.y=gy;c.v.multiplyScalar(.6);c.v.y=Math.abs(c.v.y)*.4;if(c.v.length()<.4)c.v=null}}
      if(l.animals.length){if(!l.go&&car.s>e.s0-330&&car.s<e.s0+60)l.go=true;let busy=false;
        for(const a of l.animals){const ds=Math.abs(car.s-a.s),dd=Math.abs(car.d-a.d);if(l.go){if((honk&&ds<45)||(ds<9+Math.abs(car.v)*.45&&dd<3.5))a.flee=2.5;const sp=a.flee>0?a.v*4.2:a.v;a.flee-=dt;if(a.dir>0?a.d<a.end:a.d>a.end){a.d+=a.dir*sp*dt;a.ph+=dt*sp*7}}const p=this.road.pose(a.s,a.d,{}),e2=a.d>0?p.hr+p.pad:p.hl;let y=p.y;if(Math.abs(a.d)>e2)y=terrainY(this.road,p.x,p.z,a.d,{...p.p,y:p.y});a.m.position.set(p.x-l.o.x,y+Math.abs(Math.sin(a.ph))*.07,p.z-l.o.z);a.m.rotation.set(0,p.h+(a.dir>0?-Math.PI/2:Math.PI/2),Math.sin(a.ph)*.04);if(l.go&&a.d>-p.hl-1&&a.d<p.hr+1)busy=true}l.busy=busy}}}
}
{const n=64,d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const x=(i%n-31.5)/32,y=(Math.floor(i/n)-31.5)/32,a=Math.max(0,1-Math.hypot(x,y));d.set([255,214,150,Math.round(a*a*255)],i*4)}const t=new T.DataTexture(d,n,n);t.needsUpdate=true;t.magFilter=T.LinearFilter;World.glow=t;{const e=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const x=(i%n-31.5)/32,y=(Math.floor(i/n)-31.5)/32,rx=Math.max(0,Math.abs(x)-.24),ry=Math.max(0,Math.abs(y)-.36),r=Math.hypot(rx/.62,ry/.54),core=Math.max(0,1-r*1.45),pen=Math.max(0,1-r*.95),wh=Math.max(0,1-Math.hypot((Math.abs(x)-.42)*5.2,(Math.abs(y)-.48)*4.5));e[i*4+3]=Math.min(255,Math.round((core*core*.74+pen*pen*.36+wh*wh*.26)*255))}const s=new T.DataTexture(e,n,n);s.magFilter=T.LinearFilter;s.needsUpdate=true;World.ao=new T.MeshBasicMaterial({map:s,transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})}World.pool=new T.MeshBasicMaterial({map:t,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});World.beam=World.pool.clone()}
World.c1=c1;
