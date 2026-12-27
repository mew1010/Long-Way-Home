import * as T from '../lib/three.module.js';
import {surface,UV,arr,texLite} from './tex.js';
export const U={uCar:{value:new T.Vector4(1e9,0,0,1)},uNight:{value:0},uSnow:{value:0},uWet:{value:0},uRain:{value:0},uFog:{value:0},uTime:{value:0},uSpeed:{value:0},uEnv:{value:1},uTop:{value:null},uHor:{value:null},uSun:{value:null},uSC:{value:null},uN:{value:null},uDirt:{value:0},uTrail:{value:null},uWipe:{value:new T.Vector4(99,9,1,0)},uPile:{value:new T.Vector2()},uTA:arr,uPBR:{value:null},uReflTex:{value:null},uReflMat:{value:new T.Matrix4()},uReflPlane:{value:new T.Vector4(0,1,0,0)},uPlanarAmt:{value:0},uBloom:{value:0},uPlow0:{value:new T.Vector4(0,0,0,0)},uPlow1:{value:new T.Vector4(0,0,0,0)}};
if(typeof document!=='undefined')U.uN.value=surface();
// düşük kalite bayrağı: gölgelendiriciler LITE ile derlenir (Lambert, kabartma ve PBR yok), dokular yarıya iner
export const FX={lite:false};
export const setLite=v=>{FX.lite=!!v;texLite(FX.lite)};
// renge göre malzeme: 10 cam, 11 krom, 12 gece yanan pencere
const MT={'#22303c':10,'#53697a':10,'#5b7182':10,'#c9ced4':11,'#aeb4bb':11,'#ffd98a':12,'#3a4652':12};
// Üçgen biriktirici. ex: 0 düz, 1 far, 2 stop, 3 sol sinyal, 4 sağ sinyal, 5 boya, 6 gece yanan, 7 hep yanan, 8 çakar, 9 geri vites, 10 koyu cam, 11 krom, 12 bina penceresi, 13/14 çakar, 15 saydam cam, 16 tavan boyası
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
  limb(a,b,r0,r1,n,col){_c.set(col);const d=b.clone().sub(a),L=d.length();d.normalize();const x=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0);x.cross(d).normalize();const z=d.clone().cross(x),q=UV.bark,h=Math.min(1,L/2.4),o=n>>1; // o: aynalama köşesi, tek n'de iki köşe aynı u'ya düşmesin
    const P=i=>{const t=i/n*6.2832,m=x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z,Math.sin(t));return[m,a.clone().addScaledVector(m,r0),b.clone().addScaledVector(m,r1),q[0]+(q[2]-q[0])*(i<o?1-i/o:(i-o)/(n-o))]};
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
// Ortak malzeme: PBR normal+roughness+AO, PMREM ortam yansıması, ıslak yolda düzlemsel yansıma, gece ışığı, kar ve lambalar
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
// arabanın içinden görünen cam yüzü: üstte koyu bant, hızla akan yağmur damlaları + iz, far kırılması, silecek yayı ve eriyen kar. Dış camla aynı köşe tamponlarını kullanır
export const innerMat=()=>new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:U,vertexColors:true,
  vertexShader:`varying vec3 vL,vP,vN;varying float vT,vF;void main(){${SURF}vF=step(.25,an.z)*step(0.,position.z);vT=color.r*step(.25,an.z);vP=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;vN=-mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:(FX.lite?'#define LITE\n':'')+`uniform sampler2D uN;uniform vec3 uHor,uTop,uSun,uSC;uniform vec4 uWipe;uniform vec2 uPile;uniform float uWet,uRain,uSnow,uNight,uDirt,uEnv,uTime,uSpeed;varying vec3 vL,vP,vN;varying float vT,vF;
  // silecek: uWipe = geçen süre, periyot, gidiş-dönüş süresi, açık mı. x: temizlenme sonrası süre (0..1), y: süpürme dış yayındaki su birikme çizgisi
  vec2 wipedInfo(){float s=9.,arcEdge=0.;if(vF>.5){for(int i=0;i<2;i++){vec2 d=vec2((i==0?.52:-.08)-vL.x,(vL.z-.935)*1.785);float r=length(d),n=(atan(d.y,d.x)-.06)/1.54;
    if(n>-.03&&n<1.03)arcEdge=max(arcEdge,smoothstep(.026,0.,abs(r-.572))*step(0.,n)*step(n,1.));
    if(uWipe.w>.5&&r>=.1&&r<=.575&&n>=0.&&n<=1.){float x=acos(1.-2.*n)/3.1416*uWipe.z*.5,a=uWipe.x-uWipe.z+x,b=uWipe.x-x;s=min(s,a>=0.?a:b>=0.?b:uWipe.x+uWipe.y-uWipe.z+x);}}}return vec2(clamp(s/2.8,0.,1.),arcEdge);}
  ${DROP}${PILE}
  #ifndef LITE
  // akan yağmur damlası + ince su izi (hızla ön camda yukarı, yan camda rüzgârla arkaya sürüklenir)
  vec3 flowDrops(vec2 uv,float dens,float spd,float t,float front){
    if(dens<.02)return vec3(0.);
    vec2 sc=front>.5?vec2(26.,10.5):vec2(10.5,24.);
    vec2 p=uv*sc;
    float dir=front>.5?mix(-1.,1.,smoothstep(7.,22.,spd)):-1.;
    float vy=mix(.38,1.45,smoothstep(2.,26.,spd))*dir;
    vec2 colId=front>.5?floor(vec2(p.x,0.)):floor(vec2(0.,p.y));
    vec4 hc=textureLod(uN,(colId*vec2(17.,31.)+.5)/256.,0.);
    if(front>.5)p.y-=t*vy*(.65+.7*hc.r)+hc.g*12.;else p.x-=t*vy*(.65+.7*hc.r)+hc.g*12.;
    vec2 id=floor(p),f=fract(p)-.5;
    vec4 h=textureLod(uN,(id*vec2(11.,23.)+.5)/256.,0.);
    if(h.r<1.-dens*.72)return vec3(0.);
    float wig=sin(((front>.5?uv.y:uv.x)*22.+h.b*6.28))*.14;
    float off=sin(t*(1.7+h.g*1.8)+h.b*6.28)*.16;
    vec2 dp=front>.5?(f-vec2((h.g-.5)*.42+wig,off))*vec2(1.,sc.x/sc.y):(f-vec2(off,(h.g-.5)*.42+wig))*vec2(sc.y/sc.x,1.);
    float rad=mix(.11,.19,h.a);
    float dropM=smoothstep(rad,rad*.45,length(dp));
    float behind=((front>.5?f.y:f.x)-off)*(-dir);
    float crossD=front>.5?abs(dp.x):abs(dp.y);
    float trail=smoothstep(rad*.46,rad*.08,crossD)*smoothstep(0.,.05,behind)*smoothstep(.62,.02,behind)*.36;
    float m=max(dropM,trail);
    vec2 nrm=mix(front>.5?vec2(dp.x*.35,0.):vec2(0.,dp.y*.35),dp/max(rad,.04),dropM);
    return vec3(nrm,m);
  }
  // karda sıcak cama düşüp eriyen kar tanesi (beyaz buz çekirdeği -> eriyen şeffaf damla)
  vec4 meltSnow(vec2 uv,float amt,float t){
    if(amt<.02)return vec4(0.);
    vec2 q=uv*26.,id=floor(q),f=fract(q)-.5;
    vec4 h=textureLod(uN,(id*vec2(19.,13.)+.5)/256.,0.);
    if(h.r<1.-amt*.62)return vec4(0.);
    float life=fract(t*(.18+.16*h.g)+h.b); // 0..0.38 taze kar, 0.38..0.88 eriyip damla olur, 0.88..1 kayar
    vec2 p=f-(vec2(h.g,h.a)-.5)*.38;p.y+=max(0.,life-.45)*.35;
    float r=length(p),ang=atan(p.y,p.x)+h.b*6.28;
    float icyR=mix(.22,.07,smoothstep(.2,.7,life))*(.82+.18*cos(ang*6.));
    float wetR=mix(.16,.24,smoothstep(.25,.75,life))*smoothstep(1.,.82,life);
    float ice=smoothstep(icyR,icyR*.25,r)*(1.-smoothstep(.35,.72,life));
    float wet=smoothstep(wetR,wetR*.52,r)*smoothstep(.18,.48,life);
    return vec4(p/max(wetR,.05),wet,ice);
  }
  #endif
  void main(){vec3 V=normalize(vP);float f=pow(max(0.,1.-abs(dot(V,normalize(vN)))),4.),b=smoothstep(.86,1.,vT)*.55,a=.022+.11*f;
    vec2 wi=wipedInfo();float wp=wi.x,arcEdge=wi.y;
    vec3 c=mix(uHor,uTop,.4)*.35*uEnv*a*(1.-b)+vec3(.012,.03,.028)*b;a+=b;
    #ifndef LITE
    if(uDirt>.15){vec4 n=texture2D(uN,vL.xy*1.7);float d=(uDirt-.15)*1.2*(.25*n.b+.5*smoothstep(.5,.8,n.g)+.35*smoothstep(.8,.95,texture2D(uN,vL.yx*.8).r))*.5;c+=(uHor*.3+uSC*pow(max(dot(V,uSun),0.),6.)*.8*(1.-uNight))*uEnv*vec3(1.,.93,.8)*d;a+=d;}
    #endif
    float rainAmt=max(uRain,uWet*(1.-uSnow)*.72);
    if(rainAmt>.04){
      float clearK=smoothstep(.02,.16,wp);
      vec2 spUv=vF>.5?vL.xy:vec2(vL.x-uTime*min(uSpeed,25.)*.01,vL.y);
      vec3 q=drops(spUv*1.35+vec2(0.,-uTime*.003),rainAmt*.78*wp);
      #ifndef LITE
      vec3 fl=flowDrops(vL.xy,rainAmt*smoothstep(.05,.32,wp),uSpeed,uTime,vF);
      vec3 q2=drops(spUv*2.15+vec2(.37,-uTime*.002),rainAmt*.52*wp);
      float dm=clamp(max(max(q.z*.85,fl.z),q2.z*.65)*clearK,0.,1.);
      vec2 dn=fl.z>q.z*.85?fl.xy:(q.z*.85>=q2.z*.65?q.xy:q2.xy);
      // silecek geçtikten hemen sonraki ince buğu şeridi ve yay kenarı su çizgisi
      float smear=vF>.5&&uWipe.w>.5?exp(-wp*14.)*.11*rainAmt:0.;
      float ridge=arcEdge*rainAmt*.34;
      // saydam su damlası mercek kırılması: kara benek değil, parlak kenar + gök/far parlaması
      float rimK=smoothstep(.35,.95,length(dn));
      float lensHi=smoothstep(.12,.88,dn.y),spec=smoothstep(.72,.98,1.-length(dn-vec2(-.22,-.32)));
      vec3 refrDay=mix(uHor*.58,uHor*1.18+vec3(.14),lensHi*.75+rimK*.25)+mix(vec3(.92),uSC,.5)*spec*.78*(1.-uNight);
      vec3 refrNight=vec3(.09,.12,.17)*(1.-lensHi)+vec3(1.,.88,.66)*(.62*lensHi+.88*spec)+vec3(.65,.82,1.)*rimK*.22;
      vec3 dropCol=mix(refrDay,refrNight,uNight)*uEnv;
      float da=dm*mix(.34,.52,rimK*.5+spec*.5+uNight*.25);
      float l=da+ridge*.32+smear;
      c+=dropCol*da+(uHor*.85+vec3(.7,.58,.42)*uNight)*uEnv*(ridge*.32+smear);
      a+=l;
      #else
      float l=q.z*.45*clearK;vec3 rim=mix(uHor*.95,uHor*.4,smoothstep(-.7,.8,q.y))+vec3(.35,.26,.16)*uNight*smoothstep(.35,.9,q.y);c+=rim*uEnv*l;a+=l;
      #endif
    }
    if(uSnow>.05){
      #ifndef LITE
      vec4 ms=meltSnow(vL.xy,uSnow*smoothstep(.02,.22,wp)*mix(.45,1.,vF),uTime);
      vec3 iceCol=mix(uHor*1.05,vec3(.7,.78,.92),.35)*uEnv;
      vec3 meltCol=mix(uHor*.75,vec3(.95,.85,.68),uNight*.7)*uEnv;
      c+=iceCol*ms.w*.78+meltCol*ms.z*.48*smoothstep(-.4,.8,ms.y);
      a+=ms.w*.72+ms.z*.42;
      #else
      float l=uSnow*wp*vF*.7*smoothstep(.45,.7,texture2D(uN,vL.xy*2.3).g+wp*.25);c+=uHor*.9*uEnv*l;a+=l;
      #endif
    }
    if(uPile.x+uPile.y>.02&&(vF>.5||vT>0.)){float l=pileGlass(vL,vF,vT);c=mix(c,uHor*uEnv*(.5+.25*texture2D(uN,vL.xz*2.).b),l);a=mix(a,1.,l);}
    a=min(a,1.);gl_FragColor=vec4(c/a,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
export const innerGlass=(g,m)=>{const n=g.userData.glass,o=new T.BufferGeometry();if(n===undefined)return null;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.boundingSphere=g.boundingSphere;o.setDrawRange(n,g.attributes.aEx.count-n);const w=new T.Mesh(o,m);w.renderOrder=3;return w};
// katmanlar (uTA): 0 çim, 1 yapraklı çim, 2 katmanlı kaya, 3 kaya, 4 asfalt, 5 taşlı toprak, 6 çakıl, 7 sıva/beton, 8 kiremit
// prosedürel PBR (uPBR): 0 asfalt, 1 sıva/beton, 2 kar/buz, 3 galvaniz metal, 4 boya/deri, 5 su birikintisi & yağmur halkası
const TA=`
#ifdef LITE
#define two(a,b,k) (a)
#else
#define two(a,b,k) mix(a,b,k)
#endif
uniform sampler2DArray uTA;vec4 ta(vec2 u,float l){vec4 c=texture(uTA,vec3(u,l));return vec4(c.rgb/.22,c.a);}
vec4 tw(vec3 p,vec3 n,float s,float l){float w=smoothstep(.35,.65,abs(n.x)/(abs(n.x)+abs(n.z)+1e-4));return w<.01?ta(p.xy/s,l):w>.99?ta(p.zy/s,l):mix(ta(p.xy/s,l),ta(p.zy/s,l),w);} // iki yönlü duvar izdüşümü
vec3 bmp(vec3 n,vec3 p,float h,float k){vec3 X=dFdx(p),Y=dFdy(p),a=cross(Y,n),b=cross(n,X);k*=smoothstep(130.,40.,length(p));float d=dot(X,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b);return normalize(max(abs(d),1e-12)*n-g*k);}\n`;
const PBR_FN=`
#ifndef LITE
uniform sampler2DArray uPBR;
vec4 pbr(vec2 u,float l){return texture(uPBR,vec3(u,l));}
// dünya normaline analitik normal haritası bozulması uygular (dFdx 2x2 bloklaşması olmadan keskin mikro kabartma)
vec3 pertN(vec3 wn,vec2 g,float s){vec3 u=abs(wn.y)>.9?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),wn));vec3 v=cross(wn,u);return normalize(wn+(u*g.x+v*g.y)*s);}
// yağmur damlası halkaları (birikinti üstünde hareketli dalgacık; merkezde yumuşak sönümle siyah nokta oluşmaz)
vec2 rainRip(vec2 p,float t,float str){
  vec2 g=vec2(0.);if(str<.02)return g;
  vec4 r1=pbr(p*.9,5.),r2=pbr(p*1.45+vec2(.37,.61),5.);
  float ph1=fract(t*1.35+r1.b),ph2=fract(t*1.75+r2.b+.5);
  float w1=sin((1.-r1.a)*18.-ph1*14.)*exp(-ph1*3.2)*smoothstep(0.,.18,r1.a)*smoothstep(1.,.55,r1.a);
  float w2=sin((1.-r2.a)*18.-ph2*14.)*exp(-ph2*3.2)*smoothstep(0.,.18,r2.a)*smoothstep(1.,.55,r2.a);
  vec2 d1=fract(p*.9*8.)-.5,d2=fract((p*1.45+vec2(.37,.61))*8.)-.5;
  return ((d1/(length(d1)+.1))*w1+(d2/(length(d2)+.1))*w2*.7)*str;
}
#endif
`;
const NRM=(h,k)=>`
#ifndef LITE
if(dist<130.){normal=bmp(normal,-vViewPosition,${h},${k});wN=normalize((vec4(normal,0.)*viewMatrix).xyz);}
#endif
`;
const TAN=`vec2 tn=normalize(vec2(-wN.z,wN.x)+1e-5);`;
const DET={
 ground:`{float st=smoothstep(.86,.62,wN.y),n1=texture2D(uN,vW.xz/64.).b,n2=texture2D(uN,(mat2(.8,.6,-.6,.8)*vW.xz)/32.+.37).g,far=1./(1.+dist*.02);vec2 uv=vW.xz;
   vec4 a=two(ta(uv/4.,0.),ta(uv.yx/16.+.2,0.),.45);float lk=vG.x+(n2-.5)*.8,dk=smoothstep(.42,.62,vG.y+(n1-.5)*.7+(n2-.5)*.4);
   if(lk>.1){vec4 lf=two(ta(uv/4.+.3,1.),ta(uv.yx/16.,1.),.4);a=mix(a,lf,smoothstep(.3,.7,lk+(lf.a-a.a)*.3));}
   if(dk>.01)a=mix(a,ta(uv/4.+.6,5.),dk);if(st>.01){vec3 vr=vec3(vW.x*.8+vW.z*.6,vW.y,-vW.x*.6+vW.z*.8);a=mix(a,two(tw(vW,wN,8.,3.),tw(vr,wN,23.,2.),.5),st);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.98,.9),st);}
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,smoothstep(240.,24.,dist)*(.15+.85*far))*(.74+.52*n2)*mix(vec3(1.),vec3(1.14,1.02,.8),smoothstep(.45,.8,n1)*.7*(1.-st));
   if(vW.y<1.2){float sw=.16*sin(uTime*.7+n2*9.),sh=vW.y-.12-sw,wd=max(0.,-vW.y);diffuseColor.rgb*=mix(.55,1.,smoothstep(.0,.7,sh));diffuseColor.rgb=mix(vec3(.012,.075,.1),diffuseColor.rgb,exp(-wd*vec3(.75,.3,.26)));
     float fm=texture2D(uN,uv/8.+vec2(uTime*.012,sw*.1)).g*.6+n2*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88),max(smoothstep(.16,.03,abs(sh)),smoothstep(-1.5,-.1,sh)*step(sh,0.)*smoothstep(.5,.64,fm))*.85);}
   ${NRM('a.a','(.05+.12*st)*far')}
   #ifndef LITE
   if(dist<85.){vec4 pb=pbr(uv*.35,uSnow>.25?2.:1.);float sF=smoothstep(85.,18.,dist);wN=pertN(wN,(pb.xy-.5)*2.,.22*sF);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);pbrR=mix(.92,pb.b,.45+uSnow*.35);pbrAO*=mix(1.,pb.a,.55*sF);}
   #endif
   }`,
 road:`{vec4 b=texture2D(uN,vW.xz/16.),c=texture2D(uN,vW.zx/8.);float far=1./(1.+dist*.02),gv=step(.012,vColor.r-vColor.b)*step(vColor.r,.36),cy=step(.36,vColor.r);
   vec4 a=two(ta(vW.xz/2.,4.),ta(vW.zx/8.+.4,4.),.35);a=mix(a,ta(mat2(.8,.6,-.6,.8)*vW.xz/2.6+.3,4.),smoothstep(.42,.58,b.g)); // döşeme tekrarı kırılır
   if(gv>.5)a=two(ta(vW.xz/2.,6.),ta(vW.xz/4.,5.),b.g);if(cy>.5){a=ta(vW.xz/4.,7.);vec2 j=abs(fract(vW.xz/1.)-.5);a.rgb*=1.-.35*smoothstep(.475,.49,max(j.x,j.y))*far;}
   float co=step(.018,vColor.b-vColor.r)*(1.-cy);if(co>.5){vec2 q=vW.xz/vec2(.25,.16);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5),c0=floor(q);float jn=smoothstep(.36,.48,max(f.x,f.y)),fd=smoothstep(55.,8.,dist);a.a=mix(.5,1.-jn,fd);a.rgb=mix(vec3(.92),vec3(.8+.4*fract(sin(dot(c0,vec2(12.99,78.23)))*4375.5))*(1.-.6*jn),fd)*mix(vec3(1.),a.rgb,.4);diffuseColor.rgb*=vec3(1.08,1.,.82);} // arnavut kaldırımı
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,.3+.7*far)*(.8+.4*b.g);diffuseColor.rgb*=1.-(1.-gv)*(1.-cy)*(1.-co)*.5*c.a*smoothstep(.52,.72,b.b)*far;
   float as=(1.-gv)*(1.-cy)*(1.-co);
   // asfalt: mıcır taneleri, ziftle kapatılmış çatlaklar, ton değişimleri
   {float gr=(texture2D(uN,mat2(.94,.34,-.34,.94)*vW.xz*1.31).g+texture2D(uN,mat2(.77,-.64,.64,.77)*vW.xz*.83).g)*.5,k=texture2D(uN,vW.zx/32.).b;diffuseColor.rgb*=1.+as*((gr-.5)*.85*smoothstep(26.,4.,dist)+(k-.5)*.45);diffuseColor.rgb*=1.-as*.55*far*smoothstep(.016,.004,abs(c.b-.5))*smoothstep(.5,.6,b.g);}
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.75,1.62,1.46),as*(1.-uWet*.6)); // aşınmış sıcak gri; ıslakta koyu kalır
   ${NRM('a.a','(gv>.5||co>.5?.03:.012)*far*(1.-uWet*.65)')}
   #ifndef LITE
   vec4 pA=pbr(mat2(.88,.47,-.47,.88)*vW.xz*.55,as>.5?0.:1.),pM=pbr(vW.xz*.065,5.);
   float nf=smoothstep(75.,6.,dist);
   // su birikintisi maskesi: büyük göllenmeler + teker izi aşınması + yüksekliğe göre kenar
   puddle=smoothstep(.42-uWet*.24,.76-uWet*.18,pM.r*.7+b.g*.3)*uWet*(1.-gv*.75);
   vec2 rRip=rainRip(vW.xz,uTime,uRain*smoothstep(55.,5.,dist)*(.35+.65*puddle));
   vec2 microN=clamp((pA.xy-.5)*2.*mix(.1,.035,puddle)*nf+rRip*.085,vec2(-.32),vec2(.32));
   wN=pertN(wN,microN,1.);wN.y=max(wN.y,.35);wN=normalize(wN);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
   // kuru asfaltta teker izleri hafif parlak, ıslakta doğrudan far parlaması patlamazken düzlemsel yansıma ayna gibi kalır
   float dryR=mix(max(pA.b,.7),.92,gv*.6+cy*.3)*(1.-smoothstep(.04,.028,vColor.r)*.18*as);
   pbrR=mix(dryR,mix(.34,.14,puddle),uWet);
   pbrAO*=mix(1.,pA.a,.65*nf*(1.-puddle*.6));
   wetM=clamp(.22+.78*puddle+uWet*.28,0.,1.);
   #else
   wetM=smoothstep(.32,.62,b.g)*.75+.25;
   #endif
   }`,
 line:`{vec4 a=ta(vW.xz/2.,4.),b=texture2D(uN,vW.xz/16.+.2);diffuseColor.rgb*=.8+.2*a.rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075)*a.rgb,smoothstep(.42,.75,(1.-a.a)*.55+b.g*.5)*.8);
   #ifndef LITE
   pbrR=mix(.78,.24,uWet);
   #endif
   }`,
 stat:`{${TAN}float fl=step(.8,abs(wN.y)),rf=step(.3,wN.y)*(1.-fl);vec2 us=fl>.5?vW.xz:vec2(dot(vW.xz,tn),vW.y*(1.+.45*rf));float b=texture2D(uN,us/16.).g,far=1./(1.+dist*.02);vec4 a=rf>.5?ta(us/4.,8.):ta(us/4.,7.);
   diffuseColor.rgb*=mix(vec3(1.),a.rgb,.35+.65*far)*(.8+.4*b);${NRM('a.a','(vEx>9.5&&vEx<12.5?0.:rf>.5?.06:.008)*far')}
   #ifndef LITE
   if(dist<90.&&(vEx<.5||vEx>12.5)){
     float nf=smoothstep(90.,10.,dist);
     // bariyer/direk galvaniz metali: nötr gri, düşük doygunluk ve orta-açık ton
     float cmax=max(vColor.r,max(vColor.g,vColor.b)),cmin=min(vColor.r,min(vColor.g,vColor.b)),sat=(cmax-cmin)/(cmax+1e-4);
     float isMet=step(sat,.09)*smoothstep(.16,.24,cmax)*smoothstep(.76,.62,cmax)*step(rf,.5)*step(fl,.5);
     vec4 pb=pbr(us*(isMet>.5?.7:.28),isMet>.5?3.:1.);
     wN=pertN(wN,(pb.xy-.5)*2.,(isMet>.5?.26:.22)*nf);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
     pbrR=mix(mix(pb.b,.72,rf),pb.b*.85,isMet);
     pbrM=isMet*.68;
     pbrAO*=mix(1.,pb.a,.52*nf);
     // yağmurda binalar ve bariyerler hafif ıslanıp koyulaşır
     pbrR=mix(pbrR,pbrR*.55,uWet*(1.-uSnow)*.5);
   }
   #endif
   }`,
 // yoldaki kar: 2048 m dikişsiz çok-ölçekli gürültü (satranç tekrarı yok), uzun beyaz/açık bölümler, kesintili değişken tekerlek izi, şerit ortası/kenar birikimi, eriyen kenar, küreme şeridi, ezilmiş lastik oyuğu ve yuvarlak kristal parıltı
 snow:`{vec4 m0=texture2D(uN,(mat2(11.,7.,-7.,11.)*vMacro)/2048.);
   vec4 m1=texture2D(uN,(mat2(23.,-17.,17.,23.)*vMacro)/2048.+vec2(.37,.61));
   vec2 wp=(m0.gb-.5)*.055+(m1.gb-.5)*.030;
   vec4 a=texture2D(uN,(mat2(47.,31.,-31.,47.)*vMacro)/2048.+wp);
   vec4 b=texture2D(uN,(mat2(109.,-71.,71.,109.)*vMacro)/2048.-wp*1.4);
   vec4 f=texture2D(uN,(mat2(251.,149.,-149.,251.)*vMacro)/2048.+(a.gb-.5)*.09);
   float far=1./(1.+dist*.02),l=mod(vS.x,3.5);
   float laneId=floor(vS.x/3.5)+step(0.,-vS.w)*3.7;
   vec4 ln=texture2D(uN,(mat2(19.,-13.,13.,19.)*vMacro)/2048.+vec2(laneId*.29,laneId*.17));
   float stretch=(m0.b-.5)*1.05+(m1.b-.5)*.70+(ln.g-.5)*.45;
   float nz=a.b*.40+b.g*.34+f.g*.17+f.r*.09;
   float ed=clamp(max(smoothstep(1.55,.05,vS.y+(b.b-.5)*.72+(a.g-.5)*.48+(f.g-.5)*.22),vS.z),0.,1.);
   float wand=(a.g-.5)*.30+(m1.g-.5)*.20;
   float w=min(abs(l-(1.02+wand)),abs(l-(2.48+wand*.85)));
   float trOpen=smoothstep(.24,.76,ln.b*.45+a.g*.38+b.b*.25-stretch*.58);
   float trW=mix(.14,.68,clamp(trOpen*.65+a.b*.35+(b.g-.5)*.25,0.,1.));
   float tr=smoothstep(trW+.24,max(.04,trW-.14),w+(f.g-.5)*.26+(b.b-.5)*.18)*trOpen*(1.-ed*.92);
   float mr=(l-1.75+(a.g-.5)*.22)/.52,midRidge=exp(-mr*mr)*(.08+.32*clamp(a.b*.7+b.g*.5+stretch*.4,0.,1.));
   float divRidge=exp(-pow(min(l,3.5-l)/.48,2.))*(.06+.28*clamp(b.b*.65+m1.g*.5+stretch*.35,0.,1.));
   float th=mix(.56+stretch*.66+(nz-.5)*.95+(midRidge+divRidge)*(1.-ed*.75),1.26+(b.g-.5)*.38+(a.b-.5)*.24,ed)-tr*(.62+.26*trOpen)-(1.-uSnow)*1.22-max(0.,-vS.z)*(1.5+b.g);
   // kar küreme aracının geçtiği şerit görünür biçimde daha temiz olur + kenara itilen kar yığını
   float sAbs=abs(vS.w);
   if(sAbs>.5){
     float dSgn=(vS.w>=0.?1.:-1.)*vS.x,bank=smoothstep(.05,.45,vS.z);
     float l0=uPlow0.y>uPlow0.x?smoothstep(uPlow0.x-3.,uPlow0.x+2.,sAbs)*smoothstep(uPlow0.y+3.,uPlow0.y-1.5,sAbs):0.;
     float l1=uPlow1.y>uPlow1.x?smoothstep(uPlow1.x-3.,uPlow1.x+2.,sAbs)*smoothstep(uPlow1.y+3.,uPlow1.y-1.5,sAbs):0.;
     float p0=l0*smoothstep(uPlow0.w+.42,uPlow0.w-.48,abs(dSgn-uPlow0.z+(f.g-.5)*.28));
     float p1=l1*smoothstep(uPlow1.w+.42,uPlow1.w-.48,abs(dSgn-uPlow1.z+(f.g-.5)*.28));
     float b0=(abs(dSgn-uPlow0.z)-(uPlow0.w+.25))/.42,r0=l0*exp(-b0*b0);
     float b1=(abs(dSgn-uPlow1.z)-(uPlow1.w+.25))/.42,r1=l1*exp(-b1*b1);
     th=th-max(p0,p1)*1.12*(1.-bank)+max(r0,r1)*.38*(1.-bank);
   }
   // lastik izi: kalın karda siyah asfalt deliği değil ezilmiş kar oyuğu + kabarık kenar; ince karda hafif açılır
   float rutCut=tk*smoothstep(.52,.16,th)*.22,rim=tkRim*(1.-tk*.75)*.14;
   float thA=th-rutCut+rim;
   float edgeMelt=(f.r-.5)*.18+(f.g-.5)*.14;
   diffuseColor.a=smoothstep(.18,.58,thA+edgeMelt)*mix(.92,1.,ed);if(diffuseColor.a<.02)discard;
   // taze kar -> ezilmiş kar -> ıslak sulu eriyen kenar + güneş/gölgeye göre mavimsi kış gölgesi
   float crush=clamp(tr*.58+tk*.92+(1.-smoothstep(.24,.68,thA))*.46,0.,1.);
   float slush=smoothstep(.52,.18,thA+edgeMelt*.5)*(.52+uWet*.48)*clamp(tr+tk*.22+.35,0.,1.);
   float litSun=smoothstep(-.05,.55,dot(wN,uSun))*(1.-uNight);
   vec3 freshC=mix(vec3(.76,.84,.96),vec3(.93,.96,.99),litSun*.65+.35);
   vec3 packC=mix(vec3(.56,.64,.76),vec3(.73,.78,.86),litSun*.5+.5);
   vec3 slushC=vec3(.30,.34,.39);
   diffuseColor.rgb=mix(mix(freshC,packC,crush*.76),slushC,slush);
   diffuseColor.rgb*=1.-tk*.16*(1.-slush*.5);
   diffuseColor.rgb=mix(diffuseColor.rgb,freshC*1.04,clamp(rim*2.1,0.,.32));
   // kenar yığını ve lastik izi oyuğu + kabarık kenar kabartması
   ${NRM('clamp(th-tk*.22+tkRim*.20,0.,1.45)','.068*far')}
   #ifndef LITE
   if(dist<75.){vec4 pb=pbr((mat2(7.,24.,-24.,7.)*vW.xz)/64.,2.);float nf=smoothstep(75.,6.,dist);
     wN=pertN(wN,(pb.xy-.5)*2.,mix(.32,.14,slush)*nf);normal=normalize((viewMatrix*vec4(wN,0.)).xyz);
     pbrR=mix(mix(.52,pb.b,.62),.20,slush);pbrAO*=mix(1.,pb.a,.42*nf)*(1.-tk*.20*nf);
     // buz kristali parıltısı: kare ızgara yerine ince yuvarlak noktasal ışıltı
     if(dist<26.&&slush<.38){vec3 Vv=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
       vec2 gp=vW.xz*92.+Vv.xz*3.0,gc=floor(gp),gf=fract(gp)-.5;
       float h1=fract(sin(dot(gc,vec2(127.1,311.7)))*43758.5453),h2=fract(sin(dot(gc+7.3,vec2(269.5,183.3)))*43758.5453);
       float dotSp=smoothstep(.24,.02,length(gf-(vec2(h1,h2)-.5)*.38));
       float gl=dotSp*smoothstep(.935,.998,h1)*smoothstep(.55,.98,h2)*smoothstep(26.,2.5,dist)*(1.-slush*2.2)*(1.-crush*.45);
       diffuseColor.rgb+=mix(vec3(1.05,1.10,1.20),vec3(1.0,.92,.78),uNight)*gl*mix(.52,.36,uNight);}}
   #endif
   }`,
 rock:`{float fl=smoothstep(.7,.95,wN.y),n2=texture2D(uN,vW.xz/16.).g,far=1./(1.+dist*.012);vec4 a=two(tw(vW,wN,8.,2.),tw(vW,wN,4.,3.),.35+.4*(n2-.5)),g=ta(vW.xz/4.,1.);
   diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),a.rgb,.15+.85*far),vec3(.12,.135,.05)*g.rgb,fl*smoothstep(.3,.6,n2+g.a*.3))*(.72+.5*n2);${NRM('a.a','.22*far')}
   #ifndef LITE
   if(dist<90.){vec4 pb=pbr(vW.xz*.25,1.);float nf=smoothstep(90.,15.,dist);pbrR=mix(.92,pb.b,.45);pbrAO*=mix(1.,pb.a,.55*nf);}
   #endif
   }`};
export function mat({lamp=false,transparent=lamp,snow=1,ex=true,sway=0,wet=0,det='',leaf=false,cls=null,...o}={}){
  // orta/yüksek kalitede gerçek PBR (MeshStandardMaterial + PMREM); düşük kalitede telefonlar için hızlı Lambert
  const pbrOn=!FX.lite&&!cls,MCls=cls||(pbrOn?T.MeshStandardMaterial:T.MeshLambertMaterial);
  const std=MCls===T.MeshStandardMaterial||MCls===T.MeshPhysicalMaterial;
  const TK=/ground|road|snow/.test(det),isRoad=det==='road';
  const m=new MCls({vertexColors:true,transparent,...(std?{roughness:.88,metalness:0,envMapIntensity:.65}:{}),...o});
  // uWear: (kar birikimi 0..1.4, çamur/tuz kiri 0..1, araç tohumu 0..1, gövde boyu m); uRoof: (r,g,b,karışım 0..1)
  const u=m.userData={uLamp:{value:new T.Vector4()},uPaint:{value:new T.Color(1,1,1)},uRoof:{value:new T.Vector4(0,0,0,0)},uWear:{value:new T.Vector4(.85,.35,.5,1.6)},uRev:{value:0},uOwn:{value:0},_lite:FX.lite};
  const intGrain=!FX.lite&&!det&&!lamp&&ex;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(lamp)Object.assign(s.uniforms,u);
    s.vertexShader='uniform float uTime;\n'+(sway?'uniform vec4 uCar;\n':'')+(ex?'attribute float aEx;varying float vEx;\n':'')+(lamp?'varying vec3 vL;varying float vZ;\n':'')+(intGrain?'varying vec3 vO;\n':'')+(det?'varying vec3 vW;\n':'')+(det==='ground'?'attribute vec2 aG;varying vec2 vG;\n':'')+(det==='snow'?'attribute vec4 aS;varying vec4 vS;varying vec2 vMacro;uniform float uSnow;\n':'')+(isRoad&&!FX.lite?'uniform mat4 uReflMat;uniform vec4 uReflPlane;varying vec4 vReflCoord;varying float vPlaneDist;\n':'')+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(lamp?'if(aEx>14.5&&aEx<15.5)objectNormal+=vec3(abs(normal.z)>.25?position.x*.4:0.,(color.r-.5)*.28,abs(normal.x)>.6?position.z*.14:0.);\n':''))
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(lamp?`{${SURF}vZ=position.z;}`:'')+(intGrain?'vO=position;':'')+(det==='ground'?'vG=aG;':'')+(det==='snow'?'vS=aS;vMacro=(mat3(modelMatrix)*transformed).xz+mod(modelMatrix[3].xz,2048.);transformed.y+=max(0.,aS.z)*.30*uSnow;':'')+(ex?'vEx=aEx;':'')+(sway?`{float sw=max(0.,position.y-.4)*${sway.toFixed(3)};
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
      +(det?'vW=mat3(modelMatrix)*transformed+vec3(mod(modelMatrix[3].x,64.),modelMatrix[3].y,mod(modelMatrix[3].z,64.));':''))
      .replace('#include <project_vertex>',`#include <project_vertex>\n${isRoad&&!FX.lite?'vReflCoord=uReflMat*mvPosition;vPlaneDist=dot(mvPosition.xyz,uReflPlane.xyz)+uReflPlane.w;':''}`);
    s.fragmentShader=(FX.lite?'#define LITE\n':'')+(std?'#define PBR_STD\n':'')+(ex?'#define EXC\n':'')+'uniform float uNight,uSnow,uWet,uRain,uTime,uEnv,uBloom;uniform vec3 uTop,uHor,uSun,uSC;uniform sampler2D uN;\n'+(ex?'varying float vEx;\n':'')+(intGrain?'varying vec3 vO;\n':'')+(det?'varying vec3 vW;\n'+TA:'')+(det==='ground'?'varying vec2 vG;\n':'')+(det==='snow'?'varying vec4 vS;varying vec2 vMacro;uniform vec4 uPlow0,uPlow1;\n':'')+(TK?'uniform sampler2D uTrail;\n':'')+(lamp?'uniform vec4 uLamp,uWear,uRoof;uniform vec3 uPaint;uniform float uRev,uOwn;uniform vec2 uPile;varying vec3 vL;varying float vZ;\n'+DROP+PILE:'')+(isRoad&&!FX.lite?'uniform sampler2D uReflTex;uniform float uPlanarAmt;varying vec4 vReflCoord;varying float vPlaneDist;\n':'')+PBR_FN+ENV+s.fragmentShader
      .replace('#include <alphatest_fragment>',leaf?`{vec2 t=vMapUv*vec2(textureSize(map,0));float l=.5*log2(max(dot(dFdx(t),dFdx(t)),dot(dFdy(t),dFdy(t))));diffuseColor.a*=1.+max(0.,l)*.38;${sway?`if(vMapUv.y<.5||vMapUv.x<.5||vMapUv.x>.75){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));vec2 cu=fract(vMapUv*vec2(4.,2.)),ce=min(cu,1.-cu);diffuseColor.a*=mix(smoothstep(.06,.32,abs(dot(fn,normalize(vViewPosition)))),1.,clamp(l*.5-.75,0.,1.))*step(.8*exp2(clamp(l,0.,5.))*4./float(textureSize(map,0).x),min(ce.x,ce.y));}`:''}}
        #include <alphatest_fragment>`:'#include <alphatest_fragment>')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        ${leaf?'normal=normalize(vNormal+viewMatrix[1].xyz*.35);':''}
        vec3 wN=(vec4(normal,0.)*viewMatrix).xyz;float upN=wN.y,wetM=1.,puddle=0.,dist=length(vViewPosition),dust=0.,flk=0.,tk=0.,tkRim=0.,pbrR=.88,pbrM=0.,pbrAO=1.;${TK?'if(uSnow>.05&&dist<30.){vec2 tks=texture2D(uTrail,vW.xz/64.).rg*smoothstep(29.,22.,dist);tk=tks.r;tkRim=tks.g;}':''}
        ${ex&&lamp?`{bool isGlass=vEx>14.5&&vEx<15.5,isPaint=(vEx>4.5&&vEx<5.5)||(vEx>15.5&&vEx<16.5);
        if(isGlass)diffuseColor.rgb=vec3(.035,.052,.048);
        else if(isPaint){diffuseColor.rgb*=(vEx>15.5?mix(uPaint,uRoof.rgb,uRoof.w):uPaint);
          if(uOwn>.5){
            #ifndef LITE
            if(dist<45.&&vL.z<.72){vec4 nz=texture2D(uN,vL.xy*.9);dust=smoothstep(.72,.2,vL.z)*(.12+.6*nz.b*nz.g)*(1.-.5*uWet);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.125),dust);}
            #endif
          }else{
            float sprH=mix(.78,1.25,clamp((uWear.w-1.4)/2.2,0.,1.));
            if(dist<70.&&vL.z<sprH){
              vec4 nz=texture2D(uN,vec2(vL.x*.75+uWear.z*7.1,vL.z*1.35));
              float grime=smoothstep(sprH,.18,vL.z)*(.22+.78*nz.g*nz.b)*clamp(uWear.y*(.7+uSnow*.85+uWet*.5),0.,1.);
              // karda tuzlu gri-beyaz çamur serpiltisi, yağmurda koyu ıslak çamur, kuruda yol tozu
              vec3 saltC=mix(vec3(.23,.24,.26),vec3(.44,.46,.50),nz.r);
              vec3 mudC=mix(vec3(.24,.195,.145),vec3(.13,.11,.09),uWet*(1.-uSnow));
              diffuseColor.rgb=mix(diffuseColor.rgb,mix(mudC,saltC,uSnow),grime*.76);dust=grime;
            }
          }
          #ifndef LITE
          if(dist<14.){vec4 pc=pbr(vL.xy*3.2,4.);flk=smoothstep(.65,.95,texture2D(uN,vL.xy*4.).r)*(1.-dust);float cf=smoothstep(14.,2.,dist);wN=pertN(wN,(pc.xy-.5)*2.,.042*cf);if(uWet>.05){vec3 rq=drops(vL.xy+vec2(0.,-uTime*.01),uWet*(1.-uSnow)*.55*cf);wN=pertN(wN,rq.xy*rq.z,.11);}normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}
          pbrR=mix(mix(.20,.10,uWet*(1.-uSnow)),.84,dust);pbrM=mix(.20,.02,dust);
          #endif
        }else if(uOwn<.5&&vEx<.5&&dist<65.&&vL.z<.95){
          // tampon, marşpiyel ve dorse altında da kar/tuz/çamur kiri
          vec4 nz=texture2D(uN,vec2(vL.x*.85+uWear.z*5.3,vL.z*1.4));
          float g0=smoothstep(.95,.18,vL.z)*(.25+.75*nz.g)*clamp(uWear.y*(.45+uSnow*.95+uWet*.35),0.,1.);
          vec3 gC=mix(vec3(.21,.18,.14),vec3(.38,.40,.43),uSnow);
          diffuseColor.rgb=mix(diffuseColor.rgb,gC,g0*.58);dust=g0*.5;
        }}`:ex?'if(vEx>14.5&&vEx<15.5)diffuseColor.rgb=vec3(.035,.052,.048);':''}
        ${ex?'if(vEx>11.5&&vEx<12.5)diffuseColor.rgb=mix(vec3(.02,.028,.035),diffuseColor.rgb,uNight);':''}
        #ifndef LITE
        ${ex?`if(vEx>10.5&&vEx<11.5){pbrR=.16;pbrM=.92;}
        else if((vEx>9.5&&vEx<10.5)||(vEx>14.5&&vEx<15.5)||(vEx>11.5&&vEx<12.5)){pbrR=.09;pbrM=.06;}
        else if((vEx>.5&&vEx<4.5)||(vEx>8.5&&vEx<9.5)){pbrR=.22;pbrM=.08;}
        ${intGrain?`else if(dist<12.){vec4 pl=pbr(vO.xz*6.+vO.xy*4.,4.);pbrR=mix(.68,.88,pl.b);pbrAO*=mix(1.,pl.a,.32);}`:''}`:''}
        #endif
        ${DET[det]||''}
        ${wet?`diffuseColor.rgb*=1.-uWet*(${wet.toFixed(2)}*(.68+.32*puddle));`:''}
        {float snBase=${det==='road'?`mix(${snow.toFixed(2)},.95,smoothstep(.012,.03,abs(vColor.r-vColor.b)))`:snow.toFixed(2)};
        ${lamp?`float snVar=uOwn>.5?1.:uWear.x;
        vec4 snNz=uSnow>.03?texture2D(uN,vL.xy*.75+uWear.z*5.1):vec4(.5);
        float snSlope=uOwn>.5?smoothstep(.35,.8,upN):smoothstep(.26,.74,upN+(snNz.b-.5)*.28);
        // trafik araçlarında cam alt kenarı, kaput, tavan ve dorse üstünde doğal öbekli kar (cam yüzeyi karla kapanmaz)
        float snClump=uOwn>.5?1.:smoothstep(.12,.62,snNz.g*.65+snNz.b*.35+upN*.38);
        float snGlass=uOwn>.5?1.:((vEx>14.5&&vEx<15.5)?0.:(vEx>9.5&&vEx<10.5)?.1:1.);
        float snCov=clamp(uSnow*snBase*snVar*snSlope*snClump*snGlass*((vEx>5.5&&vEx<7.5)||vEx>16.5?0.:1.)*(vEx>.5&&vEx<4.5?.15:1.),0.,1.);`:
        `float snCov=uSnow*snBase*${leaf?'smoothstep(.12,.66,upN)*(.42+.58*smoothstep(.26,.68,texture2D(uN,vMapUv*3.4).g))':'smoothstep(.35,.8,upN)'}*(1.-tk*.22)${ex?'*((vEx>5.5&&vEx<7.5)||vEx>16.5?0.:1.)':''};`}
        vec3 snCol=mix(vec3(.75,.83,.95),vec3(.92,.95,.98),smoothstep(-.05,.55,dot(wN,uSun))*(1.-uNight)*.65+.35);
        ${det==='ground'?'snCol=mix(snCol,vec3(.58,.66,.78),tk*.42);snCol=mix(snCol,snCol*1.04,clamp(tkRim*(1.-tk*.7)*.45,0.,.2));':''}
        ${leaf?'snCol=mix(snCol,snCol*1.12+uHor*.12,uNight);':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,snCol,snCov);
        #ifndef LITE
        pbrR=mix(pbrR,.64,snCov);pbrM*=1.-snCov;
        #endif
        }
        #ifdef PBR_STD
        roughnessFactor=clamp(pbrR,.04,1.);metalnessFactor=clamp(pbrM,0.,1.);
        #endif`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${ex?`{vec3 b=vColor.rgb;float bm=mix(1.,1.85,uBloom);
        if(vEx>5.5&&vEx<6.5)totalEmissiveRadiance+=b*uNight*mix(1.02,1.85,uBloom);
        else if(vEx>11.5&&vEx<12.5)totalEmissiveRadiance+=b*uNight*mix(.48,.72,uBloom);
        else if(vEx>6.5&&vEx<7.5)totalEmissiveRadiance+=b*mix(1.02,mix(1.42,1.98,uNight),uBloom);
        else if(vEx>16.5&&vEx<17.5)totalEmissiveRadiance+=b*mix(.16,.42,uNight);
        else if(vEx>7.5&&vEx<8.5)totalEmissiveRadiance+=vec3(1.,.55,.05)*step(.5,fract(uTime*1.4))*1.8*bm;
        else if(vEx>12.5&&vEx<13.5)totalEmissiveRadiance+=vec3(.05,.25,1.)*step(.5,fract(uTime*2.3))*step(.35,fract(uTime*9.2))*4.2*bm;
        else if(vEx>13.5&&vEx<14.5)totalEmissiveRadiance+=vec3(1.,.05,.03)*step(fract(uTime*2.3),.5)*step(.35,fract(uTime*9.2))*4.2*bm;
        ${lamp?`else if(vEx>.5&&vEx<1.5){
          // far çekirdeği parlak, çevre reflektör yumuşak sönümlü (vColor parlaklığı ve bakış açısına göre)
          vec3 lv=vViewPosition/max(length(vViewPosition),1e-5);float aim=mix(.52,1.22,pow(max(dot(normal,lv),0.),1.4));
          float core=smoothstep(.15,.92,max(b.r,max(b.g,b.b)));
          totalEmissiveRadiance+=mix(vec3(.88,.84,.72),vec3(1.,.96,.85),core)*uLamp.x*mix(.38,1.15,core)*aim*mix(1.45,2.85,uBloom);
        }
        else if(vEx>1.5&&vEx<2.5){
          float core=smoothstep(.12,.85,b.r);
          totalEmissiveRadiance+=mix(vec3(.85,.03,.015),vec3(1.,.08,.03),core)*uLamp.y*mix(.52,1.3,core)*mix(1.45,2.95,uBloom);
        }
        else if(vEx>2.5&&vEx<3.5)totalEmissiveRadiance+=vec3(1.,.44,.02)*uLamp.z*mix(1.8,2.8,uBloom);
        else if(vEx>3.5&&vEx<4.5)totalEmissiveRadiance+=vec3(1.,.44,.02)*uLamp.w*mix(1.8,2.8,uBloom);
        else if(vEx>8.5&&vEx<9.5)totalEmissiveRadiance+=vec3(.96,.98,1.)*uRev*mix(1.5,2.4,uBloom);`:''}}`:''}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        ${lamp?`{float headK=clamp(max(uNight,1.-uEnv),0.,1.);
        if(headK>.001&&uOwn<.5){
          bool isGl=(vEx>9.5&&vEx<10.5)||(vEx>14.5&&vEx<15.5),isCr=vEx>10.5&&vEx<11.5,isRf=vEx>1.5&&vEx<2.5;
          float alb=max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.05);
          float dl=max(reflectedLight.directDiffuse.r,max(reflectedLight.directDiffuse.g,reflectedLight.directDiffuse.b));
          float irr=dl/alb,dCap=isGl?.22:isCr?.32:.50;
          float irrO=dCap*irr/(dCap+irr)+.035*log(1.+max(irr,0.));
          if(dl>1e-5)reflectedLight.directDiffuse*=mix(1.,min(1.,irrO/max(irr,1e-5)),headK);
          #ifdef PBR_STD
          float sl=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
          float sCap=isCr?.55:isGl?.16:.22,slO=sCap*sl/(sCap+sl)+.014*log(1.+max(sl,0.));
          if(sl>1e-5)reflectedLight.directSpecular*=mix(1.,min(1.,slO/max(sl,1e-5)),headK);
          #endif
          if(isRf)totalEmissiveRadiance+=vec3(.55,.025,.01)*smoothstep(.10,2.2,irr)*headK*(1.-uLamp.y*.45);
        }}`:ex?`{float headK=clamp(max(uNight,1.-uEnv),0.,1.);
        if(headK>.001&&((vEx>4.5&&vEx<5.5)||(vEx>15.5&&vEx<16.5)||(vEx>10.5&&vEx<11.5)||(vEx>14.5&&vEx<15.5)||(vEx>1.5&&vEx<2.5))){
          bool isGl=vEx>14.5&&vEx<15.5,isCr=vEx>10.5&&vEx<11.5,isRf=vEx>1.5&&vEx<2.5;
          float alb=max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.05);
          float dl=max(reflectedLight.directDiffuse.r,max(reflectedLight.directDiffuse.g,reflectedLight.directDiffuse.b));
          float irr=dl/alb,dCap=isGl?.22:isCr?.32:.50;
          float irrO=dCap*irr/(dCap+irr)+.035*log(1.+max(irr,0.));
          if(dl>1e-5)reflectedLight.directDiffuse*=mix(1.,min(1.,irrO/max(irr,1e-5)),headK);
          #ifdef PBR_STD
          float sl=max(reflectedLight.directSpecular.r,max(reflectedLight.directSpecular.g,reflectedLight.directSpecular.b));
          float sCap=isCr?.55:isGl?.16:.22,slO=sCap*sl/(sCap+sl)+.014*log(1.+max(sl,0.));
          if(sl>1e-5)reflectedLight.directSpecular*=mix(1.,min(1.,slO/max(sl,1e-5)),headK);
          #endif
          if(isRf)totalEmissiveRadiance+=vec3(.55,.025,.01)*smoothstep(.10,2.2,irr)*headK;
        }}`:''}`)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        #ifndef LITE
        reflectedLight.indirectDiffuse*=pbrAO;
        #ifdef PBR_STD
        reflectedLight.indirectSpecular*=mix(1.,pbrAO,.7)*uEnv;
        #endif
        #endif`)
      .replace('#include <opaque_fragment>',(ex||wet||isRoad?`{vec3 vd=(vec4(vViewPosition,0.)*viewMatrix).xyz,vv=vd/max(length(vd),1e-5),rr=reflect(-vv,wN);float nv=clamp(dot(wN,vv),0.,1.),fr=pow(max(1.-nv,0.),5.),k=0.,sh=0.;
        ${ex?`if((vEx>4.5&&vEx<5.5)||(vEx>15.5&&vEx<16.5)){float wCl=uWet*(1.-uSnow)*(1.-dust);k=(.06+.64*fr)*(1.-dust*.85)*mix(1.,1.34,wCl);sh=1.-dust;outgoingLight*=.88+.22*nv;outgoingLight+=diffuseColor.rgb*uSC*flk*pow(max(dot(rr,uSun),0.),8.)*1.7*(1.-uNight)*uEnv;outgoingLight+=vec3(.028,.035,.052)*fr*uNight*uEnv*(1.-dust*.8);}
        else if((vEx>9.5&&vEx<10.5)||(vEx>14.5&&vEx<15.5)||(vEx>11.5&&vEx<12.5)){k=.13+.78*fr;sh=1.;${det==='stat'?'rr=normalize(rr+(texture2D(uN,vec2(vW.x+vW.z,vW.y)*.21).gbr-.5)*vec3(.12,.1,.12));':''}
          ${lamp?'if(vEx>9.5&&vEx<10.5){outgoingLight+=mix(vec3(.018,.024,.034),vec3(.06,.075,.105),fr)*uNight*uEnv+vec3(.022,.028,.038)*(1.-uNight)*fr;}':''}}
        else if(vEx>10.5&&vEx<11.5){k=mix(.68+.28*fr,.22+.32*fr,float(${std?1:0}));sh=1.;}
        else if((vEx>.5&&vEx<4.5)||(vEx>8.5&&vEx<9.5)){k=.14+.48*fr;sh=.65;}
        k*=1.-uSnow*${snow.toFixed(2)}*smoothstep(.35,.8,upN);`:`k=uWet*(1.-uSnow)*wetM*(.04+.78*fr);sh=k;`}
        ${lamp?`if(vEx>14.5&&vEx<15.5){k=.22+.74*pow(max(1.-nv,0.),4.);float sn=uOwn>.5?uSnow*${snow.toFixed(2)}*smoothstep(.35,.8,upN):0.,w=uWet*(1.-uSnow),bn=smoothstep(.82,1.,vColor.r),a=.26+.42*bn;
          // trafik aracında camın yalnız alt dibinde ince kar şeridi (sürücü görüşü kapanmaz)
          float cowlSn=uOwn<.5?uSnow*uWear.x*smoothstep(.19,.01,vColor.r)*smoothstep(.18,.68,texture2D(uN,vL.xy*2.6+uWear.z*3.7).g)*(.45+.55*smoothstep(-.05,.35,upN))*.88:0.;
          sn=clamp(max(sn,cowlSn),0.,1.);
          a=mix(a,1.,sn*.88);outgoingLight*=1.-.55*bn;k*=1.-sn;
          #ifndef LITE
          if(w>.05&&dist<14.){vec3 q=drops(vL.xy+vec2(0.,-uTime*.008),w*smoothstep(14.,6.,dist));rr=normalize(rr-vec3(0.,q.y*1.3,0.)*q.z);k=mix(k,.6,q.z*.8);}
          #endif
          float sd=max(dot(rr,uSun),0.),gl=(pow(sd,520.)*4.+pow(sd,30.)*.07)*(1.-uNight)*uEnv;
          vec3 nightSheen=vec3(.055,.072,.105)*(.28+.72*fr)*uNight*uEnv*(1.-sn);
          vec3 snTint=mix(vec3(.74,.82,.94),vec3(.9,.94,.98),1.-uNight*.7)*uEnv;
          vec3 c=mix(outgoingLight,snTint,cowlSn)*a*(1.-k)+(envSky(rr)*k*uEnv+nightSheen)+uSC*gl;diffuseColor.a=min(1.,a+(1.-a)*k+gl*.5);outgoingLight=c/max(diffuseColor.a,.01);k=0.;
          if(uOwn>.5&&abs(wN.y)>.3){float l=pileGlass(vL,step(0.,vZ),vColor.r);outgoingLight=mix(outgoingLight,(uHor*.75+uSC*.12*max(uSun.y,0.))*uEnv,l);diffuseColor.a=mix(diffuseColor.a,1.,l);}}`:''}
        ${isRoad&&!FX.lite?`if(uPlanarAmt>.01&&vReflCoord.w>.05){
          vec2 ruv=vReflCoord.xy/vReflCoord.w*.5+.5;
          // dalgacık ve asfalt mikro-normal bozulması (birikintide keskin, nemli asfaltta kırık)
          vec2 distUV=clamp(wN.xz*mix(.075,.016,puddle),vec2(-.04),vec2(.04));
          vec2 suv=ruv+distUV;
          float edgeF=smoothstep(0.,.07,suv.x)*smoothstep(1.,.93,suv.x)*smoothstep(0.,.06,suv.y)*smoothstep(1.,.94,suv.y);
          // tepelerde ve uzak mesafede düzlem sapmasını yumuşakça sönümle
          float planeF=1.-smoothstep(.25,1.9,abs(vPlaneDist));
          float distF=1.-smoothstep(34.,135.,dist);
          float plW=uPlanarAmt*edgeF*planeF*distF*wetM*(1.-uSnow*.48);
          if(plW>.003){
            vec3 rCol=texture2D(uReflTex,clamp(suv,0.002,0.998)).rgb;
            // hafif pürüzlü asfaltta 4-örnek yumuşatma
            if(puddle<.65){vec2 o=vec2(.0035,.006)*(1.-puddle);rCol=rCol*.4+(texture2D(uReflTex,clamp(suv+vec2(o.x,0.),0.002,0.998)).rgb+texture2D(uReflTex,clamp(suv-vec2(o.x,0.),0.002,0.998)).rgb+texture2D(uReflTex,clamp(suv+vec2(0.,o.y),0.002,0.998)).rgb+texture2D(uReflTex,clamp(suv-vec2(0.,o.y),0.002,0.998)).rgb)*.15;}
            float rFres=mix(.10,.94,fr)*mix(.38,1.,puddle);
            float blend=clamp(plW*rFres,0.,.90);
            outgoingLight=mix(outgoingLight,rCol,blend);
            k*=1.-blend*.88;
          }
        }`:''}
        if(k>.002){float sd=max(dot(rr,uSun),0.);vec3 skyR=envSky(rr)*${std?'.45':'1.'};outgoingLight=outgoingLight*(1.-k*${std?'.55':'1.'})+(skyR*k+uSC*(pow(sd,420.)*3.+pow(sd,36.)*.09)*sh*(1.-uNight))*uEnv;}}\n`:'')+'#include <opaque_fragment>');
  };
  m.customProgramCacheKey=()=>[lamp,snow,ex,sway,wet,det,leaf,FX.lite,std].join();
  return m}
export {T,V};
