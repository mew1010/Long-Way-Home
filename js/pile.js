// Arabanın üstünde biriken kar: yukarı bakan sacın üstünde ince bir kabuk, camda silecek dışı, dökülen parçalar.
// Durum: U.uPile = (gövdedeki kar, silecek alanındaki kar), 0..1
import {T,V,U,Geo} from './geo.js';
import {clamp,lerp,smooth} from './util.js';
const N=72,P=()=>U.uPile.value;
// kaporta geometrisinden kar kabuğu; aD kenara uzaklık, kar kenarda incelir
// shortcut: göçük sacı izlemez, kabuk göçükte biraz havada kalır; belli olursa Rig.dent'te yeniden kurulmalı
export function shell(src){const A=src.attributes,p=A.position,n=A.normal,e=A.aEx,g=new Geo();
  for(let i=0;i<p.count;i+=3){let up=0,y=0;for(let k=0;k<3;k++){up+=n.getY(i+k)/3;y+=p.getY(i+k)/3}if(Math.abs(e.getX(i)-5)>.1||up<.3||y<.7)continue;g.tri(...[0,1,2].map(k=>V(p.getX(i+k),p.getY(i+k),p.getZ(i+k))),'#ffffff',0,V(p.getX(i),y-9,p.getZ(i)))}
  if(!g.e.length)return null;g.subdivide(.13);const G=g.smooth(.5).build(),q=G.attributes.position,key=i=>[q.getX(i),q.getY(i),q.getZ(i)].map(v=>Math.round(v*400)).join(),ed=new Map();
  for(let i=0;i<q.count;i+=3)for(let k=0;k<3;k++){const a=i+k,b=i+(k+1)%3,A=key(a),B=key(b),K=A<B?A+'|'+B:B+'|'+A;ed.has(K)?ed.set(K,null):ed.set(K,[a,b])}
  const rim=[...ed.values()].filter(Boolean).map(([a,b])=>[(q.getX(a)+q.getX(b))/2,(q.getZ(a)+q.getZ(b))/2,Math.hypot(q.getX(a)-q.getX(b),q.getZ(a)-q.getZ(b))/2]),D=new Float32Array(q.count),seen=new Map();
  for(let i=0;i<q.count;i++){const k=key(i);let d=seen.get(k);if(d===undefined){d=1;for(const[x,z,h]of rim)d=Math.min(d,Math.max(0,Math.hypot(q.getX(i)-x,q.getZ(i)-z)-h));seen.set(k,d)}D[i]=smooth(0,.14,d)}
  G.setAttribute('aD',new T.BufferAttribute(D,1));G.deleteAttribute('aEx');G.deleteAttribute('color');return G}
export const shellMat=()=>{const m=new T.MeshLambertMaterial({color:'#e3e9f1'});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uPile:U.uPile,uN:U.uN});
    s.vertexShader='attribute float aD;uniform vec2 uPile;varying float vD,vU;varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvD=aD;vU=normal.y;vQ=position;transformed.y+=.006+uPile.x*.075*aD;');
    s.fragmentShader='uniform vec2 uPile;uniform sampler2D uN;varying float vD,vU;varying vec3 vQ;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec4 a=texture2D(uN,vQ.xz*.55),b=texture2D(uN,vQ.zx*2.6);float k=uPile.x*1.75-(a.b*.55+a.g*.55)-(1.-vD)*.22-b.g*.2-smoothstep(.82,.5,vU)*1.3;if(k<.0)discard;
      float h=smoothstep(0.,.3,k)*.03+(a.b*.5+b.g*.12)*.03;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);
      normal=normalize(abs(d)*normal-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));diffuseColor.rgb*=.86+.14*smoothstep(0.,.25,k);}`)};return m};
// dökülen parçalar: dünya konumunda uçar, kameraya göre çizilir (uzakta da keskin)
export class Pile{
  constructor(g){this.g=g;this.l=[];this.hit=0;P().set(clamp(g.sky?.cover||0)*.85,clamp(g.sky?.cover||0)*.8);if(!g.scene)return;const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));
    const m=new T.PointsMaterial({size:.17});m.onBeforeCompile=s=>{s.vertexShader='varying float vI;\n'+s.vertexShader.replace('gl_PointSize = size;','vI=float(gl_VertexID);gl_PointSize = size*(.35+fract(float(gl_VertexID)*.618));');s.fragmentShader='varying float vI;\n'+s.fragmentShader.replace('#include <map_particle_fragment>','vec2 q=gl_PointCoord-.5;if(dot(q,q)>.05+.09*(1.+sin(atan(q.y,q.x)*3.+vI))*(.6+.4*sin(atan(q.y,q.x)*5.+vI*2.)))discard;')};
    this.o=new T.Points(b,m);this.o.frustumCulled=false;g.scene.add(this.o)}
  // k: sarsıntı gücü 0..1; o kadar kar parça parça düşer
  shed(k){const p=P();if(p.x<.05||k<=0)return;const d=p.x*Math.min(.9,k);p.x-=d;const g=this.g,c=g.car;if(!this.o)return;for(let n=Math.min(34,Math.ceil(d*110));n--;){const front=Math.random()<.4,q=V((Math.random()-.5)*1.4,front?1:1.45,front?1+Math.random()*1.1:-.9+Math.random()*1.2).applyMatrix4(g.carG.matrixWorld);this.l.push({x:q.x,y:q.y,z:q.z,vx:c.vx*.8+(Math.random()-.5)*2,vy:.4+Math.random()*1.6,vz:c.vz*.8+(Math.random()-.5)*2,t:1.1})}this.l=this.l.slice(-N)}
  update(dt,wiping){const g=this.g,c=g.car,s=g.sky,p=P();if(!c||!s?.w)return;const tun=!!c.road?.tun,fall=tun?0:s.w.snow,v=c.v||0,warm=(s.info?.temp??0)>1||tun;
    if(dt>0){p.x=clamp(p.x+dt*(fall/75*(1-p.x*.9)-(warm?.012:0)));p.y=wiping?Math.max(0,p.y-dt*2.2):clamp(p.y+dt*(fall/60-(warm?.014:0)));
      // rüzgâr ve sert fren yükü birikir, eşiği aşınca parça kopar
      this.hit+=dt*(Math.max(0,v-9)*.0016*smooth(.12,.7,p.x)+smooth(4,9,Math.abs(c.ax||0))*.22+smooth(4,8,Math.abs(c.ay||0))*.08);if(this.hit>.035){this.shed(this.hit);this.hit=0}}
    if(!this.o)return;const cam=g.cam?.position;if(!cam)return;this.l=this.l.filter(q=>(q.t-=dt)>0&&q.y>(c.y??0)-.1);const a=this.o.geometry.attributes.position;this.l.forEach((q,i)=>{const k=Math.exp(-1.6*dt);q.vx*=k;q.vz*=k;q.vy-=6.5*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;a.setXYZ(i,q.x-cam.x,q.y-cam.y,q.z-cam.z)});this.o.position.copy(cam);this.o.geometry.setDrawRange(0,this.l.length);this.o.visible=this.l.length>0;a.needsUpdate=true;this.o.material.color.setScalar(lerp(.92,.1,U.uNight.value))}
}
