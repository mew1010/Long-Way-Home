// Günlerin sırası, gün seçimi ekranı ve tatil kaydı
import dede from './gun_dede.js';
import baba from './gun_baba.js';
import alisveris from './gun_alisveris.js';
import veda from './gun_veda.js';
import {TATIL} from './gunler.js';
export const GUNLER=[dede,baba,alisveris,veda],BY=Object.fromEntries(GUNLER.map(d=>[d.id,d]));
const $=i=>document.getElementById(i),el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e};
export const tatil=g=>g.store.get('tatil',null)||TATIL();
// varış kaydından tatile geçiş: araba, cüzdan ve bagaj olduğu gibi gelir
export function basla(g,id){const t=tatil(g),s=g.store.get('save')||{},m=s.mods||{};if(!t.seed)Object.assign(t,{seed:s.seed||7,town:s.town||g.opt.town,mods:{wallet:m.wallet,care:m.care,cargo:m.cargo},fuel:Math.max(18,s.fuel||30),hp:Math.max(.5,s.hp||1),dent:s.dent||[]});
  if(!t.cur||t.cur.id!==id)t.cur={id,no:t.bit.length+2};g.store.set('tatil',t);g.begin(veri(g,t))}
// begin() için kayıt biçimi
export function veri(g,t){const c=t.cur,d=BY[c.id];return{v:2,net:1,town:t.town,seed:t.seed,home:0,s:c.s??null,d:c.d??0,konum:c.konum||t.konum||null,fuel:c.fuel??t.fuel,hp:c.hp??t.hp,dent:c.dent||t.dent,trip:c.trip||0,playT:c.playT||0,refuels:0,lastSt:0,arrived:true,day:c.day??(d.saat||9)/24,w:c.w,mods:c.mods||{...t.mods},gun:d,no:c.no,rep:c.rep||t.rep,puan:t.puan,yeni:!c.mods}}
export function gunBitti(g,E,d){const t=tatil(g);t.bit.push({id:t.cur.id,puan:E.score,yildiz:E.stars});Object.assign(t,{puan:t.puan+E.score,rep:g.quests.rep,cur:null,...d});if(t.bit.length>=GUNLER.length)t.son=1;g.store.set('tatil',t);return t}
// kartlar
export function kartlar(g,sec){const t=tatil(g),n=t.bit.length,no=n+2;$('secH').textContent=`${no}. gün`;const R=t.rep,k=R.Annem<.45?'Annen sana hâlâ kırgın. Bugün geç kalma.':R.Babam<.45?'Baban dünkü gecikmeyi unutmadı.':n?'Bugün ne yapıyoruz?':'Tatil başladı. Bugün ne yapıyoruz?';$('secP').textContent=k;
  $('secK').replaceChildren(...GUNLER.map(d=>{const b=t.bit.find(b=>b.id===d.id),kilit=d.id==='veda'&&n<GUNLER.length-1,e=el('button','gk',el('span','gi'),el('b','',d.ad),el('small','',d.kisa));e.firstChild.style.backgroundImage=`url(img/gun_${d.id}.jpg)`;
    if(b){e.disabled=true;e.classList.add('ok');e.append(el('em','',[1,2,3,4,5].map(i=>i<=b.yildiz?'★':'☆').join('')))}else if(kilit){e.disabled=true;e.append(el('em','','Diğer günlerden sonra'))}e.onclick=()=>sec(d.id);return e}))}
