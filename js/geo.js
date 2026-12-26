import * as T from '../lib/three.module.js';
import {surface,UV,arr,texLite} from './tex.js';
export const U={uCar:{value:new T.Vector4(1e9,0,0,1)},uNight:{value:0},uSnow:{value:0},uWet:{value:0},uTime:{value:0},uEnv:{value:1},uTop:{value:null},uHor:{value:null},uSun:{value:null},uSC:{value:null},uN:{value:null},uDirt:{value:0},uTrail:{value:null},uWipe:{value:new T.Vector4(99,9,1,0)},uPile:{value:new T.Vector2()},uTA:arr};
if(typeof document!=='undefined')U.uN.value=surface();
// düşük kalite bayrağı: gölgelendiriciler LITE ile derlenir (kabartma, ikinci ölçek ve bulut yansıması yok), dokular yarıya iner
export const FX={lite:false};
export const setLite=v=>{FX.lite=!!v;texLite(FX.lite)};
// renge göre malzeme: 10 cam, 11 krom, 12 gece yanan pencere
const MT={'#22303c':10,'#53697a':10,'#5b7182':10,'#c9ced4':11,'#aeb4bb':11,'#ffd98a':12,'#3a4652':12};
// Üçgen biriktirici. ex: 0 düz, 1 far, 2 stop, 3 sol sinyal, 4 sağ sinyal, 5 boya, 6 gece yanan, 7 hep yanan, 8 çakar, 9 geri vites
const _c=new T.Color(),V=(x,y,z)=>new T.Vector3(x,y,z);
export class Geo{
  constructor(){this.p=[];this.n=[];this.c=[];this.e=[];this.m=null;this.u=null}
  at(x,y,z,ry=0,s=1){this.m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(V(0,1,0),ry),V(s,s,s));return this}
  mat(m){this.m=m;return this}
  tri(a,b,c,col,ex=0,ctr=null){
    if(ex===0||ex===6)ex=MT[col]||ex;
    if(this.m){a=a.clone().applyMatrix4(this.m);b=b.clone().applyMatrix4(this.m);c=c.clone().applyMatrix4(this.m);if(ctr)ctr=ctr.clone().applyMatrix4(this.m)}
    let n=b.clone().sub(a).cross(c.clone().sub(a));if(n.lengthSq()<1e-12)return;n.normalize();
    if(ctr){const mx=(a.x+b.x+c.x)/3-ctr.x,my=(a.y+b.y+c.y)/3-ctr.y,mz=(a.z+b.z+c.z)/3-ctr.z;if(n.x*mx+n.y*my+n.z*mz<0){const t=b;b=c;c=t;n.negate()}}
    _c.set(col);for(const v of[a,b,c]){this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.c.push(_c.r,_c.g,_c.b);this.e.push(ex);this.u?.push(...UV.solid)}
  }
  // dokulu yaprak kartı: c merkez, r sağ, t üst yarı vektörleri; köşe normalleri taç küresine göre açılır, kart düz levha gibi ışık almaz
  card(c,r,t,n,col,[u0,v0,u1,v1]){_c.set(col);const P=[[-1,-1,u0,v1],[1,-1,u1,v1],[1,1,u1,v0],[-1,1,u0,v0]];const k=n.y<.97?.75/(Math.hypot(r.length(),t.length())||1):0;for(const i of[0,1,2,0,2,3]){const[a,b,u,v]=P[i],m=n.clone().addScaledVector(r,a*k).addScaledVector(t,b*k).normalize();this.p.push(c.x+r.x*a+t.x*b,c.y+r.y*a+t.y*b,c.z+r.z*a+t.z*b);this.n.push(m.x,m.y,m.z);this.c.push(_c.r,_c.g,_c.b);this.e.push(0);this.u.push(u,v)}}
  // kabuk dokulu dal: a'dan b'ye incelen silindir
  limb(a,b,r0,r1,n,col){_c.set(col);const d=b.clone().sub(a),L=d.length();d.normalize();const x=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0);x.cross(d).normalize();const z=d.clone().cross(x),q=UV.bark,h=Math.min(1,L/2.4);
    const P=i=>{const t=i/n*6.2832,m=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t));return[m,a.clone().addScaledVector(m,r0),b.clone().addScaledVector(m,r1),q[0]+(q[2]-q[0])*Math.abs(i/n*2-1)]};
    for(let i=0;i<n;i++){const A=P(i),B=P(i+1),v=q[1]+(q[3]-q[1])*h;for(const[p,m,u,w]of[[A[1],A[0],A[3],q[1]],[B[2],B[0],B[3],v],[B[1],B[0],B[3],q[1]],[A[1],A[0],A[3],q[1]],[A[2],A[0],A[3],v],[B[2],B[0],B[3],v]]){this.p.push(p.x,p.y,p.z);this.n.push(m.x,m.y,m.z);this.c.push(_c.r,_c.g,_c.b);this.e.push(0);this.u.push(u,w)}}return this}
  smooth(c){smoothNormals(this.p,this.n,c);return this}
  quad(a,b,c,d,col,ex=0,ctr=null){this.tri(a,b,c,col,ex,ctr);this.tri(a,c,d,col,ex,ctr);return this}
  box(x,y,z,sx,sy,sz,col,ex=0,tx=1,tz=1){ // y taban; tx,tz üst daralma
    const a=sx/2,b=sz/2,c=a*tx,d=b*tz,P=[V(x-a,y,z-b),V(x+a,y,z-b),V(x+a,y,z+b),V(x-a,y,z+b),V(x-c,y+sy,z-d),V(x+c,y+sy,z-d),V(x+c,y+sy,z+d),V(x-c,y+sy,z+d)],o=V(x,y+sy/2,z);
    for(const f of[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])this.quad(P[f[0]],P[f[1]],P[f[2]],P[f[3]],col,ex,o);return this}
  cyl(x,y,z,r0,r1,h,n,col,ex=0){const o=V(x,y+h/2,z);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=V(x+Math.cos(a)*r0,y,z+Math.sin(a)*r0),q=V(x+Math.cos(b)*r0,y,z+Math.sin(b)*r0),s=V(x+Math.cos(a)*r1,y+h,z+Math.sin(a)*r1),t=V(x+Math.cos(b)*r1,y+h,z+Math.sin(b)*r1);
      if(r1>.001)this.quad(p,q,t,s,col,ex,o);else this.tri(p,q,s,col,ex,o);if(r1>.001)this.tri(s,t,V(x,y+h,z),col,ex,o)}return this}
  tube(x,y,z,r,w,n,col,ex=0){ // x ekseninde silindir
    const o=V(x,y,z);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,A=V(x-w/2,y+Math.sin(a)*r,z+Math.cos(a)*r),B=V(x-w/2,y+Math.sin(b)*r,z+Math.cos(b)*r),C=B.clone().setX(x+w/2),D=A.clone().setX(x+w/2);
      this.quad(A,B,C,D,col,ex,o);this.tri(A,B,V(x-w/2,y,z),col,ex,o);this.tri(D,C,V(x+w/2,y,z),col,ex,o)}return this}
  blob(x,y,z,rx,ry,rz,col,d=1,j=.12,ex=0){const g=new T.IcosahedronGeometry(1,d),a=g.attributes.position,o=V(x,y,z),f=i=>{const X=a.getX(i),Y=a.getY(i),Z=a.getZ(i),k=1+j*Math.sin(X*7.1+Y*5.3+x*3)*Math.cos(Z*6.7+Y*3.1+z);return V(x+X*rx*k,y+Y*ry*k,z+Z*rz*k)};
    for(let i=0;i<a.count;i+=3)this.tri(f(i),f(i+1),f(i+2),col,ex,o);return this}
  gable(x,y,z,sx,h,sz,col,wall){const a=sx/2,b=sz/2,A=V(x-a,y,z-b),B=V(x+a,y,z-b),C=V(x+a,y,z+b),D=V(x-a,y,z+b),E=V(x,y+h,z-b),F=V(x,y+h,z+b),o=V(x,y+h*.3,z);
    this.quad(A,D,F,E,col,0,o);this.quad(B,C,F,E,col,0,o);const i=.35;this.tri(V(x-a+i,y,z-b+i),V(x+a-i,y,z-b+i),V(x,y+h-.2,z-b+i),wall,0,o);this.tri(V(x-a+i,y,z+b-i),V(x+a-i,y,z+b-i),V(x,y+h-.2,z+b-i),wall,0,o);return this}
  loft(st,col,ex=0){ // st: [{z,ring:[[x,y]...]}] yarım halkalar (sağ yarı), simetrik kapanır
    const full=s=>[...s.ring.map(([x,y])=>V(x,y,s.z)),...s.ring.slice().reverse().map(([x,y])=>V(-x,y,s.z))];
    const R=st.map(full);for(let i=0;i<R.length-1;i++){const A=R[i],B=R[i+1],n=A.length;let o=V(0,0,0);for(const v of A)o.add(v);for(const v of B)o.add(v);o.multiplyScalar(1/(2*n));for(let k=0;k<n;k++)this.quad(A[k],A[(k+1)%n],B[(k+1)%n],B[k],col,ex,o)}
    for(const[E,dz]of[[R[0],1],[R.at(-1),-1]]){const c=V(0,0,0);E.forEach(v=>c.add(v));c.multiplyScalar(1/E.length);const o=c.clone();o.z+=dz;for(let k=0;k<E.length;k++)this.tri(c,E[k],E[(k+1)%E.length],col,ex,o)}return this}
  subdivide(max){let again=true,guard=0;while(again&&guard++<8){again=false;const P=this.p,N=this.n,C=this.c,E=this.e;this.p=[];this.n=[];this.c=[];this.e=[];
      for(let i=0;i<E.length;i+=3){const v=[0,1,2].map(k=>V(P[(i+k)*3],P[(i+k)*3+1],P[(i+k)*3+2])),l=[0,1,2].map(k=>v[k].distanceTo(v[(k+1)%3])),m=l.indexOf(Math.max(...l));
        const put=(...t)=>{for(const q of t){this.p.push(q.x,q.y,q.z);this.n.push(N[i*3],N[i*3+1],N[i*3+2]);this.c.push(C[i*3],C[i*3+1],C[i*3+2]);this.e.push(E[i])}};
        if(l[m]>max){again=true;const a=v[m],b=v[(m+1)%3],c=v[(m+2)%3],h=a.clone().add(b).multiplyScalar(.5);put(a,h,c);put(h,b,c)}else put(...v)}}return this}
  // saydam cam (15) üçgenleri sona alınır: içerisi önce çizilir, cam üstüne karışır. Camın köşe rengi kırmızısı cam boyundaki yeri tutar (0 alt, 1 üst)
  build(){const g=new T.BufferGeometry(),A=[],B=[];let{p,n,c,e}=this,lo=1e9,hi=-1e9;for(let i=0;i<e.length;i++){if(e[i]===15){B.push(i);lo=Math.min(lo,p[i*3+1]);hi=Math.max(hi,p[i*3+1])}else A.push(i)}
    if(B.length&&!this.u){g.userData.glass=A.length;for(const i of B)A.push(i);const f=a=>A.flatMap(i=>[a[i*3],a[i*3+1],a[i*3+2]]);p=f(p);n=f(n);c=f(c);e=A.map(i=>e[i]);for(let i=g.userData.glass;i<e.length;i++)c[i*3]=hi-lo<.2?.5:(p[i*3+1]-lo)/(hi-lo)}
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('aEx',new T.Float32BufferAttribute(e,1));if(this.u)g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return g}
}
// Keskin kenarları koruyup yumuşak yüzeyleri yuvarlatan normaller (c: kosinüs eşiği)
export function smoothNormals(p,n,c=.7){const m=new Map(),N=p.length/3,F=new Float32Array(p.length);
  for(let i=0;i<N;i+=3){const o=i*3,ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z)||1;for(let k=0;k<3;k++){F[o+k*3]=x/l;F[o+k*3+1]=y/l;F[o+k*3+2]=z/l}}
  const key=i=>Math.round(p[i*3]*500)+'_'+Math.round(p[i*3+1]*500)+'_'+Math.round(p[i*3+2]*500);for(let i=0;i<N;i++){const k=key(i),a=m.get(k);a?a.push(i):m.set(k,[i])}
  for(const a of m.values())for(const i of a){let x=0,y=0,z=0;const X=F[i*3],Y=F[i*3+1],Z=F[i*3+2];for(const j of a){const u=F[j*3],v=F[j*3+1],w=F[j*3+2];if(X*u+Y*v+Z*w>c){x+=u;y+=v;z+=w}}const l=Math.hypot(x,y,z)||1;n[i*3]=x/l;n[i*3+1]=y/l;n[i*3+2]=z/l}}
// çarpma noktasındaki sac içeri göçer (base: ilk konumlar; yerel koordinat)
export function crumple(g,base,lx,ly,lz,dx,dz,k){const p=g.attributes.position,c=g.attributes.color,R=.45+k*.75,D=Math.min(.42,.05+k*.42);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=Math.hypot(x-lx,(y-ly)*.8,z-lz);if(q<R){const f=1-q/R,w=f*f*(3-2*f)*(1+.35*Math.sin(x*19+z*13+y*17)),b=i*3;let X=x+dx*D*w,Z=z+dz*D*w;const ox=X-base[b],oz=Z-base[b+2],m=Math.hypot(ox,oz);if(m>.55){X=base[b]+ox*.55/m;Z=base[b+2]+oz*.55/m}p.setXYZ(i,X,y-Math.abs(D)*w*.12,Z);if(f>.35){const s=1-.5*Math.min(1,f*k*1.7);c.setXYZ(i,c.getX(i)*s,c.getY(i)*s,c.getZ(i)*s)}}}
  p.needsUpdate=c.needsUpdate=true;smoothNormals(p.array,g.attributes.normal.array);g.attributes.normal.needsUpdate=true}
// Ortak malzeme: gece ışığı, kar, ıslaklık, lambalar; ex koduna göre gökyüzü yansıması (boya, cam, krom); det: yüzey dokusu
const ENV=`vec3 envSky(vec3 r){vec3 s=mix(uHor*1.05,uTop,smoothstep(0.,.65,r.y)),g=uHor*vec3(.17,.17,.15)*(1.+max(0.,1.+r.y*2.)*.5);
#if defined(LITE)||!defined(EXC)
float hl=.035+.03*sin(r.x*11.)*sin(r.z*9.+1.);
#else
float q=r.x/(abs(r.x)+abs(r.z)+1e-3),hl=.01;if(r.y<.3&&r.y>-.05){vec4 t=textureLod(uN,vec2((r.z<0.?2.-q:q)*.75+(cameraPosition.x+cameraPosition.z)*.003,.37),1.);hl+=.17*smoothstep(.2,.85,t.g)+.05*t.r;g=mix(g,uHor*vec3(.1,.125,.08),smoothstep(-.02,.02,r.y));}
#endif
#ifndef LITE
s=mix(s,vec3(dot(s,vec3(.3,.6,.1)))*1.25,.3+.5*smoothstep(.42,.7,textureLod(uN,r.xz/(abs(r.y)+.5)*.22,2.).g));
#endif
return mix(g,s,smoothstep(-.03,.03,r.y-hl));}\n`;
// cam üstünde yağmur damlaları: xy eğim, z örtü. p cam yüzeyi (m), w ıslaklık
const DROP=`vec3 drops(vec2 p,float w){vec2 q=p*36.,c=floor(q);vec4 h=textureLod(uN,(c*vec2(7.,11.)+.5)/256.,0.);float k=textureLod(uN,(c*vec2(13.,5.)+99.5)/256.,0.).r,r=mix(.14,.36,h.b);vec2 d=(fract(q)-.5-(vec2(h.r,k)-.5)*.3)*vec2(1.,.8);return vec3(d/r,1.)*smoothstep(r,r*.7,length(d))*step(1.-w*.55,h.r);}\n`;
// camda biriken kar: silecek yayının dışı uPile.x, içi uPile.y; altta ve kenarda daha kalın. f: ön cam mı, t: camın boyundaki yer
const PILE=`float pileGlass(vec3 l,float f,float t){float o=1.;if(f>.5)for(int i=0;i<2;i++){vec2 d=vec2((i==0?.52:-.08)-l.x,(l.z-.935)*1.785);float n=atan(d.y,d.x);o=min(o,max(smoothstep(.555,.59,length(d)),max(smoothstep(.09,.02,n),smoothstep(1.58,1.64,n))));}
  float e=max(smoothstep(.3,0.,t),smoothstep(.45,.72,abs(l.x))),k=mix(uPile.y,uPile.x,o)*1.5+e*.35*uPile.x-(texture2D(uN,l.xz*.7).b*.6+texture2D(uN,l.xz*3.1).g*.45);return smoothstep(.05,.3,k)*.97;}\n`;
const SURF='vec3 an=abs(normal);vL=vec3(an.x>.6?position.z:position.x,an.y>.9?position.z:position.y*1.35,position.y);';
// arabanın içinden görünen cam yüzü: üstte koyu bant, damla, kir ve güneşte parlayan toz. Dış camla aynı köşe tamponlarını kullanır
export const innerMat=()=>new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:U,vertexColors:true,
  vertexShader:`varying vec3 vL,vP,vN;varying float vT,vF;void main(){${SURF}vF=step(.25,an.z)*step(0.,position.z);vT=color.r*step(.25,an.z);vP=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vN=-mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:(FX.lite?'#define LITE\n':'')+`uniform sampler2D uN;uniform vec3 uHor,uTop,uSun,uSC;uniform vec4 uWipe;uniform vec2 uPile;uniform float uWet,uSnow,uNight,uDirt,uEnv;varying vec3 vL,vP,vN;varying float vT,vF;
  // silecek: uWipe = geçen süre, periyot, gidiş-dönüş süresi, açık mı. Lastiğin geçtiği yer temizlenir, sonra yeniden damlalanır (rig.js'deki mille aynı eksenler)
  float wiped(){float s=9.;if(uWipe.w>.5&&vF>.5)for(int i=0;i<2;i++){vec2 d=vec2((i==0?.52:-.08)-vL.x,(vL.z-.935)*1.785);float r=length(d),n=(atan(d.y,d.x)-.06)/1.54;if(r<.1||r>.575||n<0.||n>1.)continue;
    float x=acos(1.-2.*n)/3.1416*uWipe.z*.5,a=uWipe.x-uWipe.z+x,b=uWipe.x-x;s=min(s,a>=0.?a:b>=0.?b:uWipe.x+uWipe.y-uWipe.z+x);}return clamp(s/2.6,0.,1.);}
  ${DROP}${PILE}void main(){vec3 V=normalize(vP);float f=pow(1.-abs(dot(V,normalize(vN))),4.),b=smoothstep(.86,1.,vT)*.55,a=.025+.12*f;float wp=wiped();vec3 c=mix(uHor,uTop,.4)*.35*uEnv*a*(1.-b)+vec3(.012,.03,.028)*b;a+=b;
  #ifndef LITE
  if(uDirt>.15){vec4 n=texture2D(uN,vL.xy*1.7);float d=(uDirt-.15)*1.2*(.25*n.b+.5*smoothstep(.5,.8,n.g)+.35*smoothstep(.8,.95,texture2D(uN,vL.yx*.8).r))*.5;c+=(uHor*.3+uSC*pow(max(dot(V,uSun),0.),6.)*.8*(1.-uNight))*uEnv*vec3(1.,.93,.8)*d;a+=d;}
  #endif
  if(uWet>.05){vec3 q=drops(vL.xy,uWet*(1.-uSnow)*.75*wp);float l=q.z*.5*smoothstep(0.,.12,wp);c+=mix(uHor*.95,uHor*.12,smoothstep(-.7,.8,q.y))*uEnv*l;a+=l;}
  if(uSnow>.05){float l=uSnow*wp*vF*.75*smoothstep(.45,.7,texture2D(uN,vL.xy*2.3).g+wp*.25);c+=uHor*.9*uEnv*l;a+=l;}
  if(uPile.x+uPile.y>.02&&(vF>.5||vT>0.)){float l=pileGlass(vL,vF,vT);c=mix(c,uHor*uEnv*(.5+.25*texture2D(uN,vL.xz*2.).b),l);a=mix(a,1.,l);}
  a=min(a,1.);gl_FragColor=vec4(c/a,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
export const innerGlass=(g,m)=>{const n=g.userData.glass,o=new T.BufferGeometry();if(n===undefined)return null;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.boundingSphere=g.boundingSphere;o.setDrawRange(n,g.attributes.aEx.count-n);const w=new T.Mesh(o,m);w.renderOrder=3;return w};
// katmanlar: 0 çim, 1 yapraklı çim, 2 katmanlı kaya, 3 kaya, 4 asfalt, 5 taşlı toprak, 6 çakıl, 7 sıva/beton, 8 kiremit
const TA=`
#ifdef LITE
#define two(a,b,k) (a)
#else
#define two(a,b,k) mix(a,b,k)
#endif
uniform sampler2DArray uTA;vec4 ta(vec2 u,float l){vec4 c=texture(uTA,vec3(u,l));return vec4(c.rgb/.22,c.a);}
vec4 tw(vec3 p,vec3 n,float s,float l){float w=smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+1e-4));return w<.01?ta(p.xy/s,l):w>.99?ta(p.zy/s,l):mix(ta(p.xy/s,l),ta(p.zy/s,l),w);} // iki yönlü duvar izdüşümü
vec3 bmp(vec3 n,vec3 p,float h,float k){vec3 X=dFdx(p),Y=dFdy(p),a=cross(Y,n),b=cross(n,X);k*=smoothstep(130.,40.,length(p));float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(abs(d)*n-g*k);}\n`;
const NRM=(h,k)=>`
#ifndef LITE
if(dist<130.){normal=bmp(normal,-vViewPosition,${h},${k});wN=normalize((vec4(normal,0.)*viewMatrix).xyz);}
#endif
`;
const TAN=`vec2 tn=normalize(vec2(-wN.z,wN.x)+1e-5);`;
const DET={
 ground:`{float st=smoothstep(.86,.62,wN.y),n1=texture2D(uN,vW.xz/64.).b,n2=texture2D(uN,vW.xz/32.+.37).g,far=1./(1.+dist*.02);vec2 uv=vW.xz;
   vec4 a=two(ta(uv/4.,0.),ta(uv.yx/16.+.2,0.),.45);float lk=vG.x+(n2-.5)*.8,dk=smoothstep(.42,.62,vG.y+(n1-.5)*.7+(n2-.5)*.4);
   if(lk>.1){vec4 lf=two(ta(uv/4.+.3,1.),ta(uv.yx/16.,1.),.4);a=mix(a,lf,smoothstep(.3,.7,lk+(lf.a-a.a)*.3));}
   if(dk>.01)a=mix(a,ta(uv/4.+.6,5.),dk);if(st>.01){a=mix(a,two(tw(vW,wN,8.,3.),tw(vW,wN,16.,2.),.5),st);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.98,.9),st);}
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,.1+.9*far)*(.74+.52*n2)*mix(vec3(1.),vec3(1.14,1.02,.8),smoothstep(.45,.8,n1)*.7*(1.-st));
   if(vW.y<1.2){float sw=.16*sin(uTime*.7+n2*9.),sh=vW.y-.12-sw,wd=max(0.,-vW.y);diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.7,sh));diffuseColor.rgb=mix(vec3(.012,.075,.1),diffuseColor.rgb,exp(-wd*vec3(.75,.3,.26)));
     float fm=texture2D(uN,uv/8.+vec2(uTime*.012,sw*.1)).g*.6+n2*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88),max(smoothstep(.16,.03,abs(sh)),smoothstep(-1.5,-.1,sh)*step(sh,0.)*smoothstep(.5,.64,fm))*.85);}
   ${NRM('a.a','(.05+.12*st)*far')}}`,
 road:`{vec4 b=texture2D(uN,vW.xz/16.),c=texture2D(uN,vW.zx/8.);float far=1./(1.+dist*.02),gv=step(.012,vColor.r-vColor.b)*step(vColor.r,.36),cy=step(.36,vColor.r);
   vec4 a=two(ta(vW.xz/2.,4.),ta(vW.zx/8.+.4,4.),.35);if(gv>.5)a=two(ta(vW.xz/2.,6.),ta(vW.xz/4.,5.),b.g);if(cy>.5){a=ta(vW.xz/4.,7.);vec2 j=abs(fract(vW.xz/1.)-.5);a.rgb*=1.-.35*smoothstep(.475,.49,max(j.x,j.y))*far;}
   float co=step(.018,vColor.b-vColor.r)*(1.-cy);if(co>.5){vec2 q=vW.xz/vec2(.25,.16);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),c0=floor(q);float jn=smoothstep(.36,.48,max(f.x,f.y)),fd=smoothstep(55.,8.,dist);a.a=mix(.5,1.-jn,fd);a.rgb=mix(vec3(.92),vec3(.8+.4*fract(sin(dot(c0,vec2(12.99,78.23)))*4375.5))*(1.-.6*jn),fd)*mix(vec3(1.),a.rgb,.4);diffuseColor.rgb*=vec3(1.08,1.,.82);} // arnavut kaldırımı
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,.3+.7*far)*(.8+.4*b.g);diffuseColor.rgb*=1.-(1.-gv)*(1.-cy)*(1.-co)*.5*c.a*smoothstep(.52,.72,b.b)*far;
   // asfalt: mıcır taneleri, ziftle kapatılmış çatlaklar, ton değişimleri
   {float as=(1.-gv)*(1.-cy)*(1.-co),gr=texture2D(uN,vW.xz*2.).g,k=texture2D(uN,vW.zx/32.).b;diffuseColor.rgb*=1.+as*((gr-.5)*.9*smoothstep(26.,4.,dist)+(k-.5)*.5);diffuseColor.rgb*=1.-as*.6*far*smoothstep(.016,.004,abs(c.b-.5))*smoothstep(.5,.6,b.g);}
   ${NRM('a.a','(gv>.5||co>.5?.03:.012)*far*(1.-uWet*.6)')}wetM=smoothstep(.32,.62,b.g)*.75+.25;}`,
 line:`{vec4 a=ta(vW.xz/2.,4.),b=texture2D(uN,vW.xz/16.+.2);diffuseColor.rgb*=.8+.2*a.rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075)*a.rgb,smoothstep(.42,.75,(1.-a.a)*.55+b.g*.5)*.8);}`,
 stat:`{${TAN}float fl=step(.8,abs(wN.y)),rf=step(.3,wN.y)*(1.-fl);vec2 us=fl>.5?vW.xz:vec2(dot(vW.xz,tn),vW.y*(1.+.45*rf));float b=texture2D(uN,us/16.).g,far=1./(1.+dist*.02);vec4 a=rf>.5?ta(us/4.,8.):ta(us/4.,7.);
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,.35+.65*far)*(.8+.4*b);${NRM('a.a','(vEx>9.5&&vEx<12.5?0.:rf>.5?.06:.008)*far')}}`,
 // yoldaki kar: vS = (şerit içi konum, dış kenara uzaklık, birikinti payı). Teker yolları aşınmış, kenarlar kalın, taze izler ezik
 snow:`{vec4 a=texture2D(uN,vW.xz/16.),b=texture2D(uN,vW.zx/4.);float far=1./(1.+dist*.02),l=mod(vS.x,3.5),w=min(abs(l-1.),abs(l-2.5)),nz=a.b*.65+b.g*.35;
   float ed=clamp(max(smoothstep(1.1,.1,vS.y+(b.b-.5)*.5),vS.z),0.,1.),tr=smoothstep(.52,.14,w+(a.g-.5)*.3)*(1.-ed),th=mix(.66+(nz-.5)*1.5,1.15+(b.g-.5)*.3,ed)-tr*.46-(1.-uSnow)*1.2-max(0.,-vS.z)*(1.5+b.g);
   #ifndef LITE
   th+=(texture2D(uN,vW.xz/1.).g-.5)*.22*far;
   #endif
   th-=tk*mix(.95,.55,ed);diffuseColor.a=smoothstep(.22,.62,th)*mix(.9,1.,ed);if(diffuseColor.a<.02)discard;
   diffuseColor.rgb=mix(vec3(.42,.45,.49),vec3(.84,.885,.94),smoothstep(.3,.85,th));${NRM('clamp(th,0.,1.3)','.035*far')}}`,
 rock:`{float fl=smoothstep(.7,.95,wN.y),n2=texture2D(uN,vW.xz/16.).g,far=1./(1.+dist*.012);vec4 a=two(tw(vW,wN,8.,2.),tw(vW,wN,4.,3.),.35+.4*(n2-.5)),g=ta(vW.xz/4.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),a.rgb,.15+.85*far),vec3(.12,.135,.05)*g.rgb,fl*smoothstep(.3,.6,n2+g.a*.3))*(.72+.5*n2);${NRM('a.a','.22*far')}}`};
export function mat({lamp=false,transparent=lamp,snow=1,ex=true,sway=0,wet=0,det='',leaf=false,cls=T.MeshLambertMaterial,...o}={}){
  const TK=/ground|road|snow/.test(det),m=new cls({vertexColors:true,transparent,...o});const u=m.userData={uLamp:{value:new T.Vector4()},uPaint:{value:new T.Color(1,1,1)},uRev:{value:0},uOwn:{value:0}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(lamp)Object.assign(s.uniforms,u);
    s.vertexShader='uniform float uTime;\n'+(sway?'uniform vec4 uCar;\n':'')+(ex?'attribute float aEx;varying float vEx;\n':'')+(lamp?'varying vec3 vL;varying float vZ;\n':'')+(det?'varying vec3 vW;\n':'')+(det==='ground'?'attribute vec2 aG;varying vec2 vG;\n':'')+(det==='snow'?'attribute vec3 aS;varying vec3 vS;uniform float uSnow;\n':'')+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(lamp?'if(aEx>14.5)objectNormal+=vec3(abs(normal.z)>.25?position.x*.4:0.,(color.r-.5)*.28,abs(normal.x)>.6?position.z*.14:0.);\n':'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(lamp?`{${SURF}vZ=position.z;}`:'')+(det==='ground'?'vG=aG;':'')+(det==='snow'?'vS=aS;transformed.y+=max(0.,aS.z)*.24*uSnow;':'')+(ex?'vEx=aEx;':'')+(sway?`{float sw=max(0.,position.y-.4)*${sway.toFixed(3)};
      #ifdef USE_INSTANCING
      float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.17;
      #else
      float ph=0.;
      #endif
      transformed.x+=sin(uTime*1.3+ph)*sw;transformed.z+=cos(uTime*1.1+ph)*sw*.6;}
      #ifdef USE_INSTANCING
      {vec2 cp=(modelMatrix*instanceMatrix[3]).xz-uCar.xy;if(abs(cp.x*uCar.w-cp.y*uCar.z)<1.05&&abs(cp.x*uCar.z+cp.y*uCar.w)<2.75)transformed.y*=.06;} // arabanın altındaki ot yatar, kabine girmez
      #endif
      `:'')
      // 64 m'de bir sarılır: dokular uzak konumda da keskin kalır
      +(det?'vW=mat3(modelMatrix)*transformed+vec3(mod(modelMatrix[3].x,64.),modelMatrix[3].y,mod(modelMatrix[3].z,64.));':''));
    s.fragmentShader=(FX.lite?'#define LITE\n':'')+(ex?'#define EXC\n':'')+'uniform float uNight,uSnow,uWet,uTime,uEnv;uniform vec3 uTop,uHor,uSun,uSC;uniform sampler2D uN;\n'+(ex?'varying float vEx;\n':'')+(det?'varying vec3 vW;\n'+TA:'')+(det==='ground'?'varying vec2 vG;\n':'')+(det==='snow'?'varying vec3 vS;\n':'')+(TK?'uniform sampler2D uTrail;\n':'')+(lamp?'uniform vec4 uLamp;uniform vec3 uPaint;uniform float uRev,uOwn;uniform vec2 uPile;varying vec3 vL;varying float vZ;\n'+DROP+PILE:'')+ENV+s.fragmentShader
      .replace('#include <alphatest_fragment>',leaf?`{vec2 t=vMapUv*vec2(textureSize(map,0));float l=.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t))));diffuseColor.a*=1.+max(0.,l)*.38;${sway?`if(vMapUv.y<.5||vMapUv.x<.5||vMapUv.x>.75){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));vec2 cu=fract(vMapUv*vec2(4.,2.)),ce=min(cu,1.-cu);diffuseColor.a*=mix(smoothstep(.06,.32,abs(dot(fn,normalize(vViewPosition)))),1.,clamp(l*.5-.75,0.,1.))*step(.8*exp2(max(l,0.))*4./float(textureSize(map,0).x),min(ce.x,ce.y));}`:''}}
        #include <alphatest_fragment>`:'#include <alphatest_fragment>')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${leaf?'normal=normalize(vNormal+viewMatrix[1].xyz*.35);':''}
        vec3 wN=(vec4(normal,0.)*viewMatrix).xyz;float upN=wN.y,wetM=1.,dist=length(vViewPosition),dust=0.,flk=0.,tk=0.;${TK?'if(uSnow>.05&&dist<30.)tk=texture2D(uTrail,vW.xz/64.).r*smoothstep(29.,22.,dist);':''}
        ${ex&&lamp?`if(vEx>14.5)diffuseColor.rgb=vec3(.03,.046,.04);else if(vEx>4.5&&vEx<5.5){diffuseColor.rgb*=uPaint;
        #ifndef LITE
        if(dist<45.&&vL.z<.72){vec4 nz=texture2D(uN,vL.xy*.9);dust=smoothstep(.72,.2,vL.z)*(.12+.6*nz.b*nz.g)*(1.-.5*uWet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.125),dust);}if(dist<9.)flk=smoothstep(.7,.95,texture2D(uN,vL.xy*4.).r)*(1.-dust);
        #endif
        }`:ex?'if(vEx>14.5)diffuseColor.rgb=vec3(.03,.046,.04);':''}
        ${ex?'if(vEx>11.5&&vEx<12.5)diffuseColor.rgb=mix(vec3(.02,.028,.035),diffuseColor.rgb,uNight);':''}
        ${DET[det]||''}
        ${wet?`diffuseColor.rgb*=1.-uWet*${wet.toFixed(2)};`:''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),uSnow*${det==='road'?`mix(${snow.toFixed(2)},.95,smoothstep(.012,.03,abs(vColor.r-vColor.b)))`:snow.toFixed(2)}*smoothstep(.35,.8,upN)*(1.-tk*.5)${ex?'*(vEx>5.5&&vEx<7.5?0.:1.)':''}${leaf?'*(.35+.65*smoothstep(.35,.65,texture2D(uN,vMapUv*3.).g))':''});`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${ex?`{vec3 b=vColor.rgb;
        if((vEx>5.5&&vEx<6.5)||(vEx>11.5&&vEx<12.5))totalEmissiveRadiance+=b*uNight*.8;
        else if(vEx>6.5&&vEx<7.5)totalEmissiveRadiance+=b;
        else if(vEx>7.5&&vEx<8.5)totalEmissiveRadiance+=vec3(1.,.55,.05)*step(.5,fract(uTime*1.4))*1.6;
        else if(vEx>12.5&&vEx<13.5)totalEmissiveRadiance+=vec3(.05,.2,1.)*step(.5,fract(uTime*2.3))*step(.35,fract(uTime*9.2))*4.;
        else if(vEx>13.5&&vEx<14.5)totalEmissiveRadiance+=vec3(1.,.04,.03)*step(fract(uTime*2.3),.5)*step(.35,fract(uTime*9.2))*4.;
        ${lamp?`else if(vEx>.5&&vEx<1.5)totalEmissiveRadiance+=vec3(1.,.95,.8)*uLamp.x*1.6;
        else if(vEx>1.5&&vEx<2.5)totalEmissiveRadiance+=vec3(1.,.04,.02)*uLamp.y*1.5;
        else if(vEx>2.5&&vEx<3.5)totalEmissiveRadiance+=vec3(1.,.42,.02)*uLamp.z*1.8;
        else if(vEx>3.5&&vEx<4.5)totalEmissiveRadiance+=vec3(1.,.42,.02)*uLamp.w*1.8;
        else if(vEx>8.5&&vEx<9.5)totalEmissiveRadiance+=vec3(1.)*uRev*1.5;`:''}}`:''}`)
      .replace('#include <opaque_fragment>',(ex||wet?`{vec3 vv=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz),rr=reflect(-vv,wN);float nv=clamp(dot(wN,vv),0.,1.),fr=pow(1.-nv,5.),k=0.,sh=0.;
        ${ex?`if(vEx>4.5&&vEx<5.5){k=(.06+.62*fr)*(1.-dust);sh=1.-dust;outgoingLight*=.88+.2*nv;outgoingLight+=diffuseColor.rgb*uSC*flk*pow(max(dot(rr,uSun),0.),5.)*1.4*(1.-uNight)*uEnv;}else if((vEx>9.5&&vEx<10.5)||vEx>14.5||(vEx>11.5&&vEx<12.5)){k=.13+.8*fr;sh=1.;${det==='stat'?'rr=normalize(rr+(texture2D(uN,vec2(vW.x+vW.z,vW.y)*.21).gbr-.5)*vec3(.12,.1,.12));':''}}else if(vEx>10.5&&vEx<11.5){k=.68+.28*fr;sh=1.;}else if((vEx>.5&&vEx<4.5)||(vEx>8.5&&vEx<9.5)){k=.14+.5*fr;sh=.6;}
        k*=1.-uSnow*${snow.toFixed(2)}*smoothstep(.35,.8,upN);`:`k=uWet*(1.-uSnow)*wetM*(.05+.75*fr);sh=k;`}
        ${lamp?`if(vEx>14.5){k=.2+.75*pow(1.-nv,4.);float sn=uSnow*${snow.toFixed(2)}*smoothstep(.35,.8,upN),w=uWet*(1.-uSnow),bn=smoothstep(.82,1.,vColor.r),a=.3+.45*bn;a=mix(a,1.,sn*.85);outgoingLight*=1.-.6*bn;k*=1.-sn;
          #ifndef LITE
          if(w>.05&&dist<14.){vec3 q=drops(vL.xy,w*smoothstep(14.,6.,dist));rr=normalize(rr-vec3(0.,q.y*1.3,0.)*q.z);k=mix(k,.6,q.z*.8);}
          #endif
          float sd=max(dot(rr,uSun),0.),gl=(pow(sd,520.)*4.+pow(sd,30.)*.07)*(1.-uNight)*uEnv;vec3 c=outgoingLight*a*(1.-k)+envSky(rr)*k*uEnv+uSC*gl;diffuseColor.a=min(1.,a+(1.-a)*k+gl*.5);outgoingLight=c/diffuseColor.a;k=0.;
          if(uOwn>.5&&abs(wN.y)>.3){float l=pileGlass(vL,step(0.,vZ),vColor.r);outgoingLight=mix(outgoingLight,(uHor*.75+uSC*.12*max(uSun.y,0.))*uEnv,l);diffuseColor.a=mix(diffuseColor.a,1.,l);}}`:''}if(k>.002){float sd=max(dot(rr,uSun),0.);outgoingLight=outgoingLight*(1.-k)+(envSky(rr)*k+uSC*(pow(sd,420.)*3.+pow(sd,36.)*.09)*sh*(1.-uNight))*uEnv;}}\n`:'')+'#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>[lamp,snow,ex,sway,wet,det,leaf,FX.lite].join();
  return m}
export {T,V};
