// Yol kenarında el eden yolcular: yerleri tohumdan, hikâyelerinin sırası sabit. Durmak istemeyen basar geçer.
import {rng} from './util.js';
import {groundY} from './road.js';
import {sit,liven} from './riders.js';
// b: bölümler. [binerken, yolda söylenenler, inerken, sonradan telefondan]; armağan: eşya ya da para
export const KISI={
  iris:{ad:'İris',tur:'musteri1',b:[
    ['Merhaba! Otobüsü kaçırdım, birkaç durak ileri gidiyorum. Olur mu?',['Bu dosyada çizimlerim var. Köşesi kıvrılmasın diye kucağımda taşıyorum.','Bir dergi üç tanesini almak istedi. Hangilerini vereceğimi bilemedim.','Bence yol en iyi çalışma masası. Gözün hep yeni bir şeye değiyor.'],'Tam burası. Eline sağlık, çok iyi geldi.','İndikten sonra oturup senin arabayı çizdim. Farları biraz büyük oldu, kusura bakma 🙂',90],
    ['Aa, sensin! Bu yolda ikinci kez kurtarıyorsun beni.',['O üç çizimi yolladım. Dergi iki tanesini bastı.','Üçüncüsü senin araban. Editör "bu kimin?" diye sordu, yolda tanıştığım birinin dedim.','Şimdi sergi için bir salonla konuşuyorum. İçim içime sığmıyor.'],'Burada ineyim. Bu sefer yakıt parasını da al, itiraz istemem.','Salon olumlu yanıt verdi! Küçük bir oda ama penceresi yola bakıyor.',120],
    ['Biliyordum yine sen geçeceksin! Sergiye gidiyorum, açılış bugün.',['Ellerim buz gibi oldu. Sen konuş biraz, ben dinleyeyim.','Duvarın en ortasına yolu astım. Uzun, boş, akşamüstü.','Altına da küçük bir not yazdım: "Durup alanlara."'],'İşte orası. Kapı hep açık, yolun düşerse uğra.','Açılış bitti, ilk satılan senin arabanın çizimiydi. Ama ben vermedim, sana saklıyorum.','cake']]},
  theo:{ad:'Theo',tur:'musteri0',b:[
    ['Selam! Bir sonraki mola yerine kadar götürür müsün? Yürümekten ayakkabım açıldı.',['Akşamları lokantalarda çalıyorum. Yemek bedava, alkış şansa kalmış.','Dün gece tek dinleyicim aşçıydı. O da iki kez alkışladı.','Bir şarkının son dizesini bulamıyorum. Üç aydır orada takılı kaldım.'],'Burası güzel, akşama burada çalarım. Sağ ol dostum.','Dün gece on bir kişi vardı. Aşçı dahil on iki.',80],
    ['Vay, tanıdık bir araba! Bu sefer ayakkabılar sağlam ama hava bozacak.',['Son dizeyi hâlâ bulamadım. Ama ilk dizeyi değiştirdim, işe yaradı.','Kız kardeşim düğününde çalmamı istiyor. Şarkı bitmeden olmaz diyorum.','Bazen susup motoru dinliyorum. Ritmi fena değil.'],'Ben burada ineyim. Yolun açık olsun.','Buldum! Son dize arabada aklıma gelmiş, inince fark ettim.',100],
    ['Bu sefer acelem var. Düğün bu akşam!',['Şarkı bitti. Beş dakika sürüyor, bence biraz uzun oldu.','Kardeşim ağlarsa ben de ağlarım, o zaman sesim gider. En büyük korkum bu.','Adını "Yanımdaki Koltuk" koydum. Nedenini tahmin edersin.'],'Yetiştik! Al bunu, yolda yersin.','İkimiz de ağladık. Kimse şarkının sonunu duymadı ama herkes alkışladı.','cake']]},
  walt:{ad:'Walt',tur:'yasliadam',b:[
    ['İyi günler evladım. Dizim tuttu, biraz ileri bıraksan yeter.',['Kırk bir yıl tren sürdüm. Koltuğun solunda oturmaya bir türlü alışamadım.','Trende yolu sen seçmezsin. Arabada seçiyorsun da ne oluyor, herkes aynı yere gidiyor.','Geçitlerde el sallayan çocuklara hep korna çalardım. Hiç atlamadım.'],'Tam yeri. Allahaısmarladık.','Torunum bu telefonu yeni öğretti. Vardığımı haber vereyim dedim.','tea'],
    ['Seni gördüğüme sevindim. Bu dizle bir daha yürüyüşe çıkmam diyordum, yine çıktım.',['Eski istasyonu müze yapıyorlarmış. Benden fotoğraf istediler.','Bir kutu buldum evde. Yarısı tren, yarısı hanımın çektiği bulutlar.','Bulutları da verdim. İstasyona bakarken arkada onlar vardı çünkü.'],'Burada ineyim. Dikkatli sür.','Müzedekiler bulutları ayrı bir duvara asmış. Hanım görse gülerdi.',100],
    ['Gel bakalım makinist. Bugün müze açılıyor, geç kalmak bana yakışmaz.',['Kırk bir yılda iki kez geciktim. Biri kardı, biri kızımın doğumu.','Eski düdüğü de koymuşlar. Çalmama izin verirler mi dersin?','İnsan son seferini bilmiyor. Bilsem daha yavaş giderdim.'],'Vaktinde geldik. İki dakika erken hem de.','Düdüğü çaldırdılar. Bütün kasaba duydu, sen de duymuşsundur belki.','honey']]},
  june:{ad:'June',tur:'musteri3',b:[
    ['Merhaba, kuş sayımı yapıyorum. Aracım bozuldu, sonraki durağa kadar gelebilir miyim?',['Her bahar aynı yolu sayıyoruz. Yanında dürbün taşıyan biri tuhaf görünmüyor en azından.','Şu direğin tepesindeki şahindi. Çok hızlı geçtik, yarım sayıyorum.','Kuşlar yolu seviyor. Asfalt ısınıyor, hava yükseliyor, onlar da bedava uçuyor.'],'Burada ekip var. Teşekkür ederim, çok makbule geçti.','Bugün 214 kuş saydık. Yarım şahin dahil.',80],
    ['Yine yolda kaldım, yine sen! Bana uğur getiriyorsun.',['Geçen seferki şahinin yuvasını bulduk. İki yavru var.','Yol çalışması yuvaya yaklaşıyordu. Biraz beklemelerini istedik, beklediler.','İnsanlar sorulunca çoğu zaman evet diyor. Sormak zor geliyor sadece.'],'Tam burası. Kendine iyi bak.','Yavrular uçtu! Biri çok kötü indi ama iyi.','oranges'],
    ['Bu sefer aracım sağlam! Ama seni görünce durmanı istedim.',['Sayım bitti. On yıl sonra ilk kez geçen yıldan çok kuş var.','Raporun sonuna yol arkadaşlarını yazıyoruz. Adını soracaktım, sonra "gerek yok, kendisi bilir" dedim.','Şimdi güneye gidiyorum. Onlar da oraya gidiyor zaten.'],'Beni burada alacaklar. İyi ki durdun.','Güneydeyim. Yarım şahin de burada, bu sefer tam saydım.',150]]}};
const AD=Object.keys(KISI);
// bir yolculukta en çok iki karşılaşma: durak çıkışında biner, ilerideki bir durakta iner. Uygun durak yoksa az olur
export function yerler(road){
  if(road.net)return[];const r=rng((road.seed^0x70d4)>>>0),son=isFinite(road.home)?road.home:60800;road.ensure(son);const L=(road.stops||[]).filter(t=>t.type!=='parking'),o=[];
  for(const[a,b]of[[.1,.42],[.52,.8]]){const u=L.filter(t=>t.s0>Math.max(4000,son*a)&&t.s0<son*b&&bos(road,t.s1-5)),t=u.length&&u[r.int(0,u.length-1)],h=t&&L.find(q=>q.s0>t.s1+3200&&q.s1<son-3000&&q.s0<t.s1+9000);if(h)o.push({s:t.s1-5,h})}
  return o}
const bos=(R,s)=>{const p=R.at(s,{});return!(p.br>.05||p.tun||p.urban>.3||p.cr>1)&&!(R.juncs||[]).some(j=>Math.abs(j.s-s)<60)&&!(R.events||[]).some(e=>s>e.s0-60&&s<e.s1+40)};
export class Yolda{
  constructor(g){this.g=g;Yolda.oturan?.removeFromParent();Yolda.oturan=null;this.biten=[];this.bu={};this.yan=null;this.bek=null;this.t=0;this.L=g.oda?.acik||g.road.net?[]:yerler(g.road)}
  bolum(k){return(this.g.store.get('yolda')||{})[k]||0}
  // sıradaki kişi: bu yolculukta görülmeyen, hikâyesi bitmeyen
  kim(i){const n=(this.g.road.seed>>>3)+i;for(let q=0;q<AD.length;q++){const k=AD[(n+q)%AD.length];if(!this.bu[k]&&this.bolum(k)<KISI[k].b.length)return k}return null}
  de(k,t){this.g.toast(`${KISI[k].ad}: “${t}”`,3+t.length*.055)}
  koy(k,s){const R=this.g.road,d=R.at(s,{}).hr+3.4,w=R.pose(s,d,{});return this.g.people.add({x:w.x,y:groundY(R,w.x,w.z,{s,d}),z:w.z,h:w.h+Math.PI/2,kind:KISI[k].tur,pose:'wave'})}
  otur(k){const n=KISI[k].tur,s=this.g.rig.seat;this.v=sit(n,'y',-.36,s.y-.249,s.z-.02,.94);this.g.carG.add(Yolda.oturan=this.v.crew.G)}
  kalk(){Yolda.oturan?.removeFromParent();Yolda.oturan=null;this.v=null}
  sus(b){if(this.bek){this.g.people.remove(this.bek.id);this.bek=null}if(b!==undefined)this.biten.push(b)}
  update(dt){const g=this.g,c=g.car,dur=Math.abs(c.v)<.6&&g.walk.mode==='drive',Y=this.yan;if(g.state!=='play'||!this.L.length)return;
    if(this.v){this.t+=dt;liven(this.v,g.cam.position.distanceToSquared(g.carG.position),this.t,c.v>.5?c.r/c.v:0)}
    if(this.giden&&Math.abs(c.s-this.giden.s)>160){g.people.remove(this.giden.id);this.giden=null}
    if(!Y){const i=this.L.findIndex((l,i)=>!this.biten.includes(i)&&Math.abs(l.s-c.s)<420),l=this.L[i];
      if(this.bek&&this.bek.i!==i)this.sus(this.bek.gordu&&c.s>this.bek.s?this.bek.i:undefined);
      if(!l||g.quests.job)return;if(!this.bek){const k=this.kim(i);if(!k)return this.biten.push(i);this.bek={i,k,s:l.s,id:this.koy(k,l.s),t:0}}
      const b=this.bek,D=l.s-c.s,B=KISI[b.k].b[this.bolum(b.k)];
      if(D<150&&D>0&&!b.gordu){b.gordu=true;g.needs.think(this.bolum(b.k)?`Şu el eden ${KISI[b.k].ad} değil mi?`:'Yol kenarında biri el ediyor. Yanında durabilirim.')}
      if(!dur||Math.abs(D)>12||c.d<0||c.d>c.road.hr+8){if(b.t>=2.4)g.rig.set('fr',0);b.t=0;return}
      if(!b.t){this.de(b.k,B[0]);g.people.talk(b.id,5)}const o=b.t;b.t+=dt;
      if(o<2.4&&b.t>=2.4){g.rig.set('fr',1)}if(o<3.3&&b.t>=3.3){this.yan={k:b.k,h:l.h.s0,son:l.h.s1,n:0,s:c.s};this.sus(b.i);this.otur(b.k);g.rig.set('fr',0);g.kaydet?.()}return}
    const B=KISI[Y.k].b[this.bolum(Y.k)],yol=c.s-Y.s,U=Y.h-Y.s;
    if(Y.n<B[1].length&&yol>U*(.12+Y.n*.27)&&c.v>5)this.de(Y.k,B[1][Y.n++]);
    if(!Y.uy&&Y.h-c.s<700){Y.uy=true;this.de(Y.k,'Şu ilerideki durakta inebilirim.')}
    if(c.hp<(Y.hp??c.hp)-.04)this.de(Y.k,'Ağır ağır gidelim, acelem yok!');Y.hp=c.hp;
    if(c.s>Y.son+500){const n=g.road.stops.find(t=>t.s0>c.s+300&&t.s1<g.road.home-600);if(n&&!Y.gec){Y.gec=true;Y.uy=false;Y.h=n.s0;Y.son=n.s1;this.de(Y.k,'Kaçırdık galiba. Sonraki durak da olur.')}else if(!n)Y.her=true;else Y.gec=false}
    Y.t=dur&&(Y.her||c.s>Y.h-25&&c.s<Y.son+30)?(Y.t||0)+dt:0;if(Y.t<.7)return;
    // iniş
    this.de(Y.k,B[2]);g.rig.set('fr',1);setTimeout(()=>g.rig.set('fr',0),1300);this.kalk();const p=g.road.pose(c.s,c.d+1.7,{}),w={x:c.x+(p.x-g.road.pose(c.s,c.d,{}).x),z:c.z+(p.z-g.road.pose(c.s,c.d,{}).z)};
    this.giden={s:c.s,id:g.people.add({x:w.x,y:groundY(g.road,w.x,w.z,{s:c.s,d:c.d+1.7}),z:w.z,h:c.h-Math.PI/2,kind:KISI[Y.k].tur,pose:'stand'})};
    if(typeof B[4]==='number')g.wallet.earn(B[4],KISI[Y.k].ad+' yakıta ortak oldu');else if(!g.cargo.put(B[4],null,1))g.wallet.earn(80,KISI[Y.k].ad+' yakıta ortak oldu');else g.toast('Bagaja küçük bir armağan bıraktı.',3);
    g.quests.say(KISI[Y.k].ad,B[3],75);const m=g.store.get('yolda')||{};m[Y.k]=this.bolum(Y.k)+1;g.store.set('yolda',m);this.bu[Y.k]=1;this.yan=null;g.kaydet?.()}
  // eve yolcuyla varılırsa orada iner
  save(){return{biten:this.biten,bu:this.bu,yan:this.yan&&{k:this.yan.k,h:this.yan.h,son:this.yan.son,n:this.yan.n,s:this.yan.s}}}
  load(d){if(!d||!this.L.length)return;this.biten=d.biten||[];this.bu=d.bu||{};if(KISI[d.yan?.k]&&this.bolum(d.yan.k)<KISI[d.yan.k].b.length){this.yan={...d.yan};this.otur(d.yan.k)}}
}
