// Sol alttaki telefon: küçükken kilit ekranı (bildirim + görevler), büyüyünce mesajlaşma. Mesajlar g.quests.messages'ta durur.
const $=i=>document.getElementById(i),el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e},svg=(d,v='0 0 24 24')=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox',v);p.setAttribute('d',d);s.append(p);return s};
const min=c=>c?+c.slice(0,2)*60+ +c.slice(3):0,txt=r=>typeof r==='string'?r:r.text;
import {EN} from './dil.js';
const KB=EN?['qwertyuiop','asdfghjkl','zxcvbnm.',' ']:['qwertyuıopğü','asdfghjklşi','zxcvbnmöç.',' '];
export class Phone{
  constructor(g){this.g=g;this.own=[];this.rows={lk:new Map(),big:new Map()};this.doneAt=new Map();this.gt=0;this.big=false;this.upT=0;this.unread=0;this.typing=0;this.readT=0;this.n=0;this.f=0;this.first=true;this.sig='';
    const r=this.el=$('phone');r.className='';$('ban').classList.remove('on');r.replaceChildren(el('i','isl'),
      el('div','st',el('span','tm'),el('span','ic',svg('M2 16h2v3H2zM7 13h2v6H7zM12 9h2v10h-2zM17 5h2v14h-2z'),el('b','','5G'),el('span','bat',el('i')))),
      el('div','lk',el('div','dt'),el('div','ck'),this.nts=el('div','nts'),this.lkT=el('div','tk')),
      el('div','im',el('header','',this.back=el('button','bk',svg('M15 4l-8 8 8 8')),el('span','av',EN?'F':'A'),el('b','','Ailem'),el('small','','Annem, Babam, Kız kardeşim, Dedem')),this.bigT=el('div','tk'),this.log=el('div','log'),this.rep=el('div','rep'),this.inp=el('div','inp','Mesaj'),this.kb=el('div','kb',...KB.map(r=>el('div','',...[...r].map(c=>el('i',c===' '?'sp':'',c===' '?'boşluk':c)))))),el('i','hb'),el('div','tb',el('u')));
    this.back.ariaLabel='Telefonu küçült';r.onclick=e=>{e.stopPropagation();if(!this.big)this.toggle(true);else if(e.target.closest('.bk,.hb'))this.toggle(false)};
    r.onpointerdown=r.onmousedown=e=>{e.stopPropagation();if(e.type==='mousedown')e.preventDefault()};this.render()}
  get msgs(){return this.g.quests?.messages||this.own}
  get tasks(){const Q=this.g.quests,t=Q?.tasks||[],j=Q?.jobTask;return j?[j,...t]:t}
  clock(){const m=(this.g.sky?.t??.5)*1440%1440|0;return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  push(m){if(!this.msgs.includes(m))this.msgs.push(m);m.t??=this.clock();if(m.me){this.readT=1.4;return this.render()}
    if(this.big)this.typing=1.3;else{this.unread++;this.banner(m);this.up(8);const n=el('div','nt',el('i','app',svg('M12 4c5 0 9 3 9 7s-4 7-9 7l-2-.1L6 20l.6-3C4.400 15.700 3 13.500 3 11c0-4 4-7 9-7z')),el('div','',el('b','',m.from||'Ailem'),el('time','',m.t),el('p','',m.text)));this.nts.prepend(n);this.nts.children[3]?.remove();this.el.style.setProperty('--n',this.nts.children.length-1);this.el.classList.remove('buzz');void this.el.offsetWidth;this.el.classList.add('buzz','ntf')}
    this.g.audio?.play?.('msg',.6);this.render()}
  // dokunmatikte telefon yükselmez, mesaj üstte ince bir şerit olarak görünür (masaüstünde CSS gizler)
  // şerit açıkken gelen mesaj alta eklenir, son üçü görünür
  banner(m){const b=$('ban'),o=this.banT>0?[...b.querySelectorAll(':scope>div>div')].slice(-2):[];b.replaceChildren(el('i','app',svg('M12 4c5 0 9 3 9 7s-4 7-9 7l-2-.1L6 20l.6-3C4.400 15.700 3 13.500 3 11c0-4 4-7 9-7z')),el('div','',...o,el('div','',el('b','',m.from||'Ev'),el('p','',m.text))));b.classList.add('on');b.onclick=()=>this.toggle(true);this.banT=6}
  up(s){this.upT=Math.max(this.upT,s);this.el.classList.add('up')}
  toggle(b=!this.big){this.big=b;if(b)$('ban').classList.remove('on');this.el.classList.toggle('big',b);document.documentElement.classList.toggle('phonebig',b);if(b){this.unread=0;this.nts.replaceChildren();this.upT=0;this.el.classList.remove('up','ntf')}this.render()}
  // yazı kutusunda harf harf yazma; basılan tuş kısa süre yanar. null: kutu boşalır
  type(t,c){this.inp.classList.toggle('on',!!t);if(!t){this.inp.textContent='Mesaj';this.kb.querySelector('.dn')?.classList.remove('dn');return}this.inp.replaceChildren(el('span','',t),el('i','cr'),el('b','',svg('M12 19V6M6 11l6-6 6 6')));this.inp.scrollTop=1e6;
    this.kb.querySelector('.dn')?.classList.remove('dn');const k=c.toLocaleLowerCase(EN?'en':'tr');[...this.kb.querySelectorAll('i')].find(e=>e.textContent===k||c===' '&&e.className==='sp')?.classList.add('dn')}
  // cevaplanmayı bekleyen son mesaj
  get ask(){if(this.g.quests?.draft?.w)return this.g.quests.draft;const l=this.msgs;for(let i=l.length-1;i>=0;i--)if(l[i].replies?.length)return l[i];return this.g.quests?.draft||null}
  reply(i){const m=this.ask,r=m?.replies[i];if(!this.big||this.typing>0||r===undefined)return;if(m.open)return this.g.start?.pick(i);const o={from:'Ben',to:m.from,text:txt(r),me:true},Q=this.g.quests;Q?.reply?.(m,o.text,i);delete m.replies;Q?.send?Q.send(o):this.push(o)}
  list(box,map,max){const now=this.gt,old=t=>t.done&&now-(this.doneAt.get(t.id)??-1e9)>4,l=[...this.tasks].sort((a,b)=>old(a)-old(b)),dn=l.filter(t=>t.done).length;
    if(!map.h){map.h=el('h4','',el('span','',this.g.gun?'Bugün':'Alınacaklar'),el('span'));map.e=el('p','',this.g.gun?'Gün yeni başladı.':'Şimdilik bir istek yok.');map.m=el('small');box.append(map.h,map.e,map.m)}map.h.lastChild.textContent=l.length?dn+'/'+l.length:'';map.e.hidden=l.length>0;const more=Math.max(0,l.length-max);map.m.textContent=more?'+'+more+' daha':'';
    for(const[id,e]of map)if(!l.some(t=>t.id===id)){e.remove();map.delete(id)}
    l.forEach((t,i)=>{let e=map.get(t.id);if(!e){e=el('div','ts',el('i','bx',svg('M6 12.500l4 4 8-9')),el('span','',el('span','',t.text)));map.set(t.id,e);box.append(e)}e.lastChild.firstChild.textContent=t.text;e.style.order=i;e.hidden=i>=max;e.classList.toggle('done',!!t.done)})}
  render(){for(const t of this.tasks){if(!t.done)this.doneAt.delete(t.id);else if(!this.doneAt.has(t.id)){this.doneAt.set(t.id,this.first?-1e9:this.gt);if(!this.first&&!this.big)this.up(4.5)}}this.first=false;
    this.list(this.lkT,this.rows.lk,3);this.list(this.bigT,this.rows.big,99);const c=this.clock();this.el.querySelector('.tm').textContent=c;this.el.querySelector('.ck').textContent=c;this.el.querySelector('.dt').textContent=this.unread&&!this.upT?this.unread+' okunmamış mesaj':this.ask?.k||this.ask?.b?'Yanıt bekliyor':this.g.gun?this.g.gun.gun.ad:'Memlekete dönüş';
    if(!this.big)return;const l=this.msgs,wait=this.typing>0,k=[];let who='',pt=-99;l.forEach((m,i)=>{if(wait&&i===l.length-1&&!m.me)return;const t=min(m.t);if(m.t&&Math.abs(t-pt)>25){k.push(el('time','',m.t));who=''}pt=t;if(!m.me&&m.from!==who)k.push(el('small','',m.from||'Ev'));who=m.me?'':m.from;k.push(el('div',m.me?'bb me':'bb',m.text))});
    if(wait)k.push(el('div','bb ty',el('i'),el('i'),el('i')));else if(l.at(-1)?.me)k.push(el('small','rd',this.readT>0?'İletildi':'Okundu'));this.log.replaceChildren(...k);
    const a=!wait&&this.ask;const old=a&&!a.open&&a!==l.at(-1);this.rep.replaceChildren(...(old?[el('small','',a.w?'Babama yaz':`${a.from}: ${a.text}`)]:[]),...(a?a.replies.map((r,i)=>{const b=el('button','',el('b','',i+1),txt(r));b.onclick=e=>{e.stopPropagation();this.reply(i)};return b}):[]));this.log.scrollTop=1e6}
  update(dt){this.gt+=dt;let d=false;if(this.banT>0&&(this.banT-=dt)<=0)$('ban').classList.remove('on');for(const k of['typing','readT','upT'])if(this[k]>0&&(this[k]-=dt)<=0){this[k]=0;d=true;if(k==='upT')this.el.classList.remove('up','ntf')}
    if(++this.f%15===0){const s=this.tasks.map(t=>t.id+(t.done?1:0)+t.text).join()+this.msgs.length+!!this.ask+(this.f%240?'':'x');if(s!==this.sig){this.sig=s;d=true}else if(!this.big)this.el.querySelector('.ck').textContent=this.clock()}if(d)this.render()}
}
