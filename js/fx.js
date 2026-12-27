// Gerçekçi görüntü hattı: prosedürel PBR dokuları, PMREM ortam yansıması, eğimli yol düzlemsel yansıması, hacimsel ışık ve HDR kompozisyon
import {T,V,U} from './geo.js';
import {clamp,lerp,smooth,rng,damp} from './util.js';

const FULL_VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const quadGeo=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));return g};

// 1) Prosedürel PBR doku dizisi (256x256x6, doğrusal): RGB = (nx, ny, roughness), A = AO
// Katmanlar: 0 asfalt, 1 sıva/beton, 2 kar/buz, 3 galvaniz metal/bariyer, 4 araba boyası/deri, 5 su birikintisi & yağmur halkası
let _pbr=null,_dummy=null;
export function dummyTex(){if(_dummy)return _dummy;const t=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return _dummy=t}
export function makePBR(){
  if(_pbr||typeof document==='undefined')return _pbr;
  const N=256,L=6,buf=new Uint8Array(N*N*L*4),r=rng(1337),G={};
  const h2=(x,y,p,s)=>{const k=p+'_'+s,a=G[k]||(G[k]=Float32Array.from({length:p*p},()=>r()));const X=((x%p)+p)%p,Y=((y%p)+p)%p;const i=X|0,j=Y|0,fx=X-i,fy=Y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),q=(m,n)=>a[(n%p)*p+m%p];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
  const fbm=(x,y,p,o,s)=>{let a=.5,t=0,w=0;for(let i=0;i<o;i++){t+=a*h2(x*(p<<i),y*(p<<i),p<<i,s+i);w+=a;a*=.52}return t/w};
  const B=v=>Math.max(0,Math.min(255,Math.round(v*255)));
  const H=new Float32Array(N*N),RG=new Float32Array(N*N),AO=new Float32Array(N*N);
  const pack=(layer,slope)=>{
    const off=layer*N*N*4;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=y*N+x,hx=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N],hy=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x],k=off+i*4;
      buf[k]=B(.5-hx*slope);buf[k+1]=B(.5-hy*slope);buf[k+2]=B(RG[i]);buf[k+3]=B(AO[i]);
    }
  };
  // 0: Asfalt (ince mıcır tanesi, zift mikro çatlakları, teker aşınması)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=y*N+x,gr=h2(u*64,v*64,64,1)*.55+h2(u*128,v*128,128,2)*.45;
    const med=fbm(u,v,8,3,3),cr=1-smooth(.0,.035,Math.abs(fbm(u,v,4,3,7)-.5));
    const peb=smooth(.32,.78,gr);H[i]=peb*.55+med*.3-cr*.45;
    RG[i]=clamp(.88-.22*peb+.08*(med-.5)-.38*cr,.32,.96);AO[i]=clamp(.74+.26*peb-.32*cr,.42,1);
  }
  pack(0,2.8);
  // 1: Sıva / beton / tuğla derzi (bina duvarı ve kaldırım)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=y*N+x,trow=fbm(u,v,6,4,11),pore=h2(u*64,v*64,64,15);
    const seamY=smooth(.46,.5,Math.abs((v*4)%1-.5)),seamX=smooth(.48,.5,Math.abs(((u*2+((v*4|0)%2)*.5)%1)-.5));
    const seam=Math.max(seamY*.6,seamX*.35);H[i]=trow*.75+pore*.25-seam*.35;
    RG[i]=clamp(.78+.18*(1-trow)+seam*.1,.62,.97);AO[i]=clamp(.82+.18*trow-seam*.28,.52,1);
  }
  pack(1,2.0);
  // 2: Kar / buz kabuğu / sıkışmış toprak (rüzgâr dalgası + mikro kristal parıltı)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=y*N+x,drift=fbm(u,v*1.5,4,4,21),spark=h2(u*128,v*128,128,26);
    H[i]=drift*.82+spark*.18;
    RG[i]=clamp(.42+.44*(1-drift)-.28*smooth(.86,.99,spark),.22,.9);AO[i]=clamp(.8+.2*drift,.68,1);
  }
  pack(2,1.9);
  // 3: Galvaniz metal / bariyer / direk (yönlü fırça + hafif oksit)
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=y*N+x,br=h2(u*8,v*64,64,31)*.65+h2(u*32,v*128,128,32)*.35;
    const ox=fbm(u,v,4,3,35),rib=.5+.5*Math.sin(v*Math.PI*6);
    H[i]=br*.35+rib*.55+ox*.1;RG[i]=clamp(.26+.28*ox+.1*(1-br),.18,.68);AO[i]=clamp(.76+.24*rib-.14*ox,.58,1);
  }
  pack(3,1.8);
  // 4: Araba boyası portakal kabuğu + iç deri tanesi
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,i=y*N+x,cell=h2(u*32,v*32,32,41),fine=h2(u*128,v*128,128,42);
    const flk=smooth(.78,.99,h2(u*128,v*128,128,45));
    H[i]=cell*.65+fine*.35;RG[i]=clamp(.12+.14*(1-cell)-.06*flk,.06,.34);AO[i]=clamp(.88+.12*cell,.78,1);
  }
  pack(4,1.1);
  // 5: Su birikintisi maskesi (R: iri göllenme, G: ince nem, B: yağmur damla hücresi fazı, A: damla yarıçapı)
  const off=5*N*N*4;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/N,v=y/N,k=off+(y*N+x)*4;
    const p1=fbm(u,v,3,4,51),p2=fbm(u+.31,v+.17,8,3,55);
    // 8x8 dikişsiz damla hücreleri
    const cu=u*8,cv=v*8,ci=cu|0,cj=cv|0,fu=cu-ci,fv=cv-cj;
    const ox=.25+.5*h2(ci+.5,cj+.5,8,61),oy=.25+.5*h2(ci+.5,cj+.5,8,62),ph=h2(ci+.5,cj+.5,8,63);
    const d=Math.hypot(fu-ox,fv-oy)*2;
    buf[k]=B(clamp((p1-.32)*2.1,0,1));buf[k+1]=B(p2);buf[k+2]=B(ph);buf[k+3]=B(clamp(1-d,0,1));
  }
  const t=new T.DataArrayTexture(buf,N,N,L);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=8;t.colorSpace=T.NoColorSpace;t.needsUpdate=true;
  return _pbr=t;
}

// 2) PMREM ortam haritası: gökyüzü, güneş parlaması, ufuk/şehir ışığı ve zemin yansımasını gerçek PMREM'e pişirir
export class EnvProbe{
  constructor(ren){
    this.ren=ren;this.pmrem=new T.PMREMGenerator(ren);this.pmrem.compileEquirectangularShader?.();
    this.sc=new T.Scene();
    this.u={top:{value:new T.Color('#4a8fd4')},hor:{value:new T.Color('#c8e2f0')},sun:{value:V(0,1,0)},sc:{value:new T.Color('#fff')},gnd:{value:new T.Color('#444038')},night:{value:0},cl:{value:.4},wet:{value:0},env:{value:1}};
    this.m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.u,
      vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 vD;uniform vec3 top,hor,sun,sc,gnd;uniform float night,cl,wet,env;
      void main(){vec3 d=normalize(vD);float y=d.y;
        vec3 sky=mix(hor,top,pow(smoothstep(0.,.75,max(y,0.)),.6));
        float sd=max(dot(d,normalize(sun)),0.);
        sky+=sc*(pow(sd,10.)*.35+pow(sd,90.)*1.2)*(1.-cl*.65)*(1.-night*.85);
        // gece gök kubbe ve ufuk yansıma tabanı: geceyi aydınlatmadan araba silüeti, boyası ve kromda doğal derinlik verir
        sky+=vec3(.032,.044,.072)*smoothstep(-.05,.65,y)*night;
        sky+=vec3(.038,.028,.018)*exp(-abs(y)*5.)*night*(1.-cl*.25)*(.65+.35*sin(atan(d.x,d.z)*4.));
        vec3 gr=gnd*mix(.34,.08,night)*mix(1.,.65,wet)+hor*.14;
        vec3 col=mix(gr,sky,smoothstep(-.06,.05,y))*env;
        gl_FragColor=vec4(col,1.);}`});
    this.mesh=new T.Mesh(new T.SphereGeometry(20,24,14),this.m);this.sc.add(this.mesh);
    this.rt=null;this.last=-9;this.sig='';
  }
  update(sky,scene,force){
    const k=[sky.t*40|0,U.uNight.value*20|0,Math.round(sky.hor.r*40),Math.round(sky.hor.g*40),Math.round(sky.hor.b*40),sky.w.cloud*10|0,sky.w.fog*10|0,sky.wet*5|0,U.uEnv.value*5|0].join(',');
    const now=U.uTime.value;
    if(!force&&this.rt&&k===this.sig&&(now-this.last+3600)%3600<1.8)return;
    this.sig=k;this.last=now;
    const u=this.u;u.top.value.copy(sky.top);u.hor.value.copy(sky.hor);u.sun.value.copy(sky.dir);
    u.sc.value.copy(sky.sun.color);u.gnd.value.copy(sky.hemi.groundColor);
    u.night.value=U.uNight.value;u.cl.value=sky.w.cloud;u.wet.value=U.uWet.value;u.env.value=U.uEnv.value;
    const prev=this.rt,ac=this.ren.autoClear,sm=this.ren.shadowMap.autoUpdate;
    this.ren.autoClear=true;this.ren.shadowMap.autoUpdate=false;
    this.rt=this.pmrem.fromScene(this.sc,.025);
    this.ren.autoClear=ac;this.ren.shadowMap.autoUpdate=sm;
    scene.environment=this.rt.texture;
    if(prev)prev.dispose();
  }
  dispose(){this.rt?.dispose();this.rt=null;this.mesh.geometry.dispose();this.m.dispose();this.pmrem.dispose()}
}

// 3) Eğimli yolda düzlemsel yansıma: arabanın altındaki yol eğimine göre ayna kamera + eğik yakın kesme düzlemi
const _p0=V(),_p1=V(),_n=V(),_t=V(),_r=V(),_pos=V(),_fwd=V(),_up=V(),_tgt=V(),_pl=new T.Plane(),_vpl=new T.Vector4(),_q=new T.Vector4(),_m4=new T.Matrix4(),_c4=new T.Vector4();
export class PlanarRefl{
  constructor(ren,scale){
    this.ren=ren;this.scale=scale;this.rt=null;this.w=0;this.h=0;
    this.cam=new T.PerspectiveCamera(62,1,.12,1800);
    this.sn=V(0,1,0);
  }
  ensure(bw,bh){
    const w=Math.max(192,Math.min(960,Math.round(bw*this.scale))),h=Math.max(108,Math.min(540,Math.round(bh*this.scale)));
    if(this.rt&&this.w===w&&this.h===h)return;
    this.rt?.dispose();this.w=w;this.h=h;
    this.rt=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
    this.rt.texture.colorSpace=T.LinearSRGBColorSpace;
  }
  render(scene,cam,road,car,walk,world,traffic,marks,hideExtras,bw,bh,dt=.016){
    const wet=U.uWet.value;
    // kuru havada bu geçiş hiç çizilmez
    if(wet<.03||this.scale<=0){U.uPlanarAmt.value=0;U.uReflTex.value=dummyTex();return}
    this.ensure(bw,bh);
    // yansıma düzlemi: arabanın altındaki yolun yüksekliği ve eğimi
    const foot=walk?.active&&walk.mode==='out',s0=foot?walk.s:car.s,dir=foot?1:(Math.cos(car.h-(car.road?.h||0))>=0?1:-1);
    const a=road.at(s0,{}),b=road.at(Math.max(0,s0+dir*16),{});
    _p0.set(foot?walk.x:car.x,foot?a.y:car.y,foot?walk.z:car.z);
    _t.set(b.x-a.x,b.y-a.y,b.z-a.z);
    if(_t.lengthSq()<.01)_n.set(0,1,0);else{_t.normalize();_r.crossVectors(_t,V(0,1,0));if(_r.lengthSq()<1e-5)_n.set(0,1,0);else{_r.normalize();_n.crossVectors(_r,_t).normalize();if(_n.y<0)_n.negate()}}
    // yoldaki 4 m kiriş eklerinde titremesin diye normali kare hızından bağımsız yumuşat
    if(dt>0)this.sn.lerp(_n,1-Math.exp(-24*dt)).normalize();_n.copy(this.sn);
    // kamera düzlemin altındaysa yansıma çizme
    _pl.setFromNormalAndCoplanarPoint(_n,_p0);
    const camD=_pl.distanceToPoint(cam.position);
    if(camD<.08){U.uPlanarAmt.value=0;U.uReflTex.value=dummyTex();return}
    // kamerayı düzleme göre yansıt (sağ-elli baz korunur; uReflMat doğru UV'yi doğrudan izdüşürür)
    _pos.copy(cam.position).addScaledVector(_n,-2*camD);
    cam.getWorldDirection(_fwd);
    _tgt.copy(cam.position).addScaledVector(_fwd,10);
    _tgt.addScaledVector(_n,-2*_pl.distanceToPoint(_tgt));
    _up.set(0,1,0).applyQuaternion(cam.quaternion);
    _up.addScaledVector(_n,-2*_up.dot(_n));
    const rc=this.cam;rc.fov=cam.fov;rc.aspect=cam.aspect;rc.near=cam.near;rc.far=Math.min(cam.far,420);
    rc.position.copy(_pos);rc.up.copy(_up);rc.lookAt(_tgt);rc.updateMatrixWorld();rc.updateProjectionMatrix();
    // Float64 CPU çarpımı: 60 km uzakta bile yansıma kaymaz/titremez
    U.uReflMat.value.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse).multiply(cam.matrixWorld);
    // görünüm uzayında düzlem: tepelerde ve çukurlarda sapmayı yumuşakça söndürmek için
    _m4.copy(cam.matrixWorldInverse).transpose(); // inverse-transpose = cam.matrixWorld^T, ama Three Plane.applyMatrix4 zaten normal matrisi hesaplar
    const vp=_pl.clone().applyMatrix4(cam.matrixWorldInverse);
    U.uReflPlane.value.set(vp.normal.x,vp.normal.y,vp.normal.z,vp.constant);
    // Lengyel eğik yakın kesme düzlemi: yol altındaki geometriyi gölgelendirici yeniden derlemeden keser
    const rp=_pl.clone();rp.constant+=.03;rp.applyMatrix4(rc.matrixWorldInverse);
    _vpl.set(rp.normal.x,rp.normal.y,rp.normal.z,rp.constant);
    const pm=rc.projectionMatrix,e=pm.elements;
    _q.set((Math.sign(_vpl.x)+e[8])/e[0],(Math.sign(_vpl.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    const den=_vpl.dot(_q);
    if(Math.abs(den)>1e-4){_c4.copy(_vpl).multiplyScalar(2/den);e[2]=_c4.x;e[6]=_c4.y;e[10]=_c4.z+1;e[14]=_c4.w}
    // WebGL2 geri besleme döngüsünü önlemek için çizim sırasında sahte doku bağla ve yol yüzeyini/çıkartmaları gizle
    U.uReflTex.value=dummyTex();U.uPlanarAmt.value=0;
    const hid=[],hide=o=>{if(o&&o.visible){o.visible=false;hid.push(o)}};
    hide(marks?.o);hide(traffic?.ao);hide(traffic?.beam);hide(traffic?.vol);
    if(hideExtras)for(const o of hideExtras)hide(o);
    // yol yüzeyi, kar, hacimsel koniler, ufak otlar ve uzak orman yansımada gizlenir (hem geri beslemeyi önler hem hızlandırır)
    const rm=world?.mStatic?.road,sm=world?.mStatic?.snow,lm=world?.mStatic?.line,hm=world?.mStatic?.hole,pm0=World_pool_ref(world),vm0=world?.constructor?.volLamp;
    if(world?.chunks)for(const ch of world.chunks.values())for(const o of ch.grp.children){const mt=o.material;if(mt===rm||mt===sm||mt===lm||mt===hm||mt===pm0||mt===vm0||o.small||o.off)hide(o)}
    const prevRT=this.ren.getRenderTarget(),shA=this.ren.shadowMap.autoUpdate;
    this.ren.shadowMap.autoUpdate=false;
    this.ren.setRenderTarget(this.rt);this.ren.clear();this.ren.render(scene,rc);
    this.ren.setRenderTarget(prevRT);this.ren.shadowMap.autoUpdate=shA;
    for(const o of hid)o.visible=true;
    U.uReflTex.value=this.rt.texture;
    U.uPlanarAmt.value=smooth(.03,.25,wet);
  }
  dispose(){this.rt?.dispose();this.rt=null}
}
const World_pool_ref=w=>w?.constructor?.pool||null;

// 4) 3B Hacimsel ışık konisi (araba farı, sokak lambası, benzinlik) + derinliğe göre yumuşak kesişim + gerçek far kesim deseni
let _coneGeo=null,_hlTex=null;
export const VOL_U={uDepthTex:{value:null},uCamNF:{value:new T.Vector2(.12,7000)},uVolRes:{value:new T.Vector2(640,360)},uHasDepth:{value:0}};
// Avrupa/ECE kısa far kesim çizgisi dokusu (tek SpotLight.map): solda alçak yatay kesim, sağ kenarda +15° tabela aydınlatması, çift odak
export function headlightMap(){
  if(_hlTex||typeof document==='undefined')return _hlTex;
  const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),img=g.createImageData(N,N),d=img.data;
  const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const u=x/(N-1),v=1-y/(N-1); // u: 0 sol (karşı şerit), 1 sağ (banket); v: 1 üst, 0 alt (yakın yol)
    const r=Math.hypot(u-.5,v-.5);
    const rad=1-sm(.36,.495,r); // kare kenar sınırı kesinlikle görünmesin
    // asimetrik kesim çizgisi: sol/orta yatay (v=0.50), sağ banket hafif yükselir (öndeki aracın üst gövdesini patlatmaz)
    const cut=0.50+clamp((u-.50)*.42,0.,.12);
    const below=1-sm(cut-.018,cut+.044,v);
    // kesim çizgisinin hemen altında çift sıcak far odağı + geniş yakın yol yayılımı
    const lobeL=Math.exp(-(((u-.37)/.17)**2+((v-.40)/.11)**2));
    const lobeR=Math.exp(-(((u-.63)/.19)**2+((v-.43)/.12)**2));
    const wash=Math.exp(-(((u-.5)/.36)**2+((v-.32)/.22)**2))*.62;
    const beam=(lobeL*.85+lobeR*.95+wash)*below;
    // kesim üstü çok hafif optik dağılma (tünelde sert siyah çizgi bırakmaz)
    const scatter=Math.exp(-(((u-.5)/.34)**2+((v-.56)/.14)**2))*.065;
    const val=clamp((beam+scatter)*rad*1.12,0,1);
    // kesim kenarında hafif sıcak/serin mercek renk tonu
    const edge=sm(cut-.03,cut+.005,v)*(1-sm(cut+.005,cut+.045,v))*rad;
    const R=clamp(val*(1.02-.04*edge),0,1),G=clamp(val*(.98-.01*edge),0,1),B=clamp(val*(.90+.12*edge),0,1);
    const k=(y*N+x)*4;d[k]=Math.round(R*255);d[k+1]=Math.round(G*255);d[k+2]=Math.round(B*255);d[k+3]=255;
  }
  g.putImageData(img,0,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return _hlTex=t;
}
export function volConeGeo(){
  if(_coneGeo)return _coneGeo;
  // +z boyunca uzanan kesik koni (z: 0..1, r0=0.14 -> r1=1.0), uç noktası açık
  const seg=18,pos=[],nrm=[],uv=[],idx=[];
  for(let j=0;j<=1;j++)for(let i=0;i<=seg;i++){
    const a=i/seg*Math.PI*2,c=Math.cos(a),s=Math.sin(a),r=lerp(.14,1,j);
    pos.push(c*r,s*r,j);
    nrm.push(c,s,0);
    uv.push(i/seg,j);
  }
  const stride=seg+1;
  for(let i=0;i<seg;i++){const a=i,b=i+1,c=stride+i,d=stride+i+1;idx.push(a,b,d,a,d,c)}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeBoundingSphere();
  return _coneGeo=g;
}
export function volBeamMat(col='#ffe8be',strength=1,down=false){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
    uniforms:{uCol:{value:new T.Color(col)},uStr:{value:strength},uNight:U.uNight,uFog:U.uFog,uRain:U.uRain,uSnow:U.uSnow,uTime:U.uTime,uN:U.uN,uDepthTex:VOL_U.uDepthTex,uCamNF:VOL_U.uCamNF,uVolRes:VOL_U.uVolRes,uHasDepth:VOL_U.uHasDepth},
    vertexShader:`varying vec3 vN,vV,vW;varying float vT;
    void main(){vT=uv.y;
      #ifdef USE_INSTANCING
      mat4 mm=modelMatrix*instanceMatrix;
      #else
      mat4 mm=modelMatrix;
      #endif
      vec4 wp=mm*vec4(position,1.);vW=wp.xyz;
      vN=normalize(mat3(mm)*normal);vV=cameraPosition-wp.xyz;
      gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`uniform vec3 uCol;uniform float uStr,uNight,uFog,uRain,uSnow,uTime,uHasDepth;uniform sampler2D uN,uDepthTex;uniform vec2 uCamNF,uVolRes;
    varying vec3 vN,vV,vW;varying float vT;
    float linZ(float d){return (uCamNF.x*uCamNF.y)/(uCamNF.y-d*(uCamNF.y-uCamNF.x));}
    void main(){
      float softD=1.;
      if(uHasDepth>.5){
        float sd=texture2D(uDepthTex,clamp(gl_FragCoord.xy/uVolRes,0.001,0.999)).r;
        float dz=linZ(sd)-linZ(gl_FragCoord.z);
        if(dz<=0.)discard;
        // derinliğe göre yumuşak kesişim: yol, bariyer, araç ve duvarla sert çizgi bırakmadan erir
        softD=smoothstep(0.,${down?'1.8':'2.8'},dz);
      }
      float dist=length(vV);vec3 V=vV/max(dist,.001);
      float edge=pow(abs(dot(normalize(vN),V)),${down?'1.85':'2.05'});
      float along=smoothstep(0.,.22,vT)*pow(max(0.,1.-vT),${down?'1.7':'2.05'});
      float nearF=smoothstep(${down?'1.4,4.8':'2.6,6.8'},dist);
      float farF=smoothstep(230.,60.,dist);
      float air=${down?'clamp(.24+uFog*1.05+uRain*.52+uSnow*.68,.2,1.35)':'clamp(.30+uFog*1.15+uRain*.55+uSnow*.75,.26,1.45)'};
      float mist=.76+.4*texture2D(uN,vW.xz*.065+vec2(uTime*.032,-uTime*.024+vW.y*.055)).g;
      float a=edge*along*nearF*farF*air*mist*softD*uStr;
      if(a<.0015)discard;
      gl_FragColor=vec4(uCol*a,a);}`
  });
  m.toneMapped=false;
  return m;
}

// 5) HDR Kompozisyon: seçici emissive bloom (Jimenez 2014) + güneş huzmesi + filmik color grading + vinyet + ince gren + FXAA
// tek bir NaN/sonsuz piksel bloom'da ekranı kaplayan siyah kutuya büyür; isnan bazı sürücülerde derlemede silindiği için bitlere bakılır
const OKU=`vec3 oku(sampler2D t,vec2 u){vec3 c=texture2D(t,u).rgb;uvec3 e=floatBitsToUint(c)&0x7f800000u;return e.r==0x7f800000u||e.g==0x7f800000u||e.b==0x7f800000u?vec3(0.):c;}\n`;
export class PostFX{
  constructor(ren,tier){
    this.ren=ren;this.tier=tier;this.ok=false;this.w=0;this.h=0;this.quad=quadGeo();
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.sc=new T.Scene();this.mesh=new T.Mesh(this.quad,null);this.mesh.frustumCulled=false;this.sc.add(this.mesh);
    this.mips=[];this.sunRT=null;this.sceneRT=null;this.volRT=null;this.half=true;this.useDepth=false;
    try{
      const gl=ren.getContext(),isGL2=ren.capabilities.isWebGL2;
      const canHF=isGL2&&(!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float'));
      this.half=canHF;this.useDepth=isGL2;
      this.buildMats();
      this.ok=true;
    }catch(e){console.warn('PostFX kurulamadı, düz çizime dönülüyor',e);this.dispose()}
  }
  buildMats(){
    const mk=(fs,u)=>new T.ShaderMaterial({vertexShader:FULL_VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
    // Bloom ön-süzgeç + Karis ortalaması (gündüz kar/gökyüzü patlamaz, yalnız eşiği aşan parlak ışıklar geçer)
    this.mPref=mk(OKU+`uniform sampler2D tSrc;uniform vec2 uTexel;uniform float uThr,uKnee;varying vec2 vUv;
      vec3 pref(vec3 c){float br=max(c.r,max(c.g,c.b));float rq=clamp(br-uThr+uKnee,0.,2.*uKnee);rq=rq*rq/(4.*uKnee+1e-4);return c*max(rq,br-uThr)/max(br,1e-4);}
      void main(){
        vec3 a=pref(oku(tSrc,vUv+uTexel*vec2(-1.,-1.))),b=pref(oku(tSrc,vUv+uTexel*vec2(1.,-1.)));
        vec3 c=pref(oku(tSrc,vUv+uTexel*vec2(-1.,1.))),d=pref(oku(tSrc,vUv+uTexel*vec2(1.,1.)));
        float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
        gl_FragColor=vec4((a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd),1.);}`,
      {tSrc:{value:null},uTexel:{value:new T.Vector2()},uThr:{value:1.2},uKnee:{value:.35}});
    // Jimenez 13-örnekli alt-örnekleme
    this.mDown=mk(`uniform sampler2D tSrc;uniform vec2 uTexel;varying vec2 vUv;
      void main(){vec2 t=uTexel;
        vec3 e=texture2D(tSrc,vUv).rgb*.125;
        vec3 a=texture2D(tSrc,vUv+vec2(-2.,-2.)*t).rgb,b=texture2D(tSrc,vUv+vec2(0.,-2.)*t).rgb,c=texture2D(tSrc,vUv+vec2(2.,-2.)*t).rgb;
        vec3 d=texture2D(tSrc,vUv+vec2(-2.,0.)*t).rgb,f=texture2D(tSrc,vUv+vec2(2.,0.)*t).rgb;
        vec3 g=texture2D(tSrc,vUv+vec2(-2.,2.)*t).rgb,h=texture2D(tSrc,vUv+vec2(0.,2.)*t).rgb,i=texture2D(tSrc,vUv+vec2(2.,2.)*t).rgb;
        vec3 j=texture2D(tSrc,vUv+vec2(-1.,-1.)*t).rgb,k=texture2D(tSrc,vUv+vec2(1.,-1.)*t).rgb,l=texture2D(tSrc,vUv+vec2(-1.,1.)*t).rgb,m=texture2D(tSrc,vUv+vec2(1.,1.)*t).rgb;
        vec3 o=e+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;
        gl_FragColor=vec4(o,1.);}`,
      {tSrc:{value:null},uTexel:{value:new T.Vector2()}});
    // 9-örnekli yumuşak tent üst-örnekleme (eklemeli)
    this.mUp=mk(`uniform sampler2D tSrc;uniform vec2 uTexel;uniform float uRad;varying vec2 vUv;
      void main(){vec2 t=uTexel*uRad;
        vec3 s=texture2D(tSrc,vUv).rgb*4.;
        s+=(texture2D(tSrc,vUv+vec2(-t.x,0.)).rgb+texture2D(tSrc,vUv+vec2(t.x,0.)).rgb+texture2D(tSrc,vUv+vec2(0.,-t.y)).rgb+texture2D(tSrc,vUv+vec2(0.,t.y)).rgb)*2.;
        s+=texture2D(tSrc,vUv+vec2(-t.x,-t.y)).rgb+texture2D(tSrc,vUv+vec2(t.x,-t.y)).rgb+texture2D(tSrc,vUv+vec2(-t.x,t.y)).rgb+texture2D(tSrc,vUv+vec2(t.x,t.y)).rgb;
        gl_FragColor=vec4(s/16.,1.);}`,
      {tSrc:{value:null},uTexel:{value:new T.Vector2()},uRad:{value:1.25}});
    this.mUp.transparent=true;this.mUp.blending=T.AdditiveBlending;
    // Gündüz/günbatımı hafif güneş huzmesi (yalnız high, güneş öndeyken)
    this.mSun=mk(OKU+`uniform sampler2D tSrc;uniform vec2 uSunPos;uniform vec3 uSunCol;uniform float uAmt;varying vec2 vUv;
      void main(){
        vec2 d=(uSunPos-vUv)/14.;vec2 p=vUv;float dec=1.;vec3 acc=vec3(0.);
        for(int i=0;i<14;i++){p+=d;vec3 s=oku(tSrc,clamp(p,0.002,0.998));
          float lum=dot(s,vec3(.2126,.7152,.0722));
          float skyM=smoothstep(.45,1.25,lum)*smoothstep(1.1,.05,length(p-uSunPos));
          acc+=s*skyM*dec;dec*=.9;}
        gl_FragColor=vec4(acc*uSunCol*uAmt*.055,1.);}`,
      {tSrc:{value:null},uSunPos:{value:new T.Vector2(.5,.5)},uSunCol:{value:new T.Color('#ffd09a')},uAmt:{value:0}});
    // Son bileşik geçiş: hafif FXAA + derinlik-yumuşak hacimsel ışık + emissive bloom + güneş huzmesi + filmik ton eğrisi + saat/hava renk düzeltme + vinyet + ince gren
    this.mComp=mk(OKU+`uniform sampler2D tSrc,tBloom,tSun,tVol;uniform vec2 uTexel;uniform float uBloomAmt,uSunAmt,uVolAmt,uExp,uNight,uDusk,uSnow,uRain,uFog,uTime,uFxaa;varying vec2 vUv;
      float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      vec3 fxaa(vec2 uv){
        vec3 m=oku(tSrc,uv);if(uFxaa<.5)return m;
        vec3 nw=oku(tSrc,uv+vec2(-1.,-1.)*uTexel),ne=oku(tSrc,uv+vec2(1.,-1.)*uTexel);
        vec3 sw=oku(tSrc,uv+vec2(-1.,1.)*uTexel),se=oku(tSrc,uv+vec2(1.,1.)*uTexel);
        float lm=lum(m),lnw=lum(nw),lne=lum(ne),lsw=lum(sw),lse=lum(se);
        float lmin=min(lm,min(min(lnw,lne),min(lsw,lse))),lmax=max(lm,max(max(lnw,lne),max(lsw,lse)));
        float rng=lmax-lmin;if(rng<max(.045,lmax*.11))return m;
        vec2 dir=vec2(-((lnw+lne)-(lsw+lse)),((lnw+lsw)-(lne+lse)));
        float red=max((lnw+lne+lsw+lse)*.03125,.0078125);
        float rcp=1./(min(abs(dir.x),abs(dir.y))+red);
        dir=clamp(dir*rcp,vec2(-4.),vec2(4.))*uTexel;
        vec3 a=.5*(oku(tSrc,uv+dir*(1./3.-.5))+oku(tSrc,uv+dir*(2./3.-.5)));
        vec3 b=a*.5+.25*(oku(tSrc,uv+dir*-.5)+oku(tSrc,uv+dir*.5));
        float lb=lum(b);return(lb<lmin||lb>lmax)?a:b;
      }
      // yumuşak omuzlu filmik ACES eğrisi (parlak farlar ve güneş sararmadan/patlamadan sönümlenir)
      vec3 filmic(vec3 x){
        x=max(x,0.);
        const mat3 m1=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);
        const mat3 m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        vec3 v=m1*x;vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;
        return clamp(m2*(a/b),0.,1.);
      }
      void main(){
        vec3 c=fxaa(vUv);
        if(uVolAmt>.001)c+=oku(tVol,vUv)*uVolAmt;
        c+=oku(tBloom,vUv)*uBloomAmt;
        if(uSunAmt>.001)c+=oku(tSun,vUv)*uSunAmt;
        c*=uExp*mix(1.,1.08,uNight);
        c=filmic(c);
        // doğrusal -> sRGB (renk düzeltme, S-eğrisi ve gren sRGB'de yapılır: koyu gölgeler ezilmez ve beyaz beneklenmez)
        c=mix(c*12.92,pow(max(c,vec3(1e-6)),vec3(1./2.4))*1.055-.055,step(.0031308,c));
        // saat ve havaya göre sinematik tonlama (yazı ve yol okunurluğunu koruyan ölçülü oranlar)
        float l=lum(c);
        vec3 shTint=vec3(.98,.99,1.02);vec3 hiTint=vec3(1.01,1.,.98);float sat=.90,sCurv=.08;
        // gün batımı: sıcak altın parlaklık, serin morumsu gölge
        shTint=mix(shTint,vec3(.96,.94,1.05),uDusk);hiTint=mix(hiTint,vec3(1.06,.99,.91),uDusk);sat=mix(sat,.96,uDusk);sCurv=mix(sCurv,.11,uDusk);
        // gece: serin gölge, sıcak halojen/sodyum vurgular (araba ve yakın yol ezilmeden)
        shTint=mix(shTint,vec3(.95,.97,1.05),uNight);hiTint=mix(hiTint,vec3(1.04,1.01,.95),uNight);sCurv=mix(sCurv,0.,uNight);
        // yağmur: hafif soğuk sinematik ton (ıslak yansımaları öne çıkarır)
        shTint=mix(shTint,vec3(.95,.98,1.04),uRain*.55);sCurv=mix(sCurv,.04,uRain*.45*(1.-uNight));
        // kar: berrak gümüş-soğuk kış havası (çamur grisi olmasın)
        shTint=mix(shTint,vec3(.96,.99,1.03),uSnow*.7);hiTint=mix(hiTint,vec3(.99,1.,1.02),uSnow*.65);sat=mix(sat,.87,uSnow*.5);
        // sis: yumuşak atmosferik kontrast
        sCurv=mix(sCurv,-.04,uFog*.65);shTint=mix(shTint,vec3(.97,.99,1.02),uFog*.5);
        c*=mix(shTint,hiTint,smoothstep(.15,.78,l));
        c=clamp(c,0.,1.);
        // siyahı koruyan yumuşak filmik S-eğrisi (gece kapalı: koyu araba boyası ezilmez)
        c=mix(c,c*c*(3.-2.*c),sCurv);
        float l2=lum(c);c=mix(vec3(l2),c,sat);
        // hafif optik vinyet (gece alt merkezdeki arabayı karartmaz)
        vec2 q=vUv-.5;float v=1.-dot(q,q)*mix(.28,.34,uNight);c*=smoothstep(.12,1.,v);
        // sRGB uzayında ince film greni (koyu gölgelerde benek yapmaz, gökyüzü bantlanmasını kırar)
        float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*97.,vec2(12.9898,78.233)))*43758.5453)-.5;
        c+=g*mix(.011,.017,uNight)*smoothstep(.015,.14,l2)*(1.-smoothstep(.62,.95,l2));
        gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
      {tSrc:{value:null},tBloom:{value:null},tSun:{value:dummyTex()},tVol:{value:dummyTex()},uTexel:{value:new T.Vector2()},uBloomAmt:{value:.35},uSunAmt:{value:0},uVolAmt:{value:0},uExp:{value:1.15},uNight:{value:0},uDusk:{value:0},uSnow:{value:0},uRain:{value:0},uFog:{value:0},uTime:{value:0},uFxaa:{value:1}});
  }
  ensure(w,h){
    if(!this.ok)return false;
    if(this.sceneRT&&this.w===w&&this.h===h)return true;
    this.dropRTs();this.w=w;this.h=h;
    const type=this.half?T.HalfFloatType:T.UnsignedByteType;
    const opt={type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false};
    try{
      const dt=this.useDepth?new T.DepthTexture(w,h,T.UnsignedIntType):null;
      if(dt){dt.minFilter=T.NearestFilter;dt.magFilter=T.NearestFilter}
      this.sceneRT=new T.WebGLRenderTarget(w,h,{type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,depthTexture:dt,samples:this.tier==='low'?0:document.documentElement.classList.contains('touch')?2:4});
      this.sceneRT.texture.colorSpace=T.LinearSRGBColorSpace;
      if(this.useDepth){this.volRT=new T.WebGLRenderTarget(Math.max(64,w>>1),Math.max(36,h>>1),opt);this.volRT.texture.colorSpace=T.LinearSRGBColorSpace}
      const hi=this.tier==='high',cnt=hi?5:4;let mw=Math.max(32,w>>(hi?1:2)),mh=Math.max(32,h>>(hi?1:2));
      for(let i=0;i<cnt;i++){
        const rt=new T.WebGLRenderTarget(mw,mh,opt);rt.texture.colorSpace=T.LinearSRGBColorSpace;
        this.mips.push(rt);mw=Math.max(8,mw>>1);mh=Math.max(8,mh>>1);
      }
      if(hi){this.sunRT=new T.WebGLRenderTarget(Math.max(64,w>>2),Math.max(36,h>>2),opt);this.sunRT.texture.colorSpace=T.LinearSRGBColorSpace}
      // hedef sağlam mı denetle
      const gl=this.ren.getContext(),prev=this.ren.getRenderTarget();
      this.ren.setRenderTarget(this.sceneRT);
      const st=gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      this.ren.setRenderTarget(prev);
      if(st!==gl.FRAMEBUFFER_COMPLETE){
        if(this.useDepth){this.useDepth=false;return this.ensure(w,h)}
        if(this.half){this.half=false;return this.ensure(w,h)}
        throw new Error('FBO incomplete '+st);
      }
      return true;
    }catch(e){console.warn('RenderTarget oluşturulamadı, düz çizime dönülüyor',e);this.dropRTs();this.ok=false;return false}
  }
  pass(mat,rt,clear=true){
    this.mesh.material=mat;this.ren.setRenderTarget(rt);
    if(clear)this.ren.clear();
    this.ren.render(this.sc,this.cam);
  }
  render(scene,cam,sky,tun,dt=0){
    const sz=this.ren.getDrawingBufferSize(new T.Vector2()),w=sz.x|0,h=sz.y|0;
    if(!this.ok||w<4||h<4||!this.ensure(w,h)){this.ren.setRenderTarget(null);this.ren.render(scene,cam);return}
    const prevAC=this.ren.autoClear,prevSh=this.ren.shadowMap.autoUpdate,prevMask=cam.layers.mask;
    // 1) Ana sahneyi doğrusal HDR hedefe (+ derinlik dokusuna) çiz; hacimsel ışık (katman 1) derinlikle yumuşak kesişim için ayrı yarı-çözünürlükte çizilir
    const useVol=!!(this.volRT&&this.sceneRT.depthTexture);
    if(useVol)cam.layers.set(0);else cam.layers.enable(1);
    VOL_U.uHasDepth.value=0;VOL_U.uDepthTex.value=dummyTex();
    this.ren.setRenderTarget(this.sceneRT);this.ren.autoClear=true;
    this.ren.render(scene,cam);
    this.ren.shadowMap.autoUpdate=false;this.ren.autoClear=false;
    if(useVol){
      cam.layers.set(1);
      VOL_U.uDepthTex.value=this.sceneRT.depthTexture;VOL_U.uCamNF.value.set(cam.near,cam.far);
      VOL_U.uVolRes.value.set(this.volRT.width,this.volRT.height);VOL_U.uHasDepth.value=1;
      const pCC=this.ren.getClearColor(new T.Color()),pCA=this.ren.getClearAlpha();
      this.ren.setRenderTarget(this.volRT);this.ren.setClearColor(0,0);this.ren.clear(true,false,false);
      this.ren.render(scene,cam);
      this.ren.setClearColor(pCC,pCA);
      VOL_U.uHasDepth.value=0;VOL_U.uDepthTex.value=dummyTex();
    }
    cam.layers.mask=prevMask;
    const nt=U.uNight.value,wr=sky?.w||{rain:0,snow:0,fog:0,cloud:0};
    // gün batımı/doğumu ağırlığı (güneş ufka yakınken)
    const sunY=sky?.dir?.y??.5,dusk=smooth(.34,.06,Math.abs(sunY-.06))*(1-nt)*(1-wr.cloud*.6);
    // 2) Seçici Emissive Bloom: yalnızca gerçek lambalar parlar, beyaz yüzeyler ve kar dokusunu korur
    this.mPref.uniforms.tSrc.value=this.sceneRT.texture;
    this.mPref.uniforms.uTexel.value.set(1/w,1/h);
    this.mPref.uniforms.uThr.value=lerp(1.48,1.08,nt)+wr.snow*(1-nt)*.28;
    this.mPref.uniforms.uKnee.value=lerp(.22,.20,nt);
    this.pass(this.mPref,this.mips[0],true);
    for(let i=1;i<this.mips.length;i++){
      const p=this.mips[i-1];
      this.mDown.uniforms.tSrc.value=p.texture;this.mDown.uniforms.uTexel.value.set(1/p.width,1/p.height);
      this.pass(this.mDown,this.mips[i],true);
    }
    this.mUp.uniforms.uRad.value=lerp(1.05,1.28,Math.max(nt,wr.rain*.7+wr.fog*.6));
    for(let i=this.mips.length-1;i>0;i--){
      const src=this.mips[i],dst=this.mips[i-1];
      this.mUp.uniforms.tSrc.value=src.texture;this.mUp.uniforms.uTexel.value.set(1/src.width,1/src.height);
      this.pass(this.mUp,dst,false);
    }
    // 3) Gündüz / günbatımı hafif güneş huzmesi (yalnız high ve güneş görüş önündeyken)
    let sunAmt=0;
    if(this.sunRT&&sky&&!tun&&nt<.55&&sunY>-.03){
      cam.getWorldDirection(_fwd);
      const fwdDot=_fwd.dot(sky.dir);
      if(fwdDot>.22){
        _pos.copy(cam.position).addScaledVector(sky.dir,500).project(cam);
        if(_pos.z<1){
          const sx=_pos.x*.5+.5,sy=_pos.y*.5+.5;
          if(sx>-.25&&sx<1.25&&sy>-.25&&sy<1.25){
            const vis=smooth(.22,.72,fwdDot)*(1-nt*1.8)*(1-wr.cloud*.68)*(1-wr.rain*.8);
            sunAmt=vis*lerp(.12,.26,Math.max(dusk,wr.fog*.7));
            if(sunAmt>.01){
              this.mSun.uniforms.tSrc.value=this.sceneRT.texture;
              this.mSun.uniforms.uSunPos.value.set(sx,sy);
              this.mSun.uniforms.uSunCol.value.copy(sky.sun.color);
              this.mSun.uniforms.uAmt.value=1.;
              this.pass(this.mSun,this.sunRT,true);
            }
          }
        }
      }
    }
    // 4) Bileşik son geçiş -> ekrana (ayna ve ok sonradan üstüne çizilecek)
    const cu=this.mComp.uniforms;
    cu.tSrc.value=this.sceneRT.texture;cu.tBloom.value=this.mips[0].texture;
    cu.tSun.value=this.sunRT?this.sunRT.texture:dummyTex();
    cu.tVol.value=useVol?this.volRT.texture:dummyTex();
    cu.uTexel.value.set(1/w,1/h);
    cu.uBloomAmt.value=lerp(.16,.30,nt)*(1+wr.rain*.22+wr.fog*.18);
    cu.uSunAmt.value=sunAmt;cu.uVolAmt.value=useVol?1:0;this.poz=damp(this.poz??1,tun?lerp(1.22,1.06,nt):1,tun?.9:1.6,dt);cu.uExp.value=(this.ren.toneMappingExposure||1.08)*this.poz; // göz tünelde yavaşça alışır, çıkışta kısa süre kamaşır
    cu.uNight.value=nt;cu.uDusk.value=dusk;cu.uSnow.value=U.uSnow.value;cu.uRain.value=wr.rain;cu.uFog.value=wr.fog;
    cu.uTime.value=U.uTime.value;cu.uFxaa.value=this.tier==='high'?1:0;
    const lsz=this.ren.getSize(new T.Vector2());this.ren.setRenderTarget(null);this.ren.setViewport(0,0,lsz.x,lsz.y);
    this.pass(this.mComp,null,true);
    this.ren.autoClear=prevAC;this.ren.shadowMap.autoUpdate=prevSh;
  }
  dropRTs(){this.sceneRT?.depthTexture?.dispose();this.sceneRT?.dispose();this.sceneRT=null;this.volRT?.dispose();this.volRT=null;this.sunRT?.dispose();this.sunRT=null;for(const m of this.mips)m.dispose();this.mips.length=0}
  dispose(){this.dropRTs();this.quad.dispose();for(const m of[this.mPref,this.mDown,this.mUp,this.mSun,this.mComp])m?.dispose()}
}

// Tüm görsel boru hattının tek yöneticisi (main.js bağlar)
export class GFX{
  constructor(ren,tier){
    this.ren=ren;this.tier=tier;this.env=null;this.refl=null;this.post=null;
    if(tier!=='low'){
      try{this.env=new EnvProbe(ren)}catch(e){console.warn('PMREM kurulamadı',e)}
      this.refl=new PlanarRefl(ren,tier==='high'?.5:.34);
      this.post=new PostFX(ren,tier);
    }
    U.uBloom.value=this.post?.ok?1:0;
  }
  updateEnv(sky,scene,force){this.env?.update(sky,scene,force)}
  render(scene,cam,ctx){
    const{sky,road,car,walk,world,traffic,marks,tun,hideRefl,dt=.016}=ctx;
    this.env?.update(sky,scene,false);
    if(this.refl){
      const sz=this.ren.getDrawingBufferSize(new T.Vector2());
      this.refl.render(scene,cam,road,car,walk,world,traffic,marks,hideRefl,sz.x,sz.y,dt);
    }else{U.uPlanarAmt.value=0;U.uReflTex.value=dummyTex()}
    if(this.post?.ok)this.post.render(scene,cam,sky,tun,ctx.dt);
    else{const pm=cam.layers.mask;cam.layers.enable(1);VOL_U.uHasDepth.value=0;this.ren.setRenderTarget(null);this.ren.render(scene,cam);cam.layers.mask=pm}
  }
  dispose(){this.env?.dispose();this.refl?.dispose();this.post?.dispose();U.uPlanarAmt.value=0;U.uBloom.value=0;U.uReflTex.value=dummyTex()}
}
// 6) Tek InstancedMesh ile tekerlek su/kar savrulması (kendi araba + trafik) ve soğukta egzoz buharı
const _spPos=V();
export class Spray{
  constructor(scene,tier){
    this.max=tier==='low'?0:tier==='high'?320:180;
    this.list=[];this.acc=0;this.exAcc=0;this.trAcc=0;this.plAcc=0;
    if(!this.max){this.mesh=null;return}
    const g=new T.PlaneGeometry(1,1);
    this.aPos=new Float32Array(this.max*3);
    this.aDat=new Float32Array(this.max*4); // (age01, kind: 0 su / 1 kar / 2 buhar, size, rot)
    this.aTint=new Float32Array(this.max*3);
    g.setAttribute('aPos',new T.InstancedBufferAttribute(this.aPos,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('aDat',new T.InstancedBufferAttribute(this.aDat,4).setUsage(T.DynamicDrawUsage));
    g.setAttribute('aTint',new T.InstancedBufferAttribute(this.aTint,3).setUsage(T.DynamicDrawUsage));
    this.mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,fog:false,
      uniforms:{uN:U.uN,uHor:U.uHor,uNight:U.uNight,uEnv:U.uEnv,uOff:{value:V()}},
      vertexShader:`attribute vec3 aPos,aTint;attribute vec4 aDat;uniform vec3 uOff;varying vec2 vUv;varying vec4 vDat;varying vec3 vTint;varying float vDist;
      void main(){
        vUv=uv;vDat=aDat;vTint=aTint;
        float age=aDat.x,sz=aDat.z*(.48+age*1.38),ang=aDat.w+age*1.4;
        float c=cos(ang),s=sin(ang);vec2 q=vec2(position.x*c-position.y*s,position.x*s+position.y*c)*sz;
        vec4 mv=viewMatrix*vec4(aPos+uOff,1.);vDist=-mv.z;
        mv.xy+=q;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform sampler2D uN;uniform vec3 uHor;uniform float uNight,uEnv;varying vec2 vUv;varying vec4 vDat;varying vec3 vTint;varying float vDist;
      void main(){
        float age=vDat.x,kind=vDat.y;
        vec2 p=vUv-.5;float r=length(p);if(r>.5)discard;
        float nz=texture2D(uN,vUv*.85+vec2(vDat.w*.17,age*.22)).g;
        float wisp=smoothstep(.5,.06,r*(.86+.32*nz));
        float envA=smoothstep(0.,.14,age)*pow(max(0.,1.-age),kind>1.5?1.35:1.6);
        float nearF=smoothstep(.9,2.2,vDist),farF=smoothstep(105.,35.,vDist);
        float baseOp=kind>1.5?.34:kind>.5?.52:.38;
        float a=wisp*envA*nearF*farF*baseOp;
        if(a<.008)discard;
        vec3 baseC=kind>1.5?vec3(.88,.91,.95):kind>.5?vec3(.86,.9,.96):vec3(.72,.78,.84);
        vec3 col=baseC*mix(max(uHor,vec3(.32)),vec3(.13,.16,.22),uNight)*uEnv+vTint;
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    this.mesh=new T.InstancedMesh(g,this.mat,this.max);
    this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.mesh.count=0;
    scene.add(this.mesh);
  }
  emit(x,y,z,vx,vy,vz,life,size,kind,tr=0,tg=0,tb=0){
    if(this.list.length>=this.max)this.list.shift();
    this.list.push({x,y,z,vx,vy,vz,t:0,life,size,kind,rot:Math.random()*6.283,tr,tg,tb});
  }
  update(dt,car,rig,traffic,sky,cam,carG){
    if(!this.mesh)return;
    const wet=sky.wet||0,snow=sky.cover||0,spray=Math.max(wet,snow),isSnow=snow>wet*.75?1:0;
    const temp=sky.info?.temp??15,cold=temp<=7||sky.cold||snow>.1;
    const nt=U.uNight.value,tun=!!car.road?.tun;
    if(dt>0){
      // 1) Kendi aracımızın tekerlek su/kar savrulması
      const sp=Math.abs(car.vf||0);
      if(!tun&&spray>.16&&sp>4.2){
        const rate=clamp((sp-4.2)/18)*spray*(this.max>200?46:26);
        this.acc+=dt*rate;
        const s=Math.sin(car.h),c=Math.cos(car.h),tailGlow=nt*(car.brk>.1?.32:car.lights?.11:0);
        while(this.acc>=1){
          this.acc-=1;
          const wi=Math.random()<.68?(Math.random()<.5?2:3):(Math.random()<.5?0:1);
          const w=rig.wheels[wi];if(!w)break;
          const lx=w.x+(Math.random()-.5)*.14,lz=w.z-.28-Math.random()*.18;
          const wx=car.x+lx*c+lz*s,wz=car.z-lx*s+lz*c,wy=(car.wy?car.wy[wi]:car.y)+.12+Math.random()*.1;
          const side=Math.sign(w.x)*(.25+Math.random()*.65),back=sp*.42;
          this.emit(wx,wy,wz,car.vx*.42+side*c-s*back*.12,.55+sp*.055+Math.random()*.55,car.vz*.42-side*s-c*back*.12,.38+Math.random()*.28,(.55+sp*.024)*(isSnow?.92:1.12),isSnow,wi>=2?tailGlow:0,0,0);
        }
      }
      // 2) Trafik araçlarının (özellikle ağır TIR/otobüslerin) tekerlek savrulması
      if(!tun&&spray>.18&&traffic?.v?.length){
        this.trAcc+=dt*(this.max>200?36:18)*spray;
        while(this.trAcc>=1){
          this.trAcc-=1;
          const cand=traffic.v.filter(v=>v.P&&!v.gizli&&!v.free&&v.v>5.5&&(v.P.x-cam.x)**2+(v.P.z-cam.z)**2<68*68);
          if(!cand.length)break;
          const v=cand[Math.random()*cand.length|0],P=v.P,s=Math.sin(P.h),c=Math.cos(P.h);
          const hv=v.heavy?1:0,side=(Math.random()<.5?1:-1)*(v.W*.46),rear=-(v.tr?v.hitch+v.tr.back*.82:v.m.L*.36);
          const wx=P.x+side*c+rear*s,wz=P.z-side*s+rear*c,wy=P.y+.18+Math.random()*(hv?.35:.12);
          const k=clamp(v.v/24);
          this.emit(wx,wy,wz,s*v.v*.32+(Math.random()-.5)*1.2,.6+k*(hv?1.8:.9)+Math.random()*.5,c*v.v*.32+(Math.random()-.5)*1.2,.45+hv*.35+Math.random()*.25,(.75+hv*.95+k*.65),isSnow,nt*(v.brake?.18:.05),0,0);
        }
      }
      // 2b) Kar küreme aracının bıçağından sağa savrulan kar bulutu + arkadan tuz serpme
      if(!tun&&snow>.12&&traffic?.v?.length){
        const plows=traffic.v.filter(v=>v.k==='plow'&&v.P&&!v.gizli&&!v.free&&v.v>1.8&&(v.P.x-cam.x)**2+(v.P.z-cam.z)**2<95*95);
        if(plows.length){
          this.plAcc+=dt*(this.max>200?68:34)*clamp(snow*1.3,.4,1);
          while(this.plAcc>=1){
            this.plAcc-=1;
            const v=plows[Math.random()*plows.length|0],P=v.P,s=Math.sin(P.h),c=Math.cos(P.h),spd=clamp(v.v/12,.4,1.15);
            // bıçak sağ ucundan bankete savrulan yoğun kar kütlesi
            const bx=P.x-1.42*c+(v.m.L*.48)*s,bz=P.z+1.42*s+(v.m.L*.48)*c,by=P.y+.42+Math.random()*.35;
            const fl=3.8+Math.random()*2.8*spd;
            this.emit(bx,by,bz,-c*fl+s*v.v*.32,1.9+Math.random()*1.6*spd,s*fl+c*v.v*.32,.75+Math.random()*.45,1.35+Math.random()*.75,1,nt*.12,nt*.09,nt*.05);
            // arka serpiciden çıkan tuz/grit serpiltisi
            if(Math.random()<.5){
              const sx=P.x+(Math.random()-.5)*1.0*c-(v.m.L*.52)*s,sz=P.z-(Math.random()-.5)*1.0*s-(v.m.L*.52)*c,fan=(Math.random()-.5)*4.6;
              this.emit(sx,P.y+.45,sz,c*fan-s*1.8,.25+Math.random()*.36,-s*fan-c*1.8,.48+Math.random()*.28,.48+Math.random()*.32,0,nt*.14,nt*.08,nt*.02);
            }
          }
        }
      }
      // 3) Soğuk havada kendi aracımızın egzoz buharı (rölantide yoğun ve yükselen, hızda geriye uzayan)
      const engOn=car.rpm>420&&car.hp>0&&car.fuel>0;
      if(cold&&engOn&&carG){
        const cAmt=clamp((8-temp)/9+snow*.4,.25,1),idle=clamp(1-sp/10);
        this.exAcc+=dt*(5.5+idle*6.5)*cAmt;
        while(this.exAcc>=1){
          this.exAcc-=1;
          _spPos.set(-.5,.23,-2.34).applyMatrix4(carG.matrixWorld);
          const s=Math.sin(car.h),c=Math.cos(car.h),jet=1.2+idle*.8+(car.thr||0)*1.6;
          this.emit(_spPos.x,_spPos.y,_spPos.z,car.vx*.35-s*jet+(Math.random()-.5)*.35,.48+idle*.52+Math.random()*.3,car.vz*.35-c*jet+(Math.random()-.5)*.35,.65+idle*.55+Math.random()*.3,.26+idle*.18,2,nt*(car.brk?.14:car.lights?.06:0),0,0);
        }
      }
      // parçacık fiziği: hava direnci, hafif yükselme/sürüklenme
      const drag=Math.exp(-2.6*dt);
      for(let i=this.list.length-1;i>=0;i--){
        const p=this.list[i];p.t+=dt;
        if(p.t>=p.life){this.list.splice(i,1);continue}
        p.vx*=drag;p.vz*=drag;
        p.vy+=(p.kind===2?.55:-2.4)*dt;
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      }
    }
    const n=this.list.length;
    this.mat.uniforms.uOff.value.set(cam.x,cam.y,cam.z);
    for(let i=0;i<n;i++){
      const p=this.list[i],o3=i*3,o4=i*4;
      this.aPos[o3]=p.x-cam.x;this.aPos[o3+1]=p.y-cam.y;this.aPos[o3+2]=p.z-cam.z;
      this.aDat[o4]=p.t/p.life;this.aDat[o4+1]=p.kind;this.aDat[o4+2]=p.size;this.aDat[o4+3]=p.rot;
      this.aTint[o3]=p.tr;this.aTint[o3+1]=p.tg;this.aTint[o3+2]=p.tb;
    }
    this.mesh.count=n;this.mesh.visible=n>0;
    if(n>0){this.mesh.geometry.attributes.aPos.needsUpdate=this.mesh.geometry.attributes.aDat.needsUpdate=this.mesh.geometry.attributes.aTint.needsUpdate=true}
  }
  dispose(){if(!this.mesh)return;this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mat.dispose();this.mesh.dispose();this.mesh=null;this.list.length=0}
}
if(typeof document!=='undefined'){U.uPBR.value=makePBR();U.uReflTex.value=dummyTex()}
