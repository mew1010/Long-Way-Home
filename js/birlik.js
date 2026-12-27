// Arkadaşlar arası işler: eşya verme, birbirinin bagajına yük koyma, bidonla benzin, halatla çekme, hazır mesaj, birlikte fotoğraf.
// Eşyanın tek sahibi vardır: veren elinden çıkarıp sorar, karşı taraf yapar ve yanıtlar. Olmazsa ya da yanıt gelmezse eşya geri döner.
import {T,V} from './geo.js';
import {ITEMS} from './cargo.js';
import {FOOD} from './needs.js';
import {clamp,wrapPi} from './util.js';
export const SOZ=['Benzinlikte duralım','Kahve molası verelim mi?','Bekle beni','Arkandayım','Sen önden git','Biraz yavaşla','Benzinim bitti, yardım lazım','Hadi devam edelim','Teşekkürler, sağ ol','Biraz da ben süreyim mi?'],GOSTER=9; // son söz yalnız yolcunun direksiyon isteğidir
export const BIDON=10; // litre
const ESYA=Object.keys(ITEMS),simdi=()=>performance.now()/1000,NET=8,UC=2.2,YETER=7.5; // sn: yanıt bekleme; m: tamponun ucu, halatın yettiği aralık
const NEDEN={el:'elleri dolu',araba:'arabadan inince verebilirsin',yer:'bagajında yer yok',dolu:'deposu zaten dolu',mesgul:'arabası şu an bağlanamıyor',yok:'eşya artık orada değil'};
const uc=(o,l)=>[o.x+Math.sin(o.h)*l,o.z+Math.cos(o.h)*l];
const say=(l,n)=>Array.isArray(l)&&l.length===n&&l.every(Number.isFinite);
export class Birlik{
  constructor(o){Object.assign(this,{o,n:0,bek:new Map(),tut:{},cekici:null,ip:[]})}
  get g(){return this.o.g}
  // --- istek ve yanıt; id: elden çıkan eşya ---
  iste(p,n,ek={},id){const w=this.g.walk;if(id){if(w.held?.id!==id)return;w.held=null}const i=++this.n;this.bek.set(i,{p:p.no,n,id,al:ek.id,t:simdi()});this.o.ag.yolla({t:'is',k:this.o.no,o:p.no,i,n,z:this.o.saat(),...ek})}
  al(p,m){const o=this.o,g=this.g;if(!g)return;
    if(m.t==='soz'){if(!SOZ[m.i]||simdi()-(p.sozT||-9)<.4)return;p.soz=SOZ[m.i];p.sozT=simdi();g.audio?.tone?.(880,g.audio.c?.currentTime,.25,.12);g.toast(`${p.ad}: ${p.soz}`,4.5);return}
    if(m.t==='foto'){const st=g.road.stops?.[m.i];if(st?.viewPos&&Array.isArray(m.l)&&m.l.includes(o.no)&&Number.isFinite(m.z))this.cek3(st,[...o.kisi.keys()].filter(n=>m.l.includes(n)),Math.min(m.z,o.saat()+4));return}
    if(m.o!==o.no||!Number.isInteger(m.i))return;
    if(m.t==='is'){if(!(o.saat()-m.z<NET-3))return; // geç kalan istek yapılmaz: isteyen eşyayı geri almıştır
      const r=this.yap(p,m);if(r)o.ag.yolla({t:'ok',k:o.no,o:p.no,i:m.i,v:r===1?1:0,s:r===1?'':r});return}
    const b=this.bek.get(m.i);if(!b||b.p!==p.no)return;this.bek.delete(m.i);
    if(m.v!==1){this.geri(b.id);if(Object.hasOwn(NEDEN,m.s))g.toast(m.s==='yok'?'Eşya artık orada değil.':`Olmadı, ${p.ad}: ${NEDEN[m.s]}.`,3.5);return}
    if(b.n==='al')this.geri(b.al);else if(b.n==='coz')this.geri('halat');else if(b.id)g.audio?.play('place',.6);
    if(b.n==='halat')g.toast('Halat bağlandı. Yavaş kalk, ani fren yapma.',5)}
  // karşıdan istenen iş; 1 ya da NEDEN anahtarı
  yap(p,m){const g=this.g,o=this.o,w=g.walk,c=g.car,id=Object.hasOwn(ITEMS,m.id)?m.id:null,ad=id&&ITEMS[id].acc,q=()=>ad.toLocaleLowerCase('tr');
    if(m.n==='ver'){if(!id)return;if(w.mode==='out'){if(w.held)return'el';w.give(id);g.toast(`${p.ad} sana ${q()} verdi.`,3);return 1}
      if(!FOOD[id])return'araba';g.needs.do(FOOD[id],1);g.quests?.on('act',FOOD[id]);g.toast(`${p.ad} sana ${q()} uzattı, yolda yedin içtin.`,3.5);return 1}
    if(m.n==='koy'){if(!id)return;if(!g.cargo.put(id,null,1))return'yer';g.toast(`${p.ad} bagajına ${q()} koydu.`,3);return 1}
    if(m.n==='al'){if(!id||!say(m.p,2))return;const L=g.cargo.list,u=b=>Math.hypot(b.x-m.p[0],b.z-m.p[1]),b=L.filter(b=>b.id===id&&!b.a?.fly).sort((a,b)=>u(a)-u(b))[0];if(!b)return'yok';g.cargo.take(L.indexOf(b));g.toast(`${p.ad} bagajından ${q()} aldı.`,3);return 1}
    if(m.n==='kapak'){if(o.bindi)o.bindi.q^=32;else if(c.v<.6)g.rig.toggle('trunk');return 1}
    if(m.n==='yakit'){const d=o.bindi?[o.bindi,'yak']:[c,'fuel'];if(d[0][d[1]]>c.tank-2)return'dolu';if(o.surucu)o.geriAl();d[0][d[1]]=Math.min(c.tank,d[0][d[1]]+BIDON);g.toast(`${p.ad} deposuna ${BIDON} litre benzin koydu.`,4);return 1}
    if(m.n==='halat'){if(o.bindi||o.surucu||this.cekici||this.arkamda(p.no))return'mesgul';this.bagla(p,m.L);return 1}
    if(m.n==='coz'){if(this.cekici?.no!==p.no)return'yok';this.cekici=null;o.tP=0;return 1}
    if(m.n==='dir'){if(o.surucu?.no===p.no)o.geriAl();return 1}}
  // ayrılan arkadaşta asılı kalan iş ve halat geri döner
  gitti(p){for(const[i,b]of this.bek)if(b.p===p.no){this.bek.delete(i);this.geri(b.id)}if(this.cekici?.no===p.no||p.d?.j?.[0]===this.o.no){if(this.cekici?.no===p.no)this.cekici=null;this.geri('halat')}this.hat=[]}
  // elden çıkıp yerini bulamayan eşya
  geri(id){const g=this.g,w=g?.walk;if(!id||!w)return;if(w.mode==='out'){if(!w.held)w.give(id);else w.put(id,w.x+.5,w.y+.6,w.z,0)}else if(!g.cargo.put(id,null,1))w.put(id,g.car.x+1.6,g.car.y+.6,g.car.z,0)}
  // --- hazır mesaj ---
  soyle(i){if(!SOZ[i]||simdi()-(this.sT||-9)<.6)return;this.sT=simdi();this.o.ag.yolla({t:'soz',k:this.o.no,i});this.g.toast('Sen: '+SOZ[i],2.5)}
  // --- halat: çekilen arabanın sahibi yürütür, herkes ondan öğrenir ---
  bagla(p,L){this.cekici={no:p.no,L:clamp(+L||5,4.2,YETER)};this.o.tP=0;this.g.toast(`Halat bağlı, seni ${p.ad} çekiyor. Direksiyonda kal, o yavaşlayınca frene bas.`,6)}
  arkamda(no=this.o.no){return this.o.digerleri.find(q=>q.d?.j?.[0]===no)}
  // benim ucumdaki halatlar: [arkadaş, ben çekiliyor muyum, boy]
  bagli(){const l=[],c=this.cekici&&this.o.kisi.get(this.cekici.no);if(c?.v?.P)l.push([c,1,this.cekici.L]);for(const p of this.o.digerleri)if(p.d?.j?.[0]===this.o.no&&p.v?.P)l.push([p,0,p.d.j[1]]);return l}
  // fizik adımından sonra: gergin halat iki arabayı da çeker
  cek(dt,c){if(!this.hat?.length)return;for(const[p,ben,L]of this.hat){const v=p.v;if(!v?.P)continue;const a=uc(c,ben?UC:-UC),b=uc(v.P,ben?-UC:UC),dx=b[0]-a[0],dz=b[1]-a[1],D=Math.hypot(dx,dz)||1,nx=dx/D,nz=dz/D,e=D-L,k=v.kay||[0,0],rel=(k[0]-c.vx)*nx+(k[1]-c.vz)*nz;
      if(e>0){const A=ben?clamp(e*14+rel*3,0,11):clamp(e*3,0,6);c.vx+=nx*A*dt;c.vz+=nz*A*dt;if(ben)c.r+=(nx*Math.cos(c.h)-nz*Math.sin(c.h))*A*1.2*dt}
      else if(ben&&D<2.4&&rel<0){const f=Math.min(-rel,4.5*dt);c.vx-=nx*f;c.vz-=nz*f} // öndeki yavaşladı: çarpmadan toparla
      if(ben&&D>L+6){this.cekici=null;this.o.tP=0;this.hat=[];this.geri('halat');this.g.toast('Halat çözüldü.',3);return}}}
  // çekilirken direksiyon boştaysa tekerlekler halatı izler
  yon(i,c){const h=this.hat?.find(h=>h[1]);if(!h?.[0].v?.P||i.steer||i.hand)return;const a=uc(c,UC),b=uc(h[0].v.P,-UC);i.steer=clamp(wrapPi(Math.atan2(b[0]-a[0],b[1]-a[1])-c.h)*2.2,-1,1)}
  // --- yaya iken bakılıp yapılacaklar ---
  tutmali(id,pos,label,sec,done){return{id,pos,r:.7,max:2.8,label:label+' (basılı tut)',hold:dt=>{const v=this.tut[id]=(this.tut[id]||0)+dt/sec;if(v>=1){this.tut[id]=0;done()}return v}}}
  spots(){const g=this.g,o=this.o,w=g.walk,h=w.held?.id,l=[],c=g.car;if(o.kapandi&&!o.kurucu)return l;
    for(const p of o.digerleri){const v=p.v,d=p.d;if(!d||p.mola||p.bitti)continue;const acc=h&&ITEMS[h].acc;
      if(d.f&&p.fig){if(h){const G=p.kisi.G.position;l.push({id:'ver'+p.no,pos:V(G.x,G.y+1.15,G.z),r:.45,max:2.6,label:`${acc} ver · ${p.ad}`,act:()=>this.iste(p,'ver',{id:h},h)})}}
      const r=p.rg;if(!v?.P||!r?.box.visible||Math.hypot(v.P.x-w.x,v.P.z-w.z)>12||Math.abs(v.v)>.6)continue;r.box.updateMatrixWorld();const at=(x,y,z)=>r.box.localToWorld(V(x,y,z)),F=r.trunkFloor;
      if(h&&FOOD[h]&&!d.f&&!d.y&&!d.u)l.push({id:'ver'+p.no,pos:at(.92,1.15,-.1),r:.35,max:2.3,label:`${acc} uzat · ${p.ad}`,act:()=>this.iste(p,'ver',{id:h},h)});
      const acik=!!(d.q&32);if(acik){if(h)l.push({id:'koy'+p.no,pos:at(0,F.y+.15,(F.z0*2+F.z1)/3),r:.55,max:2.6,label:`Bagajına koy · ${p.ad}`,act:()=>this.iste(p,'koy',{id:h},h)});
        else for(const[i,x,y,z]of p.yuk||[]){const id=ESYA[i];l.push({id:'al'+p.no+i+x+z,pos:at(x,F.y+y+ITEMS[id].size[1]/2,z),r:.16,max:2.6,label:`${ITEMS[id].acc} al · ${p.ad}`,act:()=>this.iste(p,'al',{id,p:[x,z]})})}}
      l.push({id:'kapak'+p.no,pos:r.parts.trunk.inn.localToWorld(V(0,.82,-2.18)),r:.42,max:2.4,label:`Bagajını ${acik?'kapat':'aç'} · ${p.ad}`,act:()=>this.iste(p,'kapak')});
      if(h==='bidon')l.push(this.tutmali('depo'+p.no,at(.9,.8,-1.5),`Benzin koy · ${p.ad}`,3.5,()=>{g.audio?.play('pour',.6);this.iste(p,'yakit',{id:h},h)}));
      this.halat(p,h,l)}
    return l}
  halat(p,h,l){const g=this.g,o=this.o,c=g.car,P=p.v.P,on=k=>{const[x,z]=uc(k,UC);return V(x,k.y+.5,z)},arka=k=>{const[x,z]=uc(k,-UC);return V(x,k.y+.5,z)},benCek=this.cekici?.no===p.no,oCek=p.d.j?.[0]===o.no;
    if(benCek||oCek){if(!h)for(const pos of benCek?[on(c),arka(P)]:[on(P),arka(c)])l.push({id:'coz'+p.no+pos.x,pos,r:.5,max:2.4,label:'Halatı çöz',act:()=>{if(benCek){this.cekici=null;o.tP=0;this.geri('halat')}else this.iste(p,'coz')}});return}
    if(h!=='halat')return;const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),d1=D(arka(c),on(P)),d2=D(arka(P),on(c)),ben=d2<d1,d=Math.min(d1,d2),bos=!this.cekici&&!this.arkamda()&&!p.d.j&&!this.arkamda(p.no);
    if(d<YETER&&bos)for(const pos of ben?[on(c),arka(P)]:[on(P),arka(c)])l.push(this.tutmali('halat'+p.no,pos,ben?`Halatı bağla, seni çeksin · ${p.ad}`:`Halatı bağla, sen çek · ${p.ad}`,2.5,()=>{const qP=p.v?.P;if(!qP||p.y||p.d?.u||p.d?.j||this.cekici||this.arkamda()||this.arkamda(p.no))return g.toast('Halat şu an bağlanamıyor.',3);const nd=Math.min(D(arka(c),on(qP)),D(arka(qP),on(c)));if(nd>=YETER)return g.toast('Araba uzaklaştı, halat yetişmiyor.',3);g.audio?.play('place',.6);if(ben){g.walk.held=null;this.bagla(p,nd)}else this.iste(p,'halat',{L:nd},h)}));
    else l.push({id:'halatuzak'+p.no,pos:on(P),r:.5,max:2.6,label:'Halatı bağla',act:()=>g.toast(bos?'Halat yetişmiyor. Çekecek araba öne, arkası buraya dönük dursun.':'Bu arabaların birinde zaten halat bağlı.',4)})}
  // --- birlikte fotoğraf: herkes kendi ekranında aynı anda çeker ---
  fotoda(st){const w=this.g.walk,v=st.viewPos,o=this.o;return Math.hypot(w.x-v.x,w.z-v.z)<14?o.digerleri.filter(p=>p.fig&&p.d?.f&&!p.mola&&Math.hypot(p.d.f[0]-v.x,p.d.f[2]-v.z)<14):[]}
  foto(st){const o=this.o,l=[o.no,...this.fotoda(st).map(p=>p.no)].sort(),z=o.saat()+3;o.ag.yolla({t:'foto',k:o.no,i:this.g.road.stops.indexOf(st),l,z});this.cek3(st,l,z)}
  cek3(st,l,z){if(this.poz)return;this.poz={st,l,z};this.g.toast('Kameraya bakın: üç, iki, bir…',3)}
  deklansor(){const{st,l}=this.poz,g=this.g,o=this.o,C=g.cam,v=st.viewPos,h=st.viewH,sn=Math.sin(h),cs=Math.cos(h),P0=C.position.clone(),Q0=C.quaternion.clone(),W=(x,y,z)=>V(v.x+cs*x+sn*z,v.y+y,v.z-sn*x+cs*z);this.poz=null;if(g.state!=='play')return;
    const ids=l.map((n,i)=>{const p=W((i-(l.length-1)/2)*.66,.04,.3);return g.people.add({x:p.x,y:p.y,z:p.z,h:h+((l.length-1)/2-i)*.12,kind:o.kim(n),pose:i===l.length-1?'wave':'stand'})}),gizli=[...new Set([...g.people.l.filter(p=>!ids.includes(p.id)&&p.G.visible&&Math.hypot(p.G.position.x-v.x,p.G.position.z-v.z)<5).map(p=>p.G),...o.digerleri.map(p=>p.kisi?.G).filter(G=>G?.visible)])],el=g.walk.held?.rig;
    C.position.copy(W(0,1.5,2.3));C.up.set(0,1,0);C.lookAt(W(0,1.36,0));C.updateMatrixWorld();g.people.update(.016);for(const G of gizli)G.visible=false;if(el)el.visible=false;
    const src=g.snap?.();for(const G of gizli)G.visible=true;if(el)el.visible=true;C.position.copy(P0);C.quaternion.copy(Q0);C.updateMatrixWorld();for(const i of ids)g.people.remove(i);
    g.needs.photo(st,src,l.map(n=>o.kisi.get(n)?.ad).join(', '));g.needs.do('view')}
  // --- her karede ---
  kare(){const o=this.o,g=this.g;this.hat=o.bindi?[]:this.bagli();
    for(const[i,b]of this.bek)if(simdi()-b.t>NET){this.bek.delete(i);this.geri(b.id)}
    if(this.cekici&&(g.vardi||o.kisi.get(this.cekici.no)?.bitti)){this.cekici=null;o.tP=0;this.hat=[];this.geri('halat')} // biri eve vardı
    if(this.poz&&o.saat()>=this.poz.z)this.deklansor();if(g.scene)this.ciz()}
  // halatın görüntüsü: gevşekken sarkar, gerginken düz
  ciz(){const o=this.o,g=this.g,l=[],yer=no=>no===o.no&&!o.bindi?g.car:o.kisi.get(no)?.v?.P||(o.bindi?.no===no?g.car:null);
    for(const[no,j]of[[o.no,this.cekici&&[this.cekici.no,this.cekici.L]],...o.digerleri.map(p=>[p.no,p.d?.j])])if(j){const a=yer(no),b=yer(j[0]);if(a&&b)l.push([a,b,j[1]])}
    while(this.ip.length>l.length)this.ip.pop().removeFromParent();
    l.forEach(([a,b,L],i)=>{let G=this.ip[i];if(!G||G.parent!==g.scene){G?.removeFromParent();const rp=g.scene.userData._rope||(g.scene.userData._rope={m:new T.MeshLambertMaterial({color:'#d9731f'}),k:new T.CylinderGeometry(.017,.017,1,6).rotateX(Math.PI/2)});G=this.ip[i]=new T.Group();for(let k=0;k<10;k++)G.add(new T.Mesh(rp.k,rp.m));g.scene.add(G)}
      const[x0,z0]=uc(a,UC),[x1,z1]=uc(b,-UC),y0=a.y+.4,y1=b.y+.4,D=Math.hypot(x1-x0,z1-z0),s=Math.min(.36,Math.sqrt(Math.max(0,L-D)*L*.37)),p=t=>V(x0+(x1-x0)*t,y0+(y1-y0)*t-s*4*t*(1-t),z0+(z1-z0)*t);
      G.children.forEach((m,k)=>{const q=p(k/10),r=p((k+1)/10);m.position.copy(q).lerp(r,.5);m.lookAt(r);m.scale.z=q.distanceTo(r)*1.03})})}
}
