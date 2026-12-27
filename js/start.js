// Açılış: iş yerinin önünde aile grubuna mesaj yazılır, sonra üstteki görev şeridi oyuncuyu otoparka, arabaya ve yola götürür
import {t} from './dil.js';
import {touch} from './touch.js';
import {LOT} from './road.js';
import {clamp,wrapPi} from './util.js';
const $=i=>document.getElementById(i);
// konuşmayı oyuncu başlatır: tek mesajı yollar, aile otoparka girince yanıtlar
const OPEN=['İşten çıktım, arabaya geçiyorum. Birazdan yoldayım 🚗'];
const REPLY=[['Annem','Dikkat et kendine {ad} ❤️'],['Babam','İyi yolculuklar, acele etme 👍'],['Kız kardeşim','oleyyy bekliyorum 🥳'],['Dedem','yavaş gel canım']];
const el=(t,c,...k)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...k);return e},MOUSE=r=>`<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 1 7 7v6a7 7 0 0 1-14 0V9a7 7 0 0 1 7-7zM5 10h14M12 2v8"/>${r?'<path fill="currentColor" d="M12 2a7 7 0 0 1 7 7v1h-7z"/>':''}</svg>`;
const WASD=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'],GO=['KeyW','ArrowUp'];
// tuş satırı: [kapaklar, ne yapar, sayılan tuşlar]; FARE ve SAG fare simgesidir
const YUR=[['W','A','S','D'],'Yürü',WASD],BAK=[['FARE'],'Etrafa bak',['FARE']],ZIP=[['Boşluk'],'Zıpla',['Space']],TEL=[['Tab'],'Telefon',['Tab']],GAZ=[['W'],'Gaz',GO],FREN=[['S'],'Fren, geri',['KeyS','ArrowDown']],DIR=[['A','D'],'Direksiyon',['KeyA','KeyD','ArrowLeft','ArrowRight']],KAM=[['C'],'Kamera',['KeyC']],SAG=[['FARE'],'Basılı tut, etrafına bak',['SAG']],KOR=[['H'],'Korna',['KeyH']],SIN=[['Q','E'],'Sol, sağ',['KeyQ','KeyE']],ELF=[['Boşluk'],'El freni',['Space']];
const GOAL={yuru:['Arabanı bul',[YUR,ZIP,[['Shift'],'Koş',['ShiftLeft','ShiftRight']],TEL]],bin:['Arabaya bin',[[['F'],'Bin',['KeyF']]]],cik:['Otoparktan çık',[GAZ,FREN,DIR]],korna:['Kornaya bas, görevli kapıyı açsın',[KOR]],yol:['Memlekete sür',[KAM,SAG,TEL]]};
// öğretici kartları sırayla değil, yeri gelince çıkar: [kimlik, başlık, alt yazı, tuşlar, dokunmatik tuşlar, koşul]
const TUT=[
  ['yuru','Yürü','Araban otoparkta, ok üstünde duruyor',[YUR,BAK],[[['Çubuk'],'Yürü'],[['Kaydır'],'Etrafa bak']],s=>s.lot&&s.foot],
  ['zipla','Zıpla','Önüne kaldırım çıkarsa',[ZIP],[[['Zıpla'],'',['Space']]],s=>s.foot&&s.walked>5],
  ['tel','Telefonunu çıkar','Ailen yazdıkça buradan bakarsın',[TEL],[[['Telefona dokun'],'']],s=>s.foot&&s.walked>17&&!s.g.phone.big],
  ['bin','Arabaya bin','',[[['F'],'Kapıyı aç',['KeyF']]],[[['Kapı düğmesi'],'',['KeyF']]],s=>s.door],
  ['sur','Sür','',[GAZ,FREN,DIR],[[['Gaz'],'',GO],[['Fren'],'',['KeyS']],[['Çubuk'],'Direksiyon']],s=>!s.foot&&s.sit>.7],
  ['korna','Kornaya bas','Kulübedeki görevli kapıyı açsın',[KOR],[[['Korna'],'',['KeyH']]],s=>s.gap<5],
  ['elfreni','El freni','Dururken çek, giderken dikkat',[ELF],[[['El freni'],'',['Space']]],s=>!s.foot&&s.lot&&s.out],
  ['sinyal','Sinyal ver','Dönmeden, şerit değiştirmeden önce',[SIN],[[['Oklar'],'',['KeyQ','KeyE']]],s=>!s.foot&&!s.lot&&s.road>4],
  ['kamera','Etrafına bak','',[KAM,SAG],[[['Kamera'],'',['KeyC']],[['Kaydır'],'Etrafa bak']],s=>!s.foot&&s.road>16],
  ['silecek','Camı temizle','Yağmurda silecek kendi çalışır',[[['V'],'Cam suyu',['KeyV']]],null,s=>!s.foot&&s.road>45||s.g.sky?.w.rain>.3&&!s.foot&&s.road>20]];
const keys=l=>l.map(([caps,t,need])=>{const e=el('div','kp',el('span','',...caps.map(c=>{const b=el('b','cap',/^(FARE|SAG)$/.test(c)?'':c);if(!b.textContent)b.innerHTML=MOUSE(c==='SAG');return b})),...(t?[el('span','',t)]:[]));e.firstChild.style.cssText='display:flex;gap:5px';e.need=need;return e});
export class Start{
  // yeni yolculuk: oyuncu ofis kapısında, telefon elinde
  constructor(g){Object.assign(this,{g,t:0,n:0,step:null,hide:0,busy:false,hold:null,old:true,walked:0,sit:0,road:0,gap:99,wait2:1.2,sw:0,seen:new Set(g.store.get('tut',[])),at:g.road.stops.find(t=>t.office)?.office});$('goal').className='';this.close()}
  open(cam){const g=this.g,n=g.oda?.acik?[0,-1,1,-2][g.oda.no]*.8:0,q=this.at,o=q&&{...q,x:q.x+Math.cos(q.h)*n,z:q.z-Math.sin(q.h)*n};this.old=false;if(!o)return false;this.disari=true;g.walk.load({out:[o.x,o.z,g.car.s,o.h,-.05],cam});this.busy=true;g.walk.frozen=true;this.draft();
    document.documentElement.classList.add('intro');g.phone.toggle(true);return true}
  draft(){this.g.quests.draft={open:1,from:'Annem',replies:OPEN}}
  // mesaj hiç gönderilmediyse taslak telefonda durur, oyuncu istediğinde yollar
  resume(){const m=this.g.quests.messages;if(!m.length)this.draft();else this.cvp=m.every(m=>m.me)}
  pick(i){const Q=this.g.quests;if(!Q.draft?.open||!OPEN[i])return;this.text=t(OPEN[i]);Q.draft=null;if(this.busy){this.next=.25;this.g.phone.render()}else this.send()}
  send(){if(this.sent||!this.text)return;this.sent=this.cvp=true;const g=this.g,Q=g.quests;g.phone.type(null);Q.send({from:'Ben',to:'Annem',me:true,text:this.text})}
  // otoparka ya da arabaya varınca aile yazmaya başlar; o ana dek telefon susar (quests.js disari'ya bakar)
  vardi(){const g=this.g,q=g.road.stops[0]?.pos,w=g.walk;if(this.foot&&this.lot&&q){const s=Math.sin(q.h),c=Math.cos(q.h),x=w.x-q.x,z=w.z-q.z,X=c*x-s*z,Z=s*x+c*z;if(X<-34||X>36||Z<-37||Z>-1)return}this.disari=false;if(this.cvp)REPLY.forEach(([f,x],i)=>g.quests.say(f,x,i?2.4:.6));this.cvp=false}
  // geçilirse seçilmemiş mesaj gitmez, taslak telefonda durur
  end(){if(!this.busy)return;this.send();this.busy=false;const g=this.g;g.walk.frozen=false;g.phone.toggle(false);document.documentElement.classList.remove('intro');g.walk.lock()}
  key(c){if(this.busy){const n=/^(Digit1|Numpad1|Enter|Space|KeyE)$/.test(c)&&!this.text&&!this.sent;if(n)this.g.phone.reply(0);else if(c==='Tab'||this.sent&&/^(Space|Enter|KeyE)$/.test(c))this.end();return true}
    this.use(c);const h=this.hold;if(!h)return false;if(c==='Enter'){this.ok();return true}if(c==='KeyX'){this.skip();return true}
    if((touch.on&&h[4]||h[3]).some(k=>k[2]?.includes(c))){this.ok();return false}return true}
  // kullanılan tuş görev şeridinden düşer
  use(c){for(const e of $('gK').children)if(e.need?.includes(c)&&!e.classList.contains('used')){e.classList.add('used');setTimeout(()=>e.remove(),700)}}
  // --- öğretici ---
  show(h){this.hold=h;const T0=touch.on,e=$('tut'),b=el('button','main','Tamam'),x=el('button','','Öğreticiyi geç');x.id='tSkip';if(!T0){b.append(el('small','','Enter'));x.append(el('small','','X'))}b.onclick=()=>this.ok();x.onclick=()=>this.skip();
    e.replaceChildren(el('h2','',h[1]),...(h[2]?[el('p','',h[2])]:[]),el('div','kps',...keys(T0&&h[4]||h[3])),el('nav','',x,b));e.classList.add('on');document.documentElement.classList.add('tuton');this.g.audio?.play('tick',.4)}
  close(){this.hold=null;$('tut').classList.remove('on');document.documentElement.classList.remove('tuton')}
  ok(){const g=this.g;if(!this.hold)return;this.seen.add(this.hold[0]);g.store.set('tut',[...this.seen]);this.close();this.wait2=2.2;g.audio?.play('tock',.4);if(TUT.every(t=>this.seen.has(t[0])))this.skip();if(g.walk.active&&!g.phone.big)g.walk.lock()}
  skip(){this.close();this.g.opt.tut=false;this.g.store.set('opt',this.g.opt);if(this.g.walk.active&&!this.g.phone.big)this.g.walk.lock()}
  // çıkış kapısına uzaklık (m); kapı kornayla açılınca 99 olur
  gate(){const c=this.g.car,st=this.g.road.stops[0],G=st?.gate;this.gap=99;this.out=false;if(!G)return;const s=Math.sin(G.h),k=Math.cos(G.h),dx=c.x-G.p.x,dz=c.z-G.p.z,x=dx*k-dz*s,z=dx*s+dz*k;this.out=z>-1&&Math.abs(x)<9;if(!G.open&&Math.abs(x)<5&&z<0)this.gap=-z-2.2}
  update(dt){const g=this.g,w=g.walk,c=g.car;if(this.hold){if(touch.on&&/^(yuru|sur)$/.test(this.hold[0])&&(touch.ax||touch.ay||touch.steer)||this.hold[0]==='tel'&&g.phone.big)this.ok();return}
    if(this.busy){this.t+=dt;if(!g.phone.big)this.end();
      else if(!this.sent){const X=this.text;if(X&&(this.next-=dt)<=0){const L=[...X];if(this.n<L.length){const c=L[this.n++];g.phone.type(L.slice(0,this.n).join(''),c);g.audio?.play('tick',.22,0,1.5+Math.random()*.4);this.next=c==='.'?.3:c===' '?.07:.025+Math.random()*.045;if(this.n===L.length)this.next=.7}else{g.audio?.play('tock',.3);this.send();this.wait=1.1}}}
      else if((this.wait-=dt)<=0)this.end();return}
    this.foot=w.active&&w.mode!=='yolcu';this.lot=g.road.stops[0]?.type==='parking'&&Math.abs(c.s-LOT)<44&&c.d>c.road.hr;if(w.mode==='out'){this.walked+=(w.sp||0)*dt;const p=g.carG.worldToLocal(g.cam.position.clone());this.door=p.x>.5&&p.x<2.6&&Math.abs(p.z)<1.9}else this.door=false;
    if(this.disari||this.cvp)this.vardi();this.sit=this.foot?0:this.sit+dt;if(!this.foot&&!this.lot&&c.v>4)this.road+=dt;this.gate();
    if(!this.old&&g.opt.tut&&(this.wait2-=dt)<=0&&!g.phone.big){const h=TUT.find(h=>!this.seen.has(h[0])&&!(touch.on&&!h[4])&&h[5](this));if(h)return this.show(h)}
    if(this.beepT>0&&(this.beepT-=dt)<=0){this.beepT=0;c.haz=false}
    this.hide-=dt;if(this.sw>0&&(this.sw-=dt)<=0){this.nx=this.step==='cik'||this.step==='korna';this.step=''}if(!((this.f=(this.f||0)+1)%6))this.goal()}
  goal(){const g=this.g,c=g.car,W=g.walk;let k='',D=null;if(W.mode==='yolcu')k='yol';else
    if(this.lot&&this.foot){const dx=c.x-W.x,dz=c.z-W.z;D=Math.hypot(dx,dz);k=D<4.5?'bin':'yuru';this.turn=wrapPi(Math.atan2(dx,dz)-W.yaw)}
    else if(this.lot)k=this.gap<9?'korna':'cik';
    else if(this.sw>0||this.step==='cik'||this.step==='korna'||this.nx||this.step==='yol'&&this.hide>0)k='yol';
    // biten adım işaretlenir, kayıp gider; yenisi ardından gelir
    const e=$('goal');if(k!==this.step&&!(this.sw>0)){if(this.step&&this.step!=='yol'&&k){e.classList.add('ok');this.sw=1.2;g.audio?.play('tick',.5);if(k==='yol')g.audio?.chime()}
      else{this.step=k;this.nx=false;e.className='';if(k){void e.offsetWidth;e.className='on';$('gT').textContent=GOAL[k][0];$('gK').replaceChildren(...(touch.on?[]:keys(GOAL[k][1])));if(k==='yol')this.hide=16}}}
    const y=this.step==='yuru'&&D!==null;$('gD').textContent=y?Math.round(D)+' m':'';$('gA').style.display=y?'':'none';if(D!==null)$('gA').style.transform=`rotate(${-this.turn}rad)`;
    // arabaya yaklaşınca kilit açılır: dörtlüler iki kez yanar (oyun zamanıyla: duraklatmada bozulmaz)
    if(D!==null&&D<11&&!this.beep){this.beep=1;c.haz=true;this.beepT=1.5;g.audio?.play('tock',.6)}}
}
// fare imleç kilidindeyken düğmeye basılamaz: tık, Tamam yerine geçer. Fare hareketi ve sağ tık da şeritten düşer
addEventListener('pointerdown',e=>{const s=window.G?.start;if(!s)return;if(s.hold&&document.pointerLockElement){e.stopPropagation();s.ok()}else if(e.button!==1&&!s.g.walk.active)s.use('SAG')},true);
