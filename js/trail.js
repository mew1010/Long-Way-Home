// Kardaki izler: araç çevresindeki 64 m'lik alan bir dokuya çizilir, zemin ve kar gölgelendiricileri buradan okur.
// Doku dünya konumuna göre döşenir (konum mod 64); yeni giren şeritler silinir. shortcut: iz 28 m sonra kaybolur, daha uzunu istenirse alan büyütülür
import {T,U} from './geo.js';
const S=64,MAX=500,SIL=[2,2,2,2],YAN=[1,-1,-1,1];
export class Trail{
  constructor(ren,lite){this.ren=ren;const n=lite?1024:2048;this.rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:false});U.uTrail.value=this.rt.texture;
    const g=this.g=new T.BufferGeometry(),M=o=>new T.ShaderMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:`varying float v;void main(){v=position.z;gl_Position=vec4(position.xy/${S/2}.-1.,0.,1.);}`,fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.-smoothstep(.45,1.,abs(v)));}',...o});this.p=new Float32Array(MAX*18);g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));
    // önce silinen şeritler yazılır, sonra izler: kenarı yumuşak, üst üste binen izde koyu olan kalır
    this.m=new T.Mesh(g,[M({}),M({transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor})]);this.m.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.m);this.cam=new T.Camera();this.last=new Map();this.n=0}
  dispose(){this.rt.dispose();this.g.dispose();for(const m of this.m.material)m.dispose()}
  // v: köşelerin enine konumu (-1..1, kenarda iz söner); silmede 2
  quad(q,v){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,z]of q){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
    const x0=Math.floor(a/S)*S,z0=Math.floor(b/S)*S;for(let X=x0;X<c;X+=S)for(let Z=z0;Z<d;Z+=S){if(this.n>=MAX)return;let k=this.n++*18;for(const i of[0,1,2,0,2,3]){this.p[k++]=q[i][0]-X;this.p[k++]=q[i][1]-Z;this.p[k++]=v[i]}}}
  // bir tekerin önceki yerinden şimdikine iz
  line(id,x,z,w,h){const o=this.last.get(id);if(o){const dx=x-o[0],dz=z-o[1],L=Math.hypot(dx,dz);if(L<.06)return;if(L<6){const a=dx/L*.05,b=dz/L*.05,nx=dz/L*w*.62,nz=-dx/L*w*.62;this.quad([[o[0]-a+nx,o[1]-b+nz],[o[0]-a-nx,o[1]-b-nz],[x+a-nx,z+b-nz],[x+a+nx,z+b+nz]],YAN)}}this.last.set(id,[x,z])}
  update(g,foot){const c=g.car,H=S/2,o=this.o;this.n=0;const at=foot?g.walk:c,x=at.x,z=at.z;
    if(!o||Math.hypot(x-o[0],z-o[1])>20){this.quad([[0,0],[S,0],[S,S],[0,S]],SIL);this.last.clear()}
    else{const R=(a,b,d,e)=>this.quad([[a,d],[b,d],[b,e],[a,e]],SIL),dx=x-o[0],dz=z-o[1];if(dx)R(Math.min(x,o[0])+(dx>0?H:-H)-.1,Math.max(x,o[0])+(dx>0?H:-H)+.1,0,S);if(dz)R(0,S,Math.min(z,o[1])+(dz>0?H:-H)-.1,Math.max(z,o[1])+(dz>0?H:-H)+.1)}
    const nc=this.n;this.o=[x,z];const W=(id,X,Z,h,a,b,w)=>{const s=Math.sin(h),k=Math.cos(h);X+=a*k+b*s;Z+=b*k-a*s;if(Math.abs(X-x)<H-2&&Math.abs(Z-z)<H-2)this.line(id,X,Z,w);else this.last.delete(id)};
    g.rig.wheels.forEach((w,i)=>W(i,c.x,c.z,c.h,w.x,w.z,.24));
    for(const v of g.traffic.v){const P=v.P;if(!P||Math.abs(P.x-x)>H||Math.abs(P.z-z)>H)continue;const a=(v.m.W||1.8)/2-.2;for(const e of[a,-a])W(v.id*2+(e>0?100:101),P.x,P.z,P.h,e,-(v.m.L||4.4)*.28,v.heavy?.42:.24)}
    // ayak izi: sağ sol sırayla
    if(foot){const f=this.f;if(!f||Math.hypot(x-f[0],z-f[1])>.62){if(f){const h=Math.atan2(x-f[0],z-f[1]),s=Math.sin(h),k=Math.cos(h),e=(this.sd=-(this.sd||1))*.11,X=x+e*k,Z=z-e*s;this.quad([[X-.065*k+.15*s,Z+.065*s+.15*k],[X+.065*k+.15*s,Z-.065*s+.15*k],[X+.065*k-.15*s,Z-.065*s-.15*k],[X-.065*k-.15*s,Z+.065*s-.15*k]],YAN)}this.f=[x,z]}}
    if(!this.n)return;this.g.clearGroups();this.g.addGroup(0,nc*6,0);this.g.addGroup(nc*6,(this.n-nc)*6,1);this.g.attributes.position.needsUpdate=true;const r=this.ren,ac=r.autoClear,rt=r.getRenderTarget(),sm=r.shadowMap.autoUpdate;r.autoClear=false;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.render(this.sc,this.cam);r.setRenderTarget(rt);r.autoClear=ac;r.shadowMap.autoUpdate=sm}
}
// lastik izi dokusu: kenarları yumuşak, boyuna ince çizgili
let izT=null;const iz=()=>{if(izT||!globalThis.document?.createElement)return izT;const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d'),d=x.createImageData(64,256),N=Array.from({length:64},()=>Math.random());for(let j=0;j<256;j++)for(let i=0;i<64;i++){const u=Math.abs(i/31.5-1),e=Math.min(1,(1-u)*3.4),k=(j*64+i)*4,a=e*e*(3-2*e)*(.72+.28*N[i])*(.86+.14*Math.sin(j/256*6.283*3+N[i]*4))*(.9+.1*Math.random());d.data[k]=d.data[k+1]=d.data[k+2]=255*a;d.data[k+3]=255}x.putImageData(d,0,0);izT=new T.CanvasTexture(c);izT.wrapT=T.RepeatWrapping;izT.anisotropy=8;return izT};
// Asfalttaki fren izleri: son N parça tutulur, en eskisinin üstüne yazılır
export class Marks{
  constructor(scene,N=480){this.N=N;this.i=0;this.last=new Map();this.q=new Float64Array(N*12);const g=this.g=new T.BufferGeometry(),ix=[];for(let i=0;i<N;i++)ix.push(...[0,1,2,0,2,3].map(k=>i*4+k));g.setIndex(ix);g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(N*16),4));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(N*8),2));
    this.o=new T.Mesh(g,new T.MeshBasicMaterial({color:'#0b0b0c',alphaMap:iz(),vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-7}));this.o.frustumCulled=false;this.o.renderOrder=2;scene.add(this.o)}
  // a: koyuluk; 0 ise teker yerden iz bırakmıyor
  add(id,x,y,z,w,a){const o=this.last.get(id);let E=null,V=0;if(!a){if(o)this.last.delete(id);return}if(o){const dx=x-o[0],dz=z-o[2],L=Math.hypot(dx,dz);if(L<.25)return;if(L<4){const nx=dz/L*w*.6,nz=-dx/L*w*.6,k=this.i++%this.N,P=o[4]||[o[0]+nx,o[2]+nz,o[0]-nx,o[2]-nz],v=o[5]||0,A=this.g.attributes;E=[x+nx,z+nz,x-nx,z-nz];V=v+L/1.6; // önceki parçanın bittiği köşelerden başlar: dönüşte ek yeri açılmaz
    this.q.set([P[0],o[1],P[1],P[2],o[1],P[3],E[2],y,E[3],E[0],y,E[1]],k*12);for(let i=0;i<4;i++){A.color.setXYZW(k*4+i,1,1,1,i<2?o[3]:a);A.uv.setXY(k*4+i,i===1||i===2?1:0,i<2?v:V)}A.color.needsUpdate=A.uv.needsUpdate=true;this.dirty=true}}this.last.set(id,[x,y,z,o?a:a*.3,E,V])}
  update(cam){const bx=Math.round(cam.x/64)*64,bz=Math.round(cam.z/64)*64,o=this.o.position;if(!this.dirty&&o.x===bx&&o.z===bz)return;o.set(bx,0,bz);this.dirty=false;const p=this.g.attributes.position.array;for(let i=0;i<p.length;i+=3){p[i]=this.q[i]-bx;p[i+1]=this.q[i+1]+.02;p[i+2]=this.q[i+2]-bz}this.g.attributes.position.needsUpdate=true}
}
