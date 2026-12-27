// Varış ekranı: ailenin yüzleri ve memnuniyeti, yıldızlar, sayaçlar, getirilen ve eksik kalan işler. Öğeler sırayla, sesle belirir.
import {T} from './geo.js';
import {headGeo,faceMat} from './people.js';
import {itemMesh,ITEMS} from './cargo.js';
const $=i=>document.getElementById(i),el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e};
const HEAD={Annem:'anne',Babam:'baba',Dedem:'dede','Kız kardeşim':'kardes',Nora:'yaslikadin','Nermin Teyze':'yaslikadin'},SHORT={'Kız kardeşim':'Kardeşim','Nermin Teyze':'Nora'};
const ACT={slow:'🐢',fuel:'⛽',wipe:'✨',dog:'🐶',photo:'📸',tea:'☕',tyre:'🛞',hood:'🔧',help:'🤝',lights:'💡'};
// oyunun çizicisiyle küçük resim çeker; ana tuval bir sonraki karede zaten yeniden çizilir
function shots(ren,L,px=144){const sc=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.01,60),k=new T.DirectionalLight('#fff1dc',2.6),r=ren.getPixelRatio(),b=new T.Box3(),c=new T.Vector3(),q=new T.Vector3();k.position.set(-1,1.2,2);sc.add(k,new T.HemisphereLight('#dfe8ff','#8a7a68',1.7));sc.background=new T.Color('#2a3038');
  ren.setViewport(0,0,px/r,px/r);ren.setScissor(0,0,px/r,px/r);ren.setScissorTest(true);
  const out=L.map(m=>{sc.add(m);b.setFromObject(m).getCenter(c);const R=b.getSize(q).length()/2;q.set(m.userData.item?.55:.12,m.userData.item?.4:.06,1).normalize();cam.position.copy(c).addScaledVector(q,R/Math.sin(.21)*(m.userData.item?1:.86));cam.lookAt(c);ren.render(sc,cam);sc.remove(m);
    const v=el('canvas');v.width=v.height=px;v.getContext('2d').drawImage(ren.domElement,0,ren.domElement.height-px,px,px,0,0,px,px);return v});
  ren.setScissorTest(false);ren.setViewport(0,0,...ren.getSize(new T.Vector2()));return out}
let timers=[];const P=t=>t.p??(t.ok?100:-50);
export function cancelEnd(){timers.forEach(clearTimeout);timers=[]}
export function endScreen(g,E,stats){const steps=[],at=(ms,f)=>steps.push([ms,f]),fm=faceMat(),items=E.list.filter(t=>ITEMS[t.item]),pics=shots(g.ren,[...E.mood.map(m=>new T.Mesh(headGeo(HEAD[m.who]),fm)),...items.map(t=>itemMesh(t.item))]),tone=(f,v=.07)=>g.audio.c&&g.audio.tone(f,g.audio.c.currentTime,.35,v,'triangle',g.audio.out);fm.dispose();
  const star=i=>{const s=el('i',i<E.stars?'full':'','★');return s},stars=Array.from({length:5},(_,i)=>star(i));$('endS').replaceChildren(...stars);$('endS').ariaLabel=E.stars+' yıldız';$('endP').textContent='0';$('end').querySelector('h2').textContent=E.title;
  const faces=E.mood.map((m,i)=>{const p=Math.round(m.v*100),c=p>=70?'#4cd37a':p>=45?'#ffb340':'#ff5a4a',e=el('div','',el('span','',pics[i],el('em','',p>=70?'😄':p>=45?'🙂':'😞')),el('b','',SHORT[m.who]||m.who));e.style.setProperty('--c',c);e.ariaLabel=`${m.who}, memnuniyet yüzde ${p}`;return[e,p]});$('endF').replaceChildren(...faces.map(f=>f[0]));
  const cnt=stats.map(([ic,t,l])=>el('div','',el('i','',ic),el('b','',t),el('small','',l)));$('endC').replaceChildren(...cnt);
  const cards=E.list.map(t=>{const n=items.indexOf(t),e=el('div',t.ok?'ok':'no',n<0?el('span','',t.ikon||ACT[t.act]||'📦'):el('span','',pics[E.mood.length+n]),el('i','',t.ok?'✓':'✗'),el('b','',(t.ok?'+':'−')+Math.abs(P(t))));e.title=t.text;e.ariaLabel=`${t.text}: ${t.ok?'yapıldı, artı':'yapılmadı, eksi'} ${Math.abs(P(t))}`;return e});$('endI').replaceChildren(...cards);
  // sıra: sayaçlar, işler (puan yürür), yüzler, yıldızlar
  let ms=400,sum=0;cnt.forEach((e,i)=>at(ms+=140,()=>{e.classList.add('in');tone(330+i*30,.04)}));ms+=200;
  cards.forEach((e,i)=>at(ms+=Math.max(130,300-cards.length*12),()=>{e.classList.add('in');sum+=P(E.list[i]);$('endP').textContent=sum<0?'−'+-sum:sum;$('endP').classList.toggle('neg',sum<0);E.list[i].ok?tone(520+i*32):tone(165,.11)}));ms+=250;
  faces.forEach(([e,p],i)=>at(ms+=170,()=>{e.classList.add('in');e.style.setProperty('--p',p);tone(p>=45?440+i*55:196)}));ms+=250;
  stars.forEach((e,i)=>{if(i<E.stars)at(ms+=230,()=>{e.classList.add('in');tone([523,587,659,784,1047][i],.12)})});
  timers.forEach(clearTimeout);timers=steps.map(([t,f])=>setTimeout(f,t))}
