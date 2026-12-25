// Son gün: kahvaltı, arkadaşla ve aileyle vedalaşma, yola çıkış. Oyun Şehir Yolu'nda kendiliğinden biter.
import {T} from './geo.js';
const AL=[['honey',1.9],['cheese',2.7],['oranges',3.4]],SON=['Annem','Babam','Dedem','Kız kardeşim'];
const K={Annem:'anne',Babam:'baba',Dedem:'dede','Kız kardeşim':'kardes'};
const w=(d,x,z)=>{const p=d.g.home.w(x,0,z);return{x:p.x,z:p.z}},yon=d=>d.g.road.homePos.h+Math.PI/2; // evden yola bakan yön
const kapida=(d,poz={})=>SON.forEach((ad,i)=>d.kisi({...w(d,[-2.1,-3.1,2.1,3][i],-5.6),h:yon(d),kind:K[ad],ad,pose:poz[ad]||'stand'}));
const parkta=d=>d.g.home.parked()||d.yon.p.foot&&d.yon.D<16;
export default {id:'veda',ad:'Veda',kisa:'Son gün. Bagaj dolu, kapının önü kalabalık.',saat:9.5,yol:{x:60,z:-1240},son:'Yolun açık olsun',
basla(d){if(!d.cur){while(d.g.cargo.list.length)d.g.cargo.take(0);d.g.wallet.tl=Math.max(d.g.wallet.tl,1500)}}, // önceki günlerden kalanlar eve alındı, bagaj yol için boş
adimlar:[
{id:'kahvalti',text:'Kahvaltıya otur',ikon:'🍳',dk:0,to:d=>({...w(d,-8,-11.2),r:3,yaya:1}),
  begin(d){d.kisi({...w(d,-10.6,-11.1),h:yon(d)+Math.PI/2,kind:'baba',ad:'Babam',pose:'sit',seat:.47});d.kisi({...w(d,-9.3,-12.4),h:yon(d),kind:'dede',ad:'Dedem',pose:'sit',seat:.47});d.kisi({...w(d,-8.9,-9.9),h:yon(d)-2.2,kind:'kardes',ad:'Kız kardeşim'});d.kisi({...w(d,-7.2,-12.4),h:yon(d)-.6,kind:'anne',ad:'Annem',pose:'wave'})},
  update(d){const D=d.data;if(!D.d&&d.vardi(3)){D.d=1;d.hedefle(null);d.soyle([['Annem','Gel canım, çayın soğumadan otur.'],['Dedem','Ne çabuk geçti günler. Daha dün geldin sanki.'],['Kız kardeşim','Gitme ya, bir gün daha kal.']]);
    d.sor('Kız kardeşim','Bir gün daha kalsan ne olur?',['Keşke kalabilsem','Bayramda uzun kalacağım','Sen gel bana'],i=>{D.soz=i;d.saygi('Kız kardeşim',.05);d.soyle([['Kız kardeşim',['Hep öyle diyorsun.','Söz mü? Takvime yazıyorum.','Babam izin verirse ilk otobüsle!'][i]]],()=>d.atla(45,'Çay üstüne çay içildi',()=>D.d=2))})}return D.d===2}},
{id:'lastik',text:'Babanla lastiklere bak',ikon:'🛞',dk:10,
  begin(d){const c=d.g.car,s=Math.sin(c.h),k=Math.cos(c.h);d.kisi({x:c.x+s*3.4+k*1.2,z:c.z+k*3.4-s*1.2,h:c.h+Math.PI,kind:'baba',ad:'Babam'});d.soyle([['Babam','Yola çıkmadan şu lastiklere bir elle bak. Alışkanlık olsun.']]);
    d.hedefle({x:c.x,z:c.z,r:3,yaya:1});d.g.rig.wheels.forEach(q=>d.spot({x:c.x+q.x*k+q.z*s,z:c.z-q.x*s+q.z*k,y:.35,r:.4,label:'Lastiğe bak',sure:1.1,ses:'tock',aralik:.5,act:d=>{if(++d.data.d===4)d.soyle([['Babam','Dördü de sağlam. İçim rahat etti.']])}}))},
  done:d=>d.data.d===4&&!d.konusuyor},
{id:'arkadas',text:'Arkadaşınla vedalaş',ikon:'👋',dk:25,to:'cafe',
  begin(d){const N=d.g.road,s=d.yer('cafe').stop,m=(s.s0+s.s1)/2,p=N.pose(m,d.yer('cafe')&&N.project(d.yer('cafe').x,d.yer('cafe').z,m).d+6,{});d.data.ark=[p.x,p.z];d.kisi({x:p.x,z:p.z,h:N.pose(m,0,{}).h+Math.PI/2,kind:'arkadas',ad:'Arkadaşın',pose:'wave'})},
  update(d){const D=d.data;if(!D.d&&d.vardi()){D.d=1;d.hedefle({x:D.ark[0],z:D.ark[1],r:3,yaya:1})}
    else if(D.d===1&&d.yon.p.foot&&d.vardi(3)){D.d=2;d.hedefle(null);d.soyle([['Arkadaşın','Geldin demek. Gitmeden uğramazsan küserdim.']]);d.sor('Arkadaşın','Bir daha ne zaman geliyorsun?',['Yaza buradayım','Bu sefer arayı açmam','Sıra sende, sen gel'],i=>d.soyle([['Arkadaşın',['Yaza mangal bende o zaman.','Geçen sefer de öyle demiştin, neyse.','Gelirim valla, koltuğu hazırla.'][i]],['Arkadaşın','Hadi dikkatli git. Varınca yaz.']],()=>D.d=3))}return D.d===3}},
{id:'cicek',text:'Annene çiçek al',ikon:'💐',dk:5,to:'florist',puan:120,begin(d){d.mesaj('Kız kardeşim','Annem mutfakta sessiz sessiz börek sarıyor. Çiçek falan al bence 💐')},done:d=>d.var('flowers')},
{id:'depo',text:'Depoyu doldur',ikon:'⛽',dk:5,to:'benzinlik',begin(d){d.data.f=d.g.car.fuel},done:d=>{const c=d.g.car;return d.vardi(16)&&c.fuel>=Math.min(c.tank-1,d.data.f+12)||c.fuel>c.tank-1&&d.vardi(16)}},
{id:'ogle',text:'Son öğle yemeği için eve dön',ikon:'🥟',to:'ev',begin(d){d.mesaj('Annem','Börek fırından çıktı, gel de sıcak sıcak ye. Yolda acıkırsın.')},
  update(d){if(!d.data.d&&parkta(d)){d.data.d=1;d.soyle([['Annem','Hah geldin. Bir tabak ye, öyle gidersin.']],()=>d.atla(80,'Börek yendi, çanta toplandı',()=>d.data.d=2))}return d.data.d===2}},
{id:'bagaj',text:d=>`Annenin hazırladıklarını bagaja koy (${AL.filter(a=>d.g.cargo.list.some(b=>b.id===a[0])).length}/3)`,ikon:'🍯',dk:10,to:d=>({...w(d,2.6,-12),r:3,yaya:1,hep:1}),
  begin(d){d.kisi({...w(d,.9,-12.9),h:yon(d),kind:'anne',ad:'Annem'});d.soyle([['Annem','Bal komşudan, peynir dedenden. Portakalı da yolda ye.'],['Annem','Bagaja yerleştir, devrilmesin.']]);
    for(const[id,x]of AL)if(!d.var(id)){const p=w(d,x,-12.7),m=d.esyaKoy(id,p.x,p.z,{y:.3,h:yon(d)});const s=d.spot({...p,y:.5,r:.35,label:'Al',on:()=>!d.g.walk.held,act:d=>{if(d.ver(id)){d.kaldir(m);d.spotSil(s)}}})}},
  done:d=>AL.every(a=>d.g.cargo.list.some(b=>b.id===a[0]))},
{id:'foto',text:'Aile fotoğrafı çek',ikon:'📸',dk:5,to:d=>({...w(d,0,-1.6),r:2.4,yaya:1}),
  begin(d){kapida(d,{'Kız kardeşim':'wave'});d.soyle([['Kız kardeşim','Bir dakika! Fotoğraf çekilmeden gitmek yok.'],['Babam','Hadi toplanın bakalım, ben pek çıkmam ama.']]);d.spot({...w(d,0,-5.6),y:1.3,r:1.4,max:7,label:'Fotoğraf çek',act:(d,s)=>{d.spotSil(s);d.g.audio.play('shutter',.8);const f=document.getElementById('fade');f.style.cssText='background:#fff;opacity:.8;transition:none';setTimeout(()=>f.style.cssText='background:#fff;opacity:0;transition:opacity .4s',80);d.soyle([['Dedem','Gözümü kırptım galiba.'],['Kız kardeşim','Kırpmadın dede, çok güzel çıktı!']],()=>d.data.d=1)}})},
  done:d=>d.data.d===1},
{id:'saril',text:d=>`Herkesle vedalaş (${(d.data.sar||[]).length}/4)`,ikon:'🤗',puan:150,to:d=>({...w(d,0,-4.4),r:2,yaya:1}),
  begin(d){const D=d.data;D.sar=[];kapida(d);const R=d.rep,L={
    Annem:()=>[...(d.elinden('flowers')||cicek(d)?[['Annem','Bana mı aldın? Ağlatma beni şimdi.']]:[]),['Annem',R.Annem<.5?'Geç kaldın, kızdım, geçti gitti. Sen bana bakma. Dikkat et kendine.':'Üstünü kalın giy, düzgün ye. Varınca hemen ara.']],
    Babam:()=>[['Babam',R.Babam<.5?'Saatine dikkat etmeyi öğren. Hadi, yolun açık olsun evladım.':'Acele etme, sağdan git. Araban da sen de sağ salim varın.']],
    Dedem:()=>[['Dedem','Elimi öptün ya, bu bana yeter. Köyün kapısı sana hep açık.']],
    'Kız kardeşim':()=>[['Kız kardeşim',D.soz===2?'Otobüs biletime bakıyorum, haberin olsun!':'Fotoğrafı sana da attım. Arka plan yap bak!']]};
    SON.forEach((ad,i)=>d.spot({...w(d,[-2.1,-3.1,2.1,3][i],-5.6),y:1.35,r:.42,max:3,label:ad==='Dedem'?'Elini öp':'Sarıl',sure:1.6,act:d=>{D.sar.push(ad);d.saygi(ad,.06);d.soyle(L[ad]())}}))},
  done:d=>d.data.sar.length===4&&!d.konusuyor},
{id:'yol',text:'Şehir yoluna çık',ikon:'🛣️',puan:150,to:{x:70,z:-1010,ad:'Şehir Yolu',r:16},
  begin(d){kapida(d,{Annem:'stand',Babam:'wave',Dedem:'wave','Kız kardeşim':'wave'});d.data.x=d.g.car.x;d.data.z=d.g.car.z;d.soyle([['Annem','Su dökeceğim arkandan, su gibi git, su gibi gel.']])},
  update(d,dt){const D=d.data,c=d.g.car,a=Math.hypot(c.x-D.x,c.z-D.z);if(!D.d&&a>5){D.d=1;d.g.audio.play('pour',1);d.koy(su(),D.x,D.z,{y:.03});d.soyle([['Annem','Güle güle canım!'],['Kız kardeşim','El sallamayı unutma!']]);d.mesaj('Babam','Hız yapma. Varınca bir haber ver.')}
    const t=d.yon.to;return!!D.d&&t&&Math.hypot(t.x-c.x,t.z-c.z)<22}},
]};
// çiçek bagajdaysa oradan alınır
const cicek=d=>{const i=d.g.cargo.list.findIndex(b=>b.id==='flowers');return i>=0&&d.g.cargo.take(i)};
let suM;const su=()=>suM||=new T.Mesh(new T.CircleGeometry(1.1,20).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#20262b',transparent:true,opacity:.5,depthWrite:false}));
