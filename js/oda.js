// Çok oyunculu oda: kim nerede, hangi trafik aracını kim yürütüyor, saat ve hava. Ekran yok (lobi.js), bağlantı ayrı (ag.js).
// Her trafik aracının tek sahibi vardır: onu doğuran oyuncu. Ötekilerde aynı araç "uz" kaydıyla durur ve sahibinin yazdığını izler.
// Sahibi uzaklaşırsa, ara verirse ya da biri araca çarparsa sahiplik el değiştirir.
import {KINDS,EMERGENCY} from './models.js';
import {rng,clamp,wrapPi} from './util.js';
import {townOk} from './memleket.js';
export const SURUM=1,EN_COK=4,RENK=['#a3210d','#1f4f86','#d99a16','#2f6b45'];
const TUR=[...KINDS,...EMERGENCY],sayi=a=>Array.isArray(a)&&a.every(Number.isFinite),r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000,simdi=()=>performance.now()/1000,sec=(x,l)=>l.includes(x)?x:l[0];
const SUS=4,KOP=45; // sn: bu kadar ses gelmeyen ara vermiş sayılır, bu kadar gelmeyen odadan düşer
const YAKIN=1500,OMUR=1.6; // m: araç bilgisi bu uzaklığa kadar gider; sn: haber alınmayan araç silinir
const HAVA=['clear','cloudy','rain','snow','fog'];
export class Oda{
  constructor(ag,ben){Object.assign(this,{ag,ad:ben.ad,kurucu:false,no:-1,kisi:new Map(),fark:0,rtt:9,yol:null,acik:false,tur:Math.random()*1000|0,tP:0,tA:0,tS:0,ses:simdi()});
    this.yoklama=setInterval(()=>this.yokla(),2000);
    ag.gelen=(k,m)=>{try{this.al(k,m)}catch(e){console.warn('oda',e)}};ag.geldi=k=>setTimeout(()=>{if(!this.hatlar().includes(k))ag.at(k)},8000);ag.gitti=k=>this.koptu(k);this.degis=this.haber=this.basla=this.bitti=()=>{}}
  hatlar(){return[...this.kisi.values()].map(p=>p.hat).filter(k=>k!==undefined)}
  yokla(){if(this.kapandi)return clearInterval(this.yoklama);if(this.kurucu){for(const p of this.digerleri)if(simdi()-p.ses>KOP){this.ag.at(p.hat);this.koptu(p.hat)}}else if(this.no>=0){this.ag.yolla({t:'yok',z:simdi()});if(simdi()-this.ses>KOP)this.koptu(0)}}
  saat(){return simdi()+this.fark}
  get digerleri(){return[...this.kisi.values()].filter(p=>p.no!==this.no)}
  // trafiği ve saati yürütebilen oyuncular; en küçük numara saati tutar
  etkin(){return[...this.kisi.values()].filter(p=>p.no===this.no?!this.mola:p.d&&!p.mola).map(p=>p.no)}
  get bas(){return Math.min(...this.etkin(),99)===this.no}
  kurul(){this.kurucu=true;this.no=0;this.kisi.set(0,{no:0,ad:this.ad})}
  selam(){this.ag.yolla({t:'selam',ad:this.ad,v:SURUM});this.ses=simdi();this.ag.yolla({t:'yok',z:simdi()})}
  liste(){return[...this.kisi.values()].map(p=>({no:p.no,ad:p.ad}))}
  // --- gelen iletiler: k bağlantı numarası (konukta hep 0) ---
  al(k,m){if(!m||typeof m!=='object')return;
    if(this.kurucu){let p=[...this.kisi.values()].find(p=>p.hat===k);if(p)p.ses=simdi();
      if(m.t==='yok'){if(Number.isFinite(m.z))this.ag.yolla({t:'var',z:m.z,s:simdi()},k);return}
      if(m.t==='selam'){if(p)return;if(m.v!==SURUM)return this.ret(k,'surum');let no=1;while(this.kisi.has(no))no++;if(no>=EN_COK)return this.ret(k,'dolu');
        p={no,hat:k,ses:simdi(),ad:String(m.ad||'').replace(/\p{C}/gu,'').slice(0,16)||'Oyuncu '+(no+1)};this.kisi.set(no,p);this.ag.yolla({t:'oda',no,l:this.liste(),yol:this.yol&&{...this.yol,...this.neredeyim?.()}},k);this.duyur();this.haber(p.ad+' katıldı');return}
      if(!p)return;m.k=p.no;if(!['d','a','al','ez','bay'].includes(m.t))return;for(const h of this.hatlar())if(h!==k)this.ag.yolla(m,h);this.isle(p,m);return}
    this.ses=simdi();if(m.t==='bay'&&m.k===undefined)return this.koptu(0);
    if(m.t==='var'){const n=simdi(),r=n-m.z;if(r>=0&&Number.isFinite(m.s)&&r<=this.rtt*1.3){this.rtt=Math.max(r,.004);this.fark=m.s+r/2-n}else this.rtt*=1.05;return}
    if(m.t==='ret'){this.red?.(m.n);return}
    if(m.t==='oda'){this.no=m.no;this.yaz(m.l);this.girdi?.();if(m.yol)this.yola(m.yol);return}
    if(m.t==='liste'){this.yaz(m.l);return}if(m.t==='basla'){this.yola(m.yol);return}
    const p=this.kisi.get(m.k);if(p&&p.no!==this.no)this.isle(p,m)}
  ret(k,n){this.ag.yolla({t:'ret',n},k);this.ag.at(k)}
  duyur(){this.ag.yolla({t:'liste',l:this.liste()});this.degis()}
  yaz(l){if(!Array.isArray(l))return;const var0=new Set(l.map(x=>x.no));for(const p of[...this.kisi.values()])if(!var0.has(p.no))this.ayril(p);for(const x of l.slice(0,EN_COK)){const p=this.kisi.get(x.no);if(p)p.ad=String(x.ad).slice(0,16);else{this.kisi.set(x.no,{no:x.no,ad:String(x.ad).slice(0,16)});if(this.no!==x.no&&this.acik)this.haber(x.ad+' katıldı')}}this.degis()}
  ayril(p){const T=this.T;this.kisi.delete(p.no);if(T&&p.v)T.remove(p.v);p.v=null;p.sil?.();const mirasci=Math.min(...this.etkin(),99);if(T)for(const v of T.v)if(v.uz?.k===p.no){if(mirasci===this.no)this.ustlen(v);else v.uz.k=mirasci}if(!this.kapandi)this.haber(p.ad+' ayrıldı')}
  koptu(k){if(this.kurucu){const p=[...this.kisi.values()].find(p=>p.hat===k);if(p){this.ayril(p);this.duyur()}return}
    if(this.kapandi)return;this.kapandi=true;clearInterval(this.yoklama);for(const p of this.digerleri)this.ayril(p);this.bitti()}
  // --- oyunun başlaması ---
  baslat(yol){this.yol=yol;this.ag.yolla({t:'basla',yol});this.yola(yol)}
  yola(y){if(!y||!Number.isFinite(y.seed)||this.acik||this.no<0)return;const yol={seed:y.seed|0,town:townOk(y.town),len:sec(y.len,[60,0,25,150]),weather:sec(y.weather,['auto',...HAVA]),time:sec(y.time,['cycle','day','dusk','night']),traffic:sec(y.traffic,['yogun','az','orta','cok'])};if(y.s>0&&y.s<4e5)Object.assign(yol,{s:+y.s,day:clamp(+y.day||.4),w:sec(y.w,HAVA)});this.yol=yol;this.acik=true;this.basla(yol)}
  cik(){this.kapandi=true;clearInterval(this.yoklama);this.ag.yolla({t:'bay'});setTimeout(()=>this.ag.kes(),150)}
  // yeni sahne kurulunca: araç numaraları çakışmasın, yeni gelenler trafiği baştan doldurmasın
  bagla(g){this.g=g;const T=this.T=g.traffic;T.id=(this.no+1)*1e9+(++this.tur%1000)*1e6;T.oda=this;for(const p of this.kisi.values())p.v=null;this.bekle=simdi()+(this.no?7:0)}
  yakinda(s,m){return this.digerleri.some(p=>p.d&&!p.bitti&&Math.abs(p.d.p[12]-s)<m)}
  kapi(){return this.digerleri.some(p=>p.kapi)}
  // Traffic.fill ve spawn sorar
  dolu(){return this.no>0&&simdi()<this.bekle||this.yakinda(this.g.car.s,YAKIN)}
  dogabilir(s){return!(this.no>0&&simdi()<this.bekle)&&!this.yakinda(s,240)}
  // --- sahiplik ---
  ustlen(v){v.uz=null;v.alT=simdi();v.think=1;v.lane=Math.max(0,v.lane|0)}
  birak(v,k){v.uz={k,t:simdi(),s:v.s,d:v.d,v:v.v,a:0,yaw:v.yaw||0,z:this.saat()}}
  sahiplen(v){if(!v.uz)return;this.ustlen(v);this.ag.yolla({t:'al',i:[v.id],o:this.no,k:this.no})}
  // uzaklaşan aracı yakındaki oyuncuya verir; doğruysa yerelde silinmez, kendi süresi dolunca gider
  devret(v){const q=this.digerleri.filter(p=>p.v&&!p.mola&&!p.bitti&&v.s>p.v.s-330&&v.s<p.v.s+1000).sort((a,b)=>Math.abs(a.v.s-v.s)-Math.abs(b.v.s-v.s))[0];if(q)this.ag.yolla({t:'al',i:[v.id],o:q.no,k:this.no})}
  molaVer(b){if(this.mola===b)return;this.mola=b;this.tP=0;if(!b||!this.T)return;const o=Math.min(...this.etkin(),99);if(o>90)return;const l=this.T.v.filter(v=>!v.uz&&!v.oy);for(const v of l)this.birak(v,o);this.ag.yolla({t:'al',i:l.map(v=>v.id),o,k:this.no})}
  // yol istenen yere kadar üretildiği için uçuk konum oyunu kilitlerdi
  yer(s){const c=this.g?.car;return s>=0&&s<(c?c.s:0)+8e4}
  // --- gelen durum ---
  isle(p,m){const T=this.T;
    if(m.t==='bay'){if(this.kurucu){this.ayril(p);this.duyur()}return}
    if(m.t==='d'){if(!sayi(m.p)||m.p.length<13||m.f&&!sayi(m.f)||!Number.isFinite(m.z)||!this.yer(m.p[12])||p.d&&m.z<=p.d.z)return;p.d=m;p.ses=simdi();const f=m.p[11];p.mola=!!(f&128);const b=!!(f&256);if(b&&!p.bitti)this.haber(p.ad+' eve vardı 🎉');p.bitti=b;p.kapi=!!(f&512);
      if(m.h&&!this.bas&&this.g&&p.no===Math.min(...this.etkin(),99)&&sayi(m.h.slice(0,2))){const s=this.g.sky;this.T.t=m.h[0]+clamp(this.saat()-m.z,0,1);const e=m.h[1]-s.t;if(Math.abs(e-Math.round(e))>.0004)s.t=(m.h[1]+1)%1;if(HAVA.includes(m.h[2]))s.hava=m.h[2]}return}
    if(!T||!this.g)return;
    if(m.t==='al'){if(!Array.isArray(m.i)||!this.kisi.has(m.o))return;for(const id of m.i){const v=T.v.find(v=>v.id===id);if(!v||v.oy)continue;if(m.o===this.no)this.ustlen(v);else if(!v.uz&&m.o===m.k&&m.o>this.no&&simdi()-(v.alT||0)<1.5)continue; // aynı anda iki kişi çarptı: küçük numarada kalır
        else if(v.uz)v.uz.k=m.o;else this.birak(v,m.o)}return}
    if(m.t==='ez'){if(!sayi(m.e)||m.e.length!==5)return;const[px,pz,nx,nz,dv]=m.e,v=m.i<0?p.v:T.v.find(v=>v.id===m.i);if(v?.P){T.crush(v,{px,pz,nx,nz},Math.min(dv,20),true);if(dv>3&&!v.oy)v.wreck=true;T.sound('crash',v,dv)}return}
    if(m.t==='a'){if(!Array.isArray(m.l)||!Number.isFinite(m.z))return;const c=this.g.car,E=new Map(T.v.map(v=>[v.id,v]));for(const a of m.l.slice(0,120)){if(!sayi(a)||a.length<11||!this.yer(a[3]))continue;a[6]=clamp(a[6],0,90);a[7]=clamp(a[7],-12,9);const[id,tur,renk,s,d,yon,v0,ac,yaw,bay,lane,x,z,h]=a;let v=E.get(id);
        if(v&&!v.uz){if(p.no<this.no&&simdi()-(v.alT||0)>1.5)this.birak(v,p.no);else continue}
        if(!v){if(s<c.s-330||s>c.s+T.far+20||!TUR[tur])continue;v=T.make(TUR[tur]);T.kur(v,s,yon<0?-1:1,lane);v.id=id;v.mesh.material.userData.uPaint.value.setHex(renk&0xffffff);if(tur>=KINDS.length){v.em={ambulance:'amb',fire:'fire'}[v.k]||'pol';v.ag=1;v.heavy=false;v.reck=true}T.v.push(v);v.d=d;v.v=v0;v.uz={}}
        const u=v.uz;if(u.k===p.no&&u.z>=m.z)continue;Object.assign(u,{k:p.no,t:simdi(),z:m.z,s,d,v:v0,a:ac,yaw,x:null});v.lane=lane;v.brake=bay&1?1:0;v.sig=bay&2?1:bay&4?-1:0;v.hz=bay&8?1:0;v.flash=bay&16?1:0;v.wreck=!!(bay&32);v.park=!!(bay&64);
        if(h!==undefined){Object.assign(u,{x,z0:z,h});if(!v.free)v.free={x,z,h,vx:0,vz:0,r:0,mass:v.mass,I:v.mass*(Math.min(v.L,9)**2+v.W*v.W)/12,t:0}}else if(v.free)v.free=null}}}
  // --- başkasının aracını yürüt: son haberden bu yana geçen süre kadar ileri al, farkı yumuşat ---
  uzak(v,dt){const u=v.uz;if(simdi()-u.t>OMUR){v.gone=true;return}const q=clamp(this.saat()-u.z,0,1),k=1-Math.exp(-6*dt);
    if(v.free){const f=v.free;if(u.x!==null&&u.x!==undefined){f.x+=(u.x-f.x)*k;f.z+=(u.z0-f.z)*k;f.h+=wrapPi(u.h-f.h)*k}f.t+=dt;const p=this.g.road.project(f.x,f.z,v.s);v.s=p.s;v.d=this.T.flat(p.s,p.d);v.v=u.v;return}
    const sp=Math.max(0,u.v+u.a*q),s=u.s+v.dir*(u.v+sp)/2*q,e=s-v.s;v.v=sp;v.a=u.a;v.s=Math.abs(e)>25?s:v.s+v.dir*sp*dt+(s-v.s-v.dir*sp*dt)*k;v.d+=(u.d-v.d)*k;v.yaw=(v.yaw||0)+(u.yaw-(v.yaw||0))*k;v.sp+=sp*dt;v.vd=0;v.nod=(v.nod||0)+(u.a-(v.nod||0))*k}
  // --- arkadaşın arabası ve kendisi ---
  arkadas(p,dt){const T=this.T,g=this.g,D=p.d;if(!D||p.bitti){if(p.v){T.remove(p.v);p.v=null}return}
    if(!p.v||!T.v.includes(p.v)){const v=p.v=T.make(['oyuncu',0,0,1,[RENK[p.no]]]);T.kur(v,0,1,0);v.id=-1-p.no;v.oy=p;v.P={g:0};T.board?.(v,rng(p.no*7+3));p.crew=v.crew;T.v.push(v);p.yeni=true}
    const v=p.v,[x,y,z,h,vx,vz,r,steer,gp,vf,fren,f,S]=D.p,q=p.mola?0:clamp(this.saat()-D.z,0,.6),P=v.P,tx=x+vx*q,tz=z+vz*q,th=h+r*q,far=p.yeni||Math.hypot(tx-P.x,tz-P.z)>9,k=far?1:1-Math.exp(-10*dt);p.yeni=false;
    if(far)Object.assign(P,{x:tx,y,z:tz,h:th,g:-Math.tan(gp)});else{P.x+=vx*dt*(p.mola?0:1);P.z+=vz*dt*(p.mola?0:1);P.x+=(tx-P.x)*k;P.z+=(tz-P.z)*k;P.y+=(y-gp*vf*q-P.y)*k;P.h+=wrapPi(th-P.h)*k;P.g+=(-Math.tan(gp)-P.g)*k}
    const w=g.road.project(P.x,P.z,far?S:v.s);if(w&&Number.isFinite(w.s)){v.s=w.s;v.d=T.flat(w.s,w.d)}const c=Math.cos(P.h-g.road.at(v.s,v.p||(v.p={})).h);v.dir=c<0?-1:1;v.v=p.mola?0:Math.abs(vf*c);v.sp+=(p.mola?0:vf)*dt;v.st=steer;v.brake=fren?1:0;v.sig=f&1?1:f&2?-1:0;v.hz=f&4?1:0;v.isik=!!(f&8);v.flash=f&16?1:0;v.kay=[vx,vz,r];
    if(f&32&&!(p.kT>g.trafT)){p.kT=g.trafT+.7;T.sound('horn',v)}
    const dis=!!D.f;if(v.crew&&dis){v.crew.G.visible=false;v.crew=null}else if(!v.crew&&!dis)v.crew=p.crew;p.yuru?.(D.f,dt)}
  // çarpışmada arkadaşın arabası: kendi tarafımı ben hesaplarım, onunkini o
  govde(v){const P=v.P,[vx,vz,r]=v.kay||[0,0,0];return{x:P.x,z:P.z,h:P.h,vx,vz,r,mass:v.mass,I:v.mass*(v.L*v.L+v.W*v.W)/12}}
  ezildi(v,k,dv){if(dv>1.6)this.ag.yolla({t:'ez',k:this.no,i:v?v.id:-1,e:[k.px,k.pz,k.nx,k.nz,dv].map(r3)})}
  // --- her karede ---
  kare(dt,durum){if(!this.acik||!this.g||this.kapandi&&!this.kurucu)return;const g=this.g,T=this.T,c=g.car,n=simdi();g.trafT=(g.trafT||0)+dt;this.molaVer(durum!=='play'&&durum!=='dead');if(this.bas)g.sky.hava=null; // saati tutan kendi ayarına uyar, ötekiler ondan gelene
    
    for(const p of this.digerleri)if(p.d&&simdi()-p.ses>SUS)p.mola=true;
    if(durum!=='pause')for(const p of this.digerleri)this.arkadas(p,dt);if(!this.digerleri.length)return;
    if(n-this.tP>(this.mola?.5:.066)){this.tP=n;const w=g.walk,i=g.inp,dis=w.mode==='out',f=(c.sig===1?1:0)|(c.sig===-1?2:0)|(c.haz?4:0)|(c.lights?8:0)|(i.flash?16:0)|(i.horn&&!this.mola?32:0)|(this.mola?128:0)|(durum==='end'?256:0)|(g.road.stops[0]?.gate?.own?512:0),s=this.mola?0:1;
      const m={t:'d',k:this.no,z:r3(this.saat()),p:[r2(c.x),r2(c.y),r2(c.z),r3(c.h),r2(c.vx*s),r2(c.vz*s),r3((c.r||0)*s),r3(c.steer||0),r3(c.gp||0),r2(c.vf*s),c.brk>.1&&!dis?1:0,f,r2(c.s)]};if(dis)m.f=[w.x,w.y,w.z,w.yaw,(w.sp||0)*s].map(r2);if(this.bas&&n-this.tS>1){this.tS=n;m.h=[r2(T.t),Math.round(g.sky.t*1e5)/1e5,g.sky.type]}this.ag.yolla(m)}
    if(!this.mola&&n-this.tA>.1&&this.yakinda(c.s,YAKIN)){this.tA=n;this.nA=(this.nA||0)+1;const l=[];for(const v of T.v){if(v.uz||v.oy||v.gone)continue;let D=1e9;for(const p of this.digerleri)if(p.v)D=Math.min(D,Math.abs(p.v.s-v.s));if(D>1100||D>260&&this.nA%5)continue;
        const a=[v.id,TUR.indexOf(v.kind),v.mesh.material.userData.uPaint.value.getHex(),r2(v.s),r2(v.d),v.dir,r2(v.free?0:v.v),r2(v.free?0:v.a||0),r3(v.yaw||0),(v.brake?1:0)|(v.sig===1?2:0)|(v.sig===-1?4:0)|(v.hz>0?8:0)|(v.flash?16:0)|(v.wreck?32:0)|(v.park?64:0),v.lane|0];if(a[1]<0)continue;if(v.free)a.push(r2(v.free.x),r2(v.free.z),r3(v.free.h));l.push(a)}
      if(l.length)this.ag.yolla({t:'a',k:this.no,z:r3(this.saat()),l})}}
}
