// Yorgunluk, açlık, tuvalet; yolda yardım; engel kaldırma; köpek, bank, fotoğraf
import {T,V,Geo,mat} from './geo.js';
import {clamp,lerp,smooth,damp,wrapPi} from './util.js';
import {groundY} from './road.js';
import {wallAt} from './world.js';
import {tyreStep} from './care.js';
const KM=1/1000,RATE={tired:KM/50,hungry:KM/32,pee:KM/17}; // kilometre başına artış: ilk işaret tuvalette 7., açlıkta 13., yorgunlukta 20. kilometrede
const DO={tea:[-.35,-.05,.12,'Sıcak içeceğin iyi geldi, için ısındı.'],coffee:[-.6,0,.14,'Kahve iyi geldi, uykun dağıldı.'],water:[-.08,0,.1,'Kana kana su içtin.'],eat:[-.08,-.85,.03,'Karnın doydu.'],rest:[-1,.04,.04,'Kırk beş dakika kestirdin, dinlenmiş kalktın.'],view:[-.25,0,0,'Biraz manzaraya baktın, için açıldı.'],pee:[-.05,0,-1,'Oh be, dünya varmış.']};
// iç ses: eşik geçildikçe karakter kendi kendine söylenir
const TH=[.4,.62,.82,.97],SAY={
  tired:[['Hafiften esnemeye başladım.','Gözlerim yanıyor biraz.'],['Uykum geliyor. Bir kahve iyi giderdi.','Omuzlarım tutuldu. Bir yerde dursam mı?'],['Göz kapaklarım düşüyor. Böyle gidilmez.','Az önce daldım galiba. Durmam lazım.'],['Gözümü açık tutamıyorum. Hemen çekmem lazım.','Bu hâlde sürülmez, uyuyacağım direksiyonda.']],
  hungry:[['Karnım kazınmaya başladı.'],['Bir halka çörek olsa yerdim şimdi.','Öğleden beri bir şey yemedim.'],['Karnım gurulduyor, bir şeyler atıştırayım.'],['Açlıktan başım döndü biraz.']],
  pee:[['Çıkmadan tuvalete gitseydim keşke.'],['Tuvaletim geldi. İlk yerde bir duralım.','Tuvalet molası yaklaşıyor.'],['Sıkıştım iyice. Nerede bu benzinlik?','Kasislere dikkat, zor tutuyorum.'],['Dayanamıyorum artık, hemen durmam lazım!']]};
const WHERE={tired:['rest','cafe','station'],hungry:['bakery','cafe','market','rest'],pee:['station','rest']},PLACE={rest:'dinlenme yeri',cafe:'kahveci',bakery:'fırın',market:'market',station:'benzinlik'};
export const FOOD={bread:'eat',simit:'eat',cheese:'eat',cake:'eat',milk:'water',water:'water',oranges:'eat'};
const JOB={battery:'Akü bitmiş, marş basmıyor. Takviye yapabilir misin?',water:'Hararet yaptı, suyu bitmiş. Sende su var mı?',tyre:'Lastik patladı, tek başıma sökemedim. Yardım eder misin?'};
const THANKS=['Çok teşekkür ederim, bunu da yolda yersin.','Çok sağ ol, sen olmasan sabaha kadar buradaydık. Bunu al lütfen.','Eline sağlık! Kabul et, bizim bahçeden.'],GIFT=['simit','honey','oranges'];
const near=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r;
function dogMesh(){const c='#b98a56',d='#8a6238',G=f=>{const g=new Geo();f(g);const m=new T.Mesh(g.smooth(.8).build(),mat({}));m.castShadow=true;return m},o=new T.Group(),q={o,legs:[]};
  o.add(G(g=>{g.blob(0,.46,-.02,.14,.15,.33,c,2,.03);g.blob(0,.44,.2,.13,.16,.15,'#d9bd94',2,.03)}));
  q.head=G(g=>{g.blob(0,.08,.08,.1,.1,.12,c,2,.02);g.blob(0,.04,.2,.05,.05,.09,'#d9bd94',1,.02);g.blob(0,.06,.28,.022,.02,.02,'#1a1512',1,0);for(const s of[1,-1]){g.blob(s*.085,.12,.03,.03,.075,.045,d,1,0);g.blob(s*.045,.11,.175,.014,.014,.01,'#140f0c',1,0)}});q.head.position.set(0,.6,.27);o.add(q.head);
  q.head.add(G(g=>g.blob(0,-.03,-.03,.082,.15,.095,c,2,.02))); // boyun başla birlikte eğilir
  q.tail=G(g=>g.blob(0,.12,-.05,.028,.15,.035,d,1,0));q.tail.position.set(0,.52,-.32);q.tail.rotation.x=-.5;o.add(q.tail);
  for(const z of[.19,-.23])for(const x of[.075,-.075]){const l=G(g=>{g.cyl(0,-.38,0,.026,.042,.38,7,c);g.blob(0,-.37,.02,.036,.026,.05,'#d9bd94',1,0)});l.position.set(x,.39,z);o.add(l);q.legs.push(l)}
  q.kap=G(g=>{g.cyl(0,0,0,.13,.1,.06,14,'#8b9299');g.cyl(0,.05,0,.105,.105,.022,12,'#7a4b2a')});q.kap.visible=false;q.kap.position.set(0,0,.56);o.add(q.kap);return q}
export class Needs{
  constructor(g){this.g=g;this.tired=this.hungry=this.pee=0;this.lv={};this.talk=[];this.talkT=0;this.last='';this.nag=0;this.yawnT=20;this.fx=0;this.t=0;this.blinkIn=9;this.blink=0;this.sleep=0;this.jobs={};this.fed={};this.shots={};this.photos=0;
    if(!globalThis.document)return;const mk=(id,css)=>{let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.style.cssText=css;document.getElementById('hud').before(e)}return e};
    // ekran bir göz: el uzakları hafif bulandırır, lid üstten ve alttan inen kavisli kapaktır (--o açıklık, yüzde)
    this.el=mk('tired','position:fixed;inset:0;pointer-events:none;display:none');this.lid=mk('lid','position:fixed;inset:0;pointer-events:none;display:none;background:radial-gradient(ellipse calc(62% + var(--o)*.4%) calc(var(--o)*1%) at 50% calc(50% + (200 - var(--o))*.02%),#0000 44%,#0a060560 60%,#0a0605c8 76%,#0a0605f6 92%,#070404 100%)');
    this.ic=mk('ic','');this.nd=Object.fromEntries(['tired','hungry','pee'].map(k=>[k,document.querySelector(`#nd [data-n=${k}]`)]));this.goster()}
  // üst çubukta evin sağındaki simgeler: halka doldukça ihtiyaç artar, eşikte sarıya, sonra kırmızıya döner
  goster(){for(const k in this.nd||{}){const e=this.nd[k],v=Math.round(this[k]*50)*2;if(!e||e.v===v)continue;e.v=v;e.style.setProperty('--v',v);e.dataset.l=this.level(k);e.setAttribute('aria-label',`${e.title} %${v}`)}}
  // menü ve varış ekranında kapak, bulanıklık ve iç ses kalmasın
  hide(){this.o=this.B=undefined;this.talk=[];this.talkT=0;if(this.el){this.el.style.display=this.lid.style.display='none';this.ic.style.opacity=0}}
  pos(){const g=this.g;return g.walk?.active?g.cam.position:g.car}
  // --- ihtiyaçlar ---
  // karakterin iç sesi, simgelerin yanında; sıraya girer, birbirini ezmez
  think(t){if(this.last!==t&&!this.talk.includes(t))this.talk.push(t)}
  voice(dt){if((this.talkT-=dt)>0)return;if(this.ic)this.ic.style.opacity=0;if(this.talkT<-12)this.last='';if(this.talkT>-1.6||!this.talk.length||this.g.phone?.big||this.g.start?.busy)return;this.last=this.talk.shift();this.talkT=2.6+this.last.length*.05;if(this.ic){this.ic.textContent=this.last;this.ic.style.opacity=1}}
  // en yakın uygun yer: "3 km ileride benzinlik var."
  place(k){const R=this.g.road,s=this.g.car.s,L=[...(R.stops||[]),...(R.stations||[]).map(t=>({...t,type:'station'}))].filter(t=>WHERE[k].includes(t.type)&&t.s0>s+150).sort((a,b)=>a.s0-b.s0)[0];if(!L)return'';const d=L.s0-s;return` ${d<1000?Math.round(d/100)*100+' metre':(d/1000).toFixed(d<9500?1:0).replace('.',',').replace(',0','')+' km'} ileride ${PLACE[L.type]} var.`}
  level(k){return TH.filter(v=>this[k]>=v).length}
  do(kind,quiet){const d=DO[kind];if(!d)return;['tired','hungry','pee'].forEach((k,i)=>{this[k]=clamp(this[k]+d[i]);this.lv[k]=Math.min(this.lv[k]||0,this.level(k))});
    if(kind==='rest'){this.sleep=2.6;this.g.sky.t=(this.g.sky.t+.031)%1}if(!quiet)this.g.toast(d[3],3.5)}
  // mavi çizgili P yerinde durmak yeter: iki buçuk saniye sonra mola başlar, aynı duruşta bir kez
  park(dt){const g=this.g,c=g.car,R=g.road,st=!g.walk?.active&&g.walk?.mode!=='yolcu'&&Math.abs(c.v)<.3&&[...(R.stops||[]),...(R.stations||[])].find(t=>t.bays?.some(b=>near(b,c,2.1)));if(!st){if(Math.abs(c.v)>1||g.walk?.active)this.parkT=0;return}
    const o=this.parkT||0;if(o<0||this.sleep)return;this.parkT=o+dt;if(this.tired<.2){if(o<1&&this.parkT>=1&&this.tired>.03)g.toast('Yorgun değilsin, biraz soluklandın.',2.5);return}
    if(!o)g.toast('Dinlenme parkı, mola veriyorsun…',2.6);if(this.parkT>2.5){this.parkT=-1;this.do('rest');g.quests?.on('act','rest')}}
  yawn(){this.g.audio.play('yawn',.5);this.yaw=1}
  feel(dt){this.park(dt);const g=this.g,c=g.car,foot=g.walk?.active,m=foot?0:Math.abs(c.v)*dt,night=g.sky.t>.8||g.sky.t<.2?1.35:1;
    for(const k in RATE){this[k]=clamp(this[k]+m*RATE[k]*(k==='tired'?night:1)-(k==='tired'&&g.walk?.mode==='yolcu'?dt/240:0));const l=this.level(k);if(l>(this.lv[k]||0)||l===4&&(this.nag-=dt)<0){this.lv[k]=l;this.nag=60;const a=SAY[k][l-1];this.think(a[Math.random()*a.length|0]+(l>1?this.place(k):''));if(k==='tired'){this.yawn();if(l>1&&g.oda?.yanimda)this.think('Direksiyonu yanımdakine versem iyi olur'+(g.touch?.on?'.':' (U).'))}}else if(l<this.lv[k])this.lv[k]=l}
    if(this.tired>.5&&!foot&&(this.yawnT-=dt)<0){this.yawnT=lerp(55,18,this.tired)*(.8+Math.random()*.4);this.yawn()}
    this.goster();this.voice(dt);this.fx=damp(this.fx,smooth(.38,1,this.tired),1,dt);
    if((this.blinkIn-=dt)<0){this.blinkIn=lerp(16,4,smooth(.6,1,this.tired))*(.7+Math.random()*.6);if(this.tired>.62&&!foot)this.blink=1}
    // yorgunluk arttıkça göz ağırlaşır: kapak yavaş iner, dipte biraz kalır, sonra açılır
    this.blink=Math.max(0,this.blink-dt*lerp(1.1,.42,smooth(.62,1,this.tired)));this.yaw=Math.max(0,(this.yaw||0)-dt*.45);this.sleep=Math.max(0,this.sleep-dt);
    if(!this.lid)return;const h=smooth(.62,1,this.tired),b=1-this.blink,dip=this.blink>0?smooth(0,.55,b)*(1-smooth(.72,1,b)):0,shut=Math.max(smooth(.5,1,this.tired)*.24+dip*.62,Math.sin(this.yaw*Math.PI)*.45,smooth(0,.6,this.sleep)*(1-smooth(2.1,2.6,this.sleep))),o=Math.round((1-Math.min(1,shut))*198+2);
    if(o!==this.o){this.o=o;this.lid.style.display=o>=196?'none':'';this.lid.style.setProperty('--o',o)}
    const B=this.g.touch?.on?0:Math.round((this.fx*.7+dip*h*1.8)*2)/2;if(B!==this.B){this.B=B;this.el.style.display=B?'':'none';this.el.style.backdropFilter=`blur(${B}px)`}}
  // --- eşya ---
  held(){return this.g.walk?.held?.id}
  canEat(){return FOOD[this.held()]||null}
  eatHeld(){const f=this.canEat();if(!f)return false;this.use();this.do(f);this.g.quests?.on('act',f);return true}
  use(){this.g.walk.held=null}
  gift(id,p){const g=this.g;if(g.walk.held){if(!g.cargo?.put?.(id,p))g.walk.put(id,g.walk.x+.6,g.walk.y+.6,g.walk.z,0)}else g.walk.give(id)}
  has(id){return this.held()===id||!!this.g.cargo?.list?.some(o=>o.id===id)}
  // --- yol olayları ---
  clear(l){l.e.cleared=true;l.col.length=0;for(const c of l.cones){c.done=true;c.m.visible=false}}
  // kayanın bırakılacağı kenar: bariyer varsa karşı taraf
  edge(e,s,k){const p=this.g.road.at(s,{}),free=n=>wallAt(this.g.road,p.p,n>0)>(n>0?p.hr:p.hl)+2.5,n=free(e.dir)||!free(-e.dir)?e.dir:-e.dir;return n*((n>0?p.hr:p.hl)+k)}
  hold(id,pos,label,sec,o,k,done,step){return{id,pos,r:.8,max:3.2,label,hold:dt=>{o[k]=Math.min(1,(o[k]||0)+dt/sec);step?.(o[k],dt);const v=o[k];if(v>=1&&!o[k+'_']){o[k+'_']=1;done()}return v},on:()=>!o[k+'_']}}
  help(l,out){const g=this.g,e=l.e,c=l.car,j=this.jobs[e.id]||(this.jobs[e.id]={}),D=l.driver;if(j.end||!c||!D)return;const m=c.m,wp=(x,y,z)=>V(x,y,z).applyMatrix4(m.matrixWorld);
    if(!j.kind){out.push({id:'drv'+e.id,pos:V(D.x,D.y+1.3,D.z),r:.6,max:3.4,label:'Sürücüyle konuş',act:()=>{let k=['battery','water','tyre'][e.id%3];if(k==='water'&&!this.has('water'))k=e.id%2?'tyre':'battery';j.kind=k;D.talk=8;if(D.pid)g.people?.talk?.(D.pid,8);else{const P=this.pos();D.m.rotation.y=Math.atan2(P.x-D.x,P.z-D.z)}g.toast('“'+JOB[k]+'”',6)}});return}
    const done=()=>{j.end=true;l.job=j;const i=e.id%3;D.talk=5;if(D.pid)g.people?.talk?.(D.pid,5);g.toast('“'+THANKS[i]+'”',6);this.gift(GIFT[i],V(D.x,D.y+1,D.z));g.audio.play('pickup',.6);g.quests?.on('act','help');l.haz.length=0;m.material.userData.uLamp.value.set(.1,0,0,0);j.go=5;j.s=c.s;j.v=0};
    const hood=wp(0,.95,c.v.L/2+.05);
    if(j.kind==='battery'){const ok=near(g.car,hood,13);out.push(ok?this.hold('fix'+e.id,hood,'Takviye kablosunu bağla (basılı tut)',5,j,'a',done):{id:'fix'+e.id,pos:hood,r:.8,max:3.2,label:'Takviye için arabanı yaklaştır',act:()=>g.toast('Kablo yetişmiyor, arabanı bu aracın yanına çek.',3)})}
    else if(j.kind==='water')out.push(this.held()==='water'?this.hold('fix'+e.id,hood,'Radyatöre su doldur (basılı tut)',4,j,'a',()=>{this.use();done()},(k,dt)=>{if((j.snd=(j.snd||0)-dt)<0){j.snd=1.6;g.audio.play('pour',.5,1.4)}}):{id:'fix'+e.id,pos:hood,r:.8,max:3.2,label:'Bagajından su getir',act:()=>g.toast('Bagajdaki suyu eline alıp gel.',3)});
    else{const D2=w=>wp(w.x,w.r,w.z).distanceTo(g.cam.position),w=j.w||=c.v.wheels.filter(w=>!w.front).sort((a,b)=>D2(a)-D2(b))[0],p=wp(w.x*1.1,w.r,w.z),s=Math.sign(w.x),lift=k=>{m.position.y=(j.y0??=m.position.y)+k*.07;m.rotation.z=s*k*.05};
      out.push(tyreStep(g,e.id,p,j,lift,done,{r:.8}))}}
  leave(l,j,dt){const g=this.g,e=l.e,c=l.car; // sürücü biner, yol boşalınca gider
    if(j.go>0){j.go-=dt;if(j.go<2.5){l.driver.m.visible=false;if(l.driver.pid){g.people?.remove(l.driver.pid);l.driver.pid=0;this.drvs?.delete(e.id)}}return}
    if(j.gone)return;const ah=(s,d)=>{const x=e.dir*(s-j.s);return x>-14&&x<c.v.L+9+j.v*2&&Math.abs(d-c.d)<2.2};
    const P=this.pos(),walk=g.walk?.active,pp=walk&&g.road.project(P.x,P.z,g.car.s),block=g.traffic.v.some(v=>ah(v.s,v.d))||e.dir*(g.car.s-j.s)>0&&ah(g.car.s,g.car.d)||pp&&e.dir*(pp.s-j.s)>-1&&ah(pp.s,pp.d);
    if(!e.cleared){if(block)return;this.clear(l)}j.v=clamp(j.v+(block?-7:2.4)*dt,0,21);j.s+=e.dir*j.v*dt;j.sp=(j.sp||0)+j.v*dt;const p=g.road.pose(j.s,c.d,{});c.m.position.set(p.x-l.grp.position.x,p.y,p.z-l.grp.position.z);c.m.rotation.set(-Math.atan((p.g||0)*e.dir),p.h+(e.dir>0?0:Math.PI),0,'YXZ');
    if(c.ws)for(const[h,r]of c.ws)h.rotation.x=j.sp/r%6.2832;
    c.m.material.userData.uLamp.value.set(g.car.lights?.9:.1,j.v<.1?1:.1,0,0);if(Math.abs(j.s-c.s)>420){j.gone=true;c.m.visible=false}}
  obstacles(l,out){const g=this.g,e=l.e;
    if(l.trunk&&!e.cleared){const m=l.tree;out.push(this.hold('tree'+e.id,V(l.trunk.x,l.trunk.y+.6,l.trunk.z),'Dalları kır, ağacı kenara çek (basılı tut)',7,l,'pull',()=>{this.clear(l);g.toast('Yol açıldı.',3);g.quests?.on('act','clear')},(k,dt)=>{const r=l.ry??=m.rotation.y;m.rotation.y=r+smooth(0,1,k)*1.35;if((l.snd=(l.snd||0)-dt)<0){l.snd=.7;g.audio.play('step_grass_'+(1+(Math.random()*3|0)),.8)}}))}
    if(l.rocks&&!e.cleared)l.rocks.forEach((r,i)=>{if(r.k_)return;const big=r.r>.6;out.push(this.hold('rock'+e.id+'_'+i,V(r.x,r.y+r.r*.4,r.z),big?'Kayayı kenara yuvarla (basılı tut)':'Taşı kenara at (basılı tut)',big?4.5:.8,r,'k',()=>{if(r.col)l.col.splice(l.col.indexOf(r.col),1);if(!l.rocks.some(q=>q.col&&!q.k_)){this.clear(l);g.toast('Yol açıldı.',3);g.quests?.on('act','clear')}},(k,dt)=>{
        const x0=r.x,z0=r.z,d=lerp(r.d,r.to??=this.edge(e,r.s,1.3+i%3*.4),k),p=g.road.pose(r.s,d,{});p.y=groundY(g.road,p.x,p.z,{s:r.s,d});r.m.position.set(p.x-l.grp.position.x,p.y,p.z-l.grp.position.z);r.m.rotation.z=-Math.sign(r.to)*k*(big?6.3:9);if(big)r.m.position.y+=r.r*.4*(1-Math.cos(k*6.3))/2;r.x=p.x;r.y=p.y;r.z=p.z;if(r.col){r.col.x=p.x;r.col.z=p.z}
        const w=g.walk;if(big&&w?.mode==='out'){const dx=p.x-x0,dz=p.z-z0,mv=Math.hypot(dx,dz);if(mv>1e-5){const nx=w.x+dx,nz=w.z+dz,q=g.road.project(nx,nz,w.s||r.s),at=g.road.at(q.s,{}),wl=wallAt(g.road,at.p,q.d>0)-.35,gy=groundY(g.road,nx,nz,q);if(Math.abs(q.d)<=wl&&gy>=.35&&Math.abs(gy-w.y)<1.5){const b=w.block?w.block(nx,nz):{x:nx,z:nz};w.x=b.x;w.z=b.z;w.y=groundY(g.road,w.x,w.z,w.track?w.track():q);w.step=(w.step||0)+mv/.75;w.sp=Math.max(w.sp||0,Math.min(2.2,mv/Math.max(dt,.01)))}}w.yaw=wrapPi(w.yaw+wrapPi(Math.atan2(r.x-w.x,r.z-w.z)-w.yaw)*Math.min(1,(dt||.016)*4))}}))});
    if(l.animals.length&&l.busy){const c=g.cam.position,A=l.animals.map(a=>({a,p:V(a.m.position.x+l.grp.position.x,a.m.position.y+.6,a.m.position.z+l.grp.position.z)})).sort((a,b)=>a.p.distanceTo(c)-b.p.distanceTo(c))[0];out.push({id:'ani'+e.id,pos:A.p,r:1,max:9,label:'Hayvanları kovala',act:()=>{for(const a of l.animals)a.flee=3;g.audio.play('clap',.7);g.toast('“Hoşt! Hadi bakalım!”',2);g.quests?.on('act','animals')}})}}
  // --- duraklar: bank, manzara, köpek ---
  at(st,k,d){const q=st[k];if(q)return V(q.x,q.y??0,q.z);const p=this.g.road.at((st.s0+st.s1)/2,{}),w=this.g.road.pose((st.s0+st.s1)/2+d,p.hr+p.pad*.75+1.5,{});return V(w.x,groundY(this.g.road,w.x,w.z,{s:p.p.s,d:p.hr+p.pad*.75+1.5}),w.z)}
  stop(){const s=this.g.car.s;return(this.g.road.stops||[]).find(t=>/^(rest|view)$/.test(t.type)&&s>t.s0-150&&s<t.s1+150)}
  photo(st,src=this.g.snap?.(),ad){const g=this.g;this.photos++;this.shots[st.s0|0]=1;g.audio.play('shutter',.7);g.quests?.on('act','photo');if(!this.el)return;
    const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;background:#fff;pointer-events:none;z-index:5';document.body.append(f);f.animate([{opacity:.95},{opacity:0}],{duration:500,fill:'forwards'}).onfinish=()=>f.remove();if(!src)return;
    const b=document.createElement('div');b.style.cssText='position:fixed;left:50%;top:44%;padding:10px 10px 6px;background:#f7f2e8;color:#3a3038;box-shadow:0 10px 30px #0007;pointer-events:none;z-index:4;font:500 15px Outfit,sans-serif;text-align:center';src.style.cssText='display:block;width:min(260px,40vw);height:auto;margin-bottom:6px';b.append(src,(ad?ad+' · ':'')+(st.name||'Yoldan bir kare'));document.body.append(b);
    b.animate([{transform:'translate(-50%,-30%) rotate(-9deg) scale(.7)',opacity:0},{transform:'translate(-50%,-50%) rotate(-3deg)',opacity:1,offset:.12},{transform:'translate(-50%,-50%) rotate(-3deg)',opacity:1,offset:.85},{transform:'translate(-50%,-90%) rotate(2deg)',opacity:0}],{duration:4200,easing:'ease-out',fill:'forwards'}).onfinish=()=>b.remove()}
  dogTick(dt,st){const g=this.g;if(!st||st.type!=='rest'){if(this.dog)this.dog.o.visible=false;return}const q=this.dog||(this.dog=dogMesh()),k=st.s0|0;if(q.k!==k){q.k=k;q.p=this.at(st,'benchPos',5);q.home=q.p.clone();q.h=0;q.w=0;q.eat=0;q.to=q.p.clone()}
    if(q.o.parent!==g.scene)g.scene.add(q.o);q.o.visible=true;const P=this.pos(),walk=g.walk?.active,d=Math.hypot(P.x-q.p.x,P.z-q.p.z),fol=walk&&d<13&&near(P,q.home,26);q.w-=dt;q.eat=Math.max(0,q.eat-dt);
    if(fol)q.to.set(P.x,0,P.z);else if(q.w<0){q.w=4+Math.random()*6;q.to.set(q.home.x+(Math.random()-.5)*5,0,q.home.z+(Math.random()-.5)*5)}
    const dx=q.to.x-q.p.x,dz=q.to.z-q.p.z,D=Math.hypot(dx,dz),v=q.eat>0||D<(fol?1.7:.3)?0:fol?Math.min(2.6,D):.8;if(D>.3&&!q.eat)q.h+=Math.atan2(Math.sin(Math.atan2(dx,dz)-q.h),Math.cos(Math.atan2(dx,dz)-q.h))*(1-Math.exp(-5*dt));
    q.p.x+=Math.sin(q.h)*v*dt;q.p.z+=Math.cos(q.h)*v*dt;const r=g.road.project(q.p.x,q.p.z,st.s0+40);q.p.y=groundY(g.road,q.p.x,q.p.z,r);q.ph=(q.ph||0)+v*dt*7;
    q.tailPh=(q.tailPh||0)+(fol?14:5)*dt;q.tailA=damp(q.tailA??.2,fol?.6:.2,7,dt);
    q.o.position.copy(q.p);q.o.rotation.y=q.h;q.legs.forEach((l,i)=>{l.rotation.x=v?Math.sin(q.ph+(i===0||i===3?0:Math.PI))*.55:0});q.kap.visible=q.eat>0;q.tail.rotation.z=Math.sin(q.tailPh)*q.tailA;q.head.rotation.x=damp(q.head.rotation.x,q.eat?1.1+Math.sin(this.t*9)*.12:fol&&!v?-.3:0,6,dt);q.head.position.y=.6-Math.max(0,q.head.rotation.x)*.22}
  // --- sözleşme ---
  spots(){const g=this.g,out=[],P=this.pos();
    for(const l of g.world.live.values())if(near(P,{x:l.grp.position.x,z:l.grp.position.z},70)){if(l.e.type==='breakdown')this.help(l,out);else this.obstacles(l,out)}
    const st=this.stop();if(st){
      if(st.type==='rest'){const b=this.at(st,'benchPos',0),f=FOOD[this.held()];b.y+=.5;out.push({id:'bench',pos:b,r:.7,max:2.8,label:f?'Otur, elindekini ye':'Bankta otur, dinlen',on:()=>!this.sleep,act:()=>{if(f){this.use();this.do(f);g.quests?.on('act',f)}else{this.do('rest');g.quests?.on('act','rest')}}});
        const q=this.dog;if(q?.o.visible){const id=this.held(),fd=/^(dog|cat)food$/.test(id||'');out.push({id:'dog',pos:q.p.clone().setY(q.p.y+.5),r:.5,max:2.6,label:fd?'Köpeğe mama ver':'Köpeği sev',on:()=>!q.eat,act:()=>{if(fd){this.use();q.eat=7;this.fed[q.k]=1;g.toast('Mamayı görünce kuyruğunu sallamaya başladı.',3.5);g.quests?.on('act','dog')}else g.toast(this.fed[q.k]?'Karnı tok, keyfi yerinde.':'Kuyruğunu sallıyor. Karnı aç gibi.',3)}})}}
      else{const v=this.at(st,'viewPos',0);v.y+=1.1;out.push({id:'photo',pos:v,r:1.1,max:4,label:()=>g.oda?.bir.fotoda(st).length?'Birlikte fotoğraf çekilin':'Fotoğraf çek',act:()=>{if(g.oda?.bir.fotoda(st).length)return g.oda.bir.foto(st);this.photo(st);this.do('view')}});
        if((g.sky.t>.85||g.sky.t<.15)&&!this.shots['w'+(st.s0|0)])out.push({id:'wish',pos:v.clone().setY(v.y+1.7),r:.7,max:5,label:'Gökyüzüne bak, dilek tut',act:()=>{this.shots['w'+(st.s0|0)]=1;g.toast('Bir dilek tuttun. Söylersen olmaz.',4)}})}}
    return out}
  drivers(dt){const g=this.g,P=this.pos();this.drvs||=new Map();
    for(const[id,pid]of this.drvs)if(!g.world.live.has(id)){g.people?.remove(pid);this.drvs.delete(id)}
    for(const l of g.world.live.values()){const D=l.driver,j=this.jobs[l.e.id];if(!D||j?.go<2.5||j?.gone)continue;
      const d=Math.hypot(P.x-D.x,P.z-D.z);
      if(g.people?.add&&d<90&&!D.pid){D.m.visible=false;const pid=g.people.add({x:D.x,y:D.y,z:D.z,h:D.m.rotation.y,kind:'musteri'+(l.e.id%4),pose:'stand',turn:1});D.pid=pid;this.drvs.set(l.e.id,pid)}
      if(!D.pid&&(D.talk>0||d<6)){if(D.talk>0)D.talk=Math.max(0,D.talk-dt);const want=Math.atan2(P.x-D.x,P.z-D.z);D.m.rotation.y=wrapPi(D.m.rotation.y+clamp(wrapPi(want-D.m.rotation.y),-3.5*dt,3.5*dt))}}}
  update(dt){const g=this.g;this.t+=dt;this.feel(dt);
    if(this.cl)for(const i of this.cl){const e=g.road.events[i];if(e&&!e.cleared){e.cleared=true;const l=g.world.live.get(i);if(l){g.scene.remove(l.grp);l.own?.forEach(q=>q.dispose());g.world.live.delete(i)}}} // kayıttan gelen, temizlenmiş olaylar
    for(const l of g.world.live.values())if(l.job)this.leave(l,l.job,dt);
    this.drivers(dt);this.dogTick(dt,this.stop())}
  save(){return{v:2,n:[this.tired,this.hungry,this.pee].map(v=>+v.toFixed(3)),cl:[...new Set([...(this.cl||[]),...this.g.road.events.filter(e=>e.cleared||this.jobs[e.id]?.end).map(e=>e.id)])],fed:this.fed,shots:this.shots,photos:this.photos}}
  load(d){if(!d)return;[this.tired,this.hungry,this.pee]=d.n;if(!(d.v>1))this.pee=0;for(const k in RATE)this.lv[k]=this.level(k);this.cl=d.cl;this.fed=d.fed;this.shots=d.shots;this.photos=d.photos}
}
