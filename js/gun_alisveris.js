// Alışveriş günü: annemin listesi, pazar yeri ve çay bahçesinde bekleyen eski arkadaş (sürprizi annesinin doğum günü)
import {V} from './geo.js';
import {DS} from './road.js';
import {SITES} from './sokak.js';
import {ITEMS} from './cargo.js';
const PI=Math.PI,WOOD='#8a6241',WOOD2='#a67a50',EV=['groceries','eggs','oranges','bread','honey','medicine'];
const uz=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// durağın yerel noktası (stops.js ekseni: eksi z dükkâna doğru)
const yerel=(d,tur,x,z)=>{const N=d.g.road,s=N.stops.find(t=>t.type===tur),m=(s.s0+s.s1)/2,w=N.pose(m,N.pts[Math.round(m/DS)].hr,{}),h=w.h+PI/2,c=Math.cos(h),n=Math.sin(h);return{x:w.x+c*x+n*z,z:w.z-n*x+c*z,h}};
const pazar=(x,z)=>({x:SITES.pazar.x+x,z:SITES.pazar.z+z}); // h=0
const bagajda=(d,id)=>d.g.cargo.list.some(b=>b.id===id),elde=d=>d.g.walk.held?.id;
const arka=d=>{const c=d.g.car;return{x:c.x-Math.sin(c.h)*2.9,z:c.z-Math.cos(c.h)*2.9,yaya:1,r:1.2,ad:'Bagaj'}};
const suruyor=d=>d.g.walk.mode==='drive';
// ok yalnız hedef değişince kurulur
const ok=(d,k,yer,o)=>{if(d.okK!==k){d.okK=k;d.hedefle(yer,o)}};
const bir=(d,k,f)=>{if(!d.data[k]){d.data[k]=1;f()}};
// para biterse annem yollar, kasada kilitlenme olmaz
const cep=d=>{const w=d.g.wallet;if(w.tl-w.debt<500){w.tl=w.debt+1000;d.g.audio?.play('coin',.6);d.mesaj('Annem','Hesabına biraz para attım, kasada mahcup olma')}};
const tamam=(d,ids)=>ids.every(id=>bagajda(d,id));
// alışveriş adımı: arabayla var, içeri yürü, al, bagaja koy
const alis=(d,tur,kapi,ids)=>{cep(d);const p=d.yon.p,yakin=uz(kapi,p)<45;
  if(ids.includes(elde(d)))ok(d,'bagaj',arka(d));else if(yakin&&(p.foot||d.g.car.v<.8||d.okK==='kapi'))ok(d,'kapi',{...kapi,yaya:1,r:1.4});else ok(d,'yol',tur);
  return tamam(d,ids)&&!d.g.wallet.debt};
const metin=(ids,t)=>d=>ids.includes(elde(d))?'Bagaja koy':d.g.wallet.debt&&tamam(d,ids)?'Kasada öde':typeof t==='function'?t(d):t;
const yaklasti=(d,p,r)=>d.yon.p.foot&&uz(p,d.yon.p)<r;
const ode=(d,n)=>{d.g.wallet.pay(n);d.g.audio?.play('coin',.6);d.g.toast?.('−'+n+' TL',1.8)};
// kişiyi noktaya yürütür; her karede çağrılır, varınca true. busy: oyuncu yolunda dursa da takılmaz
const yuru=(p,x,z)=>{const o=p.o,P=o.G.position,D=Math.hypot(x-P.x,z-P.z);if(D<.35){o.pose='stand';o.busy=0;return true}if(o.pose!=='walk')Object.assign(o,{busy:1,pose:'walk',x:P.x,z:P.z,h:Math.atan2(x-P.x,z-P.z),len:D+1,dir:1,yaw:o.G.rotation.y});return false};
const arkadas=(d,x,z,h,pose)=>d.kisi({x,z,h,pose,kind:'arkadas',ad:'Arkadaşın'});
const binsin=d=>{if(!d.yan&&suruyor(d))d.yolcu('arkadas')};
const kalk=d=>{d.oturdu=0;d.g.walk.frozen=false};
// arkadaşın arabası: cebin ağzında kalmış, sonra son boş yere itilir
const YER=[7.05,-2.9,-7],araba=(d,k)=>{const q=yerel(d,'cafe',YER[0],YER[1]+(YER[2]-YER[1])*k);d.oto.tasi(q.x,q.z,q.h+PI)};
// arkadaşın annesinin evi: Okul Sokağı'na en yakın bahçeli ev
const ev=d=>{if(d.evi)return d.evi;const L=d.g.world.lots.filter(o=>!o.city&&!o.mq),o=L.reduce((a,b)=>uz(a,{x:170,z:200})<uz(b,{x:170,z:200})?a:b),at=(x,z)=>({x:o.x+Math.cos(o.h)*x+Math.sin(o.h)*z,z:o.z-Math.sin(o.h)*x+Math.cos(o.h)*z}),N=d.g.road,q=N.project(o.x,o.z),y=N.pose(q.s,Math.sign(q.d)*(N.at(q.s,{}).hr-1.2),{});
  return d.evi={at,on:o.b.d/2,h:o.h,y:d.zemin(o.x,o.z),yol:{x:y.x,z:y.z,ad:'Arkadaşının evi',r:13}}};

// --- pazar yeri ---
const tente=(k,x,z,e,cl)=>{const n=9,w=4.4/n,a=x-e*1.75,b=x+e*1.75;for(const q of[a,b])for(const s of[-2.1,2.1]){const h=q===a?2.65:2.15;k.b(q,0,z+s,.07,h,.07,WOOD);k.post(q,z+s,.08)}
  for(let i=0;i<n;i++){const s=z-2.2+i*w,q=[V(a-e*.25,2.68,s),V(a-e*.25,2.68,s+w),V(b+e*.2,2.12,s+w),V(b+e*.2,2.12,s)],f=[V(a-e*.25,2.68,s),V(a-e*.25,2.68,s+w),V(a-e*.27,2.42,s+w),V(a-e*.27,2.42,s)],c=i%2?'#f4efe2':cl;for(const y of[-9,9]){k.S.quad(...q,c,0,V(x,2.4+y,s));k.S.quad(...f,c,0,V(a+y,2.5,s))}}};
const kasa=(k,x,y,z,cl,r=.085)=>{k.b(x,y,z,.86,.16,.86,WOOD2);k.b(x,y+.161,z,.78,.02,.78,cl);for(let i=0;i<4;i++)for(let j=0;j<4;j++)k.S.blob(x-.28+i*.187,y+.2+(i%3&&j%3?.07:0),z-.28+j*.187,r,r*.92,r,cl,1,.05)};
// e: tezgâhın geçide göre yanı (+1 / -1); m: dört kasanın rengi
const tezgah=(k,e,z,cl,m,yazi)=>{const x=e*4.3;tente(k,x,z,e,cl);k.solid(x,0,z,1.9,.7,3.8,WOOD);k.b(x-e*.96,.1,z,.02,.6,3.8,cl);if(m)m.forEach((c,i)=>{for(const u of[-.46,.46])kasa(k,x+u,.7+(u*e>0?.12:0),z-1.4+i*.94,c)});if(yazi)k.text(yazi,x-e*1.0,.4,z,1.7,.36,'#f7e7b4','#7a2d1c',-e*PI/2)};
const kur=k=>{const b=(...a)=>k.b(...a);b(0,-.4,-5,15.5,.43,25,'#a39d92');b(0,-.4,22,7,.42,30,'#8f8a80');
  tezgah(k,1,3,'#d9722e',['#e58a2c','#e2790f','#e58a2c','#e3c23a'],'PORTAKAL 40');tezgah(k,-1,3,'#3f7d58',['#b92a1c','#4f7a35','#b92a1c','#5a2f52'],'DOMATES 35');
  tezgah(k,-1,-2.6,'#c8372d');tezgah(k,1,-2.6,'#2f5d8a',['#b99a63','#a8743a','#b99a63','#7b9a3f'],'PATATES 20');
  tezgah(k,-1,-8.2,'#e3a72f',['#e2790f','#b9c24a','#e2790f','#c8372d'],'PORTAKAL 45');tezgah(k,1,-8.2,'#7c3f58');tezgah(k,-1,-13.8,'#2f5d8a');tezgah(k,1,-13.8,'#3f7d58',['#5b8a3a','#6f9a45','#4f7a35','#d9e0c8'],'MARUL 25');
  // köylü tezgâhı: yumurta, peynir, bal
  k.item('eggs','Köy yumurtası al',-3.7,.7,-1.6,3,PI/2);k.item('cheese','Köy peyniri al',-3.7,.7,-3.4,3,PI/2);b(-4.7,.7,-2.6,.7,.3,3.2,WOOD2);for(let i=0;i<9;i++)k.S.cyl(-4.7,1,-3.9+i*.33,.07,.07,.2,8,i%2?'#c97a12':'#8c3b2a');
  // kumaş topları, leğenler
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)b(3.85+(i%2)*.9,.7+j*.09,-9.7+i*.74,.8,.085,.62,['#8f2f2f','#2f5d8a','#e9d9a8','#3f7d58','#7c3f58','#d9722e'][(i*3+j)%6]);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)k.S.cyl(-4.3+(i%2?.4:-.4),.7+j*.07,-15.2+i*.94,.24,.36,.16,14,['#c8372d','#2f7fb8','#e3a72f'][(i+j)%3]);
  // giriş: iki direk, tabela
  for(const x of[-3,3]){b(x,0,7.6,.14,3.9,.14,'#4a5157');k.post(x,7.6,.14)}b(0,3.2,7.6,6.2,.8,.08,'#3b4045');k.text('HALK PAZARI',0,3.6,7.65,6,.7,'#c8372d','#fff');
  for(const z of[-5.4,5.6])k.bin(6.9,z);for(let i=0;i<4;i++)b(-6.9,i*.3,-5.4+(i%2)*.06,.62,.28,.86,WOOD2);k.lamp(-7,8.5);k.lamp(7,8.5);
  k.man(5.9,-2.6,-PI/2,'yasliadam');k.man(5.9,-8.2,-PI/2,'musteri1');k.man(-5.9,-13.8,PI/2,'musteri2','work');k.man(-5.9,3,PI/2,'musteri3');k.man(.9,-6,-2,'yaslikadin','walk');k.man(-1.6,-12,.2,'musteri1','walk');k.man(1.9,-9.4,1.2,'musteri3');k.man(6.4,-5.4,-1,'cat')};
const PORTAKALCI=pazar(2.6,3),OBUR=pazar(-2.6,-8.2),KOY=pazar(-2.4,-1.8),GIRIS={...SITES.pazar,...pazar(0,14),r:12};
// portakal alma: seçerek (basılı tut) ya da hazır torba
const portakal=(d,fiyat,{x,z},sec)=>{const e=x>SITES.pazar.x?1:-1;return d.spot({x:x+e*1.2,z,y:.95,r:.6,max:3,label:sec?'Portakal seç (basılı tut)':`Portakalları al · ${fiyat} TL`,sure:sec?3.5:0,ses:'pickup',on:()=>!d.var('oranges'),act:(d,s)=>{if(!d.ver('oranges'))return sec&&portakal(d,fiyat,{x,z},sec);ode(d,fiyat);if(s)d.spotSil(s)}})};
const doldur=(d,f)=>d.sor('Pazarcı','Kendin mi seçersin, ben mi doldurayım?',['Kendim seçerim','Sen doldur'],i=>{if(i)d.data.curuk=1;d.soyle([['Pazarcı',i?'Hemen. En iyilerinden koyuyorum, merak etme.':'Seç tabii. Altını üstüne getirme yeter.']],()=>portakal(d,f,PORTAKALCI,!i))});
const pazarlik=d=>d.sor('Pazarcı','Kilosu kırk. İki kilo seksen eder, koyayım mı?',['Koy bakalım','Altmış yapalım','Kırka olmaz mı?'],i=>{
  if(!i)return doldur(d,80);
  if(i===1){d.puan(15,'Pazarlıkta anlaştın');d.soyle([['Pazarcı','Altmış mı? Hadi, siftah senden olsun.']]);return doldur(d,60)}
  d.soyle([['Pazarcı','Kırka ben alamıyorum onu! Sabahın beşinde haldeydim.']]);
  d.sor('Pazarcı','Alacaksan al, almayacaksan önünü kapatma.',['Kusura bakma, seksen olsun','Öbür tezgâha bakayım'],j=>{if(!j){d.soyle([['Pazarcı','Estağfurullah. Şu iki tane de benden olsun.']]);return doldur(d,80)}
    d.puan(-10,'Pazarcıyı kızdırdın');d.data.obur=1;d.okK=null;d.soyle([['Pazarcı','Bak bakalım. Oradaki daha pahalı.'],['Öbür pazarcı','İki kilo doksan. Pazarlık yok, baştan söyleyeyim.']]);portakal(d,90,OBUR)})});

const LISTE=['milk','sugar','tea'];
export default {id:'alisveris',ad:'Alışveriş',kisa:'Annemin listesi uzun, kasaba kalabalık.',saat:9,
basla(d){d.site({...SITES.pazar,build:kur});d.evi=null;d.okK=null;
  d.oto=d.arac({kind:'oldsedan',x:0,z:0,renk:'#8c6a2f',kal:1});araba(d,d.data.itildi?1:0);
  const k=(x,z,h,kind,ad)=>d.kisi({...pazar(x,z),h,kind,ad,kal:1});k(5.9,3,-PI/2,'musteri2','Pazarcı');k(-5.9,-2.6,PI/2,'yaslikadin','Köylü teyze');k(-5.9,-8.2,PI/2,'kasiyer','Öbür pazarcı')},
yarim(d){kalk(d);d.hat.length=0;if(d.soru){d.soru=null;d.el.className=''} // yarıda kalan sohbet eve dönüşte sürmesin
  if(d.yan){d.yolcu(null);d.mesaj('Arkadaşın','Geç kalma sen, ben buradan yürürüm. Pastayla çiçeği de aldım')}for(const id of['cake','flowers']){const i=d.g.cargo.list.findIndex(b=>b.id===id);if(i>=0)d.g.cargo.take(i)}},
kapanis(d,gec){if(gec>0)return null;const D=d.data,l=[['Annem','Hoş geldin {ad}! Ellerin buz gibi olmuş, geç içeri.']];if(D.kutladi)l.push(['Annem','Nermin aradı demin. Pastayı anlata anlata bitiremedi.']);l.push(D.uc?['Babam','Ekmeğin ucu yok. Bizde âdettir, sorun değil.']:['Babam','Geç bakalım. Hadi sofraya.']);return l},
adimlar:[
{id:'liste',text:'Annenle konuş',ikon:'📝',puan:50,to:d=>{const p=d.g.home.w(1,0,-5.2);return{x:p.x,z:p.z,yaya:1,r:4.4}},
  begin(d){const H=d.g.home,p=H.w(1,0,-5.2);d.anne=d.kisi({x:p.x,z:p.z,h:H.H.h+PI/2+PI-.15,kind:'anne',ad:'Annem'});
    bir(d,'bos',()=>{const L=d.g.cargo;for(let i=L.list.length;i--;)if(!['oil','antifreeze','washer','sparetyre','toolbox'].includes(L.list[i].id))L.take(i)})}, // yoldan kalanlar indirildi: günün poşetlerine yer açılır
  update(d){const D=d.data;if(!D.d&&d.vardi()){D.d=1;d.soyle([['Annem','Günaydın {ad}! Bagajı boşalttık, sana bir liste yaptım.'],['Annem','Önce eczane. Dedenin ilacı dün bitmiş, yeni söylüyor.']]);
      d.sor('Annem','Şu parayı da al, kendi cebinden harcama.',['Sağ ol anne','Bende var, kalsın'],i=>{if(i){d.saygi('Annem',.03);d.soyle([['Annem','Olmaz öyle şey. Al şunu, naz yapma.']])}
        d.soyle([],()=>{D.d=2;const a=d.anne;d.spot({x:a.x,z:a.z,y:1.15,r:.6,max:3.4,label:'Listeyi ve parayı al',act:(d,s)=>{d.spotSil(s);D.d=3;bir(d,'para',()=>d.g.wallet.tl+=1500);d.g.audio?.play('coin',.6);d.g.toast?.('+1.500 TL',2);d.soyle([['Annem','Akşam yedide sofradayız. Hadi, yolun açık olsun.']]);
          d.mesaj('Annem','Liste: dedenin ilacı, süt, şeker, çay, yumurta, 2 kilo portakal (pazardan!), ekmek')}})})})}
    return D.d===3&&!d.konusuyor}},
{id:'eczane',text:metin(['medicine'],'Dedenin ilacını al'),ikon:'💊',to:'pharmacy',dk:5,begin(d){d.okK=null},
  update(d){const k=yerel(d,'pharmacy',.4,-14.2);if(yaklasti(d,k,3))bir(d,'ecz',()=>{d.soyle([['Eczacı','Hoş geldin. Dedenin reçetesi düştü, kutuyu tezgâha koydum.']]);d.sor('Eczacı','Başka bir şey var mıydı?',['Nasıl kullanacak?','Yok, kolay gelsin'],i=>d.soyle([['Eczacı',i?'Sağ ol. Dedene selam söyle.':'Akşam yemekten sonra bir tane. Aç karnına içmesin, midesi yanar.']]))});
    return alis(d,'pharmacy',k,['medicine'])}},
{id:'market',text:metin(['groceries'],d=>(d.data.k||[]).length>2?'Öde, poşeti al':'Süt, şeker ve çay al'),ikon:'🛒',to:'market',dk:10,
  begin(d){d.okK=null;const D=d.data,K=D.k||=[],koy=(id,i)=>{const q=yerel(d,'market',4.4+i*.17,-13.42);return d.esyaKoy(id,q.x,q.z,{y:.99,h:q.h})},q=yerel(d,'market',3.3,-13.45),pos=()=>{d.poset=d.esyaKoy('groceries',q.x,q.z,{y:.99,h:q.h})};
    d.mal=D.hazir?[]:K.map(koy);if(D.hazir&&!D.poset)pos();
    d.spot({x:q.x,z:q.z,y:1.1,r:.55,max:2.8,label:()=>(ITEMS[elde(d)]?.acc||'')+' kasaya bırak',on:()=>LISTE.includes(elde(d))&&!K.includes(elde(d))&&!D.hazir,act(d){const id=elde(d);d.elinden(id);d.mal.push(koy(id,K.length));K.push(id);d.g.audio?.play('place',.6);if(K.length===3)d.soyle([['Kasiyer','Hepsi bu kadar mı? Buyurun, şuradan alayım.']])}});
    d.spot({x:q.x,z:q.z,y:1.2,r:.5,max:2.8,label:'Poşeti al',on:()=>!!D.hazir&&!D.poset,act(d){if(!d.ver('groceries'))return;D.poset=1;d.kaldir(d.poset)}});
    const r=yerel(d,'market',-2.4,-17.88);d.spot({x:r.x,z:r.z,y:.7,r:.5,max:2.4,label:'Yumurta rafı boş',on:()=>!elde(d)&&!d.konusuyor&&!D.hazir,act:d=>d.soyle([['Kasiyer','Yumurta sabah bitti. Yenisi yarın gelir.']])});
    d.hazirla=()=>{D.hazir=1;d.mal.forEach(m=>d.kaldir(m));d.mal=[];pos();d.soyle([['Kasiyer','Poşetiniz hazır. Listede yumurta da varmış, bizde bitti.'],['Kasiyer','Pazara bakın, köylüler sabah getiriyor.']])}},
  update(d){const D=d.data,s=d.g.road.stops.find(t=>t.type==='market'),kalir=o=>o!=='eggs'&&o!=='groceries'; // yumurta rafı bugün boş, hazır poşet yok
    if(s.spots?.some(o=>!kalir(o.item))){s.items=s.items.filter(o=>kalir(o.id));s.spots=s.spots.filter(o=>kalir(o.item))}
    if(D.k.length===3&&!D.hazir&&!d.g.wallet.debt)d.hazirla();
    if(LISTE.includes(elde(d))&&!D.hazir){cep(d);ok(d,'kasa',{...yerel(d,'market',3.3,-12.5),yaya:1,r:1.2});return false}
    const n=D.k.length>2;if(d.nK!==n){d.nK=n;d.okK=null}return alis(d,'market',n?yerel(d,'market',3.6,-12.5):yerel(d,'market',1,-15.6),['groceries'])}},
{id:'yumurta',text:metin(['eggs'],'Pazardan yumurta al'),ikon:'🥚',to:'pazar',dk:5,begin(d){d.okK=null},
  update(d){if(yaklasti(d,pazar(0,5),6))bir(d,'pz',()=>d.soyle([['Pazarcı','Geeel, portakala gel! Bal gibi bunlar, bal!']]));
    if(yaklasti(d,KOY,2.6))bir(d,'ty',()=>d.soyle([['Köylü teyze','Buyur yavrum. Bu sabah topladım, daha ılık.']]));
    return alis(d,GIRIS,KOY,['eggs'])}},
{id:'portakal',text:metin(['oranges'],'Portakal al, pazarlık et'),ikon:'🍊',to:'pazar',dk:5,
  begin(d){d.okK=null;d.data.obur=0;d.data.curuk=0;d.spot({...pazar(3.6,3),y:1.1,r:.7,max:3.2,label:'Portakalın fiyatını sor',on:()=>!d.var('oranges')&&!d.konusuyor,act:(d,s)=>{d.spotSil(s);pazarlik(d)}})},
  update:d=>alis(d,GIRIS,d.data.obur?OBUR:PORTAKALCI,['oranges'])},
{id:'cay',text:d=>d.data.d?'Arkadaşınla otur':'Çay bahçesine git',ikon:'🍵',to:'cafe',
  begin(d){d.okK=null;const q=yerel(d,'cafe',4.75,-13),o=yerel(d,'cafe',3.05,-13);d.em=arkadas(d,q.x,q.z,q.h-PI/2,'sit');
    bir(d,'msj',()=>d.mesaj('Arkadaşın','Kasabadaymışsın, gören olmuş 😄 Çay bahçesindeyim, çayını söyledim gel',{replies:['Geliyorum','Kim gördü?'],b:['Bekliyorum','Burada her şeyi herkes görür']}));
    d.spot({x:o.x,z:o.z,y:.6,r:.6,max:2.8,label:'Karşısına otur',act(d,s){d.spotSil(s);const w=d.g.walk;if(w.held)w.drop();Object.assign(w,{x:o.x,z:o.z,vx:0,vz:0,yaw:q.h+PI/2,pitch:-.06});w.track();w.frozen=true;d.oturdu=d.data.d=1;d.g.audio?.play('place',.4);d.hedefle(null);
      d.soyle([['Arkadaşın','Ooo hoş geldin {ad}! Şehir seni hiç bozmamış.']]);
      d.sor('Arkadaşın','Kaç yıl oldu ya, sen hiç gelmez misin?',['Üç yıl olmuş','Geldim işte','Sen de aramadın ki'],i=>{d.saygi('Arkadaşın',[.02,.03,-.02][i]);d.soyle([['Arkadaşın',['Üç mü? Yaşlandık desene.','Geldin de beni aramadın. Neyse, affettim.','Doğru. O kabahat bende, kabul.'][i]],['Arkadaşın','Demin göbekten geçerken aklıma geldi. Bisikletle ortasındaki çime dalmıştık.']]);
        d.sor('Arkadaşın','Zabıta peşimizden koşmuştu, hatırladın mı?',['Dalan sendin, ben değil','Babam bir hafta bisiklet vermedi','Hiç hatırlamıyorum'],j=>{d.saygi('Arkadaşın',[.03,.04,-.02][j]);d.soyle([['Arkadaşın',['Ben mi? Frenim yoktu benim, o sayılmaz.','Benimki zilini söktü. Ne alakaysa.','Hadi canım! Düdüğü hâlâ kulağımda.'][j]],['Arkadaşın','Bak şimdi. Bugün annemin doğum günü, pasta fırında hazır.'],['Arkadaşın','Ama bizim araba öldü. Marş bile basmıyor.']]);
          d.sor('Arkadaşın','Beni fırına bir atar mısın?',['Atlarız, ne olacak','Önce arabana bakalım'],k=>{d.saygi('Arkadaşın',k?.01:.04);d.soyle([['Arkadaşın',k?'Baktım, akü bitik. Yalnız yolun ağzında kaldı, şunu kenara çekelim.':'Eyvallah. Yalnız araba yolun ağzında kaldı, önce şunu çekelim.'],['Arkadaşın','Çaylar benden, elini cebine atma.']],()=>d.atla(15,'Çaylar içildi',()=>{kalk(d);d.kisiSil(d.em);d.data.d=2}))})})})}})},
  update(d,dt){if(d.oturdu)d.g.walk.dip=.48*Math.exp(7*dt); // walk her karede dip'i söndürür
    else if(!d.data.d)alis(d,'cafe',yerel(d,'cafe',3.05,-12.2),['-']);return d.data.d===2},
  end:kalk,birak:kalk},
{id:'it',text:d=>d.data.d?'Arabaya bin':'Arabayı kenara it',ikon:'💪',
  begin(d){const D=d.data,n=D.itildi?1:0,h=yerel(d,'cafe',0,0).h+PI;d.okK=null;d.itme=null;d.dolu=false;araba(d,n);const L=d.oto.L,g=d.emYer=k=>yerel(d,'cafe',YER[0]+.55,YER[1]+(YER[2]-YER[1])*k+L/2+.42),q=g(n);d.em=arkadas(d,q.x,q.z,h,n?'stand':'work');if(n){D.d=1;return}
    d.soyle([['Arkadaşın','El freni inik, vites boşta. Sen soldan ver, ben sağdan.']]);const r=yerel(d,'cafe',YER[0]-.45,YER[1]+L/2);
    d.itme=d.spot({x:r.x,z:r.z,y:.85,r:.7,max:2.6,sure:6,ses:'gravel',aralik:1.6,k0:0,label:'Arabayı it (basılı tut)',on:()=>!d.dolu,act(d){D.itildi=1;D.d=1;araba(d,1);d.em.o.pose='stand';d.g.audio?.play('kerb',.4);d.saygi('Arkadaşın',.03);d.soyle([['Arkadaşın','Tamam, dur dur, oldu! Akşam çekiciyi ararım.'],['Arkadaşın','Hadi, pasta erimeden gidelim.']])}})},
  update(d){const D=d.data,s=d.itme,g=d.g;if(!D.d){const b=yerel(d,'cafe',YER[0],YER[2]);d.dolu=uz(b,g.car)<4.6;if(d.dolu)bir(d,'cek',()=>d.soyle([['Arkadaşın','Boş yere sen park etmişsin. Biraz çek de sığsın.']])); // kendi arabası yeri kapatıyorsa önce onu çeker
      ok(d,'it',{...yerel(d,'cafe',YER[0]-.45,YER[1]+3),yaya:1,r:1.5});
      if(s.k>s.k0){const p=yerel(d,'cafe',0,0),q=yerel(d,'cafe',0,(YER[2]-YER[1])*(s.k-s.k0)),dx=q.x-p.x,dz=q.z-p.z,w=g.walk,e=d.em.o.G.position,k=Math.min(1,s.k),y=d.emYer(k);s.k0=s.k;araba(d,k);s.pos.x+=dx;s.pos.z+=dz;if(w.mode==='out'){w.x+=dx;w.z+=dz;w.track()}e.x=y.x;e.z=y.z}return false}
    const c=g.car;ok(d,'bin',{x:c.x+Math.cos(c.h)*1.4,z:c.z-Math.sin(c.h)*1.4,yaya:1,r:2,ad:'Araba'});if(!d.konusuyor)yuru(d.em,c.x-Math.cos(c.h)*1.5,c.z+Math.sin(c.h)*1.5);
    if(suruyor(d)){binsin(d);return true}}},
{id:'firin',text:metin(['cake','bread'],'Pastayı ve ekmeği al'),ikon:'🎂',to:'bakery',dk:5,
  begin(d){d.okK=null;bir(d,'pp',()=>{d.g.wallet.tl+=700;d.g.audio?.play('coin',.6);d.g.toast?.('+700 TL (arkadaşından)',2.5);d.soyle([['Arkadaşın','Pastayla çiçeğin parası benden, al şunu. Kasada sen verirsin.']])})},
  on(d,e,x){if(e==='trunk'&&x==='bread')bir(d,'uy',()=>d.sor('Arkadaşın','Ekmek mis gibi koktu. Ucundan koparsak mı?',['Kopar, kimse anlamaz','Dokunma, sofraya gidecek'],i=>{if(!i){d.data.uc=1;d.saygi('Arkadaşın',.03)}d.soyle([['Arkadaşın',i?'Tamam be, bakmıyorum bile.':'Oh be. Şehirde bunun yarısı yok.']])}))},
  update(d){binsin(d);if(elde(d)==='cake')bir(d,'yz',()=>d.sor('Fırıncı','Dur, üstüne bir şey yazayım. Ne olsun?',['İyi ki doğdun anne','Nice mutlu yıllara','Kaç yaşına girdiğini yaz'],i=>{d.data.yazi=i;d.soyle([['Fırıncı',i===2?'Yazarım da sorumluluk kabul etmem.':'Güzel. Kutuyu düz tut, krema kaymasın.']])}));
    return alis(d,'bakery',yerel(d,'bakery',.2,-12.7),['cake','bread'])}},
{id:'cicek',text:metin(['flowers','honey'],d=>d.data.bal?'Çiçek ve bal al':'Çiçekçiye git'),ikon:'💐',to:'florist',dk:5,
  begin(d){d.okK=null;bir(d,'dkt',()=>d.soyle([['Arkadaşın','Virajları yavaş al, pasta arkada.']]))},on(d,e,x){if(e==='crash'&&x>2)d.data.ezik=1},
  update(d){binsin(d);if(d.stepT>7)bir(d,'bal',()=>{d.g.audio?.play('msg',.8);d.g.wallet.tl+=350;d.soyle([['Annem (telefonda)','Bir şey unuttum {ad}! Dedene bir kavanoz bal al.'],['Annem (telefonda)','Çiçekçide oluyor, köy balı. Parasını hesabına attım.'],['Arkadaşın','Liste bitmiyor desene. Bizimki de öyle.']]);
      d.sor('Arkadaşın','Şehirde işler nasıl, alıştın mı?',['İyi, yoğun','Yoruluyorum','Buraya mı dönsem?'],i=>d.soyle([['Arkadaşın',['Yoğun iyidir. Arada kaç gel ama.','Belli, gözünün altından okunuyor.','Dön valla. Çay bahçesinin karşısı kiralık.'][i]]]))});
    const c=bagajda(d,'flowers');if(d.nK!==c){d.nK=c;d.okK=null}return alis(d,'florist',c?yerel(d,'florist',-3.6,-10.6):yerel(d,'florist',3.4,-10.4),['flowers','honey'])&&!!d.data.bal}},
{id:'surpriz',text:d=>!d.data.d?'Arkadaşını eve bırak':!d.data.pasta?(elde(d)==='cake'?'Pastayı arkadaşına ver':'Pastayı bagajdan al'):!d.data.zil?(elde(d)==='flowers'?'Zili çal':'Çiçeği bagajdan al'):'Doğum gününü kutla',ikon:'🎉',puan:150,to:d=>ev(d).yol,
  begin(d){d.okK=null;d.em=null;d.data.pasta=d.data.zil=0},on(d,e,x){if(e==='crash'&&x>2&&!d.data.d)d.data.ezik=1},
  update(d){const D=d.data,E=ev(d),g=d.g;if(!D.d){binsin(d);if(!d.vardi()||!suruyor(d))return false;D.d=1;d.yolcu(null);const c=g.car,s=d.emYer=E.at(1.5,E.on+3.4);d.em=arkadas(d,c.x-Math.cos(c.h)*1.6,c.z+Math.sin(c.h)*1.6,c.h-PI/2);
      d.soyle([['Arkadaşın','Bu ev. Işık yanıyor, annem içeride.'],['Arkadaşın','Sen pastayı çıkar, ben kapının önünde bekliyorum.']]);
      if(!d.var('cake'))D.pasta=1; // yolda bırakıldıysa takılıp kalmasın
      d.spot({...s,y:1.1,r:.7,max:3,label:'Pastayı ver',on:()=>elde(d)==='cake'&&!!d.geldi,act(d,q){d.spotSil(q);d.elinden('cake');D.pasta=1;const o=d.em.o,P=o.G.position,h=o.G.rotation.y;o.pose='work';d.esyaKoy('cake',P.x+Math.sin(h)*.42,P.z+Math.cos(h)*.42,{y:.92,h});g.audio?.play('pickup',.6);
        d.soyle([['Arkadaşın',D.ezik?'Kutunun köşesi göçmüş. Olsun, tadı aynıdır.':'Taş gibi duruyor, helal olsun.'],['Arkadaşın','Benim elim dolu. Çiçeği sen getir, zile de sen bas.']])}});d.geldi=d.gecti=0;
      d.spot({...E.at(.75,E.on+.3),y:1.75,r:.8,max:4.2,label:'Zili çal',on:()=>!!D.pasta&&!D.zil&&(elde(d)==='flowers'||!d.var('flowers')),act(d,q){d.spotSil(q);D.zil=1;g.audio?.play('bell',.8);d.hedefle(null);d.zilT=d.stepT}});return false}
    if(D.d===1){const kp=E.at(0,E.on+6.9);if(!d.gecti)d.gecti=yuru(d.em,kp.x,kp.z);else if(!d.geldi&&yuru(d.em,d.emYer.x,d.emYer.z)){d.geldi=1;d.em.o.G.rotation.y=Math.atan2(E.yol.x-d.emYer.x,E.yol.z-d.emYer.z)}
      const h=elde(d);if(!D.zil){if(!D.pasta)h==='cake'?ok(d,'em',{...d.emYer,yaya:1,r:1.6}):ok(d,'b1',arka(d));else if(h==='flowers'||!d.var('flowers'))ok(d,'zil',{...E.at(.4,E.on+2.6),yaya:1,r:1.4});else ok(d,'b2',arka(d))}
      else if(d.stepT-d.zilT>1.1){D.d=2;g.audio?.play('door_open');d.kisi({...E.at(-.1,E.on+1),y:E.y+.43,h:E.h,kind:'yaslikadin',ad:'Nermin Teyze',pose:'wave'});
        d.soyle([['Nermin Teyze','Kim o? Aa {ad}! Yavrum sen ne zaman geldin?'],['Arkadaşın','Sürpriz! İyi ki doğdun anne!'],()=>{g.audio?.play('clap',.8);d.elinden('flowers')},['Nermin Teyze',D.ezik?'Pasta biraz eğilmiş ama olsun, ben de eğildim artık.':['Üstüne "İyi ki doğdun anne" yazdırmışsınız, ağlatacaksınız beni.','Bir de yazı yazdırmışsınız, canlarım.','Yaşımı ne diye yazdırdınız? Bir de doğru!'][D.yazi||0]]],()=>D.ezik?d.puan(-20,'Pasta yolda ezildi'):d.puan(30,'Pasta sapasağlam geldi'));
        d.sor('Nermin Teyze','Bir dilim yemeden bırakmam. Geç içeri.',['Bir dilim yerim','Annem bekliyor, gideyim'],i=>{D.kutladi=1;d.saygi('Arkadaşın',i?0:.05);const son=()=>d.soyle([['Nermin Teyze','Annene selam söyle, haftaya çaya gelsin.'],['Arkadaşın','Sağ ol {ad}. Bu iyiliği unutmam.']],()=>{D.d=3});
          if(i){d.soyle([['Nermin Teyze','Peki yavrum, bekletme anneni.']]);son()}else d.atla(25,'Pasta yendi, çay içildi',son)})}}
    return D.d===3&&!d.konusuyor}},
{id:'tasi',text:d=>EV.includes(elde(d))?'Kapıya götür':d.data.d?'Poşetleri içeri taşı':'Alışverişi eve götür',ikon:'🛍️',to:'ev',puan:120,
  begin(d){d.okK=null;const H=d.g.home,h=H.H.h+PI/2,p=H.w(1.1,0,-13.5),k=H.w(-1.4,0,-9.9),q=H.w(2.5,0,-13.7);d.kisi({x:p.x,z:p.z,h,kind:'anne',ad:'Annem'});d.kisi({x:k.x,z:k.z,h:h+.3,kind:'kardes',ad:'Kız kardeşim'});let n=0;
    const yere=id=>{const s=H.w(1.75+n%4*.52,0,-14.05+(n>>2)*.5);n++;d.esyaKoy(id,s.x,s.z,{h,kal:1})};
    // her taşıdığında bir poşeti de kardeşi alır
    d.spot({x:q.x,z:q.z,y:.5,r:.9,max:3.4,label:'Kapıya bırak',on:()=>EV.includes(elde(d)),act(d){const id=elde(d);d.elinden(id);yere(id);d.g.audio?.play('place',.7);
      const L=d.g.cargo,i=L.list.findIndex(b=>EV.includes(b.id));if(i>=0){const o=L.take(i);yere(o);if(!d.konusuyor)d.soyle([['Kız kardeşim',ITEMS[o].acc+' ben aldım.']])}}})},
  update(d){const D=d.data,H=d.g.home;if(!D.d){if(!(H.parked()||d.yon.p.foot&&uz(H.w(0,0,0),d.yon.p)<18))return false;D.d=1;d.soyle([['Annem','Geldin mi? Poşetleri kapıya koy, ben içeri alırım.'],['Kız kardeşim','Ben de yardım edeyim.']])}
    if(D.d===1){if(EV.includes(elde(d))){const p=H.w(2.3,0,-12.9);ok(d,'kapi',{x:p.x,z:p.z,yaya:1,r:1.4})}else if(d.g.cargo.list.some(b=>EV.includes(b.id)))ok(d,'bagaj',arka(d));else{D.d=2;d.hedefle(null);if(D.curuk)d.soyle([['Annem','Bu portakalların altı çürük. Pazarcıya doldurtmuşsun sen bunu.']]);
        if(D.uc)d.soyle([['Annem','Ekmeğin ucu nerede? Neyse, sormadım say.']]);
        d.sor('Annem','Eczacı ne dedi, deden ilacı ne zaman içecek?',['Sabah aç karnına','Akşam yemekten sonra'],i=>{i?d.puan(25,'İlaç saatini unutmadın'):d.puan(-15,'İlaç saatini yanlış söyledin');d.saygi('Dedem',i?.03:-.02);d.soyle([['Annem',i?'Tamam, yemekten kalkınca veririm. Ellerine sağlık.':'Emin misin? Kutuda tok karnına yazıyor. İyi ki baktım.']],()=>{D.d=3})})}}
    return D.d===3&&!d.konusuyor}}
]};
