import {T,V,U,FX,setLite} from './geo.js';
import {clamp,lerp,smooth,damp,rng} from './util.js';
import {World} from './world.js';
const K=[ // güneş yüksekliği, tepe, ufuk, güneş rengi, şiddet, ortam
  [-.3,'#03050f','#070b17','#9fb4e6',.38,.27],[-.13,'#0c1030','#2c2140','#7f7fb8',.24,.3],[.02,'#36487f','#d9744e','#ff9a5a',1.2,.72],[.2,'#4f8fcb','#f8c993','#ffd09a',2.6,1.15],[.5,'#2a7fd4','#bfe2f0','#fff0d4',3.1,1.3]].map(k=>[k[0],new T.Color(k[1]),new T.Color(k[2]),new T.Color(k[3]),k[4],k[5]]);
export class Sky{
  constructor(scene,q){
    if(FX.lite!==!!q.lite&&World.mats){for(const m of Object.values(World.mats))m.dispose?.();World.mats=null}
    setLite(q.lite);this.scene=scene;this.q=q;this.t=.66;this.w={rain:0,snow:0,fog:0,cloud:.45};this.type='clear';this.left=150;this.wet=0;this.cover=0;this.r=rng(Date.now());this.flash=0;
    this.sun=new T.DirectionalLight('#fff',3);this.sun.castShadow=q.shadow>0;if(q.shadow){this.sun.shadow.mapSize.set(q.shadow,q.shadow);const c=this.sun.shadow.camera;this.sr=q.lite?42:60;c.left=c.bottom=-this.sr;c.right=c.top=this.sr;c.near=1;c.far=420;this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.06}
    this.hemi=new T.HemisphereLight('#cfe4ff','#8d8a6a',1.2);scene.add(this.sun,this.sun.target,this.hemi);scene.fog=new T.FogExp2('#bcd',.0011);this.top=new T.Color();this.hor=new T.Color();this.dir=V(0,1,0);U.uTop.value=this.top;U.uHor.value=this.hor;U.uSun.value=this.dir;U.uSC.value=this.sun.color;
    this.dome=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:{top:{value:this.top},hor:{value:this.hor},sun:{value:this.dir},sc:{value:new T.Color()},cl:{value:.4},night:U.uNight,time:U.uTime,fogA:{value:0},mo:{value:this.moon=V(-.35,.3,.8)}},
      // uzak düzleme sabitlenir: düzlemsel yansımanın eğik yakın kesme düzlemi gökyüzünü kesmez
      vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position*900.,1.);gl_Position=vec4(p.xy,p.w*.9999,p.w);}',
      fragmentShader:`varying vec3 d;uniform vec3 top,hor,sun,sc,mo;uniform float cl,night,time,fogA;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<${q.clouds};i++){s+=a*n(p);p=p*2.1+7.3;a*=.5;}return s;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,normalize(sun)),0.);
        float clearK=(1.-smoothstep(.52,.94,cl))*(1.-clamp(fogA*1.35,0.,1.));
        // güneş halesi ve sıcak çekirdek: gün batımında gri daire değil, doğal parıltılı güneş
        c+=sc*(pow(s,6.)*.26+pow(s,48.)*.45)*(1.-cl*.6)*(1.-night*.75)*(1.-fogA*.55);
        c+=mix(vec3(1.,.96,.86),sc,.38)*smoothstep(.9988,.99945,s)*(1.-night)*clearK*1.55;
        // yıldızlar: yalnız açık gecede görünür, bulutlu/yağmurlu/sisli havada saklanır
        if(night>.05&&clearK>.02){vec2 g=v.xz/(v.y+.35)*82.;vec2 id=floor(g),f=fract(g)-.5;float r1=h(id),r2=h(id+19.3);
          float st=step(.982,r1)*smoothstep(.26,.04,length(f-(vec2(r2,h(id+7.1))-.5)*.45))*(.45+.95*fract(r1*73.));
          vec3 sc0=mix(vec3(.82,.9,1.),vec3(1.,.94,.82),r2);c+=sc0*st*smoothstep(.6,1.,night)*clearK*smoothstep(.04,.32,y)*.95;}
        // ay: buluttan ÖNCE çizilir ve kapalı/yağmurlu/sisli gecede tamamen gizlenir
        if(night>.05&&clearK>.01){float q=max(dot(v,mo),0.);vec3 u=normalize(cross(vec3(0.,1.,0.),mo)),w=cross(mo,u);vec2 k=vec2(dot(v,u),dot(v,w))*90.;
          c+=vec3(.48,.58,.86)*(pow(q,1100.)*.32+pow(q,75.)*.08)*night*clearK;
          c=mix(c,vec3(.95,.94,.87)*(.72+.3*n(k*1.6+4.)),smoothstep(.99958,.99968,q)*night*clearK);}
        if(v.y>.015){vec2 p=v.xz/(v.y+.13)*1.35+vec2(time*.004,time*.0015);float f=fb(p),e=fb(p+normalize(sun.xz+.001)*.13);float th=mix(.66,.3,cl),a=smoothstep(th-.02,th+.2,f)*smoothstep(.015,.16,v.y);
          vec3 lit=mix(vec3(1.),sc,.42)*mix(1.,.14,night)*mix(1.,.64,smoothstep(.6,1.,cl)),sh=mix(top,hor,.62)*mix(.92,.68,smoothstep(.6,1.,cl));
          vec3 cc=mix(sh,lit,smoothstep(-.1,.14,f-e+.02));cc+=sc*pow(s,14.)*(1.-night)*smoothstep(th+.18,th-.02,f)*.32;cc=mix(cc,sh,smoothstep(th+.1,th+.36,f)*.6);c=mix(c,cc,a*.95);}
        c=mix(c,hor,fogA*(1.-smoothstep(.2,.9,y)*.3));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}));this.dome.frustumCulled=false;this.dome.renderOrder=-10;scene.add(this.dome);
    // deniz: döndürülmüş çift ölçekli dalga dokusu (ızgara tekrarı yapmaz), Fresnel gök yansıması
    this.sea=new T.Mesh(new T.PlaneGeometry(6000,6000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,uniforms:{top:{value:this.top},hor:{value:this.hor},time:U.uTime,night:U.uNight,uN:U.uN,off:{value:new T.Vector2()},fd:{value:.001},sun:{value:this.dir},sc:{value:new T.Color()}},
      vertexShader:'varying vec3 w;uniform vec2 off;void main(){w=position+vec3(off.x,0.,off.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`${q.lite?'#define LITE\n':''}varying vec3 w;uniform vec2 off;uniform vec3 top,hor,sc,sun;uniform float time,night,fd;uniform sampler2D uN;
      vec3 S=vec3(0.);void wv(vec2 n,float a,float s){vec2 k=n*.0020944;float f=dot(w.xz,k)+time*s,c=cos(f);S+=vec3(k*a*c,a*sin(f));}
      void main(){vec2 p=w.xz,pr=mat2(.8,.6,-.6,.8)*p;float dist=length(p-off),nr=1./(1.+dist*.007);vec2 a=texture2D(uN,p/37.+time*.011).gb-.5,b=texture2D(uN,pr/83.-time*.006).bg-.5;
        wv(vec2(171.,60.),.18,1.1);wv(vec2(230.,-130.),.11,1.5);wv(vec2(90.,310.),.09,1.7);
        #ifndef LITE
        wv(vec2(-420.,250.),.045,2.4);wv(vec2(610.,390.),.03,3.1);a+=(texture2D(uN,pr/13.-time*.018).gb-.5)*1.2+(texture2D(uN,p.yx/4.1+time*.025).gb-.5)*.55*nr;
        #endif
        vec2 g=(S.xy*(.5+b.x)+a*.18+b*.14)*mix(.28,1.,nr);vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(vec3(off.x-p.x,max(cameraPosition.y,.5),off.y-p.y)),R=reflect(-V,N);R.y=abs(R.y);
        float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F*=mix(.4,1.,nr);float day=1.-night*.88;
        vec3 body=mix(vec3(.008,.085,.13),vec3(.012,.15,.18),clamp(.45+S.z*1.1+b.y*1.2,0.,1.))*day*mix(vec3(1.),hor*1.3,.35);
        vec3 c=mix(body,mix(hor,top,smoothstep(0.,.6,R.y))*.95,F);float sp=pow(max(dot(R,normalize(sun)),0.),mix(60.,260.,nr))*(1.-night);c+=sc*sp*.9;
        vec4 q=texture2D(uN,pr/7.3+time*.009);float cap=smoothstep(.34,.58,S.z*.65+a.x+b.y*.7)*smoothstep(.04,.24,b.x)*smoothstep(.38,.76,q.g*.7+q.r*.4)*nr*smoothstep(380.,45.,dist);c=mix(c,vec3(.8,.86,.88)*day,cap*.55);
        float al=clamp(max(mix(.5,1.,F),smoothstep(90.,420.,dist))+sp+cap,0.,1.),f=1.-exp(-fd*fd*dist*dist*.3);gl_FragColor=vec4(mix(c,hor,f),al);
      #include <colorspace_fragment>
      }`}));this.sea.renderOrder=-5;this.sea.frustumCulled=false;scene.add(this.sea);
    // kar katmanları: geniş ince kar perdesi, orta yoğun tabaka ve yakında yumuşak iri taneler (kabin içi kesilir, dalgalı rüzgâr, far + sokak lambası ışığı)
    this.lampP=Array.from({length:4},()=>new T.Vector4(0,-1e5,0,0));
    const mk=(snow,B=48,H=22,tier=0)=>{
      const mult=snow?(tier===2?(q.lite?0:q.drops>2000?7.5:5.5):tier===1?(q.lite?2.2:q.drops>2000?4.2:3.4):(q.lite?7.5:q.drops>2000?15:12.5)):1;
      const N=Math.max(1,Math.round(q.drops*mult)),p=new Float32Array(N*(snow?1:2)*3),e=new Float32Array(N*(snow?1:2));
      const r=rng(5+tier*131);for(let i=0;i<N;i++){const a=[r()*B,r()*H,r()*B];if(snow)p.set(a,i*3);else{p.set(a,i*6);p.set(a,i*6+3);e[i*2+1]=1}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('e',new T.BufferAttribute(e,1));
      const pScale=tier===1?104:tier===2?52:68,pMax=q.lite?(tier===1?12.5:8.5):(tier===1?17.5:tier===2?7.5:12.0),pMin=tier===2?1.2:1.5;
      const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cam:{value:V(0,0,0)},fall:{value:V(0,0,0)},streak:{value:V(0,0,0)},op:{value:0},col:{value:new T.Color('#e2edf8')},uTime:U.uTime,uCar:U.uCar,uNight:U.uNight,carY:{value:0},lit:{value:0},uGust:{value:1},uFwd:{value:new T.Vector2(0,1)},uLampP:{value:this.lampP}},
        vertexShader:snow?`attribute float e;uniform vec3 cam,fall,streak;uniform vec4 uCar;uniform vec4 uLampP[4];uniform vec2 uFwd;uniform float uTime,carY,lit,uGust,uNight;varying float a,vSeed,vBok,vLit,vSLit;
        void main(){vec3 b=vec3(${B.toFixed(1)},${H.toFixed(1)},${B.toFixed(1)});vSeed=fract(sin(dot(position.xz,vec2(12.9898,78.233))+position.y*.37)*43758.5453);
          // şiddet dalgalandıkça ek taneler yumuşakça belirir/çekilir
          float densCut=smoothstep(clamp(1.22-uGust*.92,0.,.55),clamp(1.38-uGust*.92,.1,.75),vSeed+.18);
          float sp=.68+.62*vSeed;
          vec3 off=vec3(uFwd.x,0.,uFwd.y)*${(B*.22).toFixed(1)};
          vec3 qr=mod(position+fall*sp-cam-off,b)-b*.5;
          vec3 q=qr+off;
          vec3 wp0=q+cameraPosition;
          // rüzgârda dalga dalga savrulma: komşu taneler birlikte kıvrılır
          float wv=sin(wp0.z*.082+uTime*1.65+wp0.y*.14)*cos(wp0.x*.064-uTime*1.12);
          float sw=uTime*(1.05+.85*vSeed)+vSeed*6.283;
          q.x+=(wv*1.15+sin(sw)*.36)*uGust;q.z+=(cos(wp0.x*.072+uTime*1.32)*.75+cos(sw*.85+1.3)*.3)*uGust;
          q+=streak*(.22+.38*vSeed);
          a=densCut*(1.-smoothstep(${(B*.32).toFixed(1)},${(B*.49).toFixed(1)},length(qr.xz)))*(1.-smoothstep(${(H*.36).toFixed(1)},${(H*.5).toFixed(1)},abs(qr.y)));
          vec3 wp=q+cameraPosition;vec2 dc=wp.xz-uCar.xy;vec2 lc=vec2(dc.x*uCar.w-dc.y*uCar.z,dc.x*uCar.z+dc.y*uCar.w);float ly=wp.y-carY;
          // kabin ve kaput hacmine kar tanesi asla girmez
          if(abs(lc.x)<1.06&&lc.y>-1.82&&lc.y<1.32&&ly>.10&&ly<1.66){a=0.;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
          // far hüzmesi aydınlanması (sürerken far içinde parlayan taneler)
          float beam=lit*smoothstep(1.3,4.2,lc.y)*smoothstep(54.,9.,lc.y)*smoothstep(.9+lc.y*.31,.14+lc.y*.11,abs(lc.x))*smoothstep(-.55,.15,ly)*smoothstep(1.9+lc.y*.26,.65+lc.y*.06,ly);
          vLit=beam;
          // sokak lambası / benzinlik saçağı ışığında parlayan taneler
          float sLit=0.;
          if(uNight>.05){for(int i=0;i<4;i++){vec4 lp=uLampP[i];if(lp.w>.1){vec3 dl=(wp-vec3(lp.x,lp.y-2.6,lp.z))*vec3(1.,.62,1.);sLit+=smoothstep(lp.w*1.55,1.0,length(dl));}}}
          vSLit=min(sLit*uNight,1.5);
          vec4 m=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*m;
          float d=-m.z;a*=smoothstep(${tier===1?'1.3,2.8':tier===2?'9.,20.':'1.6,3.2'},d);vBok=smoothstep(${tier===1?'6.8,1.8':'4.8,1.6'},d);
          float szVar=.46+.94*pow(max(vSeed,0.),1.45);
          gl_PointSize=clamp(${pScale.toFixed(1)}/max(d,1.0)*szVar*(1.+vBok*.40),${pMin.toFixed(1)},${pMax.toFixed(1)});}`:
        `attribute float e;uniform vec3 cam,fall,streak;uniform vec4 uCar;uniform float carY;varying float a;void main(){vec3 b=vec3(${B.toFixed(1)},${H.toFixed(1)},${B.toFixed(1)});vec3 q=mod(position+fall-cam,b)-b*.5;a=1.-smoothstep(${(B*.3).toFixed(1)},${(B*.48).toFixed(1)},length(q.xz));vec3 wp=q+cameraPosition;vec2 dc=wp.xz-uCar.xy;vec2 lc=vec2(dc.x*uCar.w-dc.y*uCar.z,dc.x*uCar.z+dc.y*uCar.w);float ly=wp.y-carY;if(abs(lc.x)<.98&&lc.y>-1.65&&lc.y<1.18&&ly>.16&&ly<1.6)a=0.;q+=streak*e;vec4 m=viewMatrix*vec4(q+cameraPosition,1.);gl_Position=projectionMatrix*m;}`,
        fragmentShader:snow?`uniform float op,uTime,uNight;uniform vec3 col;varying float a,vSeed,vBok,vLit,vSLit;
        void main(){if(a<.01)discard;vec2 p=gl_PointCoord-.5;float r=length(p);if(r>.49)discard;
          // yumuşak yuvarlak/altıgen kristal kar tanesi ve yakında yumuşak bokeh (düz beyaz kare yok)
          float ang=atan(p.y,p.x)+uTime*(vSeed-.5)*1.5+vSeed*6.283;
          float crys=1.+.15*cos(ang*6.)*smoothstep(.08,.36,r)*(1.-vBok*.45);
          float sr=r/crys;
          float shape=exp(-sr*sr*mix(19.,9.5,vBok))*smoothstep(.49,.16,r);
          float litB=clamp(vLit*.85+vSLit*.65,0.,1.4);
          float alpha=op*a*shape*mix(.92,.44,vBok)*(mix(.84,.68,uNight)+litB*.72);
          if(alpha<.012)discard;
          vec3 baseC=col*mix(1.,.62,uNight)+vec3(1.,.94,.78)*vLit*1.55+vec3(1.,.86,.6)*vSLit*1.15;
          gl_FragColor=vec4(baseC,min(.88,alpha));
        #include <colorspace_fragment>
        }`:
        `uniform float op;uniform vec3 col;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(col,op*a);
        #include <colorspace_fragment>
        }`});const o=snow?new T.Points(g,m):new T.LineSegments(g,m);o.frustumCulled=false;o.visible=false;o.renderOrder=8;o.boxB=B;o.boxH=H;scene.add(o);return o};
    this.rain=mk(false,60,30,0);this.snow=mk(true,48,22,0);this.snow2=mk(true,22,12,1);this.snow3=q.lite?null:mk(true,88,30,2);
    this.fr=V(0,0,0);this.fs=V(0,0,0);this.f2=V(0,0,0);this.f3=V(0,0,0)}
  setLamps(list){for(let i=0;i<4;i++){const l=list[i];if(l)this.lampP[i].set(l[0],l[1],l[2],l[3]);else this.lampP[i].set(0,-1e5,0,0)}}
  set(type,now){this.type=type;this.left=this.r.range(130,260);this.amp=this.r.range(.4,1);if(now){Object.assign(this.w,this.goal());this.wet=this.w.rain>.3?1:0;this.cover=this.w.snow>.3?1:0}}
  goal(){return{clear:{rain:0,snow:0,fog:0,cloud:.42},cloudy:{rain:0,snow:0,fog:.08,cloud:.78},rain:{rain:this.amp,snow:0,fog:.25,cloud:1},snow:{rain:0,snow:1,fog:.32,cloud:.95},fog:{rain:0,snow:0,fog:1,cloud:.8}}[this.type]}
  update(dt,cam,car,tun,opt,vel){
    const f=opt.time;if(this.saat)this.t=(this.t+dt*this.saat/86400)%1;else if(f==='cycle'){const h=this.t*24;this.t=(this.t+dt/(this.trip||2500)/24/(h>=20||h<4?.045:h<6?.1:.129))%1}else this.t=damp(this.t,{day:.42,dusk:.725,night:.97}[f],2,dt);
    const ow=this.hava||opt.weather;if(ow==='auto'){if((this.left-=dt)<0)this.set(this.type!=='clear'&&this.r.chance(.45)?'clear':this.r.pick(this.cold?['snow','snow','cloudy','fog','clear']:['rain','rain','rain','cloudy','cloudy','fog']))}else if(this.type!==ow)this.set(ow);
    const g=this.goal(),w=this.w;for(const k in g)w[k]+=clamp(g[k]-w[k],-dt/14,dt/14);this.wet=clamp(this.wet+(w.rain>.25?dt/18:-dt/50));this.cover=clamp(this.cover+(w.snow>.25?dt/35:-dt/45));
    // kış güneşi: 6.40'ta doğar, 17.20'de batar, 18.30'da gece
    const a=(this.t-.25)*Math.PI*2,e=Math.sin(a)-.16,hz=Math.cos(a);let i=0;while(i<K.length-2&&e>K[i+1][0])i++;const A=K[i],B=K[i+1],u=clamp((e-A[0])/(B[0]-A[0]));
    const night=smooth(.08,-.16,e)||clamp((.08-e)/.24);U.uNight.value=night*night*(3-2*night);const n=U.uNight.value,grey=smooth(.55,1,w.cloud);
    this.top.copy(A[1]).lerp(B[1],u);this.hor.copy(A[2]).lerp(B[2],u);const gm=new T.Color().setScalar(lerp(.52,.014,n)),gt=new T.Color().setScalar(lerp(.32,.007,n)).multiply(new T.Color(.9,1,1.15));this.hor.lerp(gm,grey*.72);this.top.lerp(gt,grey*.72);
    this.dir.set(.38,e,-hz*.92).normalize();const L=this.dir.clone();{const m=this.mh??0;this.ma=this.ma===undefined?m:this.ma+Math.atan2(Math.sin(m-this.ma),Math.cos(m-this.ma))*(1-Math.exp(-.12*dt));this.moon.set(Math.sin(this.ma-.2),.3,Math.cos(this.ma-.2)).normalize()}if(e<.02)L.copy(this.moon).setY(.6).normalize();L.y=Math.max(L.y,.16);L.normalize();
    // PMREM IBL + gerçekçi gece okunurluğu: kapalı/yağmurlu gecede ay yön ışığı sıfırlanır (bagajda parlak leke yapmaz), hemi araba silüetini korur
    const ovc=clamp(Math.max(grey,w.rain*1.2,w.fog*.9),0,1),hMul=FX.lite?1.35:lerp(.94,1.32,n);
    this.sun.color.copy(A[3]).lerp(B[3],u);this.sun.intensity=lerp(A[4],B[4],u)*(1-ovc*lerp(.72,1,n))*(tun?.05:1);this.hemi.intensity=hMul*lerp(A[5],B[5],u)*(1+grey*.24)*(tun?.9:1);this.hemi.color.copy(this.top).lerp(new T.Color('#f1efe9').lerp(new T.Color('#e2ebff'),n),lerp(.6,.40,n));this.hemi.groundColor.set('#8d8a6a').lerp(new T.Color('#2c354a'),n);
    const c=car,ah=this.q.lite?20:28;this.sun.target.position.set(c.x+Math.sin(c.h)*ah,c.y,c.z+Math.cos(c.h)*ah);const tx=2*(this.sr||60)/(this.q.shadow||1);this.sun.target.position.x=Math.round(this.sun.target.position.x/tx)*tx;this.sun.target.position.z=Math.round(this.sun.target.position.z/tx)*tx;this.sun.position.copy(this.sun.target.position).addScaledVector(L,200);
    const fd=lerp(lerp(.00105,.00125,n),.0105,w.fog*w.fog)+w.rain*.0007+w.snow*.0018;this.scene.fog.density=fd;this.scene.fog.color.copy(this.hor);
    const D=this.dome.material.uniforms;D.sc.value.copy(this.sun.color);D.cl.value=w.cloud;D.fogA.value=clamp(w.fog*1.3+w.rain*.25+w.snow*.35);this.dome.position.copy(cam);
    this.sea.position.set(cam.x,0,cam.z);const s=this.sea.material.uniforms;s.off.value.set(cam.x%3000,cam.z%3000);s.fd.value=fd;s.sc.value.copy(this.sun.color);
    U.uTime.value=(U.uTime.value+dt)%3600;U.uWet.value=Math.max(this.wet,this.cover*.42);U.uSnow.value=this.cover;U.uRain.value=w.rain;U.uFog.value=w.fog;U.uEnv.value=tun?.3:1;World.pool.opacity=n*lerp(.64,.50,this.cover);World.beam.opacity=n*lerp(.30,.24,this.cover);
    // kar şiddeti zamanla hafif/yoğun arasında dalgalanır (tipi esintileri)
    const tm=U.uTime.value,gust=.82+.34*(.5+.5*Math.sin(tm*.09+.4)*Math.cos(tm*.037-.7));
    const vx=vel?vel[0]:c.vx||0,vz=vel?vel[1]:c.vz||0,lit=(c.lights?1:0)+(this.flashK||0)*.7;
    const fx=Math.sin(c.h||0),fz=Math.cos(c.h||0);
    const layers=[[this.rain,w.rain,this.fr,.42,-22,0],[this.snow,w.snow,this.fs,.95,-2.8,1],[this.snow2,w.snow,this.f2,.78,-3.7,1]];
    if(this.snow3)layers.push([this.snow3,w.snow,this.f3,.64,-2.0,1]);
    for(const[o,k,fall,op,vy,isSn]of layers){o.visible=k>.03&&!tun;const B=o.boxB||60,H=o.boxH||30;
      // karda her tanenin hızı ayrı (fall*sp): fall sarılırsa taneler topluca sıçrar
      if(isSn){fall.y+=vy*dt*(.85+gust*.25);fall.x+=2.1*gust*dt}else{fall.y=((fall.y+vy*dt)%H+H)%H;fall.x=((fall.x+2*dt)%B+B)%B}
      const m=o.material.uniforms;
      m.op.value=op*k*lerp(1,isSn?.86:.6,n)*(isSn?clamp(.84+.22*gust,.75,1.12):1);
      m.fall.value.copy(fall);
      m.cam.value.set(((cam.x%B)+B)%B,((cam.y%H)+H)%H,((cam.z%B)+B)%B);
      m.streak.value.set((isSn?2.4*gust:2)-vx,vy,-vz).multiplyScalar(isSn?-.044:-.028);
      m.carY.value=c.y||0;m.lit.value=lit;if(m.uGust)m.uGust.value=gust;if(m.uFwd)m.uFwd.value.set(fx,fz)}
  }
  // göstergede yazan hava; kar yalnız soğuk yolculuklarda (cold) yağar
  get info(){const w=this.w,k=w.snow>.25?'snow':w.rain>.12?'rain':w.fog>.45?'fog':w.cloud>.65?'cloudy':'clear',h=this.t*24;
    return{kind:k,name:{clear:h<6||h>20?'Açık hava':'Güneşli',cloudy:'Bulutlu',rain:w.rain<.55?'Çiseliyor':'Yağmurlu',snow:'Karlı',fog:'Sisli'}[k],temp:Math.round((w.snow>.25?-1:this.cold?3:15)+(w.snow>.25?1:5)*Math.cos((h-15)/24*6.283)-w.rain*3)}}
  // karda da neredeyse kuru yol kadar tutar (oyuncunun isteği: yollar kaygan olmasın)
  get grip(){return 1-.1*this.wet*(1-this.cover)-.05*this.cover}
}
