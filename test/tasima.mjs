// node test/tasima.mjs — yol üstü paralı taşıma işleri: kabul, teslim, tek ödeme, aile kolisi ayrımı, vazgeçme/kayıp, kayıt, eve varış
import assert from 'node:assert/strict';
import {Road} from '../js/road.js';
import {Quests,tasimaUcret} from '../js/quests.js';
import {Wallet,START} from '../js/wallet.js';
import {ITEMS} from '../js/cargo.js';

// 1) Yeni eşya ITEMS'in en sonunda; eski 0..32 çok oyunculu ağ indeksleri değişmez
const ids=Object.keys(ITEMS);
assert.equal(ids.indexOf('chair'),32,'chair 32. indekste kalmalı');
assert.equal(ids.indexOf('emanet'),33,'emanet en sonda olmalı');
assert.equal(tasimaUcret(6),470);
assert.equal(tasimaUcret(5.6),450);
assert.equal(tasimaUcret(3)%10,0);

// yardımcı: gerçek Road üstünde sahte oyun
function kur(seed=20261,home=60800){
  const road=new Road(seed,home,'');road.ensure(Math.min(home,30000));
  const g={road,seed,car:{s:1000,v:0,hp:1,fuel:40,tank:50,lights:false},cargo:{list:[],take(i){return this.list.splice(i,1)[0]?.id}},
    sky:{t:.5,type:'clear'},care:{warnings:[],dirt:0,tyres:[{p:1}]},phone:{renders:0,ups:0,push(){},render(){this.renders++},up(){this.ups++}},
    audio:{play(){},chime(){}},toasts:[],toast(m){this.toasts.push(m)},
    walk:{held:null,ground:[],give(id){if(this.held)return false;this.held={id};return true},take(){const h=this.held;this.held=null;return h}}};
  g.wallet=new Wallet(g);g.quests=new Quests(g);return g;
}
const allStops=r=>[...r.stops,...r.stations];
const findOffer=(g,skip=[])=>allStops(g.road).find(st=>!skip.includes(st.s0)&&g.quests.offerFor(st));

// 2) Gerçek yolda teklif: 3-10 km ileride var olan durak, evden önce, ücreti mesafeye göre 10'a yuvarlı
const g=kur(20261,60800),Q=g.quests,W=g.wallet;
const src=findOffer(g);
assert(src,'60 km yolda teklif çıkmalı');
const offer=Q.offerFor(src),dst=allStops(g.road).find(s=>s.s0===offer.to);
assert(dst,'hedef durak yolda gerçekten var olmalı');
const dist=((dst.s0+dst.s1)-(src.s0+src.s1))/2;
assert(dist>=3000&&dist<=10000,'mesafe 3-10 km arası olmalı: '+dist);
assert(dst.s1<g.road.home,'hedef evden önce olmalı');
assert.equal(offer.pay,tasimaUcret(dist/1000));
assert.equal(offer.pay%10,0);
assert(Q.jobLabel(src).includes('¤')&&Q.jobLabel(src).includes('km'));

// 3) Kabul: koli ele verilir, telefonda görünür, aynı anda en çok 1 iş
assert.equal(Q.jobAct(src),true);
assert.equal(g.walk.held?.id,'emanet');
assert.equal(Q.job.to,dst.s0);
assert(Q.jobTask&&Q.jobTask.p===dst.s0&&Q.jobTask.text.includes('¤'));
const other=allStops(g.road).find(s=>s.s0!==src.s0&&s.s0!==dst.s0&&['market','bakery','mechanic','pharmacy','florist','cafe'].includes(s.type));
if(other){assert.equal(Q.offerFor(other),null,'aynı anda ikinci teklif çıkmaz');assert.equal(Q.acceptJob(other),false)}

// 4) Aile kolisi ('parcel') ile karışmama
Q.tasks.push({id:'parcel-0',k:'parcel',from:'Kız kardeşim',text:'Kız kardeşinin kolisini marketten al',item:'parcel',done:false,s:1200,p:src.s0});
g.walk.take();g.cargo.list.push({id:'emanet'});
Q.on('trunk','emanet'); // bagaja emanet kondu: aile görevi bitmez, aile ödülü vermez
assert.equal(Q.tasks[0].done,false,'emanet aile koli görevini bitirmemeli');
assert.equal(W.tl,START,'emanet bagaja konunca aile ödülü verilmemeli');
Q.on('home','emanet'); // eve emanet götürülse bile aile görevi bitmez
assert.equal(Q.tasks[0].done,false);
assert.equal(W.tl,START);
// aile kolisini ('parcel') elde tutup taşıma hedefine götürmek taşımayı bitirmez
g.walk.give('parcel');
assert.equal(Q.deliverJob(dst),false,'aile kolisi taşımayı bitirmemeli');
assert.equal(W.tl,START);
assert.equal(Q.job.to,dst.s0);
g.walk.take();

// 5) Hedefi geçen oyuncu geri dönüp teslim edebilir; teslim tek kez ödenir; aynı durakta yeniden çıkmaz
g.car.s=dst.s1+1500; // hedefi geçti
g.cargo.take(0);g.walk.give('emanet'); // bagajdan alıp eline aldı
assert(Q.jobLabel(dst).includes('teslim et'));
assert.equal(Q.jobAct(dst),true);
assert.equal(g.walk.held,null);
assert.equal(Q.job,null);
assert.equal(Q.jobTask,null);
assert.equal(W.tl,START+offer.pay,'teslimde tam tutar hemen ödenmeli');
// çift ödeme / tekrar teklif sömürüsü engeli
g.walk.give('emanet');
assert.equal(Q.deliverJob(dst),false,'aynı iş iki kez ödenmez');
assert.equal(W.tl,START+offer.pay);
g.walk.take();
assert.equal(Q.offerFor(src),null,'teslim edilen duraktaki teklif yeniden çıkmaz');
assert.equal(Q.acceptJob(src),false);

// 6) Kaydet / yükle ve eski kayıt uyumu
const src2=findOffer(g,[src.s0,dst.s0]);
assert(src2,'ileride başka bir teklif daha çıkmalı');
assert.equal(Q.acceptJob(src2),true);
const snapActive=Q.save();
assert(snapActive.tasima?.job&&snapActive.tasima.done.includes(src.s0));
const g2=kur(20261,60800);
g2.quests.load(snapActive);
assert.deepEqual(g2.quests.job,Q.job,'aktif iş kayıttan geri gelmeli');
assert.equal(g2.quests.offerFor(src),null,'bitmiş iş kayıttan sonra da tekrar çıkmamalı');
g2.walk.give('emanet');
const dst2=allStops(g2.road).find(s=>s.s0===g2.quests.job.to);
assert.equal(g2.quests.deliverJob(dst2),true);
assert.equal(g2.wallet.tl,START+snapActive.tasima.job.pay);
// kaydedip tekrar yükleyince çoğalmaz
const snapDone=g2.quests.save(),g3=kur(20261,60800);
g3.quests.load(snapDone);
assert.equal(g3.quests.job,null);
assert.equal(g3.quests.offerFor(src2),null);
// eski kayıt (tasima alanı yok) sorunsuz açılır
const oldSave=JSON.parse(JSON.stringify(snapDone));delete oldSave.tasima;
const gOld=kur(20261,60800);
gOld.quests.load(oldSave);
assert.equal(gOld.quests.job,null);
assert.deepEqual(gOld.quests.jobDone,[]);

// 7) Vazgeçme ve kayıp koli (kilitlenme yok; iptal için ikinci onay gerekir)
const g4=kur(20261,60800);
const s4=findOffer(g4),d4=allStops(g4.road).find(s=>s.s0===g4.quests.offerFor(s4).to);
assert.equal(g4.quests.acceptJob(s4),true);
assert.equal(g4.quests.jobAct(s4),false,'ilk basışta onaysız iptal olmaz');
assert(g4.quests.job&&g4.walk.held?.id==='emanet','ilk basışta iş ve koli kalır');
assert(g4.quests.jobLabel(s4).includes('onayla'),'ikinci onay uyarısı çıkar');
g4.quests.time+=6; // 5 sn geçince onay düşer
assert(!g4.quests.jobLabel(s4).includes('onayla'),'süre geçince onay sıfırlanır');
assert.equal(g4.quests.jobAct(s4),false,'süre dolunca yeniden onay ister');
assert.equal(g4.quests.jobAct(s4),true,'ikinci basışta onaylanıp iş silinir');
assert.equal(g4.quests.job,null);
assert.equal(g4.walk.held,null);
assert.equal(g4.wallet.tl,START);
// koli yerde kaldıysa (ne elde ne bagajda) hem alındığı yerde hem hedefte iki onayla iptal edilebilir
assert.equal(g4.quests.acceptJob(s4),true);
g4.walk.take();Object.assign(g4.walk,{x:0,z:0});g4.walk.ground.push({id:'emanet',m:{position:{x:3,z:0}}});
assert.equal(g4.quests.jobAct(d4),false,'yakında yerde duran koli kayıp sayılmaz');assert(g4.quests.job);g4.walk.ground.length=0; // kayboldu
assert(g4.quests.jobLabel(d4).includes('iptal'));
assert.equal(g4.quests.jobAct(d4),false,'kayıp koli iptali de ilk basışta onay ister');
assert(g4.quests.jobLabel(d4).includes('onayla'));
assert.equal(g4.quests.jobAct(d4),true,'hedefte kayıp koli işi ikinci basışta iptal edilir');
assert.equal(g4.quests.job,null);
assert.equal(g4.quests.acceptJob(s4),true);
g4.walk.take();
assert(g4.quests.jobLabel(s4).includes('iptal'));
assert.equal(g4.quests.jobAct(s4),false);
assert.equal(g4.quests.jobAct(s4),true,'alındığı yerde kayıp koli işi ikinci basışta iptal edilir');
assert.equal(g4.quests.job,null);

// 8) Eve varınca teslim edilmemiş iş sessizce düşer, puan düşürmez, varış kartlarında görünmez
const g5=kur(20261,60800);
const s5=findOffer(g5);
g5.quests.tasks.push({id:'milk-0',k:'milk',from:'Annem',text:'Süt al',item:'milk',done:true,s:1200,p:s5.s0});
assert.equal(g5.quests.acceptJob(s5),true);
g5.walk.take();g5.cargo.list.push({id:'emanet'});
g5.quests.on('home'); // eve park edip varış
assert.equal(g5.quests.job,null,'eve varınca iş sessizce düşer');
assert.equal(g5.cargo.list.some(b=>b.id==='emanet'),false);
const end=g5.quests.ending();
assert.equal(end.got,1);assert.equal(end.miss,0);assert.equal(end.score,100);
assert.equal(end.list.length,1,'varış kartlarında taşıma işi eksik görünmez');

// 9) Tatil günlerinde (road.net) taşıma işi çıkmaz
const gNet=kur(20261,60800);gNet.road.net=true;
assert.equal(gNet.quests.offerFor(findOffer(kur(20261,60800))),null);
assert.equal(gNet.quests.jobLabel(gNet.road.stops[1]),null);

console.log('tasima tamam');
