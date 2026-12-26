// Memlekette günler: gün seçimi, sırayla görevler, saat, puan ve saygınlık. Gun, g.quests'in yerine geçer (telefon ve görev listesi aynı arayüzü kullanır).
// Bir günün içeriği kendi dosyasındadır: {id,ad,kisa,resim,saat,basla(d),adimlar:[...]}. Adım: {id,text,to,r,yaya,dk,puan,ikon,begin(d),update(d,dt),done(d),end(d),on(d,olay,x),bekle}
import {T,V} from './geo.js';
import {Quests} from './quests.js';
import {Yon} from './yon.js';
import {SITES} from './sokak.js';
import {DS} from './road.js';
import {vehicle} from './models.js';
import {sit,liven} from './riders.js';
import {itemMesh} from './cargo.js';
import {touch} from './touch.js';
import {clamp,wrapPi} from './util.js';
const $=i=>document.getElementById(i),el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e};
export const HIZ=14,DONUS=18,GEC=19,SON=21; // bir gerçek dakikada geçen oyun dakikası; dönüş hazırlığı, sofra saati, son saat
const saat=h=>{const m=Math.round(h*60);return String(m/60|0).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')};
export const TATIL=()=>({v:1,bit:[],rep:{Annem:.75,Babam:.75},puan:0,car:null,cur:null});
export class Gun extends Quests{
  constructor(g,gun,o){super(g);Object.assign(this,{gun,no:o.no,rep:{...o.rep},top:o.puan,i:-1,adim:null,liste:[],kayip:[],ek:[],puanlar:0,data:{},spotL:[],kisiler:[],araclar:[],nesne:[],hat:[],sozT:0,warned:{},gecP:0,kap:0,yan:null});this.yon=new Yon(g);this.scene=g.scene;g.sky.saat=HIZ;g.sky.hava=gun.hava||null;this.el=$('alt');this.el.replaceChildren();this.el.className=''}
  get saat(){return this.g.sky.t*24}
  // --- görev listesi telefonda: biten ve sıradaki işler ---
  liste_(){this.tasks=[...this.liste.map(l=>({id:l.id,text:l.text,done:l.ok})),...(this.adim?[{id:this.adim.id,text:this.metin(),done:false}]:[])];this.g.phone?.render()}
  metin(){const t=this.adim?.text;return typeof t==='function'?t(this):t}
  // --- akış ---
  basla(){const c=this.cur;this.kur();if(c){this.git(c.i)}else this.git(0)}
  kur(){this.gun.basla?.(this)}
  git(i){if(this.gun.yol&&i>=this.gun.adimlar.length)return this.yolaCik();this.temizle();this.tutus=1;this.i=i;const a=this.adim=this.gun.adimlar[i]||(i===this.gun.adimlar.length?this.EVE:this.GIR);this.stepT=0;this.data.d=0;this.hedefle(a.to,a);this.kayitT=1.2;a.begin?.(this);this.liste_();this.baslik()}
  baslik(){const o=$('goal');o.className='';void o.offsetWidth;$('gT').textContent=this.metin();$('gK').replaceChildren();o.classList.add('on','gun')}
  hedefle(to,o={}){const y=to&&this.yer(typeof to==='function'?to(this):to);this.yon.hedef(y?{r:12,...y,...(o.r?{r:o.r}:{}),yaya:o.yaya??y.yaya}:null)}
  // yer adı ya da {x,z}: durak türü ('market'), 'ev', özel yer ('dede','arsa','pazar','cesme')
  yer(k){const N=this.g.road;if(typeof k==='object')return k;if(k==='ev')return{x:N.homePos.x,z:N.homePos.z,ad:'Ev',r:6};if(SITES[k])return{...SITES[k]};if(k==='benzinlik'){const s=N.stations[0],p=N.pose(s.s0+64,N.pts[(s.s0+64)/DS].hr+7.6,{});return{x:p.x,z:p.z,ad:'Benzinlik',r:12}}
    const s=N.stops.find(t=>t.type===k),m=(s.s0+s.s1)/2,p=N.pose(m,N.pts[Math.round(m/DS)].hr+6,{});return{x:p.x,z:p.z,ad:s.name,r:13,stop:s}}
  // hedefe varıldı mı: arabayla durmuş ya da yürüyerek
  vardi(r){const t=this.yon.to,p=this.yon.p;return!!t&&Math.hypot(t.x-p.x,t.z-p.z)<(r||t.r||12)&&(t.yaya?p.foot:p.foot||this.g.car.v<.8)}
  bitti(){const a=this.adim;if(!a||a.over)return;const o=this.i;a.end?.(this);if(a.gizli!==1){const n=a.puan??100;this.liste.push({id:a.id,text:this.metin(),ok:true,ikon:a.ikon,p:n});this.puanlar+=n;$('goal').classList.add('ok');this.g.audio?.chime?.();if(n)this.g.toast('+'+n+' puan',1.8)}if(a.dk)this.g.sky.t+=a.dk/1440;this.adim=null;this.bekT=1.3;this.sonraki=o+1;this.hedefle(null);this.liste_()}
  // kalan işler yarım kalır, eve dönülür
  don(why){const L=this.gun.adimlar;if(this.i>=L.length||this.adim?.bekle)return false;const n=L.slice(this.adim?this.i:this.sonraki).filter(a=>a.gizli!==1);for(const a of n)this.liste.push({id:a.id,text:typeof a.text==='function'?a.text(this):a.text,ok:false,ikon:a.ikon,p:a.eksik??-30});this.puanlar+=n.reduce((t,a)=>t+(a.eksik??-30),0);this.gun.yarim?.(this,this.i);this.adim?.birak?.(this);this.hat.length=0;this.soru=null;this.el.className='';this.sozT=0;this.bekT=0;this.git(L.length);if(why)this.g.toast(why,5);return true}
  EVE={id:'don',text:d=>d.saat>GEC?'Geç kaldın, eve dön':'Eve dön',to:'ev',gizli:1,update:d=>d.g.home.parked()||d.yon.p.foot&&d.yon.D<16};
  GIR={id:'gir',text:'Eve gir',to:d=>{const p=d.g.home.w(0,0,-13.6);return{x:p.x,z:p.z,r:1.6,yaya:1,hep:1}},gizli:1,update:()=>false,begin:d=>{d.spot({ev:1,x:d.g.home.w(-.1,0,-14.3).x,z:d.g.home.w(-.1,0,-14.3).z,y:1.4,r:.8,max:3.2,label:'Eve gir, günü bitir',act:()=>d.kapat()})}};
  kapat(){if(this.kapandi)return;this.kapandi=1;const g=this.g,h=this.saat,L=this.gec;this.temizle();this.hedefle(null);$('goal').classList.remove('on');this.kisiler.length=0;g.walk.unlock();g.home.welcome();
    this.say('Annem',L>90?'Sabaha konuşuruz.':L>0?'Sofrayı topladım, mutfakta tabağın var.':'Ellerini yıka, sofra hazır.',1);this.fin=1;g.bitir(L>0?6.5:5);const n=g.opt.name;
    this.soyle(this.gun.kapanis?.(this,L)||(L>90?[['Annem','Saat kaç oldu, haberin var mı? Öldük meraktan!'],['Babam','Telefon diye bir şey var. Ararsın, haber verirsin.']]:L>0?[['Annem','Yemek buz gibi oldu. Yedide sofrada olacaksın dedim.'],['Babam','Bir daha böyle geç kalma.']]:[['Annem',`Hoş geldin ${n||'canım'}! Tam vaktinde geldin.`],['Babam','Hoş geldin. Geç bakalım, günün nasıl geçti?']]))}
  // son gün: araba yoluna kendi devam eder, kamera arkada kalır
  yolaCik(){this.temizle(1);this.fin=this.son=1;$('goal').classList.remove('on');this.yon.hedef({...this.gun.yol,gizli:1});const c=this.g.car;this.bak=[c.x-Math.sin(c.h)*9,c.y+2,c.z-Math.cos(c.h)*9];this.g.bitir(10)}
  get gec(){return Math.max(0,Math.round((this.saat-GEC)*60))}
  // --- saygınlık ve puan ---
  saygi(who,d){this.rep[who]=clamp((this.rep[who]??.7)+d,.03,1)}
  puan(n,why){this.puanlar+=n;if(why)this.ek.push({text:why,ok:n>0,p:n,ikon:n>0?'⭐':'⚠️'});this.g.toast((n>0?'+':'−')+Math.abs(n)+' puan'+(why?' · '+why:''),3)}
  // --- konuşma: ekranın altında, sırayla. soyle([[kim,söz],...],sonra) ---
  soyle(l,son){for(const x of l)this.hat.push(x);if(son)this.hat.push(son)}
  get konusuyor(){return this.hat.length>0||this.sozT>0||!!this.soru}
  sor(who,text,opt,cb){this.hat.push({who,text,opt,cb})}
  sec(i){const q=this.soru;if(!q||!q.opt[i])return;this.soru=null;this.el.className='';q.cb?.(i)}
  yaz(who,text){this.el.replaceChildren(el('b','',who),el('span','',this.ad(text)));this.el.className='on'}
  konus(dt){if(this.soru)return;if(this.sozT>0){this.sozT-=dt;if(this.sozT<=0&&!this.hat.length)this.el.className='';if(this.sozT>0)return}
    const x=this.hat.shift();if(!x)return;if(typeof x==='function')return x(this);if(x.opt){this.soru=x;this.yaz(x.who,x.text);const n=el('div','sr',...x.opt.map((t,i)=>{const b=el('button','',el('kbd','',i+1),t);b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();this.sec(i)};return b}));this.el.append(n);return}
    this.yaz(x[0],x[1]);this.sozT=x[2]||1.5+x[1].length*.052;const p=this.kisiler.find(p=>p.ad===x[0]);if(p?.o)p.o.hi=1.6}
  key(c){const m=/^(?:Digit|Numpad)([1-4])$/.exec(c);if(m&&this.soru&&!this.g.phone.big){this.sec(m[1]-1);return true}return false}
  // --- sahne: hepsi adım bitince kendiliğinden kalkar; kal:1 verilen gün boyu durur ---
  temizle(all){this.spotL=this.spotL.filter(s=>s.kal&&!all);const k=(l,f)=>l.filter(o=>o.kal&&!all||f(o));this.kisiler=k(this.kisiler,p=>void this.g.people.remove(p.id));this.araclar=k(this.araclar,a=>void this.aracSil(a));this.nesne=k(this.nesne,m=>void this.scene.remove(m))}
  zemin(x,z){const N=this.g.road;return N.gy(x,z,N.project(x,z))}
  // etkileşim noktası: act(d) bir kez; sure verilirse basılı tutulur
  spot({x,z,y=1,label,sure,act,...o}){const s={id:'gun'+(++this.kap),r:.45,max:2.8,...o,pos:V(x,this.zemin(x,z)+y,z),label};if(sure){s.k=0;s.hold=dt=>{s.k+=dt/sure;if(o.ses&&(s.st=(s.st||0)-dt)<0){const ar=o.aralik||.9;s.st=ar;this.g.audio.play(o.ses,.6,this.g.audio.len?.[o.ses]?Math.max(.35,ar-.1):0)}if(s.k>=1){this.spotSil(s);act?.(this)}return s.k}}else s.act=()=>act?.(this,s);this.spotL.push(s);return s}
  spotSil(s){const i=this.spotL.indexOf(s);if(i>=0)this.spotL.splice(i,1)}
  spots(){return this.konusuyor&&this.soru?[]:this.spotL}
  kisi({x,z,h=0,kind,pose='stand',ad,kal,y,...o}){const id=this.g.people.add({x,y:y??this.zemin(x,z),z,h,kind,pose,...o}),p={id,x,z,ad,kal,o:this.g.people.l.at(-1)};this.kisiler.push(p);return p}
  kisiSil(p){const i=this.kisiler.indexOf(p);if(i>=0){this.kisiler.splice(i,1);this.g.people.remove(p.id)}}
  // duran araç (models.js türü): çarpışır; tasi(x,z,h) ile yerinden oynar
  arac({kind='sedan',x,z,h=0,renk,kal,egim=0}){const m=vehicle(kind),v=this.g.traffic.make([kind,0,1,1,[renk||'#8a9299']]),me=v.mesh,a={me,v,W:m.W,L:m.L,kal,x,z,h,col:{x,z,h,hw:m.W/2,hl:m.L/2},tasi:(x,z,h=a.h)=>{Object.assign(a,{x,z,h});Object.assign(a.col,{x,z,h});me.position.set(x,this.zemin(x,z),z);me.rotation.set(0,h,egim,'YXZ')}};me.userData.crew?.removeFromParent();a.tasi(x,z,h);this.tekerler(a);this.araclar.push(a);return a}
  tekerler(a){const T0=this.g.traffic,G=new T.Group();for(const w of a.v.m.wheels){const s=T0.whs[w.k||0],q=new T.Mesh(s.geometry,s.material.clone?.()||s.material);q.position.set(w.x,w.r+(w.dy||0),w.z);q.scale.set(w.w,w.r,w.r);q.castShadow=true;G.add(q)}a.me.add(G)}
  aracSil(a){this.scene.remove(a.me);this.araclar=this.araclar.filter(o=>o!==a)}
  *cols(){for(const a of this.araclar)yield a.col}
  site(o){return this.g.world.site(o)}
  // sahneye nesne koyar (yer yüksekliğini bulur)
  koy(m,x,z,{y=0,h=0,kal}={}){m.position.set(x,this.zemin(x,z)+y,z);m.rotation.y=h;m.kal=kal;this.scene.add(m);this.nesne.push(m);return m}
  esyaKoy(id,x,z,o){return this.koy(itemMesh(id),x,z,o)}
  kaldir(m){const i=this.nesne.indexOf(m);if(i>=0)this.nesne.splice(i,1);this.scene.remove(m)}
  // elde ya da bagajda var mı; ver: ele tutuşturur, al: elden ya da bagajdan alır
  var(id){return this.has(id)}ver(id){return this.g.walk.give(id)}
  elinden(id){const w=this.g.walk;if(w.held?.id===id||id===undefined&&w.held)return w.take();return null}
  // arabadaki yolcu: 'dede' | 'baba' | 'kardes' | 'arkadas' | null. surucu:true direksiyona geçer, oyuncu yanda oturur
  yolcu(k,surucu){this.yan?.crew.G.removeFromParent();this.yan=null;this.yanAd=k?{dede:'Dedem',baba:'Babam',kardes:'Kız kardeşim',arkadas:'Arkadaşın',anne:'Annem'}[k]:null;this.pilot=!!(k&&surucu);this.g.koltuk=this.pilot?-1:1;if(!k)return;const s=this.g.rig.seat,n=k==='anne'?'fatma':k;this.yan=sit(n,surucu?'d':'y',surucu?.36:-.36,s.y-.265*.94,s.z-.02,.94);this.g.carG.add(this.yan.crew.G)}
  // zaman atlat: ekran kararır, yazı görünür, arada cb çalışır
  atla(dk,text,cb){this.kara={t:0,dk,cb};const f=$('fade');f.textContent=text||'';f.style.cssText='opacity:1;transition:opacity .5s'}
  mesaj(who,text,o){this.say(who,text,.5,o)}
  // --- kare ---
  update(dt){const g=this.g;if(g.state!=='play'){if(this.fin)this.konus(dt);return}this.time+=dt;while(this.q.length&&this.q[0].at<=this.time){const{m}=this.q.shift();if(m.replies)m.replies=[...m.replies];this.send(m)}
    if(this.kara){const k=this.kara,a=k.t;k.t+=dt;g.walk.frozen=true;if(a<.8&&k.t>=.8){g.sky.t+=k.dk/1440;k.cb?.(this)}if(k.t>1.9){$('fade').style.cssText='opacity:0;transition:opacity .7s';this.kara=null;g.walk.frozen=false}else return}
    this.konus(dt);if(this.yan){const c=g.car;this.yan.sp=c.v;liven(this.yan,g.cam.position.distanceToSquared(g.carG.position),this.time,c.v>.5?c.r/c.v:0);}
    if(this.son)this.yon.update(dt);if(this.fin)return;if(this.bekT>0&&(this.bekT-=dt)<=0)this.git(this.sonraki);
    const a=this.adim;if(a&&!this.kara){this.stepT+=dt;if(a.update?a.update(this,dt):a.done?a.done(this):a.to&&this.vardi())this.bitti()}
    this.yon.update(dt);this.zaman(dt);if((this.lt=(this.lt||0)-dt)<0){this.lt=.25;const t=this.yon.txt||'',m=this.metin()||'';if($('gD').textContent!==t)$('gD').textContent=t;if(m&&$('gT').textContent!==m&&this.adim){$('gT').textContent=m;this.liste_()}}
    if(this.kayitT>0&&(this.kayitT-=dt)<=0)g.kaydet?.()}
  // saat uyarıları duruma göre: kalan yol + saat
  zaman(dt){if(this.gun.yol)return;if((this.zt=(this.zt||0)-dt)>0)return;this.zt=1;const g=this.g,h=this.saat,H=g.road.homePos,W=this.warned,p=this.yon.p;if(!H)return;const D=Math.hypot(H.x-p.x,H.z-p.z),evde=D<45,yol=evde?0:this.yon.uzak(H.x,H.z)/11*HIZ/3600,var_=h+yol,eve=this.i>=this.gun.adimlar.length,bir=(k,f)=>{if(!W[k]){W[k]=1;f()}};
    if(h>=17&&h<DONUS&&!eve)bir('bes',()=>this.say('Annem','Akşama fırında tavuk var. Yedide sofradayız, geç kalma.',.5,{replies:['Yetişirim anne','Bir iki işim kaldı'],b:['Aferin','Hava kararmadan dön ama']}));
    if(!eve&&!evde&&var_>GEC-.45)bir('cik',()=>this.say('Babam',`Saat ${saat(h)} oldu. Şimdi çıksan ${saat(var_)} gibi evdesin, oyalanma.`,.3));
    if(!eve&&(var_>=GEC-.12||h>=DONUS+.6))this.don('Akşam oldu. Kalan iş yarım kalsın, eve dön.');
    if(h<GEC||evde&&this.i>this.gun.adimlar.length)return;
    bir('g0',()=>{this.saygi('Annem',-.08);this.say('Annem','Saat yedi oldu, sofra kuruldu. Neredesin?',.3,{replies:['Yoldayım, geliyorum','Siz başlayın'],b:['Çabuk ol, soğuyor','Başlamayız sen gelmeden, hadi']});this.g.toast('Yemeğe geç kaldın. Geciktikçe puan gidiyor.',4)});
    const n=Math.floor((h-GEC)*6);if(n>this.gecP){const k=n-this.gecP;this.gecP=n;this.puanlar-=15*k;this.saygi('Annem',-.05*k);this.saygi('Babam',-.03*k)}
    if(h>GEC+.5)bir('g1',()=>{this.saygi('Babam',-.06);this.g.audio?.play('msg',.8);this.soyle([['Babam (telefonda)','Yedi buçuk oldu, annen kapıda bekliyor. Bir haber ver bari, çabuk gel.']])});
    if(h>GEC+1.2)bir('g2',()=>this.say('Annem','Mesajıma da bakmıyorsun. Çok kırıldım sana.',.3));
    if(h>=SON)bir('son',()=>{this.saygi('Annem',-.15);this.saygi('Babam',-.15);this.adim=null;this.bekT=0;this.sonraki=this.gun.adimlar.length;this.soyle([['Babam (telefonda)','Olduğun yerde kal, geliyorum. Arabayı ben süreceğim.']],()=>this.atla(25,'Baban gelip seni eve götürdü',()=>{this.yolcu(null);this.eveKoy();this.kapat()}))})}
  eveKoy(){const g=this.g,H=g.road.homePos,q=g.road.project(H.x,H.z);g.walk.mode='drive';touch.walk=false;g.car.reset(H.x,H.y,H.z,H.h);g.car.s=q.s;g.car.d=q.d;g.car.road=g.road.at(q.s,{});g.world.update(q.s,false,true)}
  // --- olaylar ---
  on(e,x){if(e==='crash'){if(x>2.5){this.puanlar-=10;if(this.yanAd&&!this.konusuyor&&(this.carpT||-99)<this.time-8){this.carpT=this.time;this.saygi(this.yanAd,-.03);const L={Dedem:['Yavaş be evladım, yüreğim ağzıma geldi!','Önüne bak önüne, acelemiz yok.'],Babam:['Ne yapıyorsun? Araba bu, oyuncak değil!','Aynana bak, önüne bak. Kaç kere söyledim.'],Arkadaşın:['Oha, yavaş!','Kaportaya yazık oldu.'],'Kız kardeşim':['Ya yavaşşş!','Babama ben söylemem, sen söylersin.']}[this.yanAd];if(L)this.soyle([[this.yanAd,L[this.kap++%L.length]]])}}}this.adim?.on?.(this,e,x)}
  // --- gün sonu ---
  ending(){const l=[...this.liste.filter(t=>t.id!=='don'),...this.ek];if(this.gecP)l.push({text:'Eve geç geldin',ok:false,p:-15*this.gecP,ikon:'🕖'});const s=this.puanlar,n=l.filter(t=>t.ok).length,m=l.length||1;
    return{title:this.gun.son||`${this.no}. gün bitti`,list:l,mood:Object.entries(this.rep).filter(([w])=>['Annem','Babam','Dedem','Kız kardeşim'].includes(w)).map(([who,v])=>({who,v})),score:s,stars:clamp(Math.round(n/m*5)-(this.gecP>3?2:this.gecP?1:0),1,5)}}
  save(){const{tasks,messages,q,used,once,time,n}=this;return JSON.parse(JSON.stringify({messages,q:q.map(x=>({...x,at:x.at-time})),time:0,n,cur:{i:Math.max(0,this.adim?this.i:this.sonraki??0),liste:this.liste,ek:this.ek,puanlar:this.puanlar,data:this.data,warned:{...this.warned,son:undefined},gecP:this.gecP,rep:this.rep}}))}
  load(d){if(!d)return;this.messages=d.messages||[];this.n=d.n||0;if(d.cur){this.cur=d.cur;const{i,...o}=d.cur;Object.assign(this,o);this.q=d.q||[]}}
}
