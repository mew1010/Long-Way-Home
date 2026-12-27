// Evden gelen mesajlar ve görevler. Olaylar: on('trunk'|'took'|'home',eşya) on('act',tür). Mola süresi burada sayılır, 'stop' tek başına tik atmaz
import {rng,lerp} from './util.js';
import {siparis,IS,tl} from './wallet.js';
const A='Annem',B='Babam',E='Kız kardeşim',D='Dedem',N='Nora';
// hangi eşya hangi durakta (stops.js rafları g.stops.sells verirse o geçerli)
export const SELL={station:['oil','antifreeze','washer','water'],market:['milk','eggs','cheese','tea','coffee','sugar','water','bread','groceries','parcel','catfood','dogfood','batteries','lightbulb','toy','newspaper','watermelon','oranges','honey','blanket'],
  bakery:['bread','simit','cake'],pharmacy:['medicine'],florist:['flowers','oranges','watermelon','honey'],mechanic:['oil','antifreeze','sparetyre','toolbox','batteries'],rest:['water','firewood','honey','newspaper'],cafe:['tea','simit'],view:[]};
const PLACE={station:'benzinlik',market:'market',bakery:'fırın',pharmacy:'eczane',florist:'çiçekçi',mechanic:'tamirhane',rest:'dinlenme yeri',cafe:'kahveci',view:'seyir terası'};
// k anahtar, f kimden, q mesajlar, x görev satırı, i eşya | a davranış (w: durak türleri), r hazır yanıtlar, b onlara karşılık, ok bitince, next devamı, sub yalnız devam olarak
export const ASKS=[
  {k:'milk',f:A,q:['Dolapta süt kalmamış','Gelirken bir süt alır mısın canım'],x:'Süt al',i:'milk',r:['Tamam alırım','Yorgunum, bakarız'],b:['Sağ ol canım ❤️','Unutma ama, yoksa tatlı kalır akşama'],ok:'Aldın mı, harika. Akşama sıcak puding yaparım 😋'},
  {k:'bread',f:A,q:['Ekmek almayı unutmuşuz yine','İki tane al yeter'],x:'Ekmek al',i:'bread',r:['Alırım','Babam alsa olmaz mı'],b:['Tamam canım','Baban koltuktan kalkarsa söylerim 😄'],ok:'Oh iyi, sıcaksa ucunu yeme'},
  {k:'simit',f:E,q:['fırına uğrarsan halka çörek alsana','taze çıkmışından ama 🥺'],x:'Halka çörek al',i:'simit',r:['Kaç tane?','Sen yemezsin ki'],b:['5 tane al, dedem de bayılıyor','yerim yerim sen al 😂'],ok:'süpersin. sıcak çikolatayı hazırlıyorum 🥳'},
  {k:'eggs',f:N,q:['Merhaba {ad}, ben komşun Nora','Numaranı annenden aldım, yolda market görürsen bir kutu yumurta alır mısın bana'],x:'Nora\'ya yumurta al',i:'eggs',r:['Tabii alırım Nora','Yer kalırsa alırım'],b:['Çok teşekkür ederim, sağ olasın 🌸','Küçücük kutu zaten, bir köşeye sığar'],ok:'Çok sağ ol. Kırılmasın diye ayrı koy olur mu 🌸'},
  {k:'cheese',f:B,q:['Dolapta peynir bitmiş','Lezzetlisinden al, geçen seferki gibi olmasın'],x:'Peynir al',i:'cheese',r:['Tamam baba','Geçen seferki neydi ki'],b:['Sağ ol','Lastik gibiydi. Neyse sen seçersin 😅'],ok:'Tamamdır'},
  {k:'tea',f:B,q:['Evde çay bitmek üzere','Gelirken bir paket çay alıver'],x:'Bir paket çay al',i:'tea',r:['Alırım baba','Kahve içsek?'],b:['Tamam','Annen akşamları çay seviyor, unutma 🤫'],ok:'İyi, kurtardın bizi 👍'},
  {k:'coffee',f:E,q:['evde kahve yok ya','finaller başlıyor, acil durum bu 😭'],x:'Kız kardeşine kahve al',i:'coffee',r:['Tamam alıyorum','Biraz uyusan?'],b:['kralsın 👑','sınavdan sonra uyurum söz'],ok:'yaa teşekkürler, bir tane de sana yaparım ☕'},
  {k:'sugar',f:A,q:['Reçel yapıyorum şeker yetmedi','Yolunun üstündeyse bir paket şeker alır mısın'],x:'Şeker al',i:'sugar',r:['Ne reçeli?','Tamam anne'],b:['Çilek. Amcan koca bir sepet getirdi','Sağ ol canım ❤️'],ok:'Tam zamanında, ocağın altını kıstım bekliyorum'},
  {k:'melon',f:D,when:g=>g.sky?.type!=='snow',q:['karpuz görürsen al bi tane','vur bak tok ses gelsin'],x:'Dedene karpuz al',i:'watermelon',r:['Seçemem ki dede','Alırım dede'],b:['vur işte tok tok edecek','aferin'],ok:'soğuk suya koyarız gelince 🍉'},
  {k:'orange',f:A,q:['Dedenin burnu akıyor iki gündür','Portakal alsana biraz, sıkar içiririm'],x:'Portakal al',i:'oranges',r:['Tamam, iyi mi peki?','Alırım'],b:['İyi iyi, huysuzlanıyor o kadar','Sağ ol canım ❤️'],ok:'İyi oldu, akşam sıkarım hepinize 🍊'},
  {k:'groc',f:A,q:['Akşama kalabalığız, amcanlar da geliyor','Markete söyledim poşeti hazırlıyorlar, sen sadece al'],x:'Hazır market poşetini al',i:'groceries',r:['Amcamlar mı?','Tamam, alırım'],b:['Evet, uğrayacaklarmış. Yemeğe yetiş','Yemeğe yetiş ama'],ok:'Ohh, sofrayı kurmaya başlıyorum 🥘'},
  {k:'parcel',f:E,q:['kargom yanlış şubeye gitmiş ya','senin yolundaki markete bırakmışlar, alabilir misin'],x:'Kız kardeşinin kolisini marketten al',i:'parcel',r:['İçinde ne var?','Hallederim'],b:['kitap. ağır biraz, bagaja koy','cansın 💙'],ok:'geldi mi elineee. ezme sakın 😍'},
  {k:'parcel2',f:B,q:['Bana bir koli gelecekti, markete bırakmışlar','Adımı söyle verirler'],x:'Babanın kolisini marketten al',i:'parcel',r:['Yine mi matkap','Tamam baba'],b:['Matkap değil, matkap ucu','Sağ ol'],ok:'Annene bir şey deme koliyi 🤫'},
  {k:'med',f:A,q:['Dedenin tansiyon ilacı bitmiş, yeni söylüyor','Eczaneye reçeteyi yolladım, adını verince verirler'],x:'Dedenin tansiyon ilacını al',i:'medicine',r:['Hemen bakıyorum','Bugüne ilacı var mı?'],b:['Aman unutma bunu','Bu akşama bir tane var, yarına yok'],ok:'Oh, rahatladım. Dedene söyledim, sevindi 🙏',next:'medpaper'},
  {k:'medpaper',sub:1,f:D,q:['ilacı almışsın eline sağlık','bi de gazete al bulmacalı olsun'],x:'Dedene bulmacalı gazete al',i:'newspaper',r:['Alırım dede','Gazete mi kaldı dede'],b:['sağ olasın','kaldı kaldı markete sor'],ok:'gözlüğü buldum bekliyorum 🙂'},
  {k:'cake',f:E,q:['bugün Maya\'nın doğum günü unutmadın di mi','pastayı ben alacaktım ama yetişemiyorum, fırından sen alsan?'],x:'Maya\'nın pastasını al',i:'cake',r:['Unutur muyum','Eyvah unuttum'],b:['iyi çikolatalı olsun','belli. çikolatalı al affettirirsin 😬'],ok:'süper. düz gel, viraja sert girme pasta var 🎂',next:'gift'},
  {k:'gift',sub:1,f:E,q:['pasta tamam da hediye yok','market falan görürsen oyuncak bak, 6 yaşına giriyor'],x:'Maya\'ya oyuncak al',i:'toy',r:['Ne sever?','Bir şey bulurum'],b:['araba seviyor bu ara, senin yüzünden 😂','gürültülü olmasın yeter'],ok:'gizli tut, paketleyeceğim gelince 🤐',next:'bdayflower'},
  {k:'bdayflower',sub:1,f:E,q:['bi şey daha, gerçekten son','anneme de çiçek alsak? iki gündür mutfakta 🌷'],x:'Anneme çiçek al',i:'flowers',r:['Güzel fikir','Parayı bölüşürüz'],b:['biliyorum','tamam tamam'],ok:'hiç çaktırmıyorum 🤐'},
  {k:'flowers',f:B,q:['Annenle evlilik yıldönümümüz bugünmüş','Bir çiçek al da ben almış olayım'],x:'Baban adına çiçek al',i:'flowers',r:['Baba ya','Rengi ne olsun?'],b:['Aramızda 🤫','Ne bileyim, kırmızı'],ok:'Sağ ol. Kapıda bana ver, içeri ben sokarım 👍'},
  {k:'cat',f:E,q:['Momo mamasını bitirmiş, suratıma bakıp miyavlıyor','kedi maması alır mısın 😿'],x:'Momo\'ya kedi maması al',i:'catfood',r:['Alırım','Peynir versene'],b:['Momo teşekkür ediyor','peynire burun kıvırıyor prenses'],ok:'söyledim, kapının önüne oturdu bekliyor 🐾',next:'milkcat'},
  {k:'milkcat',sub:1,f:E,q:['bu arada Momo sıcak bir yer arıyor','market görürsen küçük bir battaniye baksana 🐱'],x:'Momo\'ya battaniye al',i:'blanket',r:['Kediye battaniye mi','Bakarım'],b:['kışın görürsün üstüne nasıl kurulduğunu','teşekkürleer'],ok:'rengi güzel mi bari'},
  {k:'dogfood',f:E,q:['dinlenme yerlerinde hep aç köpekler oluyor ya','bagajda bir paket köpek maması dursun mu, görünce verirsin 🐶'],x:'Köpek maması al',i:'dogfood',r:['İyi fikir','Yer varsa alırım'],b:['di mi','bir pakete yer bulunur'],ok:'harikasın 🥰',next:'feed'},
  {k:'feed',sub:1,f:E,q:['dinlenme yerlerinde hep köpek oluyor, görürsen dur bak','mamadan bir kap koy'],x:'Dinlenme yerinde köpeği besle',a:'dog',w:['rest'],r:['Görürsem dururum','Tamam'],b:['süpersin','görürsen ama, trafikte durma'],ok:'yaa kuyruğunu sallamıştır kesin 🥰'},
  {k:'battery',f:D,q:['kumandanın pili bitti','kalkıp basıyorum televizyona'],x:'Dedenin kumandasına pil al',i:'batteries',r:['Alırım dede','Spor oluyor işte'],b:['sağ ol','bu yaşta spor mu olur'],ok:'maç dokuzda ona göre'},
  {k:'bulb',f:B,q:['Kapının önündeki ampul patladı','Bir tane al da gelince görelim birbirimizi'],x:'Kapı için ampul al',i:'lightbulb',r:['Tamam baba','Kaç vat?'],b:['Sarı ışık olsun','Fark etmez, sarı olsun'],ok:'İyi, merdiveni çıkardım 💡'},
  {k:'tool',f:B,q:['Takım çantası komşuda kaldı, adam taşınmış','Tamirhanede falan bir tane bak'],x:'Takım çantası al',i:'toolbox',r:['Komşu taşınmış mı?','Bakarım'],b:['Hem de çantayla','İdare edecek bir şey olsun yeter'],ok:'Güzel. Bunu kimseye vermiyorum 😎'},
  {k:'spare',f:B,q:['Senin stepne kaç yıllık biliyor musun','Tamirhane görürsen bir stepne al, bagajda dursun'],x:'Yedek lastik al',i:'sparetyre',r:['Haklısın','Bir şey olmaz baba'],b:['Haklıyım tabii','Ben de öyle demiştim, yağmurda iki saat bekledim'],ok:'Aferin. İçim rahat etti'},
  {k:'wood',f:A,q:['Akşam soğuk olacakmış, sobayı kurduk','Yol kenarında odun satan olursa bir bağ al'],x:'Bir bağ odun al',i:'firewood',r:['Soba mı kurdunuz','Alırım anne'],b:['Deden ısrar etti, çıtırtısını özlemiş','İyi olur canım ❤️'],ok:'Tamam, deden sobanın başına geçti bile',next:'woodtea'},
  {k:'woodtea',sub:1,f:D,q:['soba yandı','sıcak sıcak halka çörek olsa iyi giderdi yanına'],x:'Soba başına halka çörek al',i:'simit',r:['Mesaj alındı dede','Akşam yemeği var ya'],b:['ben bir şey demedim','yemek başka çörek başka'],ok:'sobanın yanında harika gider'},
  {k:'honey',f:N,q:['Yol kenarında taze bal satıyorlar oralarda','Bana bir kavanoz alır mısın, doğalından'],x:'Nora\'ya bal al',i:'honey',r:['Doğalını nasıl anlayacağım','Bakarım Nora'],b:['Kıvamı koyuysa iyidir','Çok teşekkürler 🌸'],ok:'Parasını yolladım, üstü sende kalsın'},
  {k:'paper',f:D,q:['gazete al gelirken','spor sayfası içinde olsun geçen yoktu'],x:'Dedene gazete al',i:'newspaper',r:['Tamam dede','Telefondan okusana'],b:['haydi bakalım','telefonda yazı küçük'],ok:'iyi'},
  {k:'water',f:A,q:['Mahallenin suyu kesik, akşama gelirmiş','Bir bidon içme suyu al ne olur ne olmaz'],x:'Bir bidon su al',i:'water',r:['Tamam','Yine mi kesik'],b:['Sen de iç yolda','Boru patlamış, her hafta aynı'],ok:'İyi, akşam kahvesini onunla yaparız'},
  {k:'oil',f:B,q:['O arabanın yağı eksiltiyordu','Benzinlikten bir kutu yağ al, bagajda bulunsun'],x:'Bir kutu motor yağı al',i:'oil',r:['Alayım baba','Daha yeni değişti'],b:['Yağsız kalma 👍','Değişen eksilmez mi'],ok:'Tamam. Kaputu açmışken seviyeye de bakarsın'},
  {k:'anti',f:B,q:['Bizim arabaya antifriz lazım, geceler soğudu','Benzinlikte olur, bir tane al'],x:'Babana antifriz al',i:'antifreeze',r:['Tamam baba','Hangi renk?'],b:['Sağ ol','Bizimki yeşil, ama sen hangisini bulursan'],ok:'Güzel, yarın hallederim'},
  {k:'washer',f:B,q:['Benzinliğe girersen cam suyu al','Bizimki bitti, silecek kuru kuru gıcırdıyor'],x:'Cam suyu al',i:'washer',r:['Alırım','Sabunlu su koysana'],b:['Tamam','Koydum, köpürdü'],ok:'Sağ ol'},
  {k:'yog',f:A,q:['Akşama sıcak domates çorbası var, yanına ekmek lazım','Fırının önünden geçersen al'],x:'Akşam yemeğine ekmek al',i:'bread',r:['Domates çorbası mı, geliyorum','Tamam anne'],b:['Sıcak sıcak bekliyor 🥣','Sağ ol'],ok:'Çorbayı ısıtmaya başladım'},
  // davranışlar
  {k:'photo',f:E,q:['oralarda seyir terası var, manzarası çok iyi','durup bir foto atsana 📸'],x:'Seyir terasında dur, fotoğraf çek',a:'photo',w:['view'],r:['Atarım','Işık kötü'],b:['yan çekme ama','olsun at sen'],ok:'ooo duvar kağıdı yaptım bunu 😍'},
  {k:'rest',f:A,q:['Kaç saattir direksiyondasın','Bir yerde dur, bir kahve iç, bacakların açılsın ☕'],x:'Mola ver, kahve iç',a:'tea',w:['cafe','rest'],r:['Dururum bir yerde','İyiyim ben anne'],b:['Acele etme, yemek bekler','İyisin de yine dur'],ok:'İyi yaptın. Yüzünü de yıkasaydın'},
  {k:'air',f:B,q:['Lastiklere en son ne zaman baktın','Benzinlikte hava var, bir bas'],x:'Benzinlikte lastiklere hava bas',a:'tyre',w:['station'],r:['Bakarım baba','Geçen ay'],b:['Dördüne de bak','Geçen ay geçen aydı'],ok:'Tamam, şimdi rahat gelirsin 👍'},
  {k:'hood',f:B,q:['Uygun bir yerde dur, kaputu aç','Yağına suyuna bir göz at, uzun yol bu'],x:'Kaputu aç, yağa ve suya bak',a:'hood',r:['Tamam bakıyorum','Lamba yanmıyor ki'],b:['Motor sıcaksa su kapağını açma','Lamba yanınca geç olur'],ok:'Eksik varsa tamamla, benzinlikte satılıyor'},
  {k:'help',f:E,q:['yol grubuna yazmışlar, ilerde bir araba kalmış yolda','geçerken bir baksan? kimse durmamış'],x:'Yolda kalan araca yardım et',a:'help',w:['help'],r:['Bakarım','Geç kalırım'],b:['iyi insansın 💙','iki dakika ya, sen de kalmıştın bir kere'],ok:'gruba yazmış adam, plakanı veriyo teşekkür ediyo'},
  {k:'lights',f:B,q:['Farların açık mı','Gündüz de olsa yak, karşıdan daha iyi görünürsün'],x:'Farları yak',a:'lights',when:g=>!g.car.lights,r:['Yakıyorum','Gündüz gözüne mi'],b:['Tamam','Evet, gündüz gözüne'],ok:'Aferin'},
  {k:'slow',f:A,q:['Haberlerde kaza gösterdiler, içim daraldı','Biraz yavaş gel ne olur 🙏'],x:'2 km boyunca 90\'ı geçme',a:'slow',r:['Tamam anne, yavaşlıyorum','Zaten yavaşım'],b:['Yemek kaçmıyor','Daha da yavaş'],ok:'Böyle gel işte, sen gelene kadar oturmam zaten ❤️'},
  {k:'fuel',f:B,q:['Depo ne durumda','Çeyreğe düşmeden doldur, oralarda benzinlik seyrek'],x:'Depoyu doldur',a:'fuel',w:['station'],when:g=>g.car.fuel<g.car.tank*.7,r:['İlk benzinlikte dolduruyorum','Yeter bu bana'],b:['Güzel','Bana da yeterdi, ittim sonra'],ok:'Tamam, artık durmadan gelirsin'},
  {k:'glass',f:E,q:['geçen görüntülü konuşurken ön cam rezaletti','bir sil şunu ya 🙈'],x:'Ön camı temizle',a:'wipe',when:g=>g.care?.dirt>.3,r:['Siliyorum','O kadar da değil'],b:['oh be','o kadar'],ok:'işte bu ✨'}
];
const BY=Object.fromEntries(ASKS.map(a=>[a.k,a]));
const chain=a=>a?1+chain(BY[a.next]):0;
// görev olmayan aile sohbeti: [kimden, metin, yanıtlarım, onların karşılığı]; {ad} oyuncunun adıdır, ek almaz, ad boşsa silinir
const TALK=[[E,'{ad} naber, sıkılmadın di mi yolda 😄',['Yok, iyi gidiyor','Biraz, bir şeyler anlat','Radyo var, idare ediyorum 🎶'],['oh iyi','annem mutfağı topladı üçüncü kez, haberler bu kadar 😂','babam gibi olmuşsun']],
  [E,'babam garajı topluyor, senin eski bisikleti buldu 🚲',['Atmasın sakın','Hâlâ duruyor muymuş','Sana kalsın o'],['söyledim, kenara koydu','duruyor da lastikleri yok','istemem zinciri paslı 🙄']],
  [A,'Odanı havalandırdım, yorganı değiştirdim ❤️',['Ellerine sağlık anne','Zahmet etmeseydin','Kalın olanı mı koydun?'],['Sen gel de rahat uyu','Ne zahmeti canım','Kalını koydum, soğuk buralar']],
  [D,'geldin mi',['Yoldayım dede','Az kaldı dede','Kahveyi koy geliyorum ☕'],['iyi yavaş gel','iyi iyi','koyarız']],
  [B,'Bizim orada yol çalışması vardı, bitmiş',['İyi haber','Sonunda ya','Kaç aydır sürüyordu'],['Rahat gelirsin','Sorma 😅','Yazdan beri']],
  [E,'Momo senin yatağa yerleşti, kaldıramıyoruz 😹',['Kalsın, beraber yatarız','İndirin onu','Fotoğrafını at'],['dünden razı zaten','sen indir cesaretin varsa','uyanınca atarım']],
  [N,'Annen söyledi geliyormuşsun, fırına elmalı turta koydum 🥧',['Harikasın Nora','Tarçınlı mı?','Zahmet etmeseydin'],['Afiyet olsun','Tarçınlı tabii, bilirim seni 🌸','Ne zahmeti, iki dakikalık iş']],
  [A,'Amcan aradı, seni sordu',['Selam söyle','Akşam ararım ben onu','Bir şey mi olmuş?'],['Söylerim canım','Ara ara, sevinir','Yok, merak etmiş öyle']],
  [B,'Radyoyu tamir ettim. Tek kanal çekiyor',['O da bir şey','Hangi kanal?','Yenisini alalım baba'],['Öyle dedim ben de','Eski klasikler. Şikâyetim yok','Bu daha sağlam 👍']],
  [E,'annem beşinci kez saate baktı 👀',['Söyle geliyorum','Altıncıya kalmaz gelirim','Oyala biraz'],['söyledim, yine baktı','görücez 😏','nasıl oyalıyım kadın camda']],
  [D,'hava bozacak dizim ağrıyo',['Senin diz şaşmaz dede','Battaniyeyi ört dizine','Hava durumunda ne diyor?'],['şaşmaz','örttüm','onlar bilmez']],
  [A,'Yolda bir şeyler ye ama akşama yer bırak 🍲',['Bıraktım bile','Ne yaptın akşama?','Halka çörek yedim az önce'],['Aferin','Gelince görürsün','Çörekle doyulmaz, dikkat et']],
  [E,'dedem uyudu, televizyonu kapatınca uyandı izliyodum dedi 😂',['Klasik','Kapatmasana','Selam söyle dedeme'],['her akşam aynı','ses sonuna kadar açık ama','söyledim, eline sağlık dedi. duymadı galiba']],
  [B,'Orada benzin kaç para olmuş?',['43,86 baba','Sorma baba','Doldurdum bile, bakmadım'],['Geçen hafta 41\'di','Sormadım say','Bakmadan doldurulur mu']],
  [E,'sana playlist yaptım, içinde babamın eski şarkıları da var 🎶',['Aç bakalım gelince','Kaç tane koydun?','Babam mı zorladı?'],['tamamm','on yedi. onu babamın','rica etti diyelim 😂']],
  [A,'Atkını almış mıydın yanına?',['Aldım anne','Arabada, arka koltukta','Unuttum ya'],['Aferin, boynunu sıkı tut','Boynunda dursun o','Biliyordum. Burada bir tane daha var']],
  [D,'sobayı yaktık',['Oh, mis gibi','Sıcak çikolata var mı?','Üşüme dede'],['odun iyi bu sene','var, sana ayırdım ☕','üşümem ben']],
  [E,'karşı komşunun köpeği doğurmuş, beş tane 🐶',['Hepsini al','Fotoğraf at','Babam duymasın'],['babam bir tanesine isim verdi bile','uyuyolar, uyanınca','geç kaldın, duydu']],
  [B,'Senin odanın ampulü yanmıyordu, taktım',['Sağ ol baba','Ben gelince yapardım','Sarı ışık mı?'],['Lafı olmaz','Üç senedir yapacaktın','Sarı. Beyaz göz yoruyor']],
  [A,'Kışlık reçeli açtım, bu sene harika olmuş 🍓',['Bana da kalsın','Çilek mi?','Sen yaparsın da kötü olur mu'],['Koca kavanoz var, bitmez','Çilek, şeftali, karışık','Hadi oradan ❤️']],
  [D,'maç kaçta',['Dokuzda dede','Bugün maç yok dede','Yetişmeye çalışırım'],['iyi','nasıl yok','yetiş beraber bakalım ⚽']],
  [N,'Annene ev yapımı sos bıraktım, dönerken götürürsün 🍅',['Çok sağ ol Nora','Senin sosun başka oluyor','Bagajda yer kalmayacak 😄'],['Afiyet olsun 🌸','Fesleğen de koydum içine','Sıkıştırırız bir köşeye']],
  [E,'gelince ilk ne yiyeceksin',['Annem ne yaptıysa','Ev yapımı makarna varsa o','Önce uyurum'],['cevap değil bu','VAR. ama ben söylemedim 🤐','yatağında Momo var hatırlatırım']],
  [B,'Kar lastikleri duruyor değil mi arabada?',['Duruyor baba','Geçen ay taktırdım','Gayet iyi tutuyor'],['İyi','Bak buna sevindim 👍','Yine de mesafeyi koru']],
  [A,'Kapıyı kilitlemiyorum, geç gelirsen de gir',['Tamam anne','Beklemeyin, yatın siz','Anahtarım var zaten'],['Çorba ocakta olacak','Ben yatmam sen gelmeden','Olsun, açık dursun']]];
// arabanın derdi: telefonda gönderilmeyi bekleyen taslak olur, kendiliğinden gitmez
const CARE=[[/^oil/,'Baba yağ lambası yandı','Kenara çek, yağsız sürme. Benzinlikte var, bir kutu koy'],[/^(coolant|temp)/,'Baba hararet yükseliyor','Dur, motor soğusun. Kapağı sıcakken açma sakın'],[/^(tyre|tread)/,'Baba lastik uyarısı verdi','Yavaşla. İlk benzinlikte hava bas, tutmazsa tamirhaneye'],[/^battery/,'Baba akü ışığı yanıyor','Radyoyu falan kapat, stop etmeden bir tamirhaneye git'],[/^fuel/,'Benzin az kaldı baba','Hızlanma, 80le git. İlk benzinliğe gir'],[/^washer/,'Cam suyu bitmiş baba','Benzinlikte satıyorlar, o camla gelme'],[/^engine/,'Baba motordan ses geliyor','Zorlama arabayı. Dur bir kaputa bak']];
const WEATHER={snow:[B,'Kar başlamış oralarda. Takip mesafesini aç, frene asılma ❄️',['Yavaş gidiyorum baba','Yol açık, rahat','Zincir var mı bizde?'],['Aferin','Açıksa da güvenme','Bagajda, yedek lastiğin altında']],rain:[A,'Yağmur varmış orada, aman yavaş 🌧️',['Tamam anne','Silecekler çalışıyor, merak etme','Hafif çiseliyor'],['Hadi bakalım','Cam da buğulanır, aç klimayı','Olsun, yine yavaş']],fog:[B,'Sis varsa uzunu yakma, kısayla gel',['Biliyorum baba','Göz gözü görmüyor','Tamam, yavaşladım'],['İyi','Gerekirse çek kenara bekle','Aferin 👍']]};
// direksiyondayken geçiştirme: her göreve üçüncü yanıt
const LATER=['Şu an sürüyorum, durunca yazarım','Direksiyondayım, sonra konuşalım 🚗','Durunca bakarım'],SOON={[A]:'Tamam canım, yola bak sen ❤️',[B]:'Doğru, sürerken yazma',[E]:'tamam tamam yola bak 🙈',[D]:'olur canım',[N]:'Aman dikkat et, önüne bak sen 🌸'};
// 25 km'de 5, 60'ta 9, 150'de 14 görev; sınırsızda 0 (sürekli)
export const quota=km=>!isFinite(km)?0:km<=60?Math.round(Math.max(1,lerp(5,9,(km-25)/35))):Math.round(lerp(9,14,Math.min(2,(km-60)/90)));
// yol üstü taşıma işleri: yalnızca görevlisi olan duraklarda, mesafeye göre 10'a yuvarlı ücret
const STAFF=['market','mechanic','station','bakery','pharmacy','florist','cafe'];
const DAT={market:'markete',mechanic:'tamirhaneye',station:'benzinliğe',bakery:'fırına',pharmacy:'eczaneye',florist:'çiçekçiye',cafe:'kahveciye'};
export const tasimaUcret=km=>Math.round((200+km*45)/10)*10;
const yerde=ad=>{const m=ad.toLocaleLowerCase('tr').match(/[aeıioöuü](?=[^aeıioöuü]*$)/),ince=m&&/[eiöü]/.test(m[0]),sert=/([fstkçşhp]|[tkpsf]e)$/i.test(ad),iyelik=/(dibi|ağzı|burnu)$/i.test(ad);return ad+"'" +(iyelik?'n':'')+(sert&&!iyelik?'t':'d')+(ince?'eki':'aki')};
// verilen görev yapılana ya da eve varana dek listede kalır; sınırsız yolda liste 6'yı geçmesin
const START=800,OPEN=6,cap=s=>s[0].toLocaleUpperCase('tr')+s.slice(1);
export class Quests{
  constructor(g){this.g=g;this.r=rng((g.road.seed??g.seed??1)^0x51ab);Object.assign(this,{tasks:[],messages:[],q:[],used:[],brought:[],given:0,nextS:START+250,talkS:START+2600,talkI:this.r.int(0,TALK.length-1),chain:null,once:{},draft:null,hold:0,tick:0,time:0,n:0,job:null,jobDone:[]});this.deliveredTo=new Set();this.hp=g.car?.hp??1}
  get home(){const h=this.g.road.home;return h>0?h:Infinity}
  get open(){return this.tasks.filter(t=>!t.done)}
  sells(type,item){const x=this.g.stops?.sells;return(typeof x==='function'?x.call(this.g.stops,type):SELL[type]||[]).includes(item)}
  // ileride bu isteğin yapılabileceği ilk yer
  find(a,s){const R=this.g.road,ok=t=>a.i?this.sells(t,a.i):a.w?.includes(t);let b=null;
    const see=(p,type)=>{if(p.s0>s&&p.s0<this.home&&ok(type)&&(!b||p.s0<b.s0))b={s0:p.s0,s1:p.s1,type}};
    for(const p of R.stops||[])see(p,p.type);for(const p of R.stations||[])see(p,'station');
    if(a.a==='help')for(const p of R.events||[])if(p.type==='breakdown'&&p.dir>0)see(p,'help');return b}
  has(i){return(this.g.cargo?.list||[]).some(c=>c.id===i)||this.g.walk?.held?.id===i}
  inTrunk(i){return(this.g.cargo?.list||[]).some(c=>c.id===i)}
  // koli yakında yerdeyse kayıp değildir
  get yerdeKoli(){const w=this.g.walk;return!!w?.ground?.some(i=>i.id==='emanet'&&Math.hypot(i.m.position.x-w.x,i.m.position.z-w.z)<60)}
  // --- yol üstü paralı taşıma işi (tek iş, deterministik, cezasız) ---
  get jobTask(){const j=this.job;return j?{id:'tasima-'+j.from,text:`Koliyi ${j.toText} bırak (${tl(j.pay)})`,done:false,p:j.to,tasima:1}:null}
  offerFor(st){const R=this.g.road;if(!st||R?.net||this.job||this.jobDone.includes(st.s0)||this.deliveredTo?.has(st.s0))return null;
    const type=st.type||(R.stations?.includes(st)?'station':null);if(!STAFF.includes(type))return null;
    const s0=st.s0,src=(st.s0+(st.s1??st.s0+60))/2;R.ensure?.(s0+11000);
    const r=rng(((R.seed??this.g.seed??1)^Math.imul(Math.round(s0),2654435761))>>>0);if(r()>.68)return null; // bazı duraklarda teklif çıkar
    const home=this.home,all=[];for(const p of R.stops||[])if(STAFF.includes(p.type))all.push({st:p,type:p.type,m:(p.s0+p.s1)/2});
    for(const p of R.stations||[])all.push({st:p,type:'station',m:(p.s0+p.s1)/2});
    const cand=all.filter(c=>c.st.s0!==s0&&(c.st.s1??c.st.s0)<home&&c.m-src>=3000&&c.m-src<=10000);if(!cand.length)return null;
    const diff=cand.filter(c=>c.type!==type),t=r.pick(diff.length?diff:cand),d=t.m-src,km=Math.max(1,Math.round(d/1000)),pay=tasimaUcret(d/1000);
    const town=(R.towns||[]).filter(q=>!q.isHome).sort((a,b)=>Math.abs((a.s0+a.s1)/2-t.m)-Math.abs((b.s0+b.s1)/2-t.m))[0];
    const toText=(town&&Math.abs((town.s0+town.s1)/2-t.m)<2200?yerde(town.name):'ilerideki')+' '+DAT[t.type];
    return{from:s0,to:t.st.s0,toType:t.type,toText,km,pay}}
  showParcel(st){return!!(st&&!this.g.road?.net&&(this.deliveredTo?.has(st.s0)||this.offerFor(st)))}
  jobConfirm(st){return!!(this.jobAsk&&this.jobAsk.s0===st?.s0&&this.time-this.jobAsk.at<=5)}
  jobLabel(st){if(!st||this.g.road?.net)return null;const j=this.job,held=this.g.walk?.held?.id==='emanet',trunk=this.inTrunk('emanet'),ask=this.jobConfirm(st);
    if(j){if(st.s0===j.to)return held?`Emanet koliyi teslim et · ${tl(j.pay)}`:trunk?'Koliyi bagajdan alıp buraya bırak':this.yerdeKoli?'Koli yerde duruyor, önce onu al':ask?'İptali onayla (tekrar bas)':'Koli kayboldu, işi iptal et';
      if(st.s0===j.from)return held?(ask?'Vazgeçmeyi onayla (tekrar bas)':'Koliyi geri ver (işten vazgeç)'):trunk?'Vazgeçmek için koliyi bagajdan alıp geri ver':this.yerdeKoli?'Koli yerde duruyor, önce onu al':ask?'İptali onayla (tekrar bas)':'Koli kayboldu, işi iptal et';return null}
    const o=this.offerFor(st);return o?`Şu koliyi ${o.toText} bırakır mısın? ${o.km} km, ${tl(o.pay)}`:null}
  jobAct(st){if(!st||this.g.road?.net)return false;const j=this.job,held=this.g.walk?.held?.id==='emanet',trunk=this.inTrunk('emanet');
    const askCancel=(lost)=>{if(!this.jobConfirm(st)){this.jobAsk={s0:st.s0,at:this.time};this.g.toast?.(lost?'İşi iptal etmek için tekrar bas.':'İşten vazgeçmek için tekrar bas.',3);return false}this.jobAsk=null;return this.cancelJob(lost)};
    if(j){if(st.s0===j.to){if(held)return this.deliverJob(st);if(trunk){this.g.toast?.('Koli bagajda, bagajdan alıp buraya bırak.',3);return false}if(this.yerdeKoli){this.g.toast?.('Koli yerde duruyor, önce onu al.',3);return false}return askCancel(true)}
      if(st.s0===j.from){if(held)return askCancel(false);if(trunk){this.g.toast?.('Vazgeçmek için koliyi bagajdan alıp geri ver.',3);return false}if(this.yerdeKoli){this.g.toast?.('Koli yerde duruyor, önce onu al.',3);return false}return askCancel(true)}return false}
    return this.acceptJob(st)}
  acceptJob(st){const o=this.offerFor(st);if(!o)return false;if(this.g.walk?.give&&!this.g.walk.give('emanet'))return false;
    this.job={...o};this.jobAsk=null;this.g.toast?.(`Koliyi aldın. Bagaja koyup ${o.toText} bırak.`,4);this.g.phone?.up?.(5);this.g.phone?.render?.();return true}
  deliverJob(st){const j=this.job;if(!j||!st||st.s0!==j.to||this.jobDone.includes(j.from)||this.g.walk?.held?.id!=='emanet')return false;
    this.g.walk.take?.();this.jobDone.push(j.from);this.deliveredTo.add(j.to);this.job=null;this.jobAsk=null;
    this.g.audio?.play?.('place',.6);this.g.wallet?.earn(j.pay,'Taşıma ücreti');this.g.phone?.render?.();return true}
  cancelJob(lost=false){if(!this.job)return false;if(!lost&&this.g.walk?.held?.id==='emanet'){this.g.walk.take?.();this.g.audio?.play?.('place',.5)}
    const gr=this.g.walk?.ground;if(gr)for(let i=gr.length-1;i>=0;i--)if(gr[i].id==='emanet'){this.g.scene?.remove(gr[i].m);gr.splice(i,1)}
    this.job=null;this.jobAsk=null;this.g.toast?.(lost?'Taşıma işi iptal edildi.':'Taşıma işinden vazgeçtin, koli geri verildi.',3);this.g.phone?.render?.();return true}
  // --- mesaj kuyruğu ---
  say(from,text,wait=2.5,x={}){const last=this.q.length?this.q[this.q.length-1].at:this.time;this.q.push({at:Math.max(last,this.time)+wait,m:{from,text,...x}})}
  ad(t){const n=this.g.opt?.name||'';return t.replace(/\{ad\} | ?\{ad\}/g,k=>n&&k.replace('{ad}',()=>n))}
  send(m){m.text=this.ad(m.text);const h=((this.g.sky?.t??.5)*24)%24;m.t=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0');m.id=++this.n;this.messages.push(m);{const w=this.messages.filter(m=>m.replies);if(w.length>3)delete w[0].replies}if(this.messages.length>120)this.messages.shift();this.g.phone?.push(m)}
  // telefonda seçilen yanıt (balonu phone.js ekler). Oyuncu seçmeden hiçbir şey gitmez; karşılık yazı ya da [kimden, yazı]
  reply(m,text,i=0){if(!m?.replies?.[i])return;const b=(m.b||BY[m.k]?.b)?.[i];delete m.replies;if(m===this.draft)this.draft=null;if(b)this.q.unshift({at:this.time+3,m:Array.isArray(b)?{from:b[0],text:b[1]}:{from:m.from,text:b}})}
  // --- görev verme ---
  pick(s){const N=quota((this.home-START)/1000)||Infinity,left=N-this.given,acts=this.tasks.slice(-2).filter(t=>t.act).length,rest=this.home-s;
    const fit=a=>{if(a.when&&!a.when(this.g)||a.i&&this.has(a.i)||this.open.some(t=>a.i&&t.item===a.i||a.a&&t.act===a.a))return null;const p=this.find(a,s+350),free=!a.i&&!a.w;
      if(!p&&!free&&(a.w||rest<9000||!this.sells('market',a.i)&&!this.sells('station',a.i)))return null;if(free&&rest<4000)return null;return{a,p}};
    if(this.chain){const c=fit(BY[this.chain]);if(c&&(c.p||!c.a.i)){this.chain=null;return c}}
    let l=ASKS.filter(a=>!a.sub&&!this.used.includes(a.k)&&chain(a)<=left&&(this.given||a.i)&&!(a.a&&acts)).map(fit).filter(Boolean);
    const near=l.filter(c=>c.p);if(near.length)l=near.concat(this.given?l.filter(c=>c.a.a&&!c.p):[]);
    // ilk görev ilk durakta yapılabilsin; sonra son verilen durak türü tekrar etmesin
    if(!this.given&&near.length){const f=Math.min(...near.map(c=>c.p.s0));l=near.filter(c=>c.p.s0===f)}else{const d=l.filter(c=>!c.p||c.p.type!==this.lastType);if(d.length)l=d}
    return l.length?this.r.pick(l):null}
  give(a,p,s){const id=a.k+'-'+this.given++;this.used.push(a.k);if(this.used.length>ASKS.length-14&&this.home===Infinity)this.used.splice(0,12);this.lastType=p?.type;
    const t={id,k:a.k,from:a.f,text:a.x,done:false,s,p:p?.s0??null};if(a.i)t.item=a.i;else{t.act=a.a;t.base=this.level(a.a)}
    this.tasks.push(t);
    const R={replies:[...a.r,LATER[this.given%3]],b:[...a.b,SOON[a.f]],k:a.k};a.q.forEach((x,i)=>this.say(a.f,x,i?2.8:.5,i===a.q.length-1&&!p?{task:id,...R}:{task:id}));
    if(p&&p.type!=='help')this.say(a.f,this.hint(p,s,a.f,a.i),3,{task:id,...R});else if(p)Object.assign(this.q[this.q.length-1].m,R);this.g.phone?.render?.()}
  hint(p,s,f,item){const km=(p.s0-s)/1000,w=km<1.3?'az ilerde':Math.round(km)+' km ilerde',n=p.type==='florist'&&item!=='flowers'?'yol üstü tezgâhı':PLACE[p.type]||'durak',x=this.r.pick([`${w} ${n} var galiba`,`haritada ${w} ${n} görünüyor`,`${w} ${n} olacak`]);return f===E||f===D?x:cap(x)}
  // iş bitince bekleyen hazır yanıtlar anlamsız kalır
  mute(t){for(const m of[...this.messages,...this.q.map(q=>q.m)])if(m.task===t.id)delete m.replies}
  finish(t){if(t.done)return;t.done=true;this.mute(t);if(t.item)this.g.wallet?.earn(siparis(t.item),t.from+' yolladı');this.say(t.from,BY[t.k].ok,4);this.chain=BY[t.k].next||this.chain;this.g.audio?.chime?.();this.g.phone?.render?.()}
  on(e,x){const o=this.open;
    if(e==='trunk'){const t=o.find(t=>t.item===x);if(t)this.finish(t)}
    else if(e==='act'){if(Object.hasOwn(IS,x))this.g.wallet?.earn(...IS[x]);const k=/tyre|air|inflate|lastik/i.test(x)?'tyre':/hood|engine|check|oil|coolant/i.test(x)?'hood':/dog|köpek/i.test(x)?'dog':/help|breakdown|repair|jump/i.test(x)?'help':/photo|foto|view/i.test(x)?'photo':/tea|rest|coffee|sit|mola/i.test(x)?'tea':/wipe|glass/i.test(x)?'wipe':x,t=o.find(t=>t.act===k);if(t)this.finish(t)}
    else if(e==='home'){if(x===undefined){if(this.job){this.job=null;const i=this.g.cargo?.list?.findIndex(b=>b.id==='emanet')??-1;if(i>=0)this.g.cargo.take?.(i);this.g.phone?.render?.()}return}this.brought.push(x);const t=o.find(t=>t.item===x);if(t)this.finish(t)}}
  // davranışın durumdan okunan başlangıç değeri
  level(a){const g=this.g;return a==='tyre'?Math.min(...(g.care?.tyres||[{p:1}]).map(t=>t.p)):0}
  watch(t,s,dt){const g=this.g,c=g.car;
    if(t.act==='lights')return c.lights;if(t.act==='fuel')return c.fuel>=c.tank*.93;if(t.act==='hood')return!!g.rig?.isOpen?.('hood');if(t.act==='wipe')return g.care&&g.care.dirt<.08;
    if(t.act==='tyre'){const m=this.level('tyre');return m>=.95&&m>t.base+.02}
    if(t.act==='slow'){if(c.v>25.6||t.from0===undefined)t.from0=s;return s-t.from0>2000}
    return false}
  parked(s,dt){const w=this.g.walk;if(!w?.active||this.g.car.v>.5){this.hold=0;return}if(!(this.g.road.stops||[]).some(p=>(p.type==='cafe'||p.type==='rest')&&s>p.s0-15&&s<p.s1+15)){this.hold=0;return}
    if(this.hold<14&&(this.hold+=dt)>=14)this.on('act','rest')}
  // bir kez ya da aralıklı tepki
  react(id,gap,f){if(this.time<(this.once[id]??-1)||this.time<(this.quiet||0)||this.q.length)return;this.once[id]=this.time+gap;this.quiet=this.time+25;f()}
  update(dt){const g=this.g,c=g.car;if(g.start?.disari)return;this.time+=dt;
    while(this.q.length&&this.q[0].at<=this.time){const{m}=this.q.shift();if(m.replies)m.replies=[...m.replies];this.send(m)}
    
    this.hp=c.hp;if((this.tick-=dt)>0)return;const step=.5-this.tick;this.tick=.5;
    const s=c.s,rest=this.home-s;this.parked(s,step);
    for(const t of this.open)if(t.act&&this.time>4&&this.watch(t,s,step))this.finish(t);
    if(rest<250&&rest>-400)this.react('gate',1e9,()=>this.say(D,'araba sesi geldi sen misin 🚗',.5));
    else if(rest<1300)this.react('near1',1e9,()=>{this.say(E,'pencereden bakıyorum, farı görünce kapıyı açıcam 👀',.5);this.say(B,'Evin önünü boşalttım, oraya park et',4)});
    else if(rest<5000)this.react('near5',1e9,()=>{this.say(A,'Neredesin {ad}, kahveyi hazırlayayım mı ☕',.5,{replies:['Hazırla anne, 5 km kaldı','Az kaldı, geliyorum','Yanına bir şey var mı? 😋'],b:['Hazırladım bile, dikkatli gel ❤️','Acele etme, buradayız','Elmalı turta var, sıcak sıcak 🥧']})});
    else if(this.home<Infinity&&s-START>(this.home-START)/2)this.react('half',1e9,()=>{this.say(A,'Nereye vardın canım',.5,{replies:['Yarıladım yolu','Yarı yoldayım, yoruldum biraz','Az kaldı sayılır 😄'],b:['Oh iyi. Yorulduysan dur dinlen, acelemiz yok','Çek bir yere, bir kahve iç ☕','Sayılır mı sayılmaz mı baban bilir 😅']})});
    if(rest>1500){ // hal ve hava tepkileri
      for(const w of g.care?.warnings||[]){const x=CARE.find(x=>x[0].test(w.id));if(x&&(!this.draft||this.draft.open)&&this.time>(this.once['w'+x[1]]??-1)){this.once['w'+x[1]]=this.time+600;this.draft={from:B,replies:[x[1]],b:[x[2]],w:w.id};g.phone?.render?.()}}
      if(this.draft?.w&&!g.care.warnings.some(w=>w.id===this.draft.w))this.draft=null;
      const W=WEATHER[g.sky?.type],h=((g.sky?.t??.5)*24)%24;if(W&&this.time>40)this.react('sky'+g.sky.type,1500,()=>{this.say(W[0],W[1],1,{replies:[...W[2]],b:W[3]})});
      if((h>20.5||h<4.5)&&this.time>30)this.react('night',2400,()=>{this.say(A,'Hava karardı {ad}, gözün kapanırsa çek bir yere uyu biraz 🌙',1,{replies:['Uykum yok, merak etme','Kahve içtim, iyiyim ☕','Yorulursam dururum'],b:['Tamam canım','Çok da içme, uyuyamazsın sonra','Söz verdin bak ❤️']})});
      if(c.v>39)this.react('fast',900,()=>{this.say(B,'Konumuna bakıyorum, çok hızlı gidiyorsun',1,{replies:['Tamam yavaşlıyorum','Sollama yapıyordum','Yokuş aşağıydı baba 😅'],b:['Aferin','Sollama bitti mi, bas frene','Yokuşta fren yok mu 😄']})})}
    const N=quota((this.home-START)/1000),L=this.home-START,due=N?START+250+this.given/N*L*.84:this.nextS;
    if(s>=Math.max(due,this.nextS)&&(!N||this.given<N)&&(N||this.open.length<OPEN)&&!this.q.length&&rest>2500){const c=this.pick(s);if(c){this.give(c.a,c.p,s);this.nextS=s+(N?900:this.r.range(3500,5500))}else this.nextS=s+200}
    else if(s>this.talkS&&rest>6000&&!this.q.length){const[f,x,replies,b]=TALK[this.talkI++%TALK.length];this.say(f,x,1,{replies:[...replies],b});this.talkS=s+this.r.range(4500,8000)}}
  // varış sonucu: yapılan +100, yapılmayan -50; mood: isteyenin memnuniyeti (0..1)
  ending(){if(this.job){this.job=null;this.g.phone?.render?.()}const l=this.tasks.map(t=>({from:t.from,text:t.text,item:t.item,act:t.act,ok:!!(t.done||t.item&&this.has(t.item))})),got=l.filter(t=>t.ok).length,miss=l.length-got;
    const mood=[A,B,E,D,N].filter(f=>f!==N||l.some(t=>t.from===N)).map(who=>({who,v:l.reduce((v,t)=>t.from!==who?v:v+(t.ok?.15:-.3),.7)})).map(m=>({...m,v:Math.min(1,Math.max(.05,m.v))}));
    if(!this.once.end){this.once.end=1e9;this.q=[];this.send({from:A,text:'Kapıdayız, hoş geldin ❤️'})}
    return{title:this.ad('Eve vardın {ad}'),list:l.sort((a,b)=>b.ok-a.ok),got,miss,mood,score:got*100-miss*50,stars:Math.max(1,Math.round((l.length?got/l.length:.6)*5)-(this.g.car.hp<.55?1:0))}}
  save(){const{tasks,messages,q,draft,used,brought,given,nextS,talkS,talkI,chain,once,quiet,time,n,lastType,job,jobDone}=this,o={tasks,messages,q,draft,used,brought,given,nextS,talkS,talkI,chain,once,quiet,time,n,lastType};if(job||jobDone.length)o.tasima={job,done:jobDone};return JSON.parse(JSON.stringify(o))}
  load(d){if(!d)return;const{tasima,...rest}=JSON.parse(JSON.stringify(d).replaceAll('"Elif"',`"${E}"`).replaceAll('"Nermin Teyze"',`"${N}"`));Object.assign(this,rest);this.tasks=[...this.tasks,...this.gone||[]].filter(t=>BY[t.k]);delete this.gone; // eski kayıtta düşmüş görevler geri gelir
    this.job=tasima?.job&&Number.isFinite(tasima.job.from)&&Number.isFinite(tasima.job.to)?tasima.job:null;this.jobDone=Array.isArray(tasima?.done)?tasima.done.filter(Number.isFinite):[];this.deliveredTo=new Set();
    this.r=rng(((this.g.road.seed??this.g.seed??1)^0x51ab)+this.given*977);this.hp=this.g.car?.hp??1}
}
