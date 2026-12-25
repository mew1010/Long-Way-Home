// Memleketin bölgesi yolun ikinci yarısının manzarasını belirler. Listede olmayan yer (ilçe, köy) de yazılabilir, o zaman yol karışık gelir
const R={kiyi:['coast','farm','forest'],karadeniz:['forest','coast','mountain'],bozkir:['farm','autumn'],dogu:['mountain','autumn','farm']};
const IL={kiyi:'Adana Antalya Aydın Balıkesir Çanakkale Hatay İstanbul İzmir Kocaeli Mersin Muğla Tekirdağ Yalova',karadeniz:'Artvin Bartın Bolu Düzce Giresun Kastamonu Ordu Rize Sakarya Samsun Sinop Trabzon Zonguldak Karabük',
  bozkir:'Adıyaman Afyonkarahisar Aksaray Amasya Ankara Batman Bilecik Burdur Bursa Çankırı Çorum Denizli Diyarbakır Edirne Eskişehir Gaziantep Isparta Karaman Kayseri Kırıkkale Kırklareli Kırşehir Kilis Konya Kütahya Manisa Mardin Nevşehir Niğde Osmaniye Şanlıurfa Uşak Yozgat',dogu:'Ağrı Ardahan Bayburt Bingöl Bitlis Elazığ Erzincan Erzurum Gümüşhane Hakkari Iğdır Kahramanmaraş Kars Malatya Muş Siirt Sivas Şırnak Tokat Tunceli Van'};
const low=s=>s.toLocaleLowerCase('tr');
export const ILLER=Object.values(IL).join(' ').split(' ').sort((a,b)=>a.localeCompare(b,'tr'));
export const biomes=t=>{const k=Object.keys(IL).find(k=>IL[k].split(' ').some(x=>low(x)===low(String(t||''))));return k?R[k]:null};
// yazılanı düzeltir: fazla boşluk gider, kelimeler büyük harfle başlar; boşsa ''
export const townOk=s=>[...String(s??'').normalize('NFC').replace(/[^\p{L}\s'-]/gu,'').replace(/\s+/g,' ').trim()].slice(0,18).join('').trim().split(' ').map(w=>w&&w[0].toLocaleUpperCase('tr')+low(w.slice(1))).join(' ');
