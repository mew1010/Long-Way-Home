// Yola çıkmadan önceki ekran: ad ve plaka. Değerler opt'a yazılır, saklamak çağıranın işidir.
import {adlar} from './dil.js';
import {YERLER,townOk} from './memleket.js';
export const PLATE='LWH 07';
const up=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase(),EN=9; // en çok 9 harf ve rakam
// yazılanı büyük harfe çevirir, harf ve rakam dışını atar; tek boşluklar kalır
export const plateFmt=s=>{let n=0,o='';for(const k of up(s)){if(/[A-Z0-9]/.test(k)){if(n++<EN)o+=k}else if(k===' '&&o&&!o.endsWith(' ')&&n<EN)o+=k}return o};
// eski varsayılan (34 LWH 07) yeni varsayılana döner; başka eski plakalar olduğu gibi geçerlidir
export const plateOk=s=>{const t=plateFmt(String(s??'')).trim(),k=t.replace(/ /g,'');return k==='34LWH07'||k==='LWH07'?PLATE:k.length>1?t:null};
export const nameOk=s=>{const n=[...String(s??'').replace(/\s+/g,' ').replace(/\p{C}/gu,'').trim()].slice(0,16).join('').trim();if(n)adlar.add(n);return n};
export function intro(opt,done){
  const $=i=>document.getElementById(i),ui=$('ui'),f=$('intro'),n=$('iName'),p=$('iPlate'),m=$('iTown'),w=$('iWarn'),vv=window.visualViewport,prev=[...ui.children].find(e=>!e.hidden&&e!==f);
  const warn=t=>{w.textContent=t;p.setAttribute('aria-invalid',!!t)};
  // klavye açılınca menü, görünen alana sığar ve yazılan kutu ortada kalır
  const fit=()=>{if(!vv||vv.scale>1.01)return;ui.style.top=vv.offsetTop+'px';ui.style.bottom=Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px';if(f.contains(document.activeElement))document.activeElement.scrollIntoView({block:'center'})};
  const close=()=>{f.hidden=true;document.activeElement?.blur();vv?.removeEventListener('resize',fit);vv?.removeEventListener('scroll',fit);ui.style.top=ui.style.bottom=''},back=()=>{close();if(prev)prev.hidden=false};
  n.value=nameOk(opt.name);m.value=townOk(opt.town);if(!$('yerler').children.length)$('yerler').append(...YERLER.map(t=>Object.assign(document.createElement('option'),{value:t})));m.oninput=()=>{m.setAttribute('aria-invalid',false);w.textContent=''};p.value=plateOk(opt.plate)===PLATE?'':plateOk(opt.plate)||'';warn('');$('iGo').textContent=prev?.id==='set'?'Kaydet':'Yola çık';
  f.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')back();else if(e.key==='Enter'&&e.target!==p&&e.target.tagName==='INPUT'&&!e.isComposing){e.preventDefault();(e.target===n?m:p).focus()}};
  p.oninput=()=>{const r=p.value,c=plateFmt(r.slice(0,p.selectionStart)).length;p.value=plateFmt(r);p.setSelectionRange(c,c);warn('')};
  f.onsubmit=e=>{e.preventDefault();const T=townOk(m.value);if(!T){w.textContent='Memleketini yaz, yol oraya gidecek.';m.setAttribute('aria-invalid',true);m.focus();return}const v=p.value.trim()?plateOk(p.value):PLATE;if(!v){warn('Plaka çok kısa. Örnek: ABC 123');p.focus();return}opt.name=nameOk(n.value);opt.plate=v;opt.town=T;close();done()};
  $('iBack').onclick=back;if(prev)prev.hidden=true;f.hidden=false;ui.scrollTop=0;vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
  if(!document.documentElement.classList.contains('touch'))n.focus({preventScroll:true})}
