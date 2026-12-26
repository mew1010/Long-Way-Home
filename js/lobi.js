// Çok oyunculu ekranlar: oda kurma ve katılma, bekleme listesi, arkadaşların isim etiketi ve yürüyen hali.
import {V} from './geo.js';
import {Ag,kodYap,kodOk} from './ag.js';
import {Oda,RENK,KIM} from './oda.js';
import {SOZ,GOSTER} from './birlik.js';
import {nameOk} from './intro.js';
import {itemMesh,campChairMesh,ITEMS} from './cargo.js';
import {ILLER,townOk} from './memleket.js';
export const SITE='https://mew1010.github.io/Long-Way-Home/';
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const DERT={'peer-unavailable':'Bu kodla açık bir oda yok. Kodu kontrol et.',zaman:'Bağlanılamadı. İnternetini kontrol edip yeniden dene.',dolu:'Oda dolu, en çok 4 kişi oynanıyor.',surum:'Oyunun sürümleri farklı. İkiniz de sayfayı yenileyin.',ag:'Bağlantı dosyası yüklenemedi. Sayfayı yenile.','browser-incompatible':'Bu tarayıcı çok oyunculu oyunu desteklemiyor.'};
// davet bağlantısı: adres#oda=KOD
export const davet=()=>kodOk(/^#oda=(.+)$/.exec(location.hash)?.[1]);
// claude.ai sayfası dışarıya bağlanamaz, orada yalnız yönlendirme görünür
const olur=()=>!/claude/.test(location.hostname)&&typeof RTCPeerConnection!=='undefined';
export function lobi(g,{show,store,opt,yol,begin}){
  const oda=()=>g.oda,yaz=(t,h)=>{$('odaW').textContent=t||'';$('odaW').classList.toggle('hata',!!h)},hal=h=>{$('oda1').hidden=h!==1;$('oda2').hidden=h!==2;$('odaY').hidden=h!==0};
  let mesgul=false,kod='';
  const ac=()=>{show('oda');yaz('');if(!olur()){hal(0);return}if(g.oda){hal(2);liste();return}hal(1);$('oAd').value=nameOk(opt.name);$('oKod').value=davet()||'';($('oAd').value?$('oKod'):$('oAd')).focus({preventScroll:true})};
  const isim=()=>{const n=nameOk($('oAd').value);if(!n){yaz('Önce adını yaz, arkadaşların seni böyle görecek.',1);$('oAd').focus();return null}opt.name=n;store.set('opt',opt);return n};
  const vazgec=()=>{g.oda?.cik();g.oda=null;kod=''};
  const kur=ad=>{const ag=new Ag(),o=new Oda(ag,{ad});o.degis=liste;o.haber=t=>o.acik?g.toast(t,3.5):yaz(t);
    o.basla=y=>{store.kilit=true;document.documentElement.classList.add('oda');history.replaceState(null,'','#oda='+kod);Object.assign(opt,{len:y.len,town:y.town,weather:y.weather,time:y.time,traffic:y.traffic,tut:false});$('bQuit').textContent=$('bQuit2').textContent=o.kurucu?'Odayı kapat':'Odadan ayrıl';begin(y.s?{v:2,town:y.town,seed:y.seed,home:y.len?y.len*1000+800:0,s:y.s,fuel:46,hp:1,dent:[],trip:0,playT:0,day:y.day,w:y.w,refuels:0,lastSt:y.s,arrived:false,mods:{}}:null)};
    o.bitti=()=>{if(o.acik){store.kilit=false;document.documentElement.classList.remove('oda');$('bQuit').textContent=$('bQuit2').textContent='Ana menü';history.replaceState(null,'',location.pathname);g.oda=null;g.toast('Oda kapandı, yola tek başına devam ediyorsun.',6)}else{g.oda=null;ac();yaz('Oda kapandı.',1)}};return g.oda=o};
  const dene=async(f,t)=>{if(mesgul)return;mesgul=true;yaz(t);for(const b of $('oda1').querySelectorAll('button'))b.disabled=true;try{await f()}catch(e){if(e.message!=='kesik'){vazgec();yaz(DERT[e.message]||'Bağlantı kurulamadı. Biraz sonra yeniden dene.',1)}}mesgul=false;for(const b of $('oda1').querySelectorAll('button'))b.disabled=false};
  const bekle=()=>{const o=g.oda;if(!o)return;hal(2);$('oBas').hidden=$('oYol').hidden=$('oTown').parentNode.hidden=!o.kurucu;$('oKodY').textContent=kod;$('oTown').value=townOk(opt.town)||'';liste();yaz(o.kurucu?'':'Oda sahibi başlatınca yola çıkıyorsunuz.');if(o.kurucu)$('oBas').focus({preventScroll:true})};
  function liste(){const o=g.oda;if(!o)return;$('oList').replaceChildren(...[...o.kisi.values()].map(p=>{const li=el('li','',p.ad+(p.no===o.no?' (sen)':'')),r=el('i');r.style.background=RENK[p.no];li.prepend(r);return li}))}
  $('oKur').onclick=()=>{const ad=isim();if(ad)dene(async()=>{for(let i=0;;i++)try{kod=kodYap();const o=kur(ad);await o.ag.kur(kod);o.kurul();break}catch(e){if(e.message!=='unavailable-id'||i>3)throw e;g.oda.cik()}bekle()},'Oda kuruluyor…')};
  const katil=()=>{const ad=isim();if(!ad)return;const k=kodOk($('oKod').value);if(!k){yaz('Oda kodu 5 harf ya da rakam.',1);$('oKod').focus();return}
    dene(async()=>{kod=k;const o=kur(ad);await o.ag.katil(k);await new Promise((ok,no)=>{const bit=f=>x=>{clearTimeout(t);o.bitti=b0;f(x)};const b0=o.bitti,t=setTimeout(bit(()=>no(Error('zaman'))),10000);o.red=bit(n=>no(Error(n)));o.ag.vazgec=bit(()=>no(Error('kesik')));o.bitti=bit(()=>no(Error('kapandi')));o.girdi=bit(ok);o.selam()});if(!o.acik)bekle()},'Odaya bağlanılıyor…')};
  $('oda1').onsubmit=e=>{e.preventDefault();katil()};$('oda').onkeydown=e=>{if(e.target.tagName==='INPUT')e.stopPropagation()};
  $('oDavet').onclick=async()=>{const u=location.origin+location.pathname+'#oda='+kod;try{if(navigator.share&&document.documentElement.classList.contains('touch'))await navigator.share({title:'Long Way Home',text:`Birlikte yola çıkalım. Oda kodu: ${kod}`,url:u});else{await navigator.clipboard.writeText(u);yaz('Davet bağlantısı kopyalandı, arkadaşlarına gönder.')}}catch(e){if(e.name!=='AbortError')yaz(u)}};
  $('oYol').onclick=()=>yol();
  $('oBas').onclick=()=>{const t=townOk($('oTown').value);if(!t){yaz('Nereye gidiyorsunuz? Memleketi yaz.',1);$('oTown').focus();return}opt.town=t;store.set('opt',opt);g.oda.baslat({seed:(Math.random()*1e9)|0,town:t,len:opt.len,weather:opt.weather,time:opt.time,traffic:opt.traffic})};
  $('oGeri').onclick=()=>{vazgec();history.replaceState(null,'',location.pathname);show('home')};
  addEventListener('pagehide',()=>g.oda?.ag.yolla({t:'bay'}));
  if(!$('iller').children.length)$('iller').append(...ILLER.map(t=>Object.assign(el('option'),{value:t})));$('odaL').href=SITE;$('odaL').textContent=SITE.replace('https://','');
  return ac}
// hazır mesaj listesi: Y açar, rakam ya da dokunuş yollar. Dönen işlev tuşu kullandıysa true der
export function sozler(g){const e=$('soz'),gonder=i=>{kapat();g.oda?.bir.soyle(i)},kapat=()=>{e.hidden=true;clearTimeout(z)};let z;
  return c=>{const o=g.oda,n=/^(?:Digit|Numpad)([1-9])$/.exec(c)?.[1];if(c==='KeyU'){kapat();o.direksiyon();return true}
    if(c==='KeyY'){if(!e.hidden){kapat();return true}if(!o.digerleri.length){g.toast('Odada senden başka kimse yok.',2.5);return true}
      const dir=o.bindi?(o.bindi.sur?'Direksiyonu geri ver':o.bindi.k?'':'Direksiyonu iste'):o.surucu?'Direksiyona geç':o.yanimda&&g.walk.mode==='drive'?'Direksiyonu devret':'';
      e.replaceChildren(...[...SOZ.slice(0,GOSTER).map((t,i)=>[i+1,t,()=>gonder(i)]),...dir?[['U',dir,()=>{kapat();o.direksiyon()}]]:[]].map(([k,t,f])=>{const b=el('button');b.append(el('i','',k),t);b.onclick=f;return b}));e.hidden=false;clearTimeout(z);z=setTimeout(kapat,9000);return true}
    if(n&&!e.hidden){gonder(n-1);return true}return false}}
// arkadaşların isim etiketi ve arabadan inmiş hali; her karede
export function etiket(g){const o=g.oda;if(!o)return;const gor=g.state==='play'||g.state==='dead';for(const p of o.digerleri){
    if(!p.et){p.et=el('div','isim');p.et.style.setProperty('--r',RENK[p.no]);p.et.append(el('b','',p.ad),el('small'));$('hud').append(p.et);p.sil=()=>{p.et.remove();if(p.fig)p.fg.people.remove(p.fig);p.sandalye?.group.removeFromParent();p.sandalye=null};
      p.yuru=(f,dt,id,o,ks)=>{
        // arkadaşın yere kurduğu kamp sandalyesi (eski sürüm ks göndermezse oluşmaz)
        if(ks&&g.scene&&Math.hypot(ks[0]-g.cam.position.x,ks[2]-g.cam.position.z)<140){if(!p.sandalye||p.sandalye.group.parent!==g.scene){p.sandalye?.group.removeFromParent();p.sandalye=campChairMesh();g.scene.add(p.sandalye.group)}p.sandalye.group.position.set(ks[0],ks[1],ks[2]);p.sandalye.group.rotation.y=ks[3]}
        else if(p.sandalye){p.sandalye.group.removeFromParent();p.sandalye=null}
        if(p.fig&&(p.fg.people!==g.people||!f||p.fo!==o)){if(p.fg.people===g.people)g.people.remove(p.fig);p.fig=0;p.elde=null}if(!f)return;const[x,y,z,yaw,sp]=f;if(!p.fig){p.fg={people:g.people};p.fig=g.people.add({x,y,z,h:yaw,kind:KIM[p.no],pose:o?'sit':'walk',seat:o===3?.43:.45,cup:o===2});p.fo=o;p.kisi=g.people.l.at(-1);p.kisi.elle={sp:0}}const G=p.kisi.G,k=1-Math.exp(-9*dt),P=G.position;if(Math.hypot(P.x-x,P.z-z)>6)P.set(x,y,z);P.x+=(x-P.x)*k;P.y+=(y-P.y)*k;P.z+=(z-P.z)*k;G.rotation.y+=Math.atan2(Math.sin(yaw-G.rotation.y),Math.cos(yaw-G.rotation.y))*k;p.kisi.elle.sp=sp;
        // elindeki eşya iki elinin arasında durur
        if((p.elde?.userData.item||null)!==(id||null)){p.elde?.removeFromParent();p.elde=null;p.kisi.tasi=0;if(id){const m=p.elde=itemMesh(id),[w,h,l]=ITEMS[id].size;p.kisi.tasi=Math.min(.3,Math.max(.06,w/2+.02));m.position.set(0,1.03-Math.min(h*.45,.16),.26+l/2);G.add(m)}}}}
    const v=p.v,w=p.fig&&p.d?.f?p.kisi.G.position:v?.P,e=p.et,ad=[p,...(p.fig?[]:o.digerleri.filter(q=>q.y?.[0]===p.no))].map(q=>q.ad).join(', ');if(e.firstChild.textContent!==ad)e.firstChild.textContent=ad;if(!gor||!w||p.bitti||p.y||o.bindi?.no===p.no&&!p.fig){e.hidden=true;continue}
    const q=V(w.x,w.y+(p.fig?p.fo?1.6:2:1.75),w.z).project(g.cam),D=Math.hypot(w.x-g.cam.position.x,w.z-g.cam.position.z);e.hidden=q.z>1||q.z<-1||Math.abs(q.x)>1.05||Math.abs(q.y)>1.05;if(e.hidden)continue;
    e.style.transform=`translate(-50%,-100%) translate(${((q.x+1)/2*innerWidth).toFixed(1)}px,${((1-q.y)/2*innerHeight).toFixed(1)}px)`;const t=p.sozT>performance.now()/1000-6?'“'+p.soz+'”':p.mola?'ara verdi':D>1000?(D/1000).toFixed(1).replace('.',',')+' km':D>40?Math.round(D/10)*10+' m':'';if(e.lastChild.textContent!==t)e.lastChild.textContent=t}}
