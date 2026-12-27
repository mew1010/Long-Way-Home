import {RENK} from './oda.js';
import {clamp,lerp,damp} from './util.js';
import {DS} from './road.js';
import {tl} from './wallet.js';
const $=i=>document.getElementById(i),km=(m,d=1)=>(m/1000).toLocaleString('tr-TR',{minimumFractionDigits:d,maximumFractionDigits:d});
export {km};
const F='-apple-system,"SF Pro Display",Inter,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif',WH='#eceef0',DIM='#9aa1a9',AMB='#ffb340',RED='#ff4d3d',GRN='#4cd37a',ACC='#8fb8de';
// 24x24 çizgi simgeler: gösterge lambaları ve uyarı şeridi ortak kullanır
const IC={tyre:'M7 4C3 9 3 14 7 18h10c4-4 4-9 0-14M7.500 18v2.500M10.500 18v2.500M13.500 18v2.500M16.500 18v2.500M12 7v5M12 15v.01',oil:'M2 9l3-1 3 3h6l7-3-5 9H8v-5L4 12M11 11V8M8.500 8h5M21.500 12.500v1',temp:'M12 14V3M12 4h4M12 8h4M10.500 14a2.200 2.200 0 1 0 3 0M2 19c2-2 3 1.500 5 0M17 19c2-2 3 1.500 5 0',battery:'M3 8h18v11H3zM6 8V5h3v3M15 8V5h3v3M6 13h4M14 13h4M16 11v4',engine:'M8 9V7M6 5h7M9.500 5v3M6 8h8l2 3h2v-2h3v9h-3v-2h-2l-2 3H8l-2-3V8zM6 12H3M3 9v6',washer:'M3 9c5-4 13-4 18 0l-3 9H6zM12 15V6M12 6c-1-3-4-3-5-1M12 6c1-3 4-3 5-1',bulb:'M9 17c0-3-3-4-3-8 0-7 12-7 12 0 0 4-3 5-3 8zM10 21h4',fuel:'M5 20V4h8v16M4 20h10M7 7h4v4H7zM13 11h3v6h3V8l-3-3'},P2={};
const WX={clear:'M12 8a4 4 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',moon:'M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10z',cloudy:'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11-1 4.500 4.500 0 0 0 1 9z',rain:'M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11-1 4.500 4.500 0 0 0 1 9zM8 17l-1 4M13 17l-1 4M18 17l-1 4',snow:'M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11-1 4.500 4.500 0 0 0 1 9zM8 18v.01M12 21v.01M16 18v.01',fog:'M4 7h16M6 11h14M4 15h14M7 19h12'};
const icon=id=>/tyre|tread|lastik|flat/i.test(id)?'tyre':/oil/i.test(id)?'oil':/temp|cool|hot|heat/i.test(id)?'temp':/bat/i.test(id)?'battery':/bulb/i.test(id)?'bulb':/wash|dirt/i.test(id)?'washer':/fuel/i.test(id)?'fuel':'engine',col=l=>l>1?RED:AMB;
const STOP={parking:['#2b66b1','M9 20V4h5c5 0 5 8 0 8H9'],market:['#e08a1e','M6 9h12l-1.500 9h-9zM9 9c0-5 6-5 6 0'],rest:['#3f8f5b','M12 4l5 7h-3l4 5H6l4-5H7zM12 16v4'],bakery:['#b8743a','M4 14c0-8 16-8 16 0v3H4zM9 9l1 4M14 9l1 4'],cafe:['#8a5a44','M5 8h11v6c0 5-11 5-11 0zM16 9c5-1 5 5 0 5M5 20h11'],mechanic:['#5b6670','M5 19l8-8M13 11c-2-4 2-8 6-6l-3 3 1 1 3-3c2 4-2 8-7 5'],pharmacy:['#d0413b','M12 5v14M5 12h14'],view:['#4a86b8','M3 18l6-10 4 6 2-3 6 7z'],florist:['#c2578f','M12 13v7M12 13c-6 0-6-8-2-6 0-4 4-4 4 0 4-2 4 6-2 6']},NM={parking:'Otopark',market:'Market',rest:'Dinlenme alanı',bakery:'Fırın',cafe:'Çay bahçesi',mechanic:'Sanayi',pharmacy:'Eczane',view:'Seyir terası',florist:'Çiçekçi',station:'Benzinlik'};
const stroke=(x,d,cx,cy,s,c,w=2)=>{x.save();x.translate(cx-s/2,cy-s/2);x.scale(s/24,s/24);x.strokeStyle=c;x.lineWidth=w;x.lineCap=x.lineJoin='round';x.stroke(P2[d]??=new Path2D(d));x.restore()};
// üstten araba çizimi (burnu yukarıda) ve arızanın yeri
const TOP='<svg class="top" viewBox="0 0 100 200"><path d="M24 34C26 14 74 14 76 34L79 168C78 188 22 188 21 168zM27 72C40 62 60 62 73 72L68 92H32zM32 142h36l5 18H27zM32 92v50M68 92v50M24 40C40 34 60 34 76 40"/><path d="M14 38h8v26h-8zM78 38h8v26h-8zM12 134h8v28h-8zM80 134h8v28h-8z"/>',WH4=[[18,51],[82,51],[16,148],[84,148]],CO=[[30,24],[70,24],[28,180],[72,180]],
  at=(id,C)=>/^t(yre|read)/.test(id)?WH4[+id.at(-1)]:id==='bulb'?CO[C.bulb]:{temp:[50,24],oil:[50,46],coolant:[64,30],washer:[36,30],battery:[36,54],engine:[50,40],fuel:[72,166],dirt:[50,78]}[id]||[50,46];
const far=D=>D>=1000?km(D)+' km':Math.max(0,Math.round(D/10)*10)+' m',H5=document.documentElement;
export class Hud{
  constructor(){this.g=$('gauge');this.gx=this.g.getContext('2d');this.m=$('map');this.mx=this.m.getContext('2d');this.zoom=0;this.toastT=0;this.warnT=0;this.seen=new Map();this.f=0;this.needle=0;this.rpmN=800;this.foot=false;this.lookT=0;this.cardAt=0;this.warn=[];this.lab=null;this.face=document.createElement('canvas');this.face.width=this.g.width;this.face.height=this.g.height;
    this.dash=document.createElement('canvas');this.dash.width=560;this.dash.height=190;this.dx=this.dash.getContext('2d');this.dFace=document.createElement('canvas');this.dFace.width=560;this.dFace.height=190;this.dLit=-1;this.drawFace();
    addEventListener('keydown',e=>{if(e.code==='Escape'&&this.cardOn){e.stopImmediatePropagation();this.card(null)}},true);addEventListener('keydown',e=>{if(e.code==='KeyJ'&&!e.repeat&&window.G?.state==='play'&&!window.G.start?.hold)this.state()});$('warn').onpointerdown=e=>{e.stopPropagation();this.state()};$('info').onclick=e=>{e.stopPropagation();this.card(null)};$('info').onpointerdown=$('info').onmousedown=e=>e.stopPropagation()}
  // yalnız çizgi ve rakam: arka plan yok, okunurluğu koyu dış çizgi sağlar
  drawFace(){const x=this.face.getContext('2d');x.clearRect(0,0,999,999);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';const two=(f,w,c)=>{x.strokeStyle='#000000b0';x.lineWidth=w+4;f();x.strokeStyle=c;x.lineWidth=w;f()},arc=(cx,cy,r,a,b)=>()=>{x.beginPath();x.arc(cx,cy,r,a,b);x.stroke()};
    two(arc(324,150,129,this.sa(0),this.sa(220)),2,'#ffffffc0');
    for(let v=0;v<=220;v+=10){const a=this.sa(v),b=v%20===0;two(()=>{x.beginPath();x.moveTo(324+Math.cos(a)*127,150+Math.sin(a)*127);x.lineTo(324+Math.cos(a)*(b?111:119),150+Math.sin(a)*(b?111:119));x.stroke()},b?3.5:2,v>=180?RED:WH);if(v%40===0||v===20){x.font=`700 20px ${F}`;x.lineWidth=5;x.strokeStyle='#000000b0';x.strokeText(v,324+Math.cos(a)*91,150+Math.sin(a)*91);x.fillStyle=WH;x.fillText(v,324+Math.cos(a)*91,150+Math.sin(a)*91)}}
    x.lineCap='round';two(arc(104,226,52,this.fa(0),this.fa(1)),6,'#ffffff55');two(arc(104,226,52,this.fa(0),this.fa(.18)),6,RED);this.drawDashFace(0)}
  // kabin içi gömme gösterge paneli (3 kadran: devir, hız, yakıt+hararet); gece farla sıcak kehribar yanar
  drawDashFace(lit){
    this.dLit=lit;const x=this.dFace.getContext('2d'),W=560,H=190,fg=lit?'#ffe5b0':'#eef0f2',dim=lit?'#c89c5e':'#949ca6',rim=lit?'#68553b':'#555c64';
    x.clearRect(0,0,W,H);x.fillStyle='#0d0f12';x.fillRect(0,0,W,H);
    const dial=(cx,cy,r)=>{const g=x.createRadialGradient(cx,cy-r*.15,r*.1,cx,cy,r);g.addColorStop(0,lit?'#231b13':'#1c2026');g.addColorStop(1,'#0b0c0f');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.strokeStyle=rim;x.lineWidth=3.5;x.stroke();x.strokeStyle='#050607';x.lineWidth=2;x.beginPath();x.arc(cx,cy,r-2.5,0,7);x.stroke()};
    x.textAlign='center';x.textBaseline='middle';x.lineCap='round';
    // sol kadran: devir (0..7 x1000)
    dial(102,98,74);const ra=v=>lerp(Math.PI*.78,Math.PI*2.22,clamp(v/7));
    for(let i=0;i<=14;i++){const v=i/2,a=ra(v),maj=i%2===0,red=v>=5.5;x.strokeStyle=red?'#e54336':fg;x.lineWidth=maj?2.8:1.4;x.beginPath();x.moveTo(102+Math.cos(a)*65,98+Math.sin(a)*65);x.lineTo(102+Math.cos(a)*(maj?54:59),98+Math.sin(a)*(maj?54:59));x.stroke();if(maj){x.fillStyle=red?'#f45b4d':fg;x.font=`700 15px ${F}`;x.fillText(v,102+Math.cos(a)*42,98+Math.sin(a)*42)}}
    x.fillStyle=dim;x.font=`600 10px ${F}`;x.fillText('x1000 d/d',102,140);
    // orta büyük kadran: hız (0..220 km/s)
    dial(280,96,86);
    for(let v=0;v<=220;v+=10){const a=this.sa(v),maj=v%20===0;x.strokeStyle=v>=180?'#e54336':fg;x.lineWidth=maj?3:1.4;x.beginPath();x.moveTo(280+Math.cos(a)*77,96+Math.sin(a)*77);x.lineTo(280+Math.cos(a)*(maj?64:70),96+Math.sin(a)*(maj?64:70));x.stroke();if(v%40===0||v===20){x.fillStyle=v>=180?'#f45b4d':fg;x.font=`700 15px ${F}`;x.fillText(v,280+Math.cos(a)*50,96+Math.sin(a)*50)}}
    x.fillStyle=dim;x.font=`600 11px ${F}`;x.fillText('km/s',280,62);
    // sağ kadran: üstte yakıt, altta hararet
    dial(458,98,74);
    const arc=(a0,a1,r,c,w)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.arc(458,98,r,a0,a1);x.stroke()};
    arc(Math.PI*1.12,Math.PI*1.88,58,dim,3);arc(Math.PI*1.12,Math.PI*1.26,58,'#e54336',4);
    arc(Math.PI*.12,Math.PI*.88,58,dim,3);arc(Math.PI*.12,Math.PI*.24,58,'#e54336',4);
    x.fillStyle=fg;x.font=`700 12px ${F}`;x.fillText('0',410,80);x.fillText('1/1',502,80);x.fillText('C',414,122);x.fillText('H',502,122);
    stroke(x,IC.fuel,458,66,17,dim,1.8);stroke(x,IC.temp,458,130,17,dim,1.8);
  }
  dashDraw(car,o,dt=0){
    const lit=car.lights?1:0;if(lit!==this.dLit)this.drawDashFace(lit);this.dDirty=1;
    const x=this.dx,W=560,H=190,v=Math.abs(car.vf)*3.6;if(dt>0)this.rpmN=damp(this.rpmN,car.rpm||0,14,dt);
    x.clearRect(0,0,W,H);x.drawImage(this.dFace,0,0);
    const fg=lit?'#ffe7b8':'#f4f6f8',ndl=lit?'#ff6538':'#e8452f';
    const hand=(cx,cy,a,r0,r1,w)=>{x.strokeStyle='#00000090';x.lineWidth=w+2.5;x.lineCap='round';x.beginPath();x.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);x.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);x.stroke();x.strokeStyle=ndl;x.lineWidth=w;x.beginPath();x.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);x.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);x.stroke();x.fillStyle='#2a2d31';x.beginPath();x.arc(cx,cy,6,0,7);x.fill();x.strokeStyle='#6d737a';x.lineWidth=1.5;x.stroke()};
    // dijital hız + vites + km ekranı (orta kadran alt penceresi)
    x.fillStyle=lit?'#1d160d':'#0b0d0f';x.fillRect(238,120,84,42);x.strokeStyle='#343940';x.lineWidth=1.2;x.strokeRect(238,120,84,42);
    x.textAlign='center';x.textBaseline='middle';
    x.fillStyle=fg;x.font=`800 22px ${F}`;x.fillText(Math.round(v),268,136);
    x.fillStyle=AMB;x.font=`700 13px ${F}`;x.fillText(car.rev?'R':v<1&&car.thr<.05?'P':'D'+car.gear,306,136);
    x.fillStyle=lit?'#deb472':'#a4acb6';x.font=`600 11px ${F}`;x.fillText(km(o.trip)+' km',280,154);
    // ibreler: devir, hız, yakıt, hararet
    hand(102,98,lerp(Math.PI*.78,Math.PI*2.22,clamp(this.rpmN/7000)),-10,58,3.2);
    hand(280,96,this.sa(this.needle),-12,70,3.6);
    const fu=clamp(car.fuel/car.tank),tp=clamp(window.G?.care?.temp??.45);
    hand(458,98,lerp(Math.PI*1.12,Math.PI*1.88,fu),18,54,2.8);
    hand(458,98,lerp(Math.PI*.88,Math.PI*.12,tp),18,54,2.8);
    if(fu<.18&&(o.t%1<.55||fu<.09)){x.fillStyle=fu<.09?RED:AMB;x.beginPath();x.arc(430,78,4.5,0,7);x.fill()}
    // sinyal okları (orta kadranın iki yanında üstte)
    const bl=o.t%.8<.42;
    for(const[s,cx]of[[1,188],[-1,372]])if((car.sig===s||car.haz)&&bl){x.fillStyle=GRN;x.beginPath();for(const[X,Y]of[[-9,22],[1,12],[1,18],[9,18],[9,26],[1,26],[1,32]])x.lineTo(cx+s*X,Y);x.closePath();x.fill()}
    // far, uzun, ABS ve arıza ikaz lambaları
    if(car.lights){x.fillStyle=o.hi?'#66aaff':GRN;x.font=`800 12px ${F}`;x.fillText(o.hi?'UZUN':'FAR',376,174)}
    if(car.abs){x.fillStyle=o.t%.24<.14?AMB:'#6a5a30';x.font=`800 12px ${F}`;x.fillText('ABS',184,174)}
    const on={};for(const w of this.warn)on[icon(w.id)]=Math.max(on[icon(w.id)]||0,w.level);
    Object.keys(on).filter(k=>k!=='fuel').slice(0,3).forEach((k,i)=>{if(on[k]<2||o.t%1<.6)stroke(x,IC[k],248+i*32,176,19,col(on[k]),2.2)});
  }
  sa(v){return lerp(Math.PI*.78,Math.PI*2.22,clamp(v/220))}fa(v){return lerp(Math.PI*1.12,Math.PI*1.88,clamp(v))}
  gauge(car,o,dt=0){const x=this.gx,W=this.g.width;x.clearRect(0,0,W,999);x.drawImage(this.face,0,0);const v=Math.abs(car.vf)*3.6;if(dt>0)this.needle=damp(this.needle,v,21,dt);
    const nd=(cx,cy,a,r,l,c,w)=>{for(const[k,q]of[['#000000b0',w+4],[c,w]]){x.strokeStyle=k;x.lineWidth=q;x.lineCap='round';x.beginPath();x.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);x.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l);x.stroke()}},T=(t,X,Y,f,c)=>{x.font=f+' '+F;x.lineJoin='round';x.strokeStyle='#000000b0';x.lineWidth=6;x.strokeText(t,X,Y);x.fillStyle=c;x.fillText(t,X,Y)},ic=(k,X,Y,s,c)=>{stroke(x,IC[k],X,Y,s,'#000000b0',5);stroke(x,IC[k],X,Y,s,c,2)};
    x.textAlign='center';x.textBaseline='middle';x.lineCap='round';x.lineWidth=4;x.strokeStyle=car.rpm>5400?RED:WH;x.beginPath();x.arc(324,150,70,this.sa(0),lerp(this.sa(0),this.sa(220),clamp(car.rpm/6500)));x.stroke();
    T(Math.round(v),324,150,'780 58px','#fff');T('km/s',324,189,'650 16px',WH);T(km(o.trip)+' km',324,222,'650 19px',WH);T(car.rev?'R':v<1&&car.thr<.05?'P':'D'+car.gear,324,106,'700 22px',AMB);
    const fu=car.fuel/car.tank,low=fu<.18;ic('fuel',104,232,28,low&&o.t%1<.5?RED:low?AMB:o.pump?GRN:WH);T(Math.round(car.fuel)+' L',104,264,'650 17px',WH);nd(104,226,this.fa(fu),40,60,low?RED:AMB,5);nd(324,150,this.sa(this.needle),80,124,RED,5);
    const bl=o.t%.8<.42;for(const[s,cx]of[[1,186],[-1,452]])if((car.sig===s||car.haz)&&bl){x.fillStyle=GRN;x.strokeStyle='#000000b0';x.lineWidth=4;x.beginPath();for(const[X,Y]of[[-16,30],[3,13],[3,23],[14,23],[14,37],[3,37],[3,47]])x.lineTo(cx+s*X*(1),Y);x.closePath();x.stroke();x.fill()}
    if(car.abs)T('ABS',210,284,'800 17px',o.t%.24<.14?AMB:'#6a5a30');
    if(car.lights)T(o.hi?'UZUN':'FAR',440,284,'700 16px',o.hi?'#7ab4ff':GRN);
    // arıza lambaları yalnız yanınca görünür, önemlisi yanıp söner
    const on={};for(const w of this.warn)on[icon(w.id)]=Math.max(on[icon(w.id)]||0,w.level);Object.keys(on).filter(k=>k!=='fuel').slice(0,4).forEach((k,i)=>{if(on[k]<2||o.t%1<.6)ic(k,28+i*42,150,34,col(on[k]))})}
  map(car,road,traffic,o){if(road.net)return window.G.gun?.yon.map(this,this.mx,this.m.width,this.m.height,stroke,STOP);const x=this.mx,w=this.m.width,h=this.m.height,R=[1100,2600,420][this.zoom],k=h*.72/R,cx=w/2,cy=h*.8,sn=Math.sin(car.h),cs=Math.cos(car.h);
    x.clearRect(0,0,w,h);const P=(px,pz)=>{const dx=px-car.x,dz=pz-car.z,f=dx*sn+dz*cs,l=dx*cs-dz*sn;return[cx-l*k,cy-f*k]};
    const i0=Math.max(0,Math.floor((car.s-R*.6)/DS)),i1=Math.min(road.pts.length-1,Math.ceil((car.s+R*1.6)/DS)),st=this.zoom===1?4:2,path=(a,b,off=0)=>{x.beginPath();for(let i=a;i<=b;i+=st){const p=road.pts[i],q=P(p.x-Math.cos(p.h)*off,p.z+Math.sin(p.h)*off);i===a?x.moveTo(...q):x.lineTo(...q)}};
    x.lineCap=x.lineJoin='round';path(i0,i1);x.strokeStyle='#0b0d1090';x.lineWidth=19;x.stroke();x.strokeStyle='#ffffffb8';x.lineWidth=9;x.stroke();path(Math.max(i0,Math.floor(car.s/DS)),i1);x.strokeStyle=AMB;x.lineWidth=10;x.stroke();
    x.textAlign='center';x.textBaseline='middle';const pin=(s,d,c,t,r=17,ic,hot)=>{if(s<i0*DS||s>i1*DS)return;const p=road.pose(s,d,{}),q=P(p.x,p.z);if(q[1]<-20||q[1]>h+20)return;if(hot){x.fillStyle='#ffd23f';x.beginPath();x.arc(...q,r+6,0,7);x.fill()}x.fillStyle=c;x.beginPath();x.arc(...q,r,0,7);x.fill();x.fillStyle='#fff';if(ic)stroke(x,ic,q[0],q[1],r*1.4,'#fff',2.4);else if(t==='P')this.pump2(x,q,r);else if(t==='H'){x.beginPath();x.moveTo(q[0],q[1]-r*.65);x.lineTo(q[0]+r*.65,q[1]);x.lineTo(q[0]-r*.65,q[1]);x.fill();x.fillRect(q[0]-r*.42,q[1]-1,r*.84,r*.6)}else{x.font=`700 ${r*1.5}px ${F}`;x.fillText(t,q[0],q[1]+1)}};
    for(const e of road.events)if(!e.cleared)pin((e.s0+e.s1)/2,0,'#e23a24','!',14);for(const t of road.stations){const h=this.wants(t);pin(t.s0+64,40/k*.3+10,'#2b66b1','P',h?21:17,null,h)};for(const t of road.stops||[]){const c=STOP[t.type]||STOP.rest,h=this.wants(t);pin((t.s0+t.s1)/2,40/k*.3+10,c[0],'S',h?21:15,c[1],h)}if(isFinite(road.home))pin(road.home,20,'#24885a','H',20);
    if(this.zoom===2)for(const v of traffic.v){if(!v.P)continue;const q=P(v.P.x,v.P.z);x.fillStyle=v.dir>0?'#3a4048':'#8b939c';x.beginPath();x.arc(...q,4.5,0,7);x.fill()}
    const oda=window.G.oda;for(const p of oda?.digerleri||[]){const wp=p.fig&&p.d?.f?p.kisi?.G?.position:p.y?(p.y[0]===oda.no?null:oda.kisi.get(p.y[0])?.v?.P):p.v?.P;if(!wp)continue;let q=P(wp.x,wp.z);const a=q[0]-cx,b=q[1]-h*.55,r=Math.hypot(a,b),R=h*.4;if(r>R)q=[cx+a/r*R,h*.55+b/r*R];x.fillStyle=RENK[p.no];x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.arc(...q,14,0,7);x.fill();x.stroke();const e=performance.now()/1000-(p.sozT||-9);if(e<5){x.strokeStyle=RENK[p.no];x.beginPath();x.arc(...q,16+e*1.6%1*16,0,7);x.stroke()}x.fillStyle='#fff';x.font=`800 19px ${F}`;x.fillText([...p.ad][0].toLocaleUpperCase('tr'),q[0],q[1]+1)}
    x.font=`600 27px ${F}`;for(const t of road.towns){const s=(t.s0+t.s1)/2;if(s<car.s-R*.3||s>car.s+R*1.4)continue;const p=road.pose(s,0,{}),q=P(p.x,p.z);const X=clamp(q[0],80,w-80),Y=q[1]-34;if(Y<14)continue;x.lineWidth=5;x.strokeStyle='#0b0d10b0';x.strokeText(t.name,X,Y);x.fillStyle='#fff';x.fillText(t.name,X,Y)}
    x.beginPath();x.moveTo(cx,cy-22);x.lineTo(cx+15,cy+16);x.lineTo(cx,cy+8);x.lineTo(cx-15,cy+16);x.closePath();x.fillStyle='#fff';x.fill();x.strokeStyle='#15181b';x.lineWidth=4;x.stroke();
    // kenarlar daire biçiminde solar, kutu görünmez
    const f=x.createRadialGradient(cx,h*.55,h*.3,cx,h*.55,h*.5);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');x.globalCompositeOperation='destination-in';x.fillStyle=f;x.fillRect(0,0,w,h);x.globalCompositeOperation='source-over'}
  pump2(x,q,r){x.fillRect(q[0]-r*.4,q[1]-r*.5,r*.55,r);x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(q[0]+r*.2,q[1]);x.lineTo(q[0]+r*.45,q[1]);x.lineTo(q[0]+r*.45,q[1]-r*.4);x.stroke()}
  toast(t,s=3){$('toast').textContent=t;$('toast').classList.add('on');this.toastT=s}
  msg(from,text){const p=window.G?.phone;p?p.push({from,text}):this.toast(from+': '+text,8)}
  // açık bir görev ya da taşıma işi bu durakta mı yapılacak (p alanı durağın s0'ı)
  wants(st){const Q=window.G?.quests;return!!(Q?.job?.to===st.s0||Q?.tasks?.some(t=>!t.done&&t.p===st.s0))}
  walk(b){this.foot=b;H5.classList.toggle('onfoot',b);if(!b)this.focus(null),this.card(null)}
  // ekranın ortasındaki noktanın altındaki yazı; hold01 basılı tutma ilerlemesi
  // pompa başında: ne kadar doldu, ne tuttu
  dolum(on,car,tl){const e=$('dolum');if(!e)return;if(e.hidden===on)e.hidden=!on;if(!on)return;const y=car.fuel<car.tank-.05,s=(y?'Benzin alınıyor':'Araç onarılıyor')+'|'+(y?Math.floor(car.fuel)+' / '+Math.round(car.tank)+' L':'%'+Math.round(car.hp*100))+'|'+Math.round(tl).toLocaleString('tr-TR')+' TL';if(s!==this.dl){this.dl=s;s.split('|').forEach((t,i)=>e.children[i].textContent=t)}e.lastElementChild.style.setProperty('--d',y?car.fuel/car.tank:car.hp)}
  focus(label,hold=0,key='E'){const on=label!=null;if(label!==this.lab){this.lab=label;H5.classList.toggle('aim',on);if(on){$('fl').textContent=label;$('fl').previousElementSibling.dataset.k=key}}$('ring').style.strokeDashoffset=100-100*clamp(hold||0)}
  // yalnız yolda bırakacak arıza yazıyla gelir, ufak dertler göstergede simge olarak kalır
  // arıza: simge çizilerek gelir; yanında adı, tek iş ve nereye gidileceği
  alarm(w,car,road){const[act,to]=window.G.care.tip(w.id,{touch:H5.classList.contains('touch')}),near=(l,f)=>{const q=(l||[]).find(q=>f(q)&&(q.s0+q.s1)/2>car.s);return q&&far(Math.max(0,(q.s0+q.s1)/2-car.s))},D=to==='st'?near(road.stations,()=>1):to==='mec'?near(road.stops,q=>q.type==='mechanic'):'',e=$('warn');
    e.innerHTML=`<i><svg viewBox="0 0 24 24"><path pathLength="1" d="${IC[icon(w.id)]}"/></svg></i><span id="warnt"><b></b><u></u></span>`;e.querySelector('b').textContent=w.text;e.querySelector('u').textContent=act;if(D){const m=document.createElement('em');m.textContent=(to==='st'?'Benzinlik ':'Lastikçi ')+D;$('warnt').append(m)}e.style.setProperty('--c',col(w.level));e.classList.add('on');this.warnT=5;this.wl=w.level;window.G?.audio?.play?.('warn',.55)}
  // arabanın durumu: üstten çizimde arızalı yerler yanıp söner
  state(){const G=window.G,C=G.care,l=C.warnings;this.warnT=Math.min(this.warnT,.01);this.card({title:l.length?'Arabanın derdi':'Araba iyi durumda',spots:l.map(w=>[...at(w.id,C),w.level]),rows:l.map(w=>({label:w.text,text:C.tip(w.id,{touch:H5.classList.contains('touch')})[0]}))});this.cardT=8}
  // yaya iken arabanın üstündeki ok; görüş dışındaysa ekran kenarından yönü gösterir
  mark(cam,car,on){const e=$('mark'),D=Math.hypot(car.x-cam.position.x,car.z-cam.position.z);on=on&&D>3.4&&!window.G?.gun?.yon.to;e.classList.toggle('on',!!on);if(!on)return;const p=this.mp||(this.mp=cam.position.clone());p.set(car.x,car.y+1.75,car.z).applyMatrix4(cam.matrixWorldInverse);const back=p.z>-.2;p.applyMatrix4(cam.projectionMatrix);let X=(p.x*.5+.5)*innerWidth,Y=(.5-p.y*.5)*innerHeight;const m=54,o=back||X<m||X>innerWidth-m;if(o){const r=back?p.x<0:p.x>0;X=r?innerWidth-m:m;Y=innerHeight*.45;this.ms=r?-90:90}
    e.style.transform=`translate(${X.toFixed(1)}px,${clamp(Y,innerHeight*.24,innerHeight*.8).toFixed(1)}px)`;e.querySelector('svg').style.rotate=(o?this.ms:0)+'deg';const t=Math.round(D)+' m';if(t!==this.mt)e.querySelector('span').textContent=this.mt=t}
  // aynı başlıkla yeniden çağrılınca kapanır; art arda (basılı tutarken) çağrılar içeriği tazeler
  card(c){const el=$('info'),now=performance.now();if(c&&this.cardOn&&c.title===this.cardTitle&&now-this.cardAt>350)c=null;this.cardAt=now;this.cardOn=!!c;H5.classList.toggle('info',!!c);el.classList.toggle('on',!!c);if(!c){this.cardT=0;return}this.lookT=0;this.cardTitle=c.title;const E=(t,s,k)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(k)e.className=k;return e},h=E('h3',c.title),l=(c.rows||[]).map(r=>{const d=E('div','','rw'),v=r.v==null?null:clamp(r.v);d.append(E('span',r.label),E('b',r.text??(v==null?'':'%'+Math.round(v*100))));if(v!=null){const b=E('i'),f=E('i');f.style.width=v*100+'%';const q=/hararet|sıcak/i.test(r.label)?v>.8?0:v>.72?.4:1:v;f.style.background=q>.5?GRN:q>.25?AMB:RED;b.append(f);d.append(b)}return d});el.replaceChildren(h,...l);el.classList.toggle('st',!!c.spots);if(c.spots){h.insertAdjacentHTML('afterend',TOP+c.spots.map(([X,Y,k])=>`<circle cx="${X}" cy="${Y}" r="6" style="--c:${col(k)}"/>`).join('')+'</svg>')}if(c.hint)el.append(E('p',c.hint))}
  // memlekette: üst çubuk günün saati (sağdaki ev = akşam yemeği), altında hedefe uzaklık
  gun(car,road,o){const G=window.G,Y=G.gun?.yon,s=road.stations[0].o;H5.classList.remove('endless');$('fuelto').textContent=far(Math.hypot(s.x-car.x,s.z-car.z)*1.2);$('stopn').textContent=Y?.to?.ad||'Hedef';$('stopto').textContent=Y?.to?far(Y.len??Y.D??0):'—';$('dist').textContent=km(Y?.to?(Y.len??0):0);$('mem').textContent=Y?.to?.ad?'· '+Y.to.ad:'';$('bar').style.width=clamp((o.day*24-9)/10)*100+'%'}
  update(dt,car,road,traffic,o){this.f++;if(this.toastT>0&&(this.toastT-=dt)<=0)$('toast').classList.remove('on');this.gauge(car,o,dt);if(o.inside&&(this.f%2||!this.dDrawn)){this.dashDraw(car,o,dt);this.dDrawn=1}if(!o.inside)this.dDrawn=0;if(this.f%2)this.map(car,road,traffic,o);
    if(this.cardT>0&&(this.cardT-=dt)<=0&&this.cardOn)this.card(null);
    if(this.cardOn&&this.foot&&!(this.cardT>0)&&(this.lookT=this.lab==null?this.lookT+dt:0)>2.5)this.card(null);
    if(this.warnT>0&&(this.warnT-=dt)<=0)$('warn').classList.remove('on');
    if(this.f%10===1){const wk=this.warn=window.G?.care?.warnings||[];for(const w of wk)if((w.level>1||w.id==='fuel')&&!this.seen.has(w.id)&&this.warnT<=0&&!(this.wgap>o.t)){this.alarm(w,car,road);this.wgap=o.t+30;this.seen.set(w.id,w.level);break}for(const id of this.seen.keys())if(!wk.some(w=>w.id===id)){this.seen.delete(id);this.warnT=Math.min(this.warnT,.01)}
      H5.classList.toggle('parked',car.v<.6);H5.classList.toggle('held',!!window.G?.walk?.held);
      if(road.net)this.gun(car,road,o);else{road.ensure(car.s+14000);const n=road.stations.find(t=>t.s1>car.s),jt=window.G?.quests?.job,jSt=jt&&[...road.stops||[],...road.stations].find(t=>t.s0===jt.to),st=(road.stops||[]).filter(t=>t.type!=='parking'&&t.s1>car.s&&t.s0<car.s+14000).sort((a,b)=>a.s0-b.s0),p=jSt||st.find(t=>this.wants(t))||st[0];$('fuelto').textContent=n?far(n.s0+64-car.s):'—';$('stopto').textContent=p?(p.s1<=car.s?far(car.s-(p.s0+p.s1)/2)+' geride':far((p.s0+p.s1)/2-car.s)):'—';$('stopn').textContent=p?(jSt&&p===jSt?'Koli · '+({mechanic:'Lastikçi'}[p.type]||NM[p.type]||'Benzinlik'):NM[p.type]||p.name):'Durak';
      const H=road.home-car.s,fin=isFinite(H);H5.classList.toggle('endless',!fin);$('dist').textContent=km(fin?Math.abs(H):o.trip);$('mem').textContent=fin&&road.town?'· '+road.town:'';$('bar').style.width=fin?clamp(car.s/road.home)*100+'%':'0'}{const W=window.G.wallet,P=$('para');P.textContent=tl(W.tl);P.className=W.tl<0?'eksi':''}
      const m=o.day*1440%1440|0;$('clock').textContent=String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');const i=window.G?.sky?.info,w=$('wx');w.hidden=!i;if(i){w.lastElementChild.textContent=i.temp+'°';w.title=i.name;w.querySelector('path').setAttribute('d',WX[i.kind==='clear'&&o.night>.5?'moon':i.kind]||WX.cloudy)}}}
}
