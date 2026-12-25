// Yola çıkmadan önceki ekran: ad ve plaka. Değerler opt'a yazılır, saklamak çağıranın işidir.
import {ILLER,townOk} from './memleket.js';
export const PLATE='34 LWH 07';
const BAD=/[QWXÇĞÖŞÜ]/,up=s=>s.normalize('NFC').toLocaleUpperCase('tr').replace(/İ/g,'I');
// yazılanı 2 rakam + en çok 3 harf + en çok 4 rakam sırasına dizer, uymayanı atar
export const plateFmt=s=>{let a='',b='',c='';for(const k of up(s)){if(/\d/.test(k)){if(a.length<2)a+=k;else if(b&&c.length<4)c+=k}else if(/[A-Z]/.test(k)&&!BAD.test(k)&&a.length===2&&!c&&b.length<3)b+=k}return[a,b,c].filter(Boolean).join(' ')};
// varsayılan plaka oyuna özeldir, W harfi yalnız onda geçer
export const plateOk=s=>{const t=up(String(s??'')).replace(/\s+/g,'');if(t===PLATE.replace(/ /g,''))return PLATE;const m=/^(\d\d)([A-Z]{1,3})(\d{2,4})$/.exec(t);return m&&!BAD.test(m[2])&&+m[1]>=1&&+m[1]<=81?m.slice(1).join(' '):null};
export const nameOk=s=>[...String(s??'').replace(/\s+/g,' ').replace(/\p{C}/gu,'').trim()].slice(0,16).join('').trim();
const city=v=>v.length>1&&!(+v.slice(0,2)>=1&&+v.slice(0,2)<=81);
export function intro(opt,done){
  const $=i=>document.getElementById(i),ui=$('ui'),f=$('intro'),n=$('iName'),p=$('iPlate'),m=$('iTown'),w=$('iWarn'),vv=window.visualViewport,prev=[...ui.children].find(e=>!e.hidden&&e!==f);
  const warn=t=>{w.textContent=t;p.setAttribute('aria-invalid',!!t)};
  // klavye açılınca menü, görünen alana sığar ve yazılan kutu ortada kalır
  const fit=()=>{if(!vv||vv.scale>1.01)return;ui.style.top=vv.offsetTop+'px';ui.style.bottom=Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px';if(f.contains(document.activeElement))document.activeElement.scrollIntoView({block:'center'})};
  const close=()=>{f.hidden=true;document.activeElement?.blur();vv?.removeEventListener('resize',fit);vv?.removeEventListener('scroll',fit);ui.style.top=ui.style.bottom=''},back=()=>{close();if(prev)prev.hidden=false};
  n.value=nameOk(opt.name);m.value=townOk(opt.town);if(!$('iller').children.length)$('iller').append(...ILLER.map(t=>Object.assign(document.createElement('option'),{value:t})));m.oninput=()=>{m.setAttribute('aria-invalid',false);w.textContent=''};p.value=opt.plate===PLATE?'':plateOk(opt.plate)||'';warn('');$('iGo').textContent=prev?.id==='set'?'Kaydet':'Yola çık';
  f.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')back();else if(e.key==='Enter'&&e.target!==p&&e.target.tagName==='INPUT'&&!e.isComposing){e.preventDefault();(e.target===n?m:p).focus()}};
  p.oninput=()=>{const r=p.value,c=plateFmt(r.slice(0,p.selectionStart)).length;p.value=plateFmt(r);p.setSelectionRange(c,c);warn(BAD.test(up(r))?'Plakada Q, W, X ve Ç, Ğ, Ö, Ş, Ü kullanılmıyor.':city(p.value)?'İl kodu 01 ile 81 arasında olmalı.':!/^\s*\d?\s*$/.test(r)&&!/^\s*\d\d/.test(r)?'Plaka iki rakamlı il koduyla başlar.':'')};
  f.onsubmit=e=>{e.preventDefault();const T=townOk(m.value);if(!T){w.textContent='Memleketini yaz, yol oraya gidecek.';m.setAttribute('aria-invalid',true);m.focus();return}const v=p.value.trim()?plateOk(p.value):PLATE;if(!v){warn(city(p.value)?'İl kodu 01 ile 81 arasında olmalı.':'Plaka eksik kaldı. Örnek: 34 ABC 123');p.focus();return}opt.name=nameOk(n.value);opt.plate=v;opt.town=T;close();done()};
  $('iBack').onclick=back;if(prev)prev.hidden=true;f.hidden=false;ui.scrollTop=0;vv?.addEventListener('resize',fit);vv?.addEventListener('scroll',fit);
  if(!document.documentElement.classList.contains('touch'))n.focus({preventScroll:true})}
