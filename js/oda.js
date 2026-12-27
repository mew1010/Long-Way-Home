// Çok oyunculu oda: kim nerede, hangi trafik aracını kim yürütüyor, saat ve hava. Ekran yok (lobi.js), bağlantı ayrı (ag.js).
// Her trafik aracının tek sahibi vardır: onu doğuran oyuncu. Ötekilerde aynı araç "uz" kaydıyla durur ve sahibinin yazdığını izler.
// Sahibi uzaklaşırsa, ara verirse ya da biri araca çarparsa sahiplik el değiştirir.
import {adlar} from './dil.js';
import {KINDS,EMERGENCY} from './models.js';
import {rng,clamp,wrapPi} from './util.js';
import {Rig} from './rig.js';
import {itemMesh,ITEMS} from './cargo.js';
import {plateOk} from './intro.js';
import {T as T3,U} from './geo.js';
import {sit,liven} from './riders.js';
import {townOk} from './memleket.js';
import {Birlik} from './birlik.js';
export const SURUM=8,EN_COK=4,RENK=['#a3210d','#1f4f86','#d99a16','#2f6b45'],KIM=['musteri0','musteri2','arkadas','musteri1'];
// binilebilen koltuklar: ön sağ, arka sol, arka sağ [x, boy payı, z, kapının z'si]
const KOLTUK=[[-.36,1.13,-.24,-.1],[.36,1.1,-1,-.95],[-.36,1.1,-1,-.95]],BOY=.94;
const TUR=[...KINDS,...EMERGENCY],sayi=a=>Array.isArray(a)&&a.every(Number.isFinite),r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000,simdi=()=>performance.now()/1000,sec=(x,l)=>l.includes(x)?x:l[0];
const SUS=4,KOP=45; // sn: bu kadar ses gelmeyen ara vermiş sayılır, bu kadar gelmeyen odadan düşer
const YAKIN=1500,OMUR=1.6; // m: araç bilgisi bu uzaklığa kadar gider; sn: haber alınmayan araç silinir
const ESYA=Object.keys(ITEMS);
const HAVA=['clear','cloudy','rain','snow','fog'];
export class Oda{
  constructor(ag,ben){Object.assign(this,{ag,ad:ben.ad,kurucu:false,no:-1,kisi:new Map(),fark:0,rtt:9,yol:null,acik:false,tur:Math.random()*1000|0,tP:0,tA:0,tS:0,tY:0,ses:simdi(),surucu:null});this.bir=new Birlik(this);
    this.yoklama=setInterval(()=>this.yokla(),2000);
    ag.gelen=(k,m)=>{try{this.al(k,m)}catch(e){console.warn('oda',e)}};ag.geldi=k=>setTimeout(()=>{if(!this.hatlar().includes(k))ag.at(k)},8000);ag.gitti=k=>this.koptu(k);this.degis=this.haber=this.basla=this.bitti=()=>{}}
  hatlar(){return[...this.kisi.values()].map(p=>p.hat).filter(k=>k!==undefined)}
  yokla(){if(this.kapandi)return clearInterval(this.yoklama);if(this.kurucu){for(const p of this.digerleri)if(simdi()-p.ses>KOP){this.ag.at(p.hat);this.koptu(p.hat)}}else if(this.no>=0){this.ag.yolla({t:'yok',z:simdi()});if(simdi()-this.ses>KOP)this.koptu(0)}}
  // sekme arka plandan dönünce bir yanıt süresi tanır; hemen koparmaz
  uyan(){if(this.kapandi)return;const n=simdi(),taban=n-KOP+12;this.ses=Math.max(this.ses,taban);for(const p of this.digerleri)p.ses=Math.max(p.ses||0,taban);if(!this.kurucu&&this.no>=0)this.ag.yolla({t:'yok',z:n})}
  saat(){return simdi()+this.fark}
  kim(no){return KIM[no]}
  get digerleri(){return[...this.kisi.values()].filter(p=>p.no!==this.no)}
  // trafiği ve saati yürütebilen oyuncular; en küçük numara saati tutar
  // arkadaşının arabasında yolcu olan, başka kimse kalmadıysa sayılır
  etkin(){const l=[...this.kisi.values()].filter(p=>p.no===this.no?!this.mola:p.d&&!p.mola),s=l.filter(p=>!(p.no===this.no?this.bindi:p.y));return(s.length?s:l).map(p=>p.no)}
  get bas(){return Math.min(...this.etkin(),99)===this.no}
  kurul(){this.kurucu=true;this.no=0;this.kisi.set(0,{no:0,ad:this.ad})}
  selam(){this.ag.yolla({t:'selam',ad:this.ad,v:SURUM});this.ses=simdi();this.ag.yolla({t:'yok',z:simdi()})}
  liste(){return[...this.kisi.values()].map(p=>({no:p.no,ad:p.ad}))}
  // --- gelen iletiler: k bağlantı numarası (konukta hep 0) ---
  al(k,m){if(!m||typeof m!=='object')return;
    if(this.kurucu){let p=[...this.kisi.values()].find(p=>p.hat===k);if(p)p.ses=simdi();
      if(m.t==='yok'){if(Number.isFinite(m.z))this.ag.yolla({t:'var',z:m.z,s:simdi()},k);return}
      if(m.t==='selam'){if(p)return;if(m.v!==SURUM)return this.ret(k,'surum');let no=1;while(this.kisi.has(no))no++;if(no>=EN_COK)return this.ret(k,'dolu');
        p={no,hat:k,ses:simdi(),ad:String(m.ad||'').replace(/\p{C}/gu,'').slice(0,16)||'Oyuncu '+(no+1)};this.kisi.set(no,p);this.ag.yolla({t:'oda',no,l:this.liste(),yol:this.yol&&{...this.yol,...this.neredeyim?.()}},k);if(m.ad)adlar.add(p.ad);this.duyur();this.haber(p.ad+' katıldı');return}
      if(!p)return;m.k=p.no;if(!['d','a','al','ez','bay','soz','foto','is','ok'].includes(m.t))return;for(const h of this.hatlar())if(h!==k)this.ag.yolla(m,h);this.isle(p,m);return}
    this.ses=simdi();if(m.t==='bay'&&m.k===undefined)return this.koptu(0);
    if(m.t==='var'){const n=simdi(),r=n-m.z;if(r>=0&&Number.isFinite(m.s)&&(r<=this.rtt*1.3||this.rtt===9&&r<2)){this.rtt=Math.max(r,.004);this.fark=m.s+r/2-n}else this.rtt=Math.min(9,this.rtt*1.05);return}
    if(m.t==='ret'){this.red?.(m.n);return}
    if(m.t==='oda'){this.no=m.no;this.yaz(m.l);this.girdi?.();if(m.yol)this.yola(m.yol);return}
    if(m.t==='liste'){this.yaz(m.l);return}if(m.t==='basla'){this.yola(m.yol);return}
    const p=this.kisi.get(m.k);if(p&&p.no!==this.no)this.isle(p,m)}
  ret(k,n){this.ag.yolla({t:'ret',n},k);this.ag.at(k)}
  duyur(){this.ag.yolla({t:'liste',l:this.liste()});this.degis()}
  yaz(l){if(!Array.isArray(l))return;const var0=new Set(l.map(x=>x.no));for(const p of[...this.kisi.values()])if(!var0.has(p.no))this.ayril(p);for(const x of l.slice(0,EN_COK)){if(!/^Oyuncu \d$/.test(x.ad))adlar.add(String(x.ad).slice(0,16));const p=this.kisi.get(x.no);if(p)p.ad=String(x.ad).slice(0,16);else{this.kisi.set(x.no,{no:x.no,ad:String(x.ad).slice(0,16)});if(this.no!==x.no&&this.acik)this.haber(x.ad+' katıldı')}}this.degis()}
  ayril(p){const T=this.T;if(this.bindi?.no===p.no)this.in_(true);p.otur?.crew.G.removeFromParent();this.modelSil(p);this.kisi.delete(p.no);if(this.g){if(this.surucu?.no===p.no)this.geriAl();this.bir.gitti(p)}if(T&&p.v)T.remove(p.v);p.v=null;p.sil?.();const mirasci=Math.min(...this.etkin(),99);if(T)for(const v of T.v)if(v.uz?.k===p.no){if(mirasci===this.no)this.ustlen(v);else v.uz.k=mirasci}if(!this.kapandi)this.haber(p.ad+' ayrıldı')}
  koptu(k){if(this.kurucu){const p=[...this.kisi.values()].find(p=>p.hat===k);if(p){this.ayril(p);this.duyur()}return}
    if(this.kapandi)return;this.kapandi=true;this.pas=false;this.mola=false;clearInterval(this.yoklama);for(const p of this.digerleri)this.ayril(p);if(this.T)this.T.oda=null;this.bitti()}
  // --- oyunun başlaması ---
  baslat(yol){this.yol=yol;this.ag.yolla({t:'basla',yol});this.yola(yol)}
  yola(y){if(!y||!Number.isFinite(y.seed)||this.acik||this.no<0)return;const yol={seed:y.seed|0,town:townOk(y.town),len:sec(y.len,[60,0,10,25,150]),weather:sec(y.weather,['auto',...HAVA]),time:sec(y.time,['cycle','day','dusk','night']),traffic:sec(y.traffic,['yogun','az','orta','cok'])};if(y.s>0&&y.s<4e5)Object.assign(yol,{s:+y.s,day:clamp(+y.day||.4),w:sec(y.w,HAVA)});this.yol=yol;this.acik=true;this.basla(yol)}
  cik(){this.kapandi=true;clearInterval(this.yoklama);this.ag.yolla({t:'bay'});setTimeout(()=>this.ag.kes(),150)}
  // yeni sahne kurulunca: araç numaraları çakışmasın, yeni gelenler trafiği baştan doldurmasın
  bagla(g){this.g=g;const T=this.T=g.traffic;T.id=(this.no+1)*1e9+(++this.tur%1000)*1e6;T.oda=this;for(const p of this.kisi.values()){this.modelSil(p);p.v=null;p.otur=null;p.ezik=[]}this.bindi=this.surucu=null;this.bir.cekici=null;this.bir.hat=[];this.bir.bek.clear();this.bekle=simdi()+(this.no?7:0)}
  yakinda(s,m){return this.digerleri.some(p=>p.d&&!p.bitti&&Math.abs(p.d.p[12]-s)<m)}
  kapi(){return this.digerleri.some(p=>p.kapi)}
  // Traffic.fill ve spawn sorar
  dolu(){return!!this.pas||this.no>0&&simdi()<this.bekle||this.yakinda(this.g.car.s,YAKIN)}
  dogabilir(s){return!this.pas&&!(this.no>0&&simdi()<this.bekle)&&!this.yakinda(s,240)}
  // --- sahiplik ---
  ustlen(v){v.uz=null;v.park=false;v.hz=0;v.alT=simdi();v.think=1;v.lane=Math.max(0,v.lane|0)}
  birak(v,k){v.uz={k,t:simdi(),s:v.s,d:v.d,v:v.v,a:0,yaw:v.yaw||0,z:this.saat()}}
  sahiplen(v){if(!v.uz)return;this.ustlen(v);this.ag.yolla({t:'al',i:[v.id],o:this.no,k:this.no})}
  // uzaklaşan aracı yakındaki oyuncuya verir; doğruysa yerelde silinmez, kendi süresi dolunca gider
  devret(v){const q=this.digerleri.filter(p=>p.v&&!p.mola&&!p.bitti&&!p.y&&v.s>p.v.s-330&&v.s<p.v.s+1000).sort((a,b)=>Math.abs(a.v.s-v.s)-Math.abs(b.v.s-v.s))[0];if(q)this.ag.yolla({t:'al',i:[v.id],o:q.no,k:this.no})}
  // ara veren ve yolcu olan araçlarını etkin birine bırakır
  molaVer(b){if(this.mola!==b){this.mola=b;this.tP=0}const e=this.etkin(),o=Math.min(...e,99),pas=!e.includes(this.no);if(this.pas===pas)return;this.pas=pas;if(!pas||!this.T||o>90)return;const l=this.T.v.filter(v=>!v.uz&&!v.oy);for(const v of l)this.birak(v,o);this.ag.yolla({t:'al',i:l.map(v=>v.id),o,k:this.no})}
  // yol istenen yere kadar üretildiği için uçuk konum oyunu kilitlerdi
  yer(s){const c=this.g?.car;return s>=0&&s<(c?c.s:0)+8e4}
  // --- gelen durum ---
  isle(p,m){const T=this.T;
    if(m.t==='bay'){if(this.kurucu){this.ayril(p);this.duyur()}return}
    if(m.t==='d'){if(!sayi(m.p)||m.p.length<13||m.f&&(!sayi(m.f)||m.f.length<5)||[...m.p,...m.f||[]].some(x=>Math.abs(x)>1e6)||m.o!==undefined&&!m.f||m.y&&!(sayi(m.y)&&m.y[0]!==p.no&&this.kisi.has(m.y[0])&&KOLTUK[m.y[1]])||!Number.isFinite(m.z)||!this.yer(m.p[12])||m.p[13]!==undefined&&!this.yer(m.p[13])||[m.q,m.e,m.o].some(x=>x!==undefined&&!Number.isInteger(x))||m.u&&!(sayi(m.u)&&m.u.length===3)||m.j&&!(sayi(m.j)&&m.j.length===2&&m.j[0]!==p.no)||m.S&&!(m.y&&sayi(m.S)&&m.S.length===14)||m.ks&&!(sayi(m.ks)&&m.ks.length===4))return;p.ses=simdi();if(p.d&&m.z<=p.d.z&&p.d.z-m.z<.45)return;p.d=m;if((p.y?.[0]===this.no)!==(m.y?.[0]===this.no))this.haber(p.ad+(m.y?' yanına bindi':' arabandan indi'));p.y=m.y;if(m.b!==undefined){p.plaka=plateOk(m.b);p.yuk=Array.isArray(m.c)?m.c.slice(0,40).filter(a=>sayi(a)&&a.length===5&&ESYA[a[0]]):[];if(!m.w&&p.ezik?.length){p.ezik=[];p.rg?.fix();if(p.v?.g0){p.v.mesh.geometry.dispose();p.v.mesh.geometry=p.v.g0;p.v.g0=null}}}const f=m.p[11];p.mola=!!(f&128);const b=!!(f&256);if(b&&!p.bitti)this.haber(p.ad+' eve vardı 🎉');p.bitti=b;p.kapi=!!(f&512);
      if(m.h&&!this.bas&&this.g&&p.no===Math.min(...this.etkin(),99)&&sayi(m.h.slice(0,2))){const s=this.g.sky;this.T.t=m.h[0]+clamp(this.saat()-m.z,0,1);const e=m.h[1]-s.t;if(Math.abs(e-Math.round(e))>.0004)s.t=(m.h[1]+1)%1;if(HAVA.includes(m.h[2]))s.hava=m.h[2]}return}
    if(!T||!this.g)return;if(['soz','foto','is','ok'].includes(m.t))return this.bir.al(p,m);
    if(m.t==='al'){if(!Array.isArray(m.i)||!this.kisi.has(m.o))return;for(const id of m.i){const v=T.v.find(v=>v.id===id);if(!v||v.oy)continue;if(m.o===this.no)this.ustlen(v);else if(!v.uz&&m.o===m.k&&m.o>this.no&&simdi()-(v.alT||0)<1.5)continue; // aynı anda iki kişi çarptı: küçük numarada kalır
        else if(v.uz)v.uz.k=m.o;else this.birak(v,m.o)}return}
    if(m.t==='ez'){if(!sayi(m.e)||m.e.length!==5)return;const[px,pz,nx,nz,dv]=m.e,no=-1-m.i,g=this.g;if(no===this.no){if(this.surucu?.no!==p.no)return;const c=g.car,s=Math.sin(c.h),k=Math.cos(c.h),x=px-c.x,z=pz-c.z,lx=clamp(x*k-z*s,-.88,.88),lz=clamp(x*s+z*k,-2.2,2.2);g.audio?.crash(dv);g.care.hit?.(dv,lx,lz);g.rig.dent(lx,.62,lz,nx*k-nz*s,nx*s+nz*k,clamp((dv-1)/12));return}if(no>=0)p=this.kisi.get(no)||p;const v=m.i<0?p.v:T.v.find(v=>v.id===m.i);if(v?.P){T.crush(v,{px,pz,nx,nz},Math.min(dv,20),true);if(v.oy&&dv>1.6){const s=Math.sin(v.P.h),c=Math.cos(v.P.h),x=px-v.P.x,z=pz-v.P.z,e=[clamp(x*c-z*s,-.88,.88),.62,clamp(x*s+z*c,-2.2,2.2),nx*c-nz*s,nx*s+nz*c,clamp((dv-1)/12)];(p.ezik??=[]).push(e);p.ezik.splice(0,p.ezik.length-14);p.rg?.dent(...e)}if(dv>3&&!v.oy)v.wreck=true;T.sound('crash',v,dv)}return}
    if(m.t==='a'){if(!Array.isArray(m.l)||!Number.isFinite(m.z))return;const c=this.g.car,E=new Map(T.v.map(v=>[v.id,v]));for(const a of m.l.slice(0,120)){if(!sayi(a)||a.length<11||!this.yer(a[3]))continue;a[6]=clamp(a[6],0,90);a[7]=clamp(a[7],-12,9);const[id,tur,renk,s,d,yon,v0,ac,yaw,bay,lane,x,z,h]=a;let v=E.get(id);if(id<0||v?.oy||!v&&T.v.length>120)continue;
        if(v&&!v.uz){if(p.no<this.no&&simdi()-(v.alT||0)>1.5)this.birak(v,p.no);else continue}
        if(!v){if(s<c.s-330||s>c.s+T.far+20||!TUR[tur])continue;v=T.make(TUR[tur]);T.kur(v,s,yon<0?-1:1,lane);v.id=id;v.mesh.material.userData.uPaint.value.setHex(renk&0xffffff);if(tur>=KINDS.length){v.em={ambulance:'amb',fire:'fire'}[v.k]||'pol';v.ag=1;v.heavy=false;v.keepRight=false;v.reck=true}T.v.push(v);v.d=d;v.v=v0;v.uz={}}
        const u=v.uz;if(u.k===p.no&&u.z>=m.z&&u.z-m.z<.45)continue;Object.assign(u,{k:p.no,t:simdi(),z:m.z,s,d,v:v0,a:ac,yaw,x:null});v.lane=lane;v.brake=bay&1?1:0;v.sig=bay&2?1:bay&4?-1:0;v.hz=bay&8?1:0;v.flash=bay&16?1:0;v.wreck=!!(bay&32);v.park=!!(bay&64);if(bay&128)v.em=0;
        if(h!==undefined){Object.assign(u,{x,z0:z,h});if(!v.free)v.free={x,z,h,vx:0,vz:0,r:0,mass:v.mass,I:v.mass*(Math.min(v.L,9)**2+v.W*v.W)/12,t:0}}else if(v.free)v.free=null}}}
  // --- başkasının aracını yürüt: son haberden bu yana geçen süre kadar ileri al, farkı yumuşat ---
  uzak(v,dt){const u=v.uz;if(simdi()-u.t>OMUR){v.gone=true;return}const q=clamp(this.saat()-u.z,0,1),k=1-Math.exp(-6*dt);
    if(v.free){const f=v.free;if(u.x!==null&&u.x!==undefined){f.x+=(u.x-f.x)*k;f.z+=(u.z0-f.z)*k;f.h+=wrapPi(u.h-f.h)*k}f.t+=dt;const p=this.g.road.project(f.x,f.z,v.s);v.s=p.s;v.d=this.T.flat(p.s,p.d);v.v=u.v;return}
    const sp=Math.max(0,u.v+u.a*q),s=u.s+v.dir*(u.v+sp)/2*q,e=s-v.s;v.v=sp;v.a=u.a;v.s=Math.abs(e)>25?s:v.s+v.dir*sp*dt+(s-v.s-v.dir*sp*dt)*k;v.d+=(u.d-v.d)*k;v.yaw=(v.yaw||0)+(u.yaw-(v.yaw||0))*k;v.sp+=sp*dt;v.vd=0;v.nod=(v.nod||0)+(u.a-(v.nod||0))*k}
  // --- arkadaşın arabası ve kendisi ---
  // yazılan konumu haberler arasında sürdürür, farkı yumuşatır; uzağa sıçradıysa doğrudan koyar
  izle(P,[x,y,z,h,vx,vz,r,,gp,vf],t,mola,dt,yeni){const rawQ=this.saat()-t,q=mola?0:clamp(rawQ,0,.6),tx=x+vx*q,tz=z+vz*q,th=wrapPi(h+r*q),far=yeni||Math.hypot(tx-P.x,tz-P.z)>9,k=far?1:1-Math.exp(-10*dt),dr=!mola&&rawQ<.6?1:0;
    if(far)Object.assign(P,{x:tx,y,z:tz,h:th,g:-Math.tan(gp)});else{P.x+=vx*dt*dr;P.z+=vz*dt*dr;P.h=wrapPi(P.h+r*dt*dr);P.x+=(tx-P.x)*k;P.z+=(tz-P.z)*k;P.y+=(y-gp*vf*q-P.y)*k;P.h=wrapPi(P.h+wrapPi(th-P.h)*k);P.g+=(-Math.tan(gp)-P.g)*k}return far}
  arkadas(p,dt){const T=this.T,g=this.g,D=p.d;if(!D||p.bitti){p.yuru?.(null,dt);this.modelSil(p);if(p.v){T.remove(p.v);p.v=null}return}
    if(!p.v||!T.v.includes(p.v)){const v=p.v=T.make(['oyuncu',0,0,1,[RENK[p.no]]]);T.kur(v,0,1,0);v.id=-1-p.no;v.oy=p;v.kim=KIM[p.no];v.P={g:0};T.board?.(v,rng(p.no*7+3));p.crew=v.crew;T.v.push(v);p.yeni=true}
    const v=p.v,[,,,,vx,vz,r,steer,,vf,fren,f,S]=D.p,P=v.P,far=this.izle(P,D.p,D.z,p.mola,dt,p.yeni);p.yeni=false;
    const w=g.road.project(P.x,P.z,far?D.p[13]??S:v.s);if(w&&Number.isFinite(w.s)){v.s=w.s;v.d=T.flat(w.s,w.d)}const c=Math.cos(P.h-g.road.at(v.s,v.p||(v.p={})).h);v.dir=c<0?-1:1;v.v=p.mola?0:Math.abs(vf*c);v.sp+=(p.mola?0:vf)*dt;v.st=steer;v.brake=fren?1:0;v.rev=!p.mola&&vf<-.3;v.sig=f&1?1:f&2?-1:0;v.hz=f&4?1:0;v.isik=!!(f&8);v.flash=f&16?1:0;v.kay=p.mola?[0,0,0]:[vx,vz,r];
    if(f&32&&!(p.kT>g.trafT)){p.kT=g.trafT+.7;T.sound('horn',v)}
    const dis=!!(D.f||D.y||D.u);v.gizli=this.bindi?.no===p.no;if(v.crew&&dis){v.crew.G.visible=false;v.crew=null}else if(!v.crew&&!dis)v.crew=p.crew;p.yuru?.(D.f&&p.mola?[D.f[0],D.f[1],D.f[2],D.f[3],0]:D.f,dt,ESYA[D.e],D.o,D.ks);this.model(p,dis,dt)}
  // Yakındaki arkadaşın arabası benimkiyle aynı ayrıntılı modeldir: kapıları, kaputu, bagajı ve içindekiler görünür. Uzakta sade model yeter.
  model(p,dis,dt){const g=this.g,v=p.v,P=v.P,q=p.d.q||0;if(!g.cam||!g.scene)return;const D=Math.hypot(P.x-g.cam.position.x,P.z-g.cam.position.z);
    if(!p.rg&&D<60&&!v.gizli){const G=new T3.Group(),r=p.rg=new Rig({carG:G,q:g.q,car:{},opt:{plate:p.plaka},remote:true});r.box=G;r.ext.uPaint.value.set(RENK[p.no]);r.pl=p.plaka;for(const e of p.ezik||[])r.dent(...e);
      r.ac(q);for(const k of Object.values(r.parts)){k.v=k.to;k.rest=!k.to}r.kapak(0);r.g.audio={play:(n,s)=>g.audio?.play(n,s*.6)};G.add(r.esya=new T3.Group());r.esya.position.y=r.trunkFloor.y;g.scene.add(G)}
    const r=p.rg;if(!r)return;v.rg=D<70?r:null;r.box.visible=!!v.rg&&!v.gizli;if(!v.rg)return;
    if(p.plaka&&r.pl!==p.plaka)r.setPlate(r.pl=p.plaka);r.ac(q);r.kapak(dt);r.wheel.visible=dis;r.wheel.children[0].rotation.z=-(v.st||0)*7;
    if(g.rig?.wipers&&r.wipers){const wz=!dis&&!p.mola?g.rig.wipers[0].rotation.z:1.5108;for(const a of r.wipers)a.rotation.z=wz}
    const y=JSON.stringify(p.yuk||[]);if(r.yk!==y){r.yk=y;r.esya.clear();for(const[i,x,Y,z,h]of p.yuk||[]){const m=itemMesh(ESYA[i]);m.position.set(x,Y,z);m.rotation.y=h;r.esya.add(m)}}r.esya.visible=r.boot.visible}
  modelSil(p){if(p.v)p.v.rg=null;if(!p.rg)return;p.rg.dispose();p.rg.box.removeFromParent();p.rg=null}
  // --- arkadaşının arabasına binme ---
  // İçini görmek için kendi arabamın modeli onunkinin yerine geçer; benimki indiğim yerde herkeste park halinde görünür.
  koltukDolu(no,k){return this.digerleri.some(p=>p.y&&p.y[0]===no&&p.y[1]===k)}
  kapilar(){if(this.kapandi&&!this.kurucu)return[];const l=[];for(const p of this.digerleri){const v=p.v;if(!v?.P||p.mola||p.bitti||p.y||p.d.f||Math.abs(v.v)>.6)continue;v.mesh.updateMatrixWorld();KOLTUK.forEach(([x,,,z],k)=>{if(!this.koltukDolu(p.no,k))l.push({id:'yan'+p.no+k,pos:v.mesh.localToWorld(this.g.carG.position.clone().set(Math.sign(x)*.88,1,z)),r:.45,max:2.3,label:(k?'Arkaya bin, ':'Yanına bin, ')+p.ad,act:()=>this.bin(p,k)})})}return l}
  bin(p,k){const g=this.g,c=g.car,w=g.walk;if(this.bindi||!p.v||this.koltukDolu(p.no,k))return;if(this.bir.cekici||this.bir.arkamda()){g.toast('Önce halatı çöz.',3);return}if(w.held){g.toast('Önce elindekini bagaja koy ya da yere bırak.',3);return}
    this.bindi={no:p.no,k,renk:g.rig.ext.uPaint.value.getHex(),far:c.lights,q:g.rig.acik,p:[c.x,c.y,c.z,c.h,c.steer||0,c.gp||0,c.s],yak:c.fuel,hp:c.hp,ezik:[...c.dents||[]]};this.tP=0;g.rig.fix();g.rig.restore(p.ezik);g.rig.setPlate?.(p.plaka||g.opt?.plate);g.rig.ac(p.d?.q||0);if(g.rig.parts)for(const pt of Object.values(g.rig.parts)){pt.v=pt.to;pt.rest=!pt.to}this.arkadas(this.ben(),0);g.rig.ext.uPaint.value.set(RENK[p.no]);{const[x,y,z]=KOLTUK[k];w.otur(k?[x*.75,y+.1,z+.05]:[x,y,z])}g.audio?.play('door_close',.7);g.toast('İnmek için araba durunca '+(document.documentElement.classList.contains('touch')?'kapı düğmesine dokun.':'F')+(k?'':'. Direksiyonu istemek için '+(document.documentElement.classList.contains('touch')?'mesaj düğmesi.':'U')),5)}
  // kendi park halindeki arabam da arkadaş arabası gibi çizilir
  ben(){const p=this.kisi.get(this.no),b=this.bindi.p,z=this.saat();p.plaka=plateOk(this.g.opt?.plate);p.ezik=this.bindi.ezik;p.yuk=this.g.cargo?.list?.filter(x=>!x.a?.fly).map(x=>[ESYA.indexOf(x.id),x.x,x.y,x.z,x.ry])||[];p.d={z,k:this.no,q:this.bindi.q,y:[this.bindi.no,this.bindi.k],p:[b[0],b[1],b[2],b[3],0,0,0,b[4],b[5],0,0,this.bindi.far?8:0,b[6]]};return p}
  // zorla: arkadaş odadan çıktı ya da eve vardı
  in_(zorla){const b=this.bindi,g=this.g,c=g.car,w=g.walk;if(!b)return this.surucu&&this.direksiyon();if(!zorla&&c.v>.6){g.toast('Araba durunca inebilirsin.',2);return}
    const K=KOLTUK[b.k],h=c.h,x=Math.sign(K[0])*1.55,z=K[3]-.3,X=c.x+Math.cos(h)*x+Math.sin(h)*z,Z=c.z-Math.sin(h)*x+Math.cos(h)*z,s=c.s,me=this.kisi.get(this.no);this.bindi=null;this.tP=0;me.d=null;this.modelSil(me);if(me.v)this.T.remove(me.v);me.v=null;g.rig.ac(b.q);for(const p of this.kisi.values()){p.otur?.crew.G.removeFromParent();p.otur=null}
    let[px,py,pz,ph,,,ps]=b.p;
    if(Math.hypot(px-X,pz-Z)>100){let q;for(let k=11;k<80;k+=6){q=g.road.pose(Math.max(5,s-k),g.road.at(Math.max(5,s-k),{}).hr-1,{});if(!this.T.v.some(v=>v.P&&Math.hypot(v.P.x-q.x,v.P.z-q.z)<6))break;}px=q.x;py=q.y;pz=q.z;ph=q.h;ps=Math.max(5,s-12);g.toast('Yol yardım arabanı da getirdi, arkada duruyor.',5)}
    this.koy(c,px,py,pz,ph,ps);c.lights=b.far;c.haz=false;c.sig=0;c.fuel=b.yak;c.hp=b.hp;g.rig.fix();g.rig.restore(b.ezik);g.rig.setPlate?.(g.opt?.plate);g.rig.ext.uPaint.value.setHex(b.renk);g.audio?.play('door_open',.7);w.kalk(X,Z,s,h+(K[0]<0?-1:1)*1.2)}
  koy(c,x,y,z,h,s){c.reset(x,y,z,h);const w=this.g.road.project(x,z,s);c.s=w.s;c.d=w.d;c.road=this.g.road.at(w.s,{});c.fwdRoad=0;c.wy=null}
  // --- direksiyonu devretme ---
  // Araba hep sahibinindir (yük, kapı, kayıt onda); yanındaki sürerken hareketi, yakıtı ve sağlamlığı o yazar, sahibi yolcu gibi izler.
  get yanimda(){return this.bindi?null:this.digerleri.find(p=>p.y?.[0]===this.no&&p.y[1]===0&&!p.mola)}
  // arabayı bu bilgisayar yürütmüyorsa doğru: arkadaşın arabasında yolcuyum ya da benimkini o sürüyor
  get pasif(){return!!(this.surucu||this.bindi&&!this.bindi.sur)}
  direksiyon(){const g=this.g,c=g.car,b=this.bindi;if(b&&!b.sur){if(b.k)g.toast('Direksiyona yalnız önde oturan geçebilir.',3);else this.bir.soyle(9);return}
    if(c.v>.6){g.toast('Direksiyonu devretmek için arabayı durdur.',3);return}
    if(b)return this.bir.iste(this.kisi.get(b.no),'dir');if(this.surucu)return this.geriAl();if(g.walk.mode!=='drive')return;
    const p=this.yanimda;if(!p){g.toast('Yanında direksiyona geçecek kimse yok.',3);return}if(this.bir.cekici||this.bir.arkamda()){g.toast('Önce halatı çöz.',3);return}
    this.surucu={no:p.no,t:simdi()};this.iz=null;this.tP=0;g.walk.otur(KOLTUK[0].slice(0,3));g.walk.lock();g.audio?.play('door_close',.6);g.toast(`Direksiyonu ${p.ad} aldı. Arkana yaslan, biraz dinlen.`,4)}
  geriAl(){const g=this.g,c=g.car;if(!this.surucu)return;this.surucu=null;this.tP=0;this.koy(c,c.x,c.y,c.z,c.h,c.s);c.sig=0;g.walk.direksiyon();g.audio?.play('door_close',.6);g.toast('Direksiyon sende.',2.5)}
  // direksiyonun kimde olduğunu arabanın sahibi söyler
  sira(){const b=this.bindi,g=this.g,c=g.car;if(this.surucu){const p=this.kisi.get(this.surucu.no);if(!p||p.bitti&&!g.vardi||p.y?.[0]!==this.no||p.y[1]||!p.d.S&&simdi()-this.surucu.t>4)this.geriAl();return}
    if(!b)return;const u=this.kisi.get(b.no)?.d?.u,ben=u?.[0]===this.no&&!b.k;if(ben&&!b.sur){b.sur=true;this.tP=0;this.koy(c,c.x,c.y,c.z,c.h,c.s);c.fuel=clamp(u[1],0,c.tank);c.hp=clamp(u[2]);c.sig=0;g.walk.direksiyon();g.toast('Direksiyon sende. Geri vermek için '+(document.documentElement.classList.contains('touch')?'kapı düğmesine dokun.':'U'),5)}
    else if(!ben&&b.sur){b.sur=false;this.tP=0;g.walk.otur(KOLTUK[b.k].slice(0,3));g.walk.lock()}}
  // yolcuyken arabamın yerine arkadaşınki geçer: yol, ses ve göstergeler onun konumunu izler (1 kare gecikmesiz)
  tasi(c,dt=0){const g=this.g,sr=this.surucu;let p,v,P;if(sr){p=this.kisi.get(sr.no);const S=p?.d?.S;if(!S)return;const f=S[11];P=this.iz||{x:c.x,z:c.z};this.izle(P,S,p.d.z,p.mola,dt,!this.iz);this.iz=P;v={kay:p.mola?[0,0,0]:[S[4],S[5],S[6]],st:S[7],brake:S[10],sig:f&1?1:f&2?-1:0,hz:f&4,isik:f&8,flash:f&16};this.oF=f;this.oFlash=!!(f&16);if(f&32&&!(p.kT>(g.trafT||0))){p.kT=(g.trafT||0)+.7;g.audio?.horn?.(0,false)}c.fuel=clamp(S[12],0,c.tank);const hp=clamp(S[13]);if(hp===1&&c.hp<1)g.rig.fix();c.hp=hp}
    else{p=this.kisi.get(this.bindi.no);if(p&&dt>0&&!this.kapandi){this.arkadas(p,dt);this._tasiNo=p.no}v=p?.v;P=v?.P;if(!P||!v.kay)return;this.oFlash=!!v.flash}const[vx,vz,r]=v.kay,w=g.road.project(P.x,P.z,c.s),vf=vx*Math.sin(P.h)+vz*Math.cos(P.h),V=p.mola?0:Math.abs(vf);
    Object.assign(c,{x:P.x,y:P.y,z:P.z,h:P.h,vy:0,pv:0,rv:0,gp:-Math.atan(P.g),gr:0,pitch:0,roll:0,vx,vz,r,vf:p.mola?0:vf,v:V,steer:v.st||0,brk:v.brake,thr:V>1?.3:0,rpm:V<1?850:1500+V%9*230,rev:vf<-.3,sig:v.sig,haz:!!v.hz,lights:!!v.isik,wy:null,s:w.s,d:w.d,road:g.road.at(w.s,{})});c.fwdRoad=c.vf*Math.cos(P.h-c.road.h);if(!sr)g.rig.ac(p.d.q)}
  // arabalarda oturanlar: yolcular ve bindiğim arabanın sürücüsü
  oturt(dt){const g=this.g;if(!g.scene)return;for(const p of this.digerleri){const d=p.d,y=!d||d.f?null:d.S?[p.y[0],-1]:p.y||(d.u?[p.no,0]:this.bindi?.no===p.no?[p.no,-1]:null),sur=y?.[1]===-1,k=y&&y.join(),A=y&&(y[0]===this.no||y[0]===this.bindi?.no?g.carG:(b=>b?.rg?.box||b?.mesh)(this.kisi.get(y[0])?.v));
      if(p.otur&&(p.otur.yer!==k||p.otur.crew.G.parent!==A)){p.otur.crew.G.removeFromParent();p.otur=null}if(!A)continue;
      if(!p.otur){const K=sur?[.36,1.13,-.24]:KOLTUK[y[1]],o=p.otur=sit(KIM[p.no],sur?'d':'y',K[0],K[1]-.265*BOY,K[2]-.02,BOY);o.yer=k;A.add(o.crew.G)}
      if(sur)p.otur.dir=1;liven(p.otur,A.position.distanceToSquared(g.cam.position),this.T.t,0)}}
  // çarpışmada arkadaşın arabası: kendi tarafımı ben hesaplarım, onunkini o
  govde(v){const P=v.P,[vx,vz,r]=v.kay||[0,0,0];return{x:P.x,z:P.z,h:P.h,vx,vz,r,mass:v.mass,I:v.mass*(v.L*v.L+v.W*v.W)/12}}
  ezildi(v,k,dv){if(dv>1.6)this.ag.yolla({t:'ez',k:this.no,i:v?v.id:-1-(this.bindi?.sur?this.bindi.no:this.no),e:[k.px,k.pz,k.nx,k.nz,dv].map(r3)})}
  // --- her karede ---
  kare(dt,durum){if(!this.acik||!this.g||this.kapandi&&!this.kurucu)return;const g=this.g,T=this.T,c=g.car,n=simdi();g.trafT=(g.trafT||0)+dt;this.molaVer(durum!=='play'&&durum!=='dead');if(this.bas)g.sky.hava=null; // saati tutan kendi ayarına uyar, ötekiler ondan gelene
    
    for(const p of this.digerleri)if(p.d&&simdi()-p.ses>SUS)p.mola=true;
    if(durum!=='pause')for(const p of this.digerleri)if(p.no!==this._tasiNo)this.arkadas(p,dt);this._tasiNo=null;
    if(this.bindi){const p=this.kisi.get(this.bindi.no);if((!p||p.bitti||p.y)&&durum!=='end'&&!g.vardi)this.in_(true);else this.arkadas(this.ben(),dt)}this.sira();this.oturt(dt);this.bir.kare();if(!this.digerleri.length)return;
    if(n-this.tP>(this.mola?.5:.066)){this.tP=n;const w=g.walk,i=g.inp,dis=w.mode==='out',f=(c.sig===1?1:0)|(c.sig===-1?2:0)|(c.haz?4:0)|(c.lights?8:0)|(i.flash?16:0)|(i.horn&&!this.mola?32:0)|(this.mola?128:0)|(durum==='end'?256:0)|(g.road.stops[0]?.gate?.own?512:0),s=this.mola?0:1;
      const m={t:'d',k:this.no,z:r3(this.saat()),p:[r2(c.x),r2(c.y),r2(c.z),r3(c.h),r2(c.vx*s),r2(c.vz*s),r3((c.r||0)*s),r3(c.steer||0),r3(c.gp||0),r2(c.vf*s),c.brk>.1&&!dis?1:0,f,r2(c.s)]};if(this.bindi?.sur)m.S=[...m.p.slice(0,12),r2(c.fuel),r3(c.hp)];if(this.surucu){m.u=[this.surucu.no,r2(c.fuel),r3(c.hp)];m.p[11]=f&~48|(this.oF||0)&48}if(this.bir.cekici)m.j=[this.bir.cekici.no,r2(this.bir.cekici.L)];if(this.bindi){const b=this.bindi.p;m.y=[this.bindi.no,this.bindi.k];m.p=[b[0],b[1],b[2],b[3],0,0,0,b[4],b[5],0,0,f&(128|256|512),r2(c.s),b[6]].map(r3)}m.q=this.bindi?this.bindi.q:g.rig?.acik||0;if(dis){m.f=[w.x,w.y,w.z,w.yaw,(w.sp||0)*s].map(r2);if(w.masa){m.o=w.masa.kamp?3:w.masa.cay?2:1;m.f[3]=r2(w.masa.yaw)}if(w.held)m.e=ESYA.indexOf(w.held.id)}if(w.chair&&!w.chair.folding)m.ks=[r2(w.chair.x),r2(w.chair.y),r2(w.chair.z),r3(w.chair.ry)];
      if(n-this.tY>.6){this.tY=n;m.w=(this.bindi?this.bindi.ezik:c.dents||[]).length;m.b=g.opt?.plate||'';m.c=m.q&32&&!this.bindi?g.cargo.list.filter(b=>!b.a?.fly).map(b=>[ESYA.indexOf(b.id),r2(b.x),r2(b.y),r2(b.z),r2(b.ry)]):[]}if(this.bas&&n-this.tS>1){this.tS=n;m.h=[r2(T.t),Math.round(g.sky.t*1e5)/1e5,g.sky.type]}this.ag.yolla(m)}
    if(!this.mola&&n-this.tA>.1&&this.yakinda(c.s,YAKIN)){this.tA=n;this.nA=(this.nA||0)+1;const l=[];for(const v of T.v){if(v.uz||v.oy||v.gone)continue;let D=1e9;for(const p of this.digerleri)if(p.d)D=Math.min(D,Math.abs(p.d.p[12]-v.s));if(D>1100||D>260&&this.nA%5)continue;
        const a=[v.id,TUR.indexOf(v.kind),v.mesh.material.userData.uPaint.value.getHex(),r2(v.s),r2(v.d),v.dir,r2(v.free?0:v.v),r2(v.free?0:v.a||0),r3(v.yaw||0),(v.brake?1:0)|(v.sig===1?2:0)|(v.sig===-1?4:0)|(v.hz>0?8:0)|(v.flash?16:0)|(v.wreck?32:0)|(v.park?64:0)|(v.em===0?128:0),v.lane|0];if(a[1]<0)continue;if(v.free)a.push(r2(v.free.x),r2(v.free.z),r3(v.free.h));l.push(a)}
      if(l.length)this.ag.yolla({t:'a',k:this.no,z:r3(this.saat()),l})}}
}
