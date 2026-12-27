// arabanın bakımı: sıvılar, hararet, akü, lastik, ampul, cam kiri. Motor sağlamlığı tek yerde durur: car.hp (engine onun adıdır)
import {clamp,lerp,damp,smooth} from './util.js';
import {PRICE,REPAIR,tl} from './wallet.js';
const TY=['Sol ön','Sağ ön','Sol arka','Sağ arka'],BULBS=['Sol far','Sağ far','Sol stop','Sağ stop'],FLOOR=.12; // aşınma motoru FLOOR altına indirmez, onu yalnız kaza yapar
const RATE={oil:.3,coolant:.3,washer:.4,battery:.25,engine:.16};
const word=(v,l=['bitmiş','az','yeterli','iyi'])=>`%${Math.round(v*100)}, ${l[v<.1?0:v<.35?1:v<.7?2:3]}`;
const LOW=t=>smooth(.75,.1,t.p);
// zararsız huylar: her arabada bir ya da iki tane. [iç ses, ustaya sorulan, ustanın dediği]
export const HUY={
  torpido:['Torpido yine tıkırdamaya başladı. Kornaya basınca susuyor.','Torpidodaki tıkırtıyı göster','Bir vidası boşalmış, sıktım.'],
  mars:['Soğukta ilk marşta nazlanıyor, ikincide çalışır.','Nazlanan marşı göster','Kömürü değiştirdim, ilk seferde alır artık.'],
  silecek:['Silecek yine gıcırdıyor. Cam suyu sıkınca kesiliyor.','Gıcırdayan sileceği göster','Lastiği kurumuş, yeniledim.'],
  kapi:['Bu kapı ilk seferde hiç oturmaz.','Oturmayan kapıyı göster','Kilit dilini ayarladım, tek seferde kapanır.'],
  direksiyon:['Direksiyonu sonuna kadar kırınca inliyor. Yaşlı işte.','İnleyen direksiyonu göster','Yağını tamamladım, sesi kesildi.']};
export const HUY_TL=40;
export function huySec(seed){const k=Object.keys(HUY),n=Math.abs(Math.imul((seed|0)^0x3d1f,2654435761)>>>7),a=k[n%5],b=k[(n>>4)%5];return b!==a&&n&1024?[a,b]:[a]}
export class Care{
  constructor(g){this.g=g;const r=this.r=g.rng||Math.random;this.oil=.75+r()*.2;this.coolant=.85+r()*.12;this.washer=.5+r()*.2;this.battery=.9;this.temp=70;this.dirt=.08;this.bulb=-1;this.leak=0;this.hot=false;this.cd=0;this.wasOff=false;
    this.tyres=TY.map(()=>({p:.86+r()*.08,w:.75+r()*.15,leak:0}));this.effects(0);if(g.car)g.car.care=this;this.huy=g.road?.net?[]:huySec(g.road?.seed??0);this.ses={}}
  get engine(){return this.g.car.hp}
  set engine(v){this.g.car.hp=clamp(v)}
  get steam(){return smooth(112,126,this.temp)}
  wearEngine(x){const c=this.g.car;if(c.hp>FLOOR)c.hp=Math.max(FLOOR,c.hp-x)}
  nail(i){const t=this.tyres[i];t.leak=Math.max(t.leak,.0007+this.r()*.0008)} // 10-20 dakikada iner
  step(dt){
    const c=this.g.car,r=this.r,w=this.g.sky?.w,rain=c.road?.tun?0:w?.rain||0,wet=this.g.sky?.wet||0,v=c.v,km=v*dt/1000,on=c.hp>0&&c.fuel>0&&(!this.g.walk?.active||this.g.walk.mode==='yolcu');c.care=this;
    // sıvılar ve hararet
    const load=c.thr*(.4+.6*c.rpm/6500),up=Math.max(0,c.road?.g*Math.cos(c.h-c.road?.h)||0),dry=smooth(.5,.05,this.coolant);
    this.oil=Math.max(0,this.oil-km*.001);this.coolant=Math.max(0,this.coolant-km*.0006-dt*(this.leak+(this.temp>115?.0004:0)));if(c.hp>=.995)this.leak=0;
    const goal=on?90+load*5+27*smooth(40,56,v)+dry*(16+load*(48+up*250)-8*clamp(v/20))+(c.hp<.35?6:0):20;this.temp=Math.min(135,damp(this.temp,goal,on?.03:.004,dt));this.hot=this.temp>(this.hot?103:110);
    this.wearEngine(km*(.0003+.018*smooth(.2,0,this.oil))+dt*.0006*clamp((this.temp-118)/10));
    this.battery=clamp(this.battery+dt*(on?.002:c.lights?-.0008:0));
    // lastikler: yol dışında, sert frende ve kaymada yıpranır
    const rough=c.off?clamp(v/14,0,1.6):0,hard=(c.brk>.8&&v>8?.0015:0)+c.slip*.002;
    this.tyres.forEach((t,i)=>{t.w=Math.max(0,t.w-km*(.0004+.02*rough)-dt*hard*(i<2?1.3:.8));t.p=Math.max(0,t.p-km*(.0004+.05*rough*(.7+.6*r()))-dt*t.leak)});
    if(r()<km*(.0003+.03*rough))this.nail(Math.floor(r()*4));if(this.bulb<0&&r()<km*.0004)this.bulb=Math.floor(r()*4);
    // kaldırıma ya da banketin kenarına hızlı çıkış: o taraftaki lastikler darbe alır
    this.cd-=dt;if(c.off&&!this.wasOff&&v>6&&this.cd<=0){this.cd=1;const k=v/10*(c.road?.urban>.3?.05:.015);for(const i of c.d>0?[1,3]:[0,2]){this.tyres[i].p=Math.max(0,this.tyres[i].p-k);this.tyres[i].w=Math.max(0,this.tyres[i].w-k*.4)}if(r()<k*.6)this.nail(c.d>0?1:0)}this.wasOff=c.off;
    // cam: böcek, toz, çamur; yağmurda silecek çalıştığından kir yarıda kalır
    this.dirt=clamp(this.dirt+dt*(.0001*clamp(v/22)+rough*lerp(.002,.012,wet)+(this.dirt<.5?rain*.0012*clamp(v/15):0)));
    this.effects(wet);if(this.g.audio?.hit)this.huylar(dt,on)}
  // huyların sesi; ilk duyuluşta karakter söyler. Sürüşü hiç etkilemez
  huylar(dt,on){const g=this.g,c=g.car,A=g.audio,Z=this.ses,h=k=>this.huy.includes(k),de=k=>{if(!Z[k+'_']){Z[k+'_']=1;g.needs?.think(HUY[k][0])}},ic=g.rig?.cockpit?1:.45,al=(k,sn)=>(Z[k]=(Z[k]||0)-dt)<0&&(Z[k]=sn,true);
    this.sure=(this.sure||0)+dt;if(!on||g.walk?.active)return;const kmh=c.v*3.6;
    if(h('torpido')){if(g.inp?.horn)Z.torpido=150;else if(kmh>74&&kmh<92&&al('torpido',.07+this.r()*.16)){A.hit('tick',.05*ic,{rate:.75+this.r()*.2,lp:1700});de('torpido')}}
    if(h('silecek')&&(g.sky?.w.rain||0)>.25&&!c.road?.tun&&!(this.sul>this.sure)&&al('silecek',1.7)){A.hit('belt',.06*ic,{rate:1.4,lp:2600});de('silecek')}
    if(h('direksiyon')&&c.v<4&&Math.abs(c.steer)>.32&&al('direksiyon',.55)){A.hit('belt',.09*ic,{rate:.65,lp:700});de('direksiyon')}}
  // kontak: nazlanan marş soğukta iki kez döner. Kapı: ilk kapanışta oturmaz
  kontak(){const g=this.g,s=this.huy.includes('mars')&&(this.temp<45&&(g.sky?.cover>.15||g.sky?.t<.3||g.sky?.t>.8));if(!s)return g.audio?.play('start',.5,0,1);g.audio?.hit('start',.4,{rate:.8,lp:900});setTimeout(()=>g.audio?.play('start',.5,0,1),1150);g.needs?.think(HUY.mars[0])}
  kapandi(){if(this.huy.includes('kapi')){this.g.audio?.hit('door_close',.3,{rate:1.1,delay:.55});if(!this.ses.kapi_){this.ses.kapi_=1;this.g.needs?.think(HUY.kapi[0])}}}
  huyDuzelt(){const g=this.g,k=this.huy[0];if(!k||!g.wallet?.can(HUY_TL))return false;g.wallet.pay(HUY_TL);this.huy.shift();g.audio?.play('coin',.6);g.toast?.('Usta: “'+HUY[k][2]+'” · −'+tl(HUY_TL),4.5);g.kaydet?.();return true}
  effects(wet){ // car.js'in okuduğu etkiler; sağlam arabada mu=pow=1, gerisi 0
    const T=this.tyres,l=T.map(LOW),bald=t=>smooth(.35,.05,t.w)*lerp(.12,.28,wet);
    this.fx={mu:T.reduce((s,t,i)=>s+(1-.4*l[i])*(1-bald(t)),0)/4,pull:(l[0]-l[1])*.07+(l[2]-l[3])*.03,drag:l[0]+l[1]+l[2]+l[3],vib:Math.max(...l),pow:lerp(1,.45,clamp((this.temp-118)/12))}}
  // çarpma: dv hız değişimi (m/s), lx sol +, lz ön +. car.hp'yi main düşürür
  hit(dv,lx,lz){if(dv<3.5)return;const r=this.r,k=clamp((dv-3.5)/14),front=lz>1.2,i=(lz>0?0:2)+(lx>0?0:1),t=this.tyres[i];if(Math.abs(lx)>.5){t.p=Math.max(0,t.p-k*.35*r());if(r()<k*.35)this.nail(i)}
    if(front&&dv>8&&r()<k*1.4)this.leak=Math.max(this.leak,.0004+k*.0016);if(Math.abs(lz)>1.2&&this.bulb<0&&r()<k*.7)this.bulb=i;if(front)this.battery=Math.max(0,this.battery-k*.3)}
  get warnings(){
    const o=[],c=this.g.car,a=(id,level,text)=>o.push({id,level,text});
    if(this.hot)a('temp',2,'Motor ısındı');
    if(this.oil<.1)a('oil',2,'Motorda yağ kalmadı');else if(this.oil<.25)a('oil',1,'Yağ azaldı');
    if(this.coolant<.12)a('coolant',2,'Motorun suyu bitiyor');else if(this.coolant<.35)a('coolant',1,'Motorun suyu azaldı');
    if(c.hp<.15)a('engine',2,'Motor bozuldu');else if(c.hp<.35)a('engine',1,'Motor tekliyor');
    this.tyres.forEach((t,i)=>{if(t.p<.15)a('tyre'+i,2,TY[i]+' lastik patlak');else if(t.p<.4)a('tyre'+i,2,TY[i]+' lastik iniyor');else if(t.p<.7)a('tyre'+i,1,TY[i]+' lastik biraz inik');if(t.w<.15)a('tread'+i,1,TY[i]+' lastik kabak')});
    if(c.fuel<c.tank*.18)a('fuel',1,'Benzin azaldı');if(this.battery<.2)a('battery',1,'Akü zayıf');if(this.washer<.12)a('washer',1,'Cam suyu azaldı');if(this.dirt>.6)a('dirt',1,'Cam kirlendi');if(this.bulb>=0)a('bulb',1,BULBS[this.bulb]+' yanmıyor');
    return o.sort((x,y)=>y.level-x.level)}
  // arızada yapılacak tek iş ve yeri: [eylem, 'st' benzinlik | 'mec' lastikçi | '']
  tip(id,{touch=false}={}){
    if(/^t(yre|read)/.test(id)){const t=this.tyres[+id.at(-1)];return this.g.cargo?.list?.some(c=>c.id==='sparetyre')?['Kenara çek, stepneyi tak','']:id[1]==='r'||t.leak&&t.p<.4?['Yavaş git, lastiği değiştir','mec']:['Yavaş git, hava bas','st']}
    return{temp:this.coolant<.35?['Kenara çek, soğusun. Su ekle','']:['Biraz yavaşla, soğusun',''],oil:['Yağ al, kaputu açıp ekle','st'],coolant:['Antifriz al, kaputu açıp ekle','st'],washer:['Cam suyu al, kaputu açıp ekle','st'],
      engine:['Benzinlik kasasında ya da tamirhanede tamir ettir','st'],bulb:['Benzinlikte ya da tamirhanede ampulü değiştir','st'],fuel:['Depoyu doldur','st'],battery:['Dururken farları kapat',''],dirt:[touch?'Silecek birazdan siler':'V ile cam suyu sık','']}[id]||['Benzinlikte baktır','st']}
  cardFor(k){
    const c=this.g.car,row=(label,v,text=word(v))=>({label,v:clamp(v),text}),card=(title,rows,hint='')=>({title,rows,hint}),fuel=row('Yakıt',c.fuel/c.tank,`${Math.round(c.fuel)} / ${c.tank} litre`);
    const temp=row('Hararet',(this.temp-40)/90,`${Math.round(this.temp)}°C, ${this.hot?'yüksek':this.temp<70?'soğuk':'normal'}`),oil=row('Motor yağı',this.oil),cool=row('Soğutma suyu',this.coolant);
    if(k.startsWith('tyre')){const i=+k[4],t=this.tyres[i];return card(TY[i]+' lastik',[row('Hava',t.p,word(t.p,['patlak','çok düşük','düşük','iyi'])),row('Diş',t.w,word(t.w,['bitmiş','aşınmış','orta','iyi']))],t.leak?'Hava kaçırıyor. Şişirirsen bir süre idare eder, lastiği değiştir.':t.w<.15?'Dişi kalmamış, lastiği değiştir.':t.p<.7?'Benzinlikteki hava pompasıyla şişir.':'Lastik iyi durumda.')}
    switch(k){
      case'engine':return card('Motor',[row('Sağlamlık',c.hp,word(c.hp,['çok kötü','kötü','orta','iyi'])),temp,oil,cool,fuel],this.hot?'Kenara çek, motor soğusun.':this.leak?'Radyatör su kaçırıyor, tamirciye göster.':this.oil<.25?'Yağ eklemen gerekiyor.':this.coolant<.35?'Soğutma suyu eklemen gerekiyor.':c.hp<.5?'Tamir ettirmen gerekiyor.':'Motor iyi durumda.');
      case'oil':return card('Motor yağı',[oil],this.oil<.25?'Yağ ekle, yağsız motor yıpranır.':'Yağ seviyesi yeterli.');
      case'coolant':return card('Soğutma suyu',[cool,temp],this.leak?'Radyatör su kaçırıyor, tamirciye göster.':this.hot?'Motor çok sıcak, soğumasını bekle.':this.coolant<.35?'Antifriz ya da su ekle.':'Su seviyesi yeterli.');
      case'washer':return card('Cam suyu',[row('Cam suyu',this.washer),row('Cam temizliği',1-this.dirt,word(1-this.dirt,['çok kirli','kirli','biraz kirli','temiz']))],this.washer<.12?'Cam suyu ekle.':'Cam suyu yeterli.');
      case'battery':return card('Akü',[row('Şarj',this.battery,word(this.battery,['boş','zayıf','orta','iyi']))],this.battery<.2?'Aküyü şarj ettir.':'Motor çalışırken şarj olur.');
      case'fuel':return card('Yakıt',[fuel],c.fuel<c.tank*.18?'İlk benzinlikte dur.':'Yakıt yeterli.');
      case'bulb':return card('Ampuller',BULBS.map((n,i)=>row(n,+(i!==this.bulb),i===this.bulb?'yanmıyor':'çalışıyor')),this.bulb<0?'Bütün ampuller çalışıyor.':'Ampulü değiştir.')}
    return null}
  // basılı tutarak doldurma/tamir; dolunca true döner
  fill(k,dt){const c=this.g.car;if(k==='fuel'){c.fuel=Math.min(c.tank,c.fuel+7*dt);return c.fuel>=c.tank}if(k==='bulb'){this.bulb=-1;return true}if(!RATE[k])return true;this[k]=Math.min(1,this[k]+RATE[k]*dt);if(k==='engine'&&this.engine>=1)this.leak=0;return this[k]>=1}
  inflate(i,dt){const t=this.tyres[i];t.p=Math.max(t.p,Math.min(1,t.p+.22*dt));return t.p>=1}
  newTyre(i){this.tyres[i]={p:1,w:1,leak:0}}
  // tek silme; su püskürdüyse true. Kuru silecek kiri ancak biraz alır
  wipe(){const water=this.washer>0;this.washer=Math.max(0,this.washer-.04);if(water)this.sul=(this.sure||0)+240;this.dirt*=water?.35:(this.g.sky?.w.rain||0)>.3?.6:.9;return water}
  save(){const f=v=>+v.toFixed(5),o={huy:[...this.huy],bulb:this.bulb,tyres:this.tyres.map(t=>({p:f(t.p),w:f(t.w),leak:f(t.leak)}))};for(const k of['oil','coolant','washer','battery','temp','dirt','leak'])o[k]=f(this[k]);return o} // motor sağlamlığını main hp olarak kaydeder
  load(d){if(!d)return;if(Array.isArray(d.huy))this.huy=d.huy.filter(k=>HUY[k]);for(const k of['oil','coolant','washer','battery','temp','dirt','leak','bulb'])if(Number.isFinite(d[k]))this[k]=d[k];if(d.tyres?.length===4)this.tyres=d.tyres.map(t=>({p:t.p,w:t.w,leak:t.leak||0}));this.effects(0)}
}
// ayrı tamir ücreti ve uygulaması (lastikçi/sanayi ve benzinlik kasası ortak kullanır)
export function repairCost(g){const c=g?.car,cr=g?.care;if(!c)return 0;const body=c.hp<.995||c.dents?.length||cr?.leak>0?Math.max(Math.max(0,1-c.hp)*REPAIR,c.dents?.length||cr?.leak>0?150:0):0,bulb=cr?.bulb>=0?PRICE.lightbulb:0,tot=body+bulb;return tot>0?Math.max(50,Math.round(tot/10)*10):0}
export function repairLabel(g){const c=g?.car,cr=g?.care,p=repairCost(g);if(!p)return null;const onlyBulb=cr?.bulb>=0&&c.hp>=.995&&!c.dents?.length&&!(cr?.leak>0);return(onlyBulb?'Ampulü değiştir · ':'Aracı tamir ettir · ')+tl(p)}
export function doRepair(g){const p=repairCost(g);if(!p||!g.wallet?.can(p))return false;const c=g.car,cr=g.care,onlyBulb=cr?.bulb>=0&&c.hp>=.995&&!c.dents?.length&&!(cr?.leak>0);g.wallet.pay(p);c.hp=1;g.rig?.fix?.();if(cr){cr.bulb=-1;cr.leak=0;cr.temp=Math.min(cr.temp,90)}g.audio?.play?.('coin',.6);g.audio?.chime?.();g.toast?.((onlyBulb?'Ampul değiştirildi':'Araç tamir edildi')+' · −'+tl(p),3.5);g.kaydet?.();return true}
// krikolu lastik değiştirme: iki basılı tutmalı aşama (yolda kalan araç ve kendi araba ortak kullanır)
export function tyreStep(g,id,pos,j,lift,done,extra={}){
  const mk=(hid,label,k,onDone,step)=>({id:hid,pos,r:.45,max:3.2,label,...extra,hold:dt=>{j[k]=Math.min(1,(j[k]||0)+dt/4);step?.(j[k],dt);if(j[k]>=1&&!j[k+'_']){j[k+'_']=1;onDone()}return j[k]},on:()=>!j[k+'_']&&(extra.on?extra.on(g):true)});
  const tick=(dt)=>{if((j.snd=(j.snd||0)-dt)<0){j.snd=.55;g.audio?.play?.('tock',.35)}};
  if(!j.a_)return mk('jack'+id,'Krikoyu çevir (basılı tut)','a',()=>{g.audio?.play?.('place',.5);g.toast?.('Araç kalktı, şimdi lastiği değiştir.',3)},(k,dt)=>{lift(k);tick(dt)});
  return mk('fix'+id,'Yedek lastiği tak (basılı tut)','b',done,(k,dt)=>{lift(1-smooth(.7,1,k));tick(dt)});
}
