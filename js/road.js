// Yol: baştan sona tohumdan üretilir (aynı tohum = aynı yol). Gidiş yönü +z; heading artınca sola (+x) döner.
// d = yol ekseninden yanal uzaklık, SAĞ taraf pozitif. ileri=(sin h,cos h), sağ=(-cos h, sin h)
import {rng,clamp,lerp,smooth,noise} from './util.js';
import {biomes} from './memleket.js';
export const DS=4, W=3.5, SHOULDER=.6;
export const BIOMES=['forest','autumn','farm','coast','mountain'];
const TOWNS=['Pinecross','Redberry','Stonebridge','Gumwood','Brookmouth','Skyspring','Ramsfold','Sailport','Orchard End','Rosefield','Highspring','Fisherton','Willowfoot','Violet Hill','Figtree','Lanternpoint'];
const CITIES=['Greenhaven','Brightwell','Port Alder','Sunfield','Irongate','Bluewater'];
const STOPS={market:['Corner Market','Roadside Market','Plenty Grocery','Hope Market'],bakery:['Golden Crust','Stone Oven Bakery','Wheatsheaf Bakery'],cafe:['Plane Tree Café','Old Friends Café','Fellow Traveller Café'],mechanic:['Handy Tyres','Brothers Tyre Shop','Steady Auto Service'],pharmacy:['Wellspring Pharmacy','Family Pharmacy','Seaside Pharmacy'],florist:['Farm Road Stand','Garden Fruit & Flowers'],rest:['Rest Area'],view:['Viewpoint']};
// tohum 2e9 ve üstü: yol çeşitliliği (kavşak boyları, köy yolu ayrımı, demiryolu, üst geçit, dağ virajları, yol teması). Eski tohumların yolu değişmez
export const YENI=2e9, tohum=()=>YENI+Math.floor(Math.random()*1.4e8);
const TOWNS3=[...TOWNS,'Maplewick','Otter Creek','Thistledown','Greywater','Hazelbrook','Larkmeadow','Quarry Hill','Saltmarsh','Birchwater','Cobblewick','Fernvale','Millhaven','Oxbow','Plumstead','Whitecliff','Yarrow'],CITIES3=[...CITIES,'Northmere','Kingsferry','Silverton Bay','Ashbourne','Eastlock','Westhaven'];
const EK={market:['Lucky Market','Hilltop Market','Daily Basket','Milestone Market'],bakery:['Morning Loaf','Old Mill Bakery','Warm Oven'],cafe:['Halfway Café','Blue Kettle Café','Long Bend Café'],mechanic:['Quick Wrench Garage','Milepost Garage','Good Tread Tyres'],pharmacy:['Greenleaf Pharmacy','Roadside Pharmacy','Clearwater Pharmacy'],florist:['Sunny Patch Stand','Orchard Gate Stand','Meadow Stand']};
export const LOT=800; // başlangıç otoparkının ortası (m)
export class Road{
  constructor(seed,home,town){this.town=town;this.reg=biomes(town); // town: memleket

    this.seed=seed;this.v3=seed>=YENI;this.temalar=[];this.ustler=[];this.rv=rng(seed^0x1d872b41);this.nextEk=3100;this.nextTema=1700;this.ekSay=0;this.ad={};this.r=rng(seed);this.re=rng(seed^0x5bd1e995);this.home=home; // home: metre, Infinity = sonsuz
    this.homeS=Math.round(Math.min(home,1e12)/DS)*DS;this.end=this.homeS+32; // yol burada biter (çıkmaz sokak)
    this.pts=[];this.segs=[];this.x=0;this.z=0;this.h=0;this.y=24;this.grade=0;this.gradeT=0;this.gradeLeft=0;
    this.stations=[];this.stops=[];this.towns=[];this.tunnels=[];this.events=[];this.bridges=[];this.signs=[];this.shared=[];
    this.biomePlan=[{s:0,b:'forest'}];this.lanePlan=[{s:0,R:1,L:1}];this.planned=0;this.nextStation=this.r.range(3500,5000);
    this.nextEvent=1500;this.rb=rng(seed^0x2f6e2b1);this.nextBridge=2400;this.nextTown=2200;this.nextTunnel=5200;this.sideSeed=this.r()*1000;
    this.rs=rng(seed^0x3c6ef372);this.nextStop=1600;this.stopBag=[];this.curveQ=[];this.straightFor=400;
    this.lights=[];this.rings=[];this.juncs=[];this.medians=[];this.surfs=[];this.hills=[];this.nextHill=2300;this.nextDirt=6500;this.crashAt=9000+(seed%9)*1300;this.rj=rng(seed^0x51ed270b); // kavşak, refüj, zemin ve rampa planı (ayrı rastgele dizi)
    this.homeDone=false;
    if(home>2500){this.stops.push({type:'parking',s0:LOT-36,s1:LOT+36,name:'Parking',pad:39,ext:36});const t={s0:470,s1:1420,city:true,name:CITIES[seed%6]};this.towns.push(t);this.addLight(1288)} // yolculuk çalıştığımız şehirden başlar
    this.ensure(4000);
  }
  // --- bölüm planı ---
  plan(to){
    const r=this.r;
    while(this.biomePlan.at(-1).s<to+4000){const p=this.biomePlan.at(-1);const s=p.s,b=r.pick((this.reg&&isFinite(this.home)&&s>this.home*.35?this.reg:BIOMES).filter(x=>x!==p.b));this.biomePlan.push({s:s+r.range(2400,4600),b})}
    while(this.lanePlan.at(-1).s<to+4000){
      const p=this.lanePlan.at(-1);let R,L;
      if(p.R===.5){R=L=1}
      else if(p.R===1)[R,L]=r.pick([[2,1],[2,2],[2,2],[.5,.5],[1,2]]);
      else if(p.R===2)[R,L]=r.pick([[1,1],[1,1],[3,3],[1,1]]);else [R,L]=[2,2];
      const len=p.R===.5?r.range(330,480):p.R===1?r.range(1500,3200):r.range(1100,2400);
      let ns=Math.round((p.s+len)/DS)*DS;const V=this.homeS-900;if(ns>V){R=L=1;if(p.s<V)ns=Math.max(V,p.s+220)} // eve sakin iki şeritli yolla girilir
      if(p.R===2&&p.L===2&&ns-p.s>620&&this.rj.chance(.7))this.medians.push({s0:p.s+230,s1:ns-10}); // bölünmüş yol
      if(p.R===.5&&this.rj.chance(.6))this.surfs.push({s0:p.s+190,s1:ns+30,k:'dirt'}); // köy yolu: stabilize
      this.lanePlan.push({s:ns,R,L});
      if(R===.5)this.shared.push(this.lanePlan.at(-1).s);
    }
    while(this.nextTown<to+3000){
      const s=this.nextTown,city=r.chance(.3),len=city?r.range(900,1300):r.range(380,720);
      if(s<this.home-2500){const t={s0:s,s1:s+len,city,name:this.v3?this.yeniAd(city?CITIES3:TOWNS3,r):city?r.pick(CITIES.filter(c=>c!==this.towns[0]?.name)):r.pick(TOWNS)};this.towns.push(t);this.planTown(t)}
      this.nextTown=s+len+r.range(2600,5200);
    }
    while(this.nextTunnel<to+3000){const s=this.nextTunnel,len=r.range(180,420);
      if(!this.near(this.towns,s,len,350)&&s<this.home-1500)this.tunnels.push({s0:s,s1:s+len});this.nextTunnel=s+r.range(5200,9500)}
    // rampa: kıvrılarak tırmanıp inen geçit
    while(this.nextHill<to+1800){const s=this.nextHill,len=this.rj.range(880,1120),far=(l,m)=>!this.near(l,s,len,m);
      if(!(far(this.towns,130)&&far(this.juncs,150)&&far(this.tunnels,120)&&far(this.stations,230)&&far(this.stops,230))){this.nextHill+=40;continue}
      if(s+len<this.home-1500)this.hills.push({s0:s,s1:s+len,top:s+len*.52,up:this.rj.range(.088,.112),dn:this.rj.range(.082,.108)});this.nextHill=s+len+this.rj.range(2900,5400)}
    while(this.nextDirt<to+1800){const s=this.nextDirt,len=this.rj.range(220,360),l=this.lanesAt(s);if(l[0]!==1||l[1]!==1||this.laneBusy(s+len/2,len/2)||[this.towns,this.juncs,this.tunnels,this.stations,this.stops,this.hills].some(q=>this.near(q,s,len,150))){this.nextDirt+=60;continue}
      if(s<this.home-2500)this.surfs.push({s0:s,s1:s+len,k:'dirt',work:1});this.nextDirt=s+this.rj.range(8000,14000)}
    while(this.nextStation<to+2500){let s=this.nextStation,k=0;
      while(k++<30&&(this.near(this.tunnels,s,150,160)||this.laneBusy(s,200)||this.inCity(s,150)||this.near(this.juncs,s,128,170)||this.near(this.hills,s,128,240)))s+=120;
      s=Math.round(s/DS)*DS;if(s<this.home-600)this.stations.push({s0:s,s1:s+128});this.nextStation=s+r.range(5200,8200)}
    if(!this.homeDone&&this.home<to+2500){this.homeDone=true;const s=this.homeS;this.homePad={s0:s-12,s1:s+12};this.towns.push({s0:s-600,s1:s+130,city:false,name:this.town||'Ev',isHome:true})}
    if(this.v3)this.planEk(to);this.planStops(to);
  }
  // aynı ad, liste bitene kadar bir daha verilmez
  yeniAd(L,r){const u=this.adlar||=new Set([this.town,this.towns[0]?.name]);let k=L.filter(a=>!u.has(a));if(!k.length){L.forEach(a=>u.delete(a));k=L}const a=r.pick(k);u.add(a);return a}
  // köy yolu ayrımı, demiryolu geçidi ve üst geçit sırayla; ardından yol kenarı temaları
  planEk(to){const r=this.rv,D=v=>Math.round(v/DS)*DS;
    while(this.nextEk<to+1800){const s=D(this.nextEk),k=['koy','ray','ust'][this.ekSay%3],far=(l,m)=>!this.near(l,s,0,m),b=this.lanesAt(s),yol=k==='ust'||b[0]===1&&b[1]===1&&!this.laneBusy(s,60);
      if(!(yol&&far(this.towns,150)&&far(this.juncs,200)&&far(this.tunnels,180)&&far(this.stations,175)&&far(this.stops,150)&&far(this.hills,155)&&far(this.surfs,90)&&far(this.ustler,200)&&this.weight(s,'coast')<.35&&this.weight(s,'mountain')<.55)){this.nextEk+=40;continue}
      if(s<this.home-2200){if(k==='ust')this.ustler.push({s,s0:s-8,s1:s+8,ray:r.chance(.4)});
        else{const j={s,hw:12,s0:s-12,s1:s+12,aw:4,len:k==='ray'?104:78,[k]:true,yan:k==='koy'?r.pick([1,-1]):0,id:this.lights.length,off:r.int(0,150)};if(k==='ray')this.lights.push(j);this.juncs.push(j)}}
      this.ekSay++;this.nextEk=s+r.range(1300,2600)}
    while(this.nextTema<to+1800){const s=this.nextTema,len=r.range(320,620),b=this.biomeAt(s+len/2),B=b.t>.5?b.b:b.a;
      if([this.towns,this.tunnels,this.hills].some(l=>this.near(l,s,len,70))){this.nextTema+=80;continue}
      const k=r.pick({farm:['aycicek','bag','zeytin','cinar','turbin'],forest:['cinar','cinar','sanayi'],autumn:['cinar','bag','sanayi'],coast:['zeytin','bag','turbin'],mountain:['bogaz','turbin','bogaz']}[B].filter(q=>q!==this.temalar.at(-1)?.k));
      if(s<this.home-1200)this.temalar.push({s0:s,s1:s+len,k});this.nextTema=s+len+r.range(500,1700)}}
  temaAt(s){return this.temalar.find(t=>s>=t.s0&&s<t.s1)?.k}
  // yolun yaşı: -1 yeni dökülmüş koyu, 1 eski, solmuş ve yamalı
  yas(s){return this.v3?clamp(noise(s/1500,this.sideSeed*3+7)*2.4,-1,1):0}
  // kavşaklar: s eksendeki yer, hw boyuna yarı uzunluk, aw/len yan yolun yarı eni ve boyu
  // yol bozuklukları: 200 m'lik dilim başına çukurlar ve kasaba girişinde tümsek; yalnız tohuma bağlı
  rough(k){this.rq||=new Map();let o=this.rq.get(k);if(o)return o;const s0=k*200,at=s=>this.pts[Math.round(s/DS)];if(s0<0||!at(s0+200))return{holes:[]};o={holes:[]};
    const free=(s,m)=>s>1500&&s<this.home-150&&![this.juncs,this.stations,this.stops,this.bridges,this.tunnels].some(l=>this.near(l,s,0,m));
    for(const t of this.towns)if(!t.city)for(const s of[t.s0+100,t.s1-(t.isHome?330:100)]){const q=Math.round(s/DS)*DS,p=at(q);if(q>=s0&&q<s0+200&&p&&p.sh<.05&&p.R===1&&p.L===1&&free(q,45))o.hump=q}
    const r=rng((this.seed^k*7919)>>>0);r();if(r()<.3)for(let i=0,n=r.int(2,5),s=s0+30+r()*110;i<n;i++){s+=r()*9;const p=at(s),d=r.chance(.65)?W*(.25+r()*.5):-W*(.25+r()*.5);if(p&&p.sh<.05&&p.R>=1&&p.L>=1&&!p.dirt&&!p.cob&&free(s,30)&&Math.abs(s-(o.hump??-99))>12)o.holes.push({s,d,r:.3+r()*.32})}
    this.rq.set(k,o);return o}
  dent(s,d){const o=this.rough(Math.floor(s/200));if(o.hump){const u=Math.abs(s-o.hump);if(u<1.3&&Math.abs(d)<W+.6)return .085*(1+Math.cos(u/1.3*Math.PI))/2}for(const h of o.holes){const e=Math.hypot(s-h.s,d-h.d)/h.r;if(e<1)return-.075*(1-e*e)}return 0}
  // şehirlerin dokusu sırayla değişir (js/town.js block)
  theme(s){return(this.seed+this.towns.filter(t=>t.city&&t.s0<s).length)%3}
  addLight(s){const l={id:this.lights.length,s,hw:12,off:this.rj.int(0,41),s0:s-12,s1:s+12,aw:4,len:78};this.lights.push(l);this.juncs.push(l)}
  planTown(t){const r=this.rj,D=v=>Math.round(v/DS)*DS,ok=(s,m)=>s<this.home-1800&&!this.laneBusy(s,m)&&this.weight(s,'coast')<.4&&this.weight(s,'mountain')<.6&&!this.near(this.juncs,s,0,150)&&!this.near(this.stations,s,0,120)&&!this.near(this.stops,s,0,120)&&!this.near(this.hills,s,0,150)&&!this.near(this.tunnels,s,0,220);
    const first=!this.rings.length;if(first||r.chance(.85))for(let k=0;k<(first?40:16);k++){const s=D(t.s0-70+(k%2?-1:1)*k*16);if(ok(s,60)&&!(this.v3&&this.near(this.ustler,s,0,190))){const K=this.v3?[7.4,10,13.4][(this.rings.length+this.seed)%3]:10,g={s,K,yan:this.v3&&this.rings.length%4===1?r.pick([1,-1]):0,r:K-1.7,ring:true,id:this.rings.length,s0:s-36,s1:s+36,aw:4,len:78};this.rings.push(g);this.juncs.push(g);break}}
    for(const u of t.city?[.36,.74]:r.chance(.45)?[.6]:[]){const s=D(t.s0+(t.s1-t.s0)*u);if(ok(s,40))this.addLight(s)}
    const one=s=>{const l=this.lanesAt(s);return l[0]===1&&l[1]===1};if(!t.city&&r.chance(.6)&&one(t.s0)&&one(t.s1)&&!this.lanePlan.some(l=>l.s>t.s0-220&&l.s<t.s1))this.surfs.push({s0:t.s0+50,s1:t.s1-50,k:'cob'})}
  // ışık: ana yol 22 sn yeşil, 3 sarı, 17 kırmızı
  // her ışığın süresi farklı: kırmızı hep 17 sn, yeşil 14-34 sn
  phase(l,t){const p=[42,54,34,48][l.id%4];return(t+l.off)%p-(p-42)}
  // tren geçidi: 170 sn'de bir 27 sn kapanır
  light(l,t){if(l.ray){const u=this.tren(l,t);return u<-3?'g':u<0?'y':'r'}const u=this.phase(l,t);return u<22?'g':u<25?'y':'r'}
  tren(l,t){return(t+l.off)%170-143}
  // şerit eksenlerinin dışa kayması (m): refüj + dönel kavşak
  medAt(s){let m=0;for(const q of this.medians)if(s>q.s0&&s<q.s1)m=Math.max(m,1.5*smooth(q.s0,q.s0+110,s)*(1-smooth(q.s1-110,q.s1,s)));return m}
  shift(s){let m=this.medAt(s);for(const g of this.rings){const a=Math.abs(s-g.s);if(a<36)m+=(g.K||10)*(1-smooth(0,36,a))}return m}
  surfAt(s,k){let v=0;for(const q of this.surfs)if(q.k===k&&s>q.s0-9&&s<q.s1+9)v=Math.max(v,smooth(q.s0-8,q.s0,s)*(1-smooth(q.s1,q.s1+8,s)));return v}
  hillAt(s){return this.hills.find(q=>s>=q.s0&&s<q.s1)}
  // kavşak yan yolu çerçevesi: u yol boyunca, v sağa
  arm(j,x,z){const X=x-j.x,Z=z-j.z,S=Math.sin(j.h),C=Math.cos(j.h);return{u:X*S+Z*C,v:-X*C+Z*S}}
  // yol üstü durakları (ayrı rastgele dizi): her turda her tür bir kez, market iki kez gelir
  planStops(to){const r=this.rs;while(this.nextStop<Math.min(to+2000,this.home-1000)){const s=Math.round(this.nextStop/DS)*DS,len=56;
      if(this.near(this.stations,s,len,300)||this.near(this.tunnels,s,len,200)||this.inCity(s,130)||this.near(this.juncs,s,len,140)||this.near(this.hills,s,len,170)||this.near(this.surfs,s,len,60)||this.laneBusy(s,200)){this.nextStop+=40;continue}
      const last=this.stops.at(-1)?.type;if(!this.stopBag.length){const b=['market','rest','bakery','cafe','mechanic','pharmacy','view','florist'];for(let i=7;i>0;i--){const j=r.int(0,i);[b[i],b[j]]=[b[j],b[i]]}b.splice(r.int(5,8),0,'market');this.stopBag=b}
      const B=this.stopBag,v=B.indexOf('view');let i=v>=0&&this.scenic(s)?v:B.findIndex(t=>t!==last&&(t!=='view'||B.length===1));if(i<0)i=0;let type=B.splice(i,1)[0];
      if(this.v3){const y=this.stops.findLast(t=>t.type==='view');if(this.scenic(s)&&s-(y?.s1||0)>6500)type='view';else if(type==='view')type=last==='rest'?'cafe':'rest'} // teras yalnız manzaralı yerde, orada da daha sık
      this.stops.push({type,s0:s,s1:s+len,name:this.v3&&EK[type]?this.yeniAd([...STOPS[type],...EK[type]],r):r.pick(STOPS[type]),pad:type==='view'?17:19.4});this.nextStop=s+r.range(1350,1900)}}
  // sağda deniz ya da vadi var mı
  scenic(s){return this.weight(s,'coast')>.7&&this.sideSeed%2<1||this.weight(s,'mountain')>.6&&noise(s/900,this.sideSeed)<-.08}
  // yol kenarında yükselen kaya duvarının boyu (metre): dağda yamaç, kıyıda kara tarafı
  cliff(p){if(this.v3&&this.temaAt(p.s)==='bogaz'&&!this.near(this.juncs,p.s,0,40)&&p.pad<.05){const t=this.temalar.find(q=>p.s>=q.s0&&p.s<q.s1),w=smooth(t.s0,t.s0+70,p.s)*(1-smooth(t.s1-70,t.s1,p.s));p.cr=w*(7+noise(p.s/45,3)*3.5);p.cl=w*(7+noise(p.s/45,9)*3.5);return}if(this.near(this.tunnels,p.s,0,60)||this.near(this.juncs,p.s,0,40))return;for(const right of[true,false]){const sea=right===(this.sideSeed%2<1),up=(right?1:-1)*(p.side>=0?1:-1)>0,w=Math.max(up?p.mt*smooth(.04,.2,Math.abs(p.side)):0,sea?0:p.coast*.95)*(1-smooth(.05,.25,p.urban))*(right?1-smooth(0,.3,p.pad):1)*smooth(.6,1,right?p.R:p.L);
      p[right?'cr':'cl']=clamp(noise(p.s/150+(right?0:50),4)*1.7+.5)*w*(6.5+7*(noise(p.s/80,8)*.5+.5))}}
  near(list,s,len,m){return list.some(t=>s<t.s1+m&&s+len>t.s0-m)}
  inCity(s,m){return this.towns.some(t=>t.city&&s>t.s0-m&&s<t.s1+m)}
  laneBusy(s,m){return this.lanePlan.some(l=>l.s>s-m-220&&l.s<s+m+100)||this.lanesAt(s)[0]<1||this.lanesAt(s+m)[0]<1}
  lanesAt(s){const P=this.lanePlan;let i=P.length-1;while(i>0&&P[i].s>s)i--;const a=P[Math.max(0,i-1)],b=P[i];const t=i?smooth(0,220,s-b.s):1;return[lerp(a.R,b.R,t),lerp(a.L,b.L,t)]}
  biomeAt(s){const P=this.biomePlan;let i=P.length-1;while(i>0&&P[i].s>s)i--;return{a:P[Math.max(0,i-1)].b,b:P[i].b,t:i?smooth(0,500,s-P[i].s):1}}
  weight(s,name){const q=this.biomeAt(s);return(q.a===name?1-q.t:0)+(q.b===name?q.t:0)}
  urbanAt(s){let u=0;for(const t of this.towns)u=Math.max(u,smooth(t.s0-60,t.s0+60,s)*(1-smooth(t.s1-60,t.s1+60,s))*(t.city?1:.6));return u}
  // --- viraj planı: hedef açıya giden, yumuşak giriş-çıkışlı yaylar ---
  nextCurve(s){
    const r=this.r,hill=this.near(this.hills,s,60,0),mt=hill?1:this.weight(s,'mountain'),calm=this.urbanAt(s+120)>.3||this.near(this.tunnels,s,250,40)||this.near(this.stations,s,150,90)||this.near(this.stops,s,150,90)||(this.homePad&&Math.abs(s-this.home)<250)||this.lanesAt(s+80)[0]<.9;
    const multi=this.lanesAt(s+60)[0]>1.5;let R,lim=.95;
    const k=r();
    if(calm){R=r.range(300,650);lim=.5}
    else if(hill)R=multi?r.range(190,260):r.range(95,140); // yarıçaplar: tabeladaki hızda yanal ivme 5 m/sn² altında kalır
    else if(multi){R=r.range(190,420)}
    else if(k<.17+mt*.25)R=r.range(126,160);else if(k<.55+mt*.2)R=r.range(130,210);else R=r.range(190,480);
    let ht=r.range(-lim,lim);const min=R<60?.8:R<200?.4:.2;
    const fir=hill&&this.v3&&!multi&&this.hills.findIndex(q=>s>=q.s0-60&&s<q.s1)%2===0;if(fir)R=r.range(52,66); // dağ geçidinde arka arkaya keskin virajlar
    if(hill)ht=fir?-Math.sign(this.h||1)*r.range(.85,1):-Math.sign(this.h||1)*r.range(.45,.95);
    if(Math.abs(ht-this.h)<min)ht=this.h>0?this.h-min-r()*.3:this.h+min+r()*.3;
    ht=clamp(ht,-1,1);
    const dh=ht-this.h,sgn=Math.sign(dh),ramp=R<60?22:R<200?44:80;let kap=1/R,hold=Math.abs(dh)/kap-ramp;
    if(hold<0){hold=0;kap=Math.abs(dh)/ramp}
    this.curveQ.push({ramp,hold,kap:kap*sgn,p:0,len:2*ramp+hold});
    if(1/kap<215&&Math.abs(dh)>.3&&!calm)this.signs.push({s:s-110,type:'curve',left:sgn>0},{s,type:'chevron',left:sgn>0,len:2*ramp+hold,both:1});
    this.straightFor=fir?r.range(4,16):hill?r.range(6,34):r.chance(.4)?r.range(8,30):r.range(40,calm?240:120+(1-mt)*110);
  }
  curvStep(s){
    if(!this.curveQ.length){this.straightFor-=DS;if(this.straightFor>0)return 0;this.nextCurve(s)}
    const c=this.curveQ[0];c.p+=DS;const p=c.p-DS/2;const k=c.kap*clamp(Math.min(p,c.len-p)/c.ramp);if(c.p>=c.len)this.curveQ.shift();return k;
  }
  // sabit 1 km'lik bloklarla üretilir: aynı tohum, çağrı sırası ne olursa olsun aynı yolu verir
  ensure(s){while(this.pts.length*DS<=s+DS*2)this.block((Math.floor(this.pts.length*DS/1000)+1)*1000)}
  block(end){
    this.plan(end+1500);
    while(this.pts.length*DS<end){
      const i=this.pts.length,S=i*DS,r=this.r;
      const calm=1-smooth(this.homeS-220,this.homeS-130,S),k=this.curvStep(S)*calm*(this.stops[0]?.type==='parking'?smooth(110,170,Math.abs(S-LOT)):1)*this.juncs.reduce((m,j)=>m*smooth(j.s1-j.s+8,j.s1-j.s+52,Math.abs(S-j.s)),1),hl=this.hillAt(S);this.h+=k*DS;
      const co=this.weight(S+700,'coast'),mt=this.weight(S+200,'mountain'),ur=this.urbanAt(S+100),flat=Math.max(ur*.8,this.near(this.stations,S,0,120)?1:0,this.homePad&&Math.abs(S-this.home)<200?1:0);
      if((this.gradeLeft-=DS)<=0){this.gradeLeft=r.range(150,420);const tgt=co>.4?17:30+mt*50+noise(S/2300,3)*22;
        this.gradeT=clamp((tgt-this.y)/700,-.075,.075)+r.range(-1,1)*(co>.4?.012:.045+mt*.035);this.gradeT=clamp(this.gradeT,-.095,.095)}
      if(hl)this.gradeT=S<hl.top?hl.up*(this.y>60?.6:1):-hl.dn;
      let gt=this.near(this.stops,S,230,20)||this.near(this.stations,S,230,20)||this.near(this.juncs,S,210,30)?0:this.gradeT*(1-flat*.9);if(this.y<6.5&&gt<0)gt=.01;
      this.grade+=clamp(gt-this.grade,-.0023,.0023);this.y+=this.grade*DS*calm;if(this.y<5.5)this.y=5.5;
      const[R,L]=this.lanesAt(S);
      let pad=0;for(const p of this.stops)if(S>p.s0-100&&S<p.s1+60)pad=Math.max(pad,p.pad*smooth(p.s0-(p.ext||0)-28,p.s0-(p.ext||0),S)*(1-smooth(p.s1,p.s1+28,S)));for(const p of this.stations)if(S>p.s0-60&&S<p.s1+60)pad=Math.max(pad,20*smooth(p.s0-32,p.s0,S)*(1-smooth(p.s1,p.s1+32,S)));
      if(this.homePad)pad=Math.max(pad,13*smooth(this.homePad.s0-12,this.homePad.s0,S)*(1-smooth(this.homePad.s1,this.homePad.s1+12,S)));
      const tun=this.tunnels.some(t=>S>=t.s0&&S<=t.s1);
      const side=noise(S/900,this.sideSeed),q=this.biomeAt(S),wild=1-smooth(this.homeS-800,this.homeS-350,S),over=S>this.end,sh=over?0:this.shift(S),j=this.juncs.find(q=>Math.abs(S-q.s)<=64);if(j&&j.s===S)Object.assign(j,{x:this.x,y:this.y,z:this.z,h:this.h}); // ev düzlükte: deniz ve yamaç uzakta kalır
      this.pts.push({s:S,x:this.x,y:this.y,z:this.z,h:this.h,k,g:this.grade,R,L,sh,med:this.medAt(S),j,dirt:this.surfAt(S,'dirt'),cob:this.surfAt(S,'cob'),hr:over?.5:R*W+SHOULDER+sh,hl:over?.5:L*W+SHOULDER+sh,pad,tun,urban:this.urbanAt(S),side,q,coast:this.weight(S,'coast')*wild,mt:Math.max(this.weight(S,'mountain')*wild,...this.hills.map(q=>.8*smooth(q.s0-60,q.s0+140,S)*(1-smooth(q.s1-140,q.s1+60,S)))),farm:this.weight(S,'farm'),br:0,low:0,cl:0,cr:0});this.cliff(this.pts.at(-1));
      this.x+=Math.sin(this.h)*DS;this.z+=Math.cos(this.h)*DS;
    }
    this.planBridges();this.planEvents();
  }
  // viyadükler: kıyıda ya da vadide, altı boşalan yol parçaları
  planBridges(){const P=this.pts,r=this.rb,end=P.length*DS-420;
    while(this.nextBridge<end-300){const s=Math.round(this.nextBridge/DS)*DS,len=32*r.int(3,7),a=P[s/DS],b=P[(s+len)/DS],sea=a.coast>.75&&b.coast>.75,far=l=>!this.near(l,s,len,170);
      if(!(s+len<this.home-700&&far(this.stations)&&far(this.stops)&&far(this.towns)&&far(this.juncs)&&far(this.ustler)&&far(this.surfs)&&far(this.tunnels)&&Math.min(a.y,b.y)>(sea?9.5:19)&&(sea||a.mt>.4||r.chance(.12)))){this.nextBridge+=140;continue}
      this.bridges.push({s0:s,s1:s+len,tip:this.v3?this.bridges.length%3:0});for(let i=s/DS-12;i<=(s+len)/DS+12;i++){const p=P[i],o=Math.max(s-p.s,p.s-s-len);if(o<=0){p.bd=true;p.br=smooth(0,14,-o);p.low=sea?-3.4:p.y-15}p.cl*=smooth(4,44,o);p.cr*=smooth(4,44,o)}
      this.nextBridge=s+len+r.range(1300,2800)}}
  planEvents(){
    const r=this.re,end=this.pts.length*DS-900;
    while(this.nextEvent<end){
      const s=this.nextEvent,p=this.pts[Math.round(s/DS)];
      let ok=!this.near(this.stations,s,140,260)&&!this.near(this.stops,s,140,170)&&!this.near(this.tunnels,s,140,200)&&!this.near(this.bridges,s,60,60)&&!this.near(this.juncs,s,140,190)&&!this.near(this.surfs,s,100,60)&&!this.laneBusy(s,300)&&s<this.home-900;
      for(let q=-10;q<45&&ok;q++)if(Math.abs(this.pts[Math.round(s/DS)+q].k)>1/80)ok=false;
      if(!ok){this.nextEvent+=40;continue}
      let type=r.pick(p.mt>.5?['rock','rock','crash','works','collapse','breakdown','police','animal']:p.farm>.5?['animal','animal','crash','works','breakdown','police','collapse']:p.urban>.3?['works','breakdown','crash','police']:['crash','crash','tree','tree','breakdown','animal','police','works','collapse']);
      const dir=r.chance(.72)?1:-1,up=dir*(p.side>=0?1:-1)>0;
      // yan tarafı korkuluk ya da kaya olan yerde kenara park edilmez, ağaç devrilmez
      if((type==='police'||type==='tree')&&(p.coast>.7&&(dir>0)===(this.sideSeed%2<1)||p.mt>.5&&!up||(dir>0?p.cr:p.cl)>.8))type=p.mt>.5||p.cr+p.cl>2?'rock':'breakdown';
      if(type==='crash'){if(s<this.crashAt)type=p.urban>.3?'works':r.pick(['breakdown','police','animal']);else this.crashAt=s+r.range(34000,46000)} // kaza sahnesi seyrek
      if(type==='police'&&this.events.at(-1)?.type==='police')type='breakdown';
      const n=Math.round(dir>0?p.R:p.L),lane=type==='collapse'&&n>1?r.int(0,n-1):n-1;
      const len=type==='works'?r.range(60,110):type==='collapse'?16:type==='rock'?14:type==='tree'?10:type==='crash'?30:type==='police'?26:type==='breakdown'?20:24;
      const e={type,s0:s,s1:s+len,dir,lane,n,light:n===1&&(type==='works'||type==='collapse'),id:this.events.length};this.events.push(e);
      const a=dir>0?s:s+len;
      for(const m of[260,130])this.signs.push({s:a-dir*m,type,dir,dist:m});
      if(n===1&&type!=='animal'&&type!=='police')this.signs.push({s:(dir>0?s+len:s)+dir*150,type,dir:-dir,dist:150});
      this.nextEvent=s+len+(this.seed<1e9?r.range(1500,3000):r.range(800,1800)); // 1e9 altı tohum eski kayıttır: yolu değişmez
    }
  }
  // --- sorgular ---
  at(s,o={}){this.ensure(s);const f=clamp(s/DS,0,this.pts.length-2),i=Math.floor(f),t=f-i,a=this.pts[i],b=this.pts[i+1];
    o.x=lerp(a.x,b.x,t);o.y=lerp(a.y,b.y,t);o.z=lerp(a.z,b.z,t);o.h=lerp(a.h,b.h,t);o.k=lerp(a.k,b.k,t);o.g=a.g;o.R=lerp(a.R,b.R,t);o.L=lerp(a.L,b.L,t);o.hr=lerp(a.hr,b.hr,t);o.hl=lerp(a.hl,b.hl,t);o.pad=lerp(a.pad,b.pad,t);o.tun=a.tun;o.urban=a.urban;o.dirt=lerp(a.dirt,b.dirt,t);o.cob=lerp(a.cob,b.cob,t);o.p=a;return o}
  pose(s,d,o={}){this.at(s,o);o.x-=Math.cos(o.h)*d;o.z+=Math.sin(o.h)*d;return o}
  // en yakın nokta; hint = önceki s
  project(x,z,hint,span=24){
    this.ensure(hint+400);const P=this.pts;let bi=0,bd=1e18;const c=Math.round(hint/DS);
    for(let i=Math.max(0,c-span);i<=Math.min(P.length-2,c+span);i++){const dx=x-P[i].x,dz=z-P[i].z,q=dx*dx+dz*dz;if(q<bd){bd=q;bi=i}}
    let best=null;
    for(const i of[bi-1,bi]){if(i<0)continue;const a=P[i],b=P[i+1],ex=b.x-a.x,ez=b.z-a.z,t=clamp(((x-a.x)*ex+(z-a.z)*ez)/(ex*ex+ez*ez));
      const px=a.x+ex*t,pz=a.z+ez*t,q=Math.hypot(x-px,z-pz);if(!best||q<best.q){const h=lerp(a.h,b.h,t);best={q,s:(i+t)*DS,d:(x-px)*-Math.cos(h)+(z-pz)*Math.sin(h)}}}
    return best;
  }
  limitAt(s){const p=this.pts[clamp(Math.round(s/DS),0,this.pts.length-1)];return p.urban>.3||p.R<.9||p.dirt>.5||p.j?50:this.v3&&Math.abs(p.k)>1/90?40:p.R>1.6&&Math.abs(p.k)<1/128?110:p.mt>.6?70:90}
  laneD(dir,i,n){return n<.9?0:dir*(i+.5)*W}
}
// yan yolun ağzı: ana yol kenarından o metre içeride yarı en (4 m yarıçaplı köşe)
export const mouthW=o=>o>=4?4:8-Math.sqrt(Math.max(0,16-(4-o)**2));
// --- arazi yüksekliği: yol kotuna yakın, uzaklaştıkça doğal ---
export function terrainY(road,x,z,dist,p){ // dist: işaretli uzaklık (sağ +), p: en yakın yol örneği
  const a=Math.abs(dist),right=dist>0,edge=right?p.hr+p.pad+11*smooth(16,20,p.pad):p.hl; // benzinlikte market arkası da düz kalır
  const wild=(1-p.urban*.85);
  let n=noise(x/160,z/160)*7+noise(x/47,z/47)*2.2;
  n*=wild*(p.farm>0?1-p.farm*.65:1);
  const sideUp=(right?1:-1)*(p.side>=0?1:-1);
  const rid=Math.max(0,noise(x/420+9,z/420)*.6+noise(x/170,z/170-5)*.3+.35);
  let up=rid*smooth(50,520,a)*(38+p.mt*150)*(p.urban>.3?.7:1);
  let slope=p.mt*sideUp*clamp(a-edge-4,0,160)*(sideUp>0?.42:.3)*Math.min(1,Math.abs(p.side)*4);
  let far=p.y+n+up+slope;
  const sea=p.coast*(right===(road.sideSeed%2<1)?1:0);
  if(sea>0)far=lerp(far,-9+noise(x/60,z/60)*1.5,sea*smooth(edge+5,edge+46,a));
  else far=Math.max(far,3);
  const blend=smooth(edge+3,edge+(sea>.5?12:p.mt>.5?26:46),a);
  const c=right?p.cr:p.cl;let y=lerp(p.y-.55,far,blend);if(c>.3)y+=c*smooth(edge+2.6,edge+6.5,a)*(1-smooth(70,240,a)*.7);
  if(p.br>0){const low=p.low+noise(x/19,z/19)*3.6+noise(x/7,z/7);y=lerp(y,Math.min(y,low),p.br*(1-smooth(edge+16,edge+62,a)))}
  if(p.j){const j=p.j,q=road.arm(j,x,z);y=lerp(y,j.y-.12,(1-smooth(j.aw+18,j.aw+42,Math.abs(q.u)))*(1-smooth(j.len+34,j.len+90,Math.abs(q.v)))*smooth(edge-1,edge+3,a))} // yan yollar düzlükte
  // evin bahçesi düz, yolun bittiği yerin ardı ağaçlık sırt
  if(p.s>road.homeS-90){y=lerp(y,p.y-.06,smooth(road.homeS-80,road.homeS-50,p.s)*(1-smooth(40,75,a)));y+=smooth(road.end+3,road.end+70,p.s)*(9+n)}
  return y;
}
// taşıtların bastığı zemin; raw: alçak bordürler sayılmaz
export function groundY(road,x,z,pr,raw){if(road.net)return road.gy(x,z,pr,raw);const y=baseY(road,x,z,pr,raw)+(road.dent?road.dent(pr.s,pr.d):0);return raw||!road.low?y:road.low(x,z,y+(road.karY?.(pr.s,pr.d)||0),pr.s)}
function baseY(road,x,z,pr,raw){
  const p=road.at(pr.s),e=pr.d>0?p.hr+p.pad:p.hl,o=Math.abs(pr.d)-e;
  if(o<=0||p.tun&&o<1)return p.y;const tep=road.tepe&&road.tunnels.some(t=>pr.s>t.s0-160&&pr.s<t.s1+160);if(p.tun)return tep?road.tepe(x,z,{...p.p,y:p.y},pr.d):p.y;
  const j=p.p.j;if(j){const a=road.arm(j,x,z),v=Math.abs(a.v);if(v<j.len+8&&Math.abs(a.u)<mouthW(o)+.5)return j.y}
  const pv=p.urban>.5&&!p.p.bd&&(pr.d<0||p.pad<.1);if(pv&&o<3)return p.y+(raw?0:.14*smooth(0,.25,o)); // kaldırım
  const q={...p.p,y:p.y,hr:p.hr,hl:p.hl,pad:p.pad};let t=tep?road.tepe(x,z,q,pr.d):terrainY(road,x,z,pr.d,q);if(road.deck)t=road.deck(x,z,t);const f=pv?o-3:o;return f<2.4?lerp(p.y+(pv&&!raw?.14:0),t,smooth(0,2.4,f)):t;
}
