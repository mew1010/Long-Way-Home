// Kardaki izler: lastik izleri 64 m'lik kayan dokuya (R: oyuk, G: kabarık kenar) yazılır; ayak izleri tek InstancedMesh yüksek çözünürlüklü bot çıkartmasıdır.
import {T,V,U} from './geo.js';
import {groundY} from './road.js';
import {clamp} from './util.js';
const S=64,MAX=500,SIL=[2,2,2,2],YAN=[1,-1,-1,1],FP_MAX=120;
const _m4=new T.Matrix4(),_q=new T.Quaternion(),_y=V(0,1,0),_sc=V(1,1,1),_pos=V(0,0,0);
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};

// yüksek çözünürlüklü bot ayak izi dokusu (128x256, doğrusal): R çöküklük, G kenar kabarıklığı, B/A kabartma eğimi (nx,ny)
// X:-1 sağ(dış), +1 sol(iç kemer/başparmak); Y:-1 topuk (-Z), +1 burun (+Z) — sağ ayak biçimi, sol ayak shader'da aynalanır
let fpTex=null;
function makeFootTex(){
  if(fpTex||!globalThis.document?.createElement)return fpTex;
  const W=128,H=256,dep=new Float32Array(W*H),rim=new Float32Array(W*H),ht=new Float32Array(W*H);
  const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  // yumuşak min/max ile küt burunlu kışlık bot tabanı + ayrı at nalı topuk (işaretli uzaklık alanı)
  const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return a*h+b*(1-h)-k*h*(1-h)};
  const smax=(a,b,k)=>-smin(-a,-b,k);
  const sdEll=(x,y,cx,cy,rx,ry)=>{const dx=(x-cx)/rx,dy=(y-cy)/ry;return(Math.hypot(dx,dy)-1)*Math.min(rx,ry)};
  const sdRBox=(x,y,cx,cy,bx,by,r)=>{const qx=Math.abs(x-cx)-bx+r,qy=Math.abs(y-cy)-by+r;return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r};
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const u=i/(W-1),v=j/(H-1),X=u*2-1,Y=v*2-1;
    // burun & ön taban: geniş küt burun (başparmak tarafı +X hafif uzun, dış yan -X yuvarlak) + hafif iç kemer oyuğu
    const dToe=sdEll(X,Y,.06,.50,.36,.27);
    const dBall=sdEll(X,Y,-.02,.22,.43,.28);
    const dMid=sdRBox(X,Y,-.03,.08,.36,.22,.16);
    let dFore=smin(smin(dToe,dBall,.16),dMid,.12);
    // iç kemer oyuğu (+X, Y≈-0.02) ve ön taban arka kesimi (topuktan temiz ayrılır)
    const dArch=-sdEll(X,Y,.48,-.04,.24,.22);
    dFore=smax(dFore,dArch,.08);
    dFore=smax(dFore,-(Y+.07),.07);
    // ayrı topuk: önü hafif düz, arkası yuvarlak bot topuğu (Y: -0.78..-0.22)
    const dHeel=smin(sdRBox(X,Y,-.01,-.46,.33,.22,.15),sdEll(X,Y,-.01,-.53,.32,.25),.08);
    const dHeelC=smax(dHeel,Y+.20,.05);
    // hafif kar tanesi pürüzü (doğal yumuşak kenar)
    const gr=(hash(i>>2,j>>2)-.5)*.032+(hash(i>>1,j>>1)-.5)*.018;
    const sdf=Math.min(dFore,dHeelC)+gr;
    const edgeFade=sm(0,.09,u)*sm(1,.91,u)*sm(0,.07,v)*sm(1,.93,v);
    // yumuşak eğimli çukur duvarı + alt diş izi
    const cav=1-sm(-.11,.055,sdf);
    const lug=.86+.14*sm(-.35,.35,Math.sin(Y*34+Math.abs(X)*3.5));
    const d=cav*lug*edgeFade;
    // yumuşak kabarık ezilmiş kar kenarı
    const r=clamp(Math.exp(-Math.pow((sdf-.095)/.115,2))*(1-cav*.88)*(.82+.28*hash(i>>2,j>>2))*edgeFade*.72,0,1);
    const k=j*W+i;dep[k]=d;rim[k]=r;ht[k]=r*.42-d;
  }
  const buf=new Uint8Array(W*H*4),B=x=>Math.max(0,Math.min(255,Math.round(x*255)));
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=j*W+i,i0=Math.max(0,i-2),i1=Math.min(W-1,i+2),j0=Math.max(0,j-2),j1=Math.min(H-1,j+2);
    const gx=(ht[j*W+i1]-ht[j*W+i0])*1.65,gy=(ht[j1*W+i]-ht[j0*W+i])*1.65;
    buf[k*4]=B(dep[k]);buf[k*4+1]=B(rim[k]);buf[k*4+2]=B(clamp(.5-gx*.5,0,1));buf[k*4+3]=B(clamp(.5-gy*.5,0,1));
  }
  const t=new T.DataTexture(buf,W,H);
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=T.NoColorSpace;t.needsUpdate=true;
  return fpTex=t;
}

function makeFootMat(){
  const m=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-7});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uFpTex:{value:makeFootTex()},uSnow:U.uSnow,uSun:U.uSun,uNight:U.uNight,uWet:U.uWet});
    s.vertexShader='attribute vec3 aFp;\nvarying vec2 vFu;\nvarying vec3 vFp,vRight,vFwd;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vFu=uv;vFp=aFp;
        vRight=normalize((modelMatrix*instanceMatrix*vec4(1.,0.,0.,0.)).xyz);
        vFwd=normalize((modelMatrix*instanceMatrix*vec4(0.,0.,1.,0.)).xyz);`);
    s.fragmentShader='uniform sampler2D uFpTex;uniform float uSnow,uNight,uWet;uniform vec3 uSun;\nvarying vec2 vFu;varying vec3 vFp,vRight,vFwd;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 fuv=vec2(vFp.x>0.?vFu.x:1.-vFu.x,1.-vFu.y);
        vec4 fp=texture2D(uFpTex,fuv);
        float dep=fp.r,rim=fp.g,mask=clamp(dep+rim*.65,0.,1.);
        if(mask<.015)discard;
        float litS=smoothstep(-.05,.55,uSun.y)*(1.-uNight);
        vec3 fresh=mix(vec3(.76,.84,.96),vec3(.93,.96,.99),litS*.65+.35);
        vec3 packed=mix(vec3(.50,.59,.74),vec3(.67,.74,.84),litS*.5+.5);
        vec3 thinC=vec3(.32,.36,.41);
        float ao=1.-dep*.22;
        vec3 col=mix(fresh*1.03,packed*ao,smoothstep(.04,.58,dep));
        // ince karda hafif koyulaşabilir, kalın karda ezilmiş kar kalır
        col=mix(col,thinC,dep*vFp.z*smoothstep(.55,.12,uSnow)*.48);
        diffuseColor.rgb=col;
        diffuseColor.a=clamp(dep*.92+rim*.48,0.,1.)*smoothstep(.05,.20,uSnow)*vFp.y;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {vec2 fuv2=vec2(vFp.x>0.?vFu.x:1.-vFu.x,1.-vFu.y);vec4 fp2=texture2D(uFpTex,fuv2);
        float nx=(fp2.b-.5)*2.*vFp.x,ny=(fp2.a-.5)*2.;
        vec3 wN=normalize(vec3(0.,1.,0.)+vRight*nx*1.25+vFwd*ny*1.25);
        normal=normalize((viewMatrix*vec4(wN,0.)).xyz);}`);
  };
  return m;
}

export class Trail{
  constructor(ren,lite,scene){this.ren=ren;const n=lite?1024:2048;this.rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:false});U.uTrail.value=this.rt.texture;
    const g=this.g=new T.BufferGeometry(),M=o=>new T.ShaderMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide,vertexShader:`varying float v;void main(){v=position.z;gl_Position=vec4(position.xy/${S/2}.-1.,0.,1.);}`,
      // R: yuvarlak lastik oyuğu + hafif diş, G: iki yanda ezilip kabaran kar kenarı
      fragmentShader:`varying float v;void main(){if(v>1.5){gl_FragColor=vec4(0.);return;}float a=abs(v);float rut=(1.-smoothstep(.26,.72,a))*(.86+.14*cos(a*16.));float rim=exp(-pow((a-.78)/.14,2.))*.85;gl_FragColor=vec4(rut,rim,0.,1.);}`,...o});
    this.p=new Float32Array(MAX*18);g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));
    // önce silinen şeritler yazılır, sonra izler: kenarı yumuşak, üst üste binen izde koyu olan kalır
    this.m=new T.Mesh(g,[M({}),M({transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor})]);this.m.frustumCulled=false;this.sc=new T.Scene();this.sc.add(this.m);this.cam=new T.Camera();this.last=new Map();this.n=0;
    // ayak izi çıkartmaları: yüksek çözünürlüklü bot dokusu, tek çizim çağrısı (low/mid/high aynı netlikte)
    this.fpN=0;this.fpI=0;this.fp=null;
    if(scene){
      const fg=new T.PlaneGeometry(.22,.38).rotateX(-Math.PI/2);
      this.fpAttr=new Float32Array(FP_MAX*3);
      fg.setAttribute('aFp',new T.InstancedBufferAttribute(this.fpAttr,3).setUsage(T.DynamicDrawUsage));
      this.fp=new T.InstancedMesh(fg,makeFootMat(),FP_MAX);
      this.fp.count=0;this.fp.frustumCulled=false;this.fp.receiveShadow=true;this.fp.renderOrder=2;
      scene.add(this.fp);
    }
  }
  dispose(){this.rt.dispose();this.g.dispose();for(const m of this.m.material)m.dispose();if(this.fp){this.fp.parent?.remove(this.fp);this.fp.geometry.dispose();this.fp.material.dispose();this.fp.dispose()}}
  // v: köşelerin enine konumu (-1..1, kenarda iz söner); silmede 2
  quad(q,v){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,z]of q){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
    const x0=Math.floor(a/S)*S,z0=Math.floor(b/S)*S;for(let X=x0;X<c;X+=S)for(let Z=z0;Z<d;Z+=S){if(this.n>=MAX)return;let k=this.n++*18;for(const i of[0,1,2,0,2,3]){this.p[k++]=q[i][0]-X;this.p[k++]=q[i][1]-Z;this.p[k++]=v[i]}}}
  // bir tekerin önceki yerinden şimdikine iz
  line(id,x,z,w,h){const o=this.last.get(id);if(o){const dx=x-o[0],dz=z-o[1],L=Math.hypot(dx,dz);if(L<.06)return;if(L<6){const a=dx/L*.05,b=dz/L*.05,nx=dz/L*w*.74,nz=-dx/L*w*.74;this.quad([[o[0]-a+nx,o[1]-b+nz],[o[0]-a-nx,o[1]-b-nz],[x+a-nx,z+b-nz],[x+a+nx,z+b+nz]],YAN)}}this.last.set(id,[x,z])}
  // kapalı alan ya da kürenmiş park yeri üstüne ayak izi basma
  drySpot(g,x,z,q){
    const rd=g.road,p=rd.at(q.s,{});if(p.tun)return true;
    const st=g.stops?.cur;
    if(st?.isik)for(const l of st.isik){if(l.canopy)continue;const s=Math.sin(l.u),c=Math.cos(l.u),dx=x-l.x,dz=z-l.z,al=Math.abs(dx*c-dz*s),ac=Math.abs(dx*s+dz*c);if(al<l.w+2.4&&ac<4.5)return true}
    if(!rd.net&&q.d>p.hr&&p.pad>1&&g.world.kar(q.s,q.d-p.hr,p.pad)[1]<0)return true;
    return false;
  }
  stampFoot(g,x,z,h,side){
    if(!this.fp)return;
    const s=Math.sin(h),k=Math.cos(h),e=side*.115,X=x-e*k,Z=z+e*s;
    const q=g.road.project(X,Z,g.walk.s??g.car.s);
    if(this.drySpot(g,X,Z,q))return;
    const y=groundY(g.road,X,Z,q),p=g.road.at(q.s,{});
    const onRoad=Math.abs(q.d)<(q.d>0?p.hr:p.hl)-.4;
    const thin=onRoad?.75:0; // yol üstünde ince karda hafif koyulaşabilir
    const idx=this.fpI%FP_MAX;this.fpI++;this.fpN=Math.min(FP_MAX,this.fpN+1);
    const toeOut=h-side*.09; // doğal yürüyüşte burun hafif dışa bakar
    _m4.compose(_pos.set(X,y+.028,Z),_q.setFromAxisAngle(_y,toeOut),_sc.set(1,1,1));
    this.fp.setMatrixAt(idx,_m4);
    this.fpAttr[idx*3]=side;this.fpAttr[idx*3+1]=1;this.fpAttr[idx*3+2]=thin;
    this.fp.count=this.fpN;this.fp.instanceMatrix.needsUpdate=true;this.fp.geometry.attributes.aFp.needsUpdate=true;
  }
  update(g,foot){const c=g.car,H=S/2,o=this.o;this.n=0;const at=foot?g.walk:c,x=at.x,z=at.z;
    if(!o||Math.hypot(x-o[0],z-o[1])>20){this.quad([[0,0],[S,0],[S,S],[0,S]],SIL);this.last.clear()}
    else{const R=(a,b,d,e)=>this.quad([[a,d],[b,d],[b,e],[a,e]],SIL),dx=x-o[0],dz=z-o[1];if(dx)R(Math.min(x,o[0])+(dx>0?H:-H)-.1,Math.max(x,o[0])+(dx>0?H:-H)+.1,0,S);if(dz)R(0,S,Math.min(z,o[1])+(dz>0?H:-H)-.1,Math.max(z,o[1])+(dz>0?H:-H)+.1)}
    const nc=this.n;this.o=[x,z];const W=(id,X,Z,h,a,b,w)=>{const s=Math.sin(h),k=Math.cos(h);X+=a*k+b*s;Z+=b*k-a*s;if(Math.abs(X-x)<H-2&&Math.abs(Z-z)<H-2)this.line(id,X,Z,w);else this.last.delete(id)};
    g.rig.wheels.forEach((w,i)=>W(i,c.x,c.z,c.h,w.x,w.z,.24));
    for(const v of g.traffic.v){const P=v.P;if(!P||Math.abs(P.x-x)>H||Math.abs(P.z-z)>H)continue;const a=(v.m.W||1.8)/2-.2;for(const e of[a,-a])W(v.id*2+(e>0?100:101),P.x,P.z,P.h,e,-(v.m.L||4.4)*.28,v.heavy?.42:.24)}
    // ayak izi: sağ/sol sırayla yüksek çözünürlüklü çıkartma
    if(foot&&!g.walk.air&&!g.walk.masa){const f=this.f;if(!f||Math.hypot(x-f[0],z-f[1])>.56){if(f){const h=Math.atan2(x-f[0],z-f[1]);this.sd=-(this.sd||1);this.stampFoot(g,x,z,h,this.sd)}this.f=[x,z]}}
    else if(!foot)this.f=null;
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
