// Memleketin bölgesi yolun ikinci yarısının manzarasını belirler. Listede olmayan yer de yazılabilir, o zaman yol karışık gelir
const R={kiyi:['coast','farm','forest'],karadeniz:['forest','coast','mountain'],bozkir:['farm','autumn'],dogu:['mountain','autumn','farm']};
// önerilen kurgusal kasabalar
const YER={kiyi:'Gullhaven Saltmere Harrowbay',karadeniz:'Fernhollow Mossbridge Pinewick',bozkir:'Amberfield Drywell Goldacre',dogu:'Highmoor Stonepeak Coldridge'};
// önerilmez: eski kayıtlardaki yolculuğun manzarası değişmesin diye durur
const ESKI={kiyi:'Adana Antalya Aydın Balıkesir Çanakkale Hatay İstanbul İzmir Kocaeli Mersin Muğla Tekirdağ Yalova',karadeniz:'Artvin Bartın Bolu Düzce Giresun Kastamonu Ordu Rize Sakarya Samsun Sinop Trabzon Zonguldak Karabük',
  bozkir:'Adıyaman Afyonkarahisar Aksaray Amasya Ankara Batman Bilecik Burdur Bursa Çankırı Çorum Denizli Diyarbakır Edirne Eskişehir Gaziantep Isparta Karaman Kayseri Kırıkkale Kırklareli Kırşehir Kilis Konya Kütahya Manisa Mardin Nevşehir Niğde Osmaniye Şanlıurfa Uşak Yozgat',dogu:'Ağrı Ardahan Bayburt Bingöl Bitlis Elazığ Erzincan Erzurum Gümüşhane Hakkari Iğdır Kahramanmaraş Kars Malatya Muş Siirt Sivas Şırnak Tokat Tunceli Van'};
const low=s=>s.toLowerCase().replace(/\u0307/g,'');
export const YERLER=Object.values(YER).join(' ').split(' ').sort();
export const biomes=t=>{const k=Object.keys(R).find(k=>(YER[k]+' '+ESKI[k]).split(' ').some(x=>low(x)===low(String(t||''))));return k?R[k]:null};
// yazılanı düzeltir: fazla boşluk gider, kelimeler büyük harfle başlar; boşsa ''
export const townOk=s=>[...String(s??'').normalize('NFC').replace(/[^\p{L}\s'-]/gu,'').replace(/\s+/g,' ').trim()].slice(0,18).join('').trim().split(' ').map(w=>w&&w[0].toUpperCase()+w.slice(1)).join(' ');
