// Dokunmatik kontroller: düğmeler klavye olaylarını taklit eder, direksiyon parmağın yatay kaymasıdır.
import {clamp} from './util.js';
const mq=matchMedia('(pointer:coarse)');
export const touch={on:mq.matches,steer:0,ax:0,ay:0,walk:false};
const set=()=>document.documentElement.classList.toggle('touch',touch.on);set();
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch.on){touch.on=true;set()}},true);
const key=(c,b)=>dispatchEvent(new KeyboardEvent(b?'keydown':'keyup',{code:c}));
const all=[],pad=document.getElementById('pad'),knob=pad.firstElementChild;let id=null,x0=0,y0=0;
for(const b of document.querySelectorAll('#touch [data-k]')){let p=null;const up=e=>{if(p===null||e&&e.pointerId!==p)return;p=null;b.classList.remove('dn');key(b.dataset.k,false)};all.push(up);
  b.onpointerdown=e=>{e.preventDefault();if(p!==null)return;p=e.pointerId;try{b.setPointerCapture(p)}catch{}b.classList.add('dn');key(b.dataset.k,true)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up}
const turn=v=>{touch.steer=-v;knob.style.transform=`translateX(${v*pad.clientWidth*.33}px)`};
pad.onpointerdown=e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;x0=e.clientX;y0=e.clientY;try{pad.setPointerCapture(id)}catch{}};
// ortada küçük boşluk, sonra hafif eğri: küçük düzeltmeler yumuşak kalır
// yürürken pad iki eksenli çubuktur
const stick=(x,y)=>{const n=Math.max(1,Math.hypot(x,y));touch.ax=x/n;touch.ay=y/n;knob.style.transform=`translate(${touch.ax*pad.clientWidth*.3}px,${-touch.ay*24}px)`};
pad.onpointermove=e=>{if(e.pointerId!==id)return;if(touch.walk){stick((e.clientX-x0)/48,(y0-e.clientY)/48);return}const r=clamp((e.clientX-x0)/62,-1,1),a=Math.max(0,Math.abs(r)-.05)/.95;turn(Math.sign(r)*Math.pow(a,1.35))};
const end=e=>{if(id===null||e&&e.pointerId!==id)return;id=null;touch.ax=touch.ay=0;turn(0)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=end;
export const release=()=>{end();for(const u of all)u()};
addEventListener('contextmenu',e=>{if(touch.on)e.preventDefault()});
