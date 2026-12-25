// node test/handling.mjs — direksiyon, fren ve el freni hissinin sınırları
import assert from 'node:assert';import {Car} from '../js/car.js';
const D=1/120,deg=180/Math.PI,near=(v,a,b,m)=>assert(v>=a&&v<=b,`${m}: ${v.toFixed(2)} (${a}..${b})`);
const mkRoad=(gr=0)=>{const at=s=>({s,x:0,y:10+gr*s,z:s,h:0,k:0,g:gr,R:9,L:9,hr:99,hl:99,pad:0});return{at,project:(x,z)=>({s:z,d:-x})}},flat=mkRoad();
const mk=(k,o={})=>{const c=new Car(),v=k/3.6;c.reset(0,10,0,o.h||0);c.vx=v*Math.sin(c.h);c.vz=v*Math.cos(c.h);c.vf=c.v=v;c.r=o.r||0;c.gear=k>110?6:k>70?5:k>40?3:1;if(o.fx)c.care={fx:o.fx};return c};
const run=(c,t,i,g=1,each,road=flat)=>{for(let q=0;q<t;q+=D){c.step(D,{up:0,down:0,steer:0,hand:false,...i},road,g);c.pose(D,road);assert(Number.isFinite(c.x+c.z+c.h+c.r+c.pitch+c.steer));each?.(q)}return c};
// dönüş hissi: 1 sn basılı direksiyonda yanal mesafe (oyuncunun beğendiği ilk ayar), iki yöne aynı
for(const[k,a,b]of[[60,3.2,3.8],[90,3,3.6],[120,2.8,3.4],[150,2.7,3.3]]){const x=run(mk(k),1,{steer:1}).x;near(x,a,b,k+' km/s yanal');assert(Math.abs(x+run(mk(k),1,{steer:-1}).x)<1e-6)}
// 160'tan tam fren: düz çizgi
const flatTyre={mu:.85,pull:.12,drag:1,vib:0,pow:1};
for(const g of[1,.7])for(const o of[{},{r:.05},{r:-.15},{r:.05,fx:flatTyre}]){const c=mk(160,o);let x=0,h=0,t=0;while(c.vf>.05&&t<12){run(c,D/2,{down:1},g);x=Math.max(x,Math.abs(c.x));h=Math.max(h,Math.abs(c.h)*deg);t+=D}const n=`fren grip ${g} ${JSON.stringify(o)}`;assert(t<8,n+' süre '+t);near(x,0,.35,n+' yanal');near(h,0,2,n+' yön')}
// frende direksiyon çalışır, spin olmaz
for(const g of[1,.7]){const c=run(mk(120),1,{down:1,steer:1},g);near(c.x,1.1,4,'frende direksiyon '+g);near(Math.abs(c.vl/c.vf)*deg,0,7,'frende kayma '+g)}
// duruş (6 cm/sn altı hissedilmez, ölçülmez): son 1 sn'de ivme ve sarsıntı (0,1 sn'lik fark); sonra gövde yaylanıp yerleşir
for(const[n,k,i,A,J]of[['fren',100,{down:1},11.4,40],['el freni',80,{hand:true},2.5,14],['el freni + direksiyon',80,{hand:true,steer:1},4,20]])for(const g of[1,.7]){
  const c=mk(k,{r:.02}),a=[];let v=[c.vx,c.vz],t=0;while(c.v>.06&&t<15){run(c,D/2,i,g);a.push(Math.hypot(c.vx-v[0],c.vz-v[1])/D);v=[c.vx,c.vz];t+=D}
  assert(t<12,n+' durmadı');const s=a.length-120,am=Math.max(...a.slice(s));let jm=0;for(let j=s;j<a.length;j++)jm=Math.max(jm,Math.abs(a[j]-a[j-12])/.1);console.log(n,'grip',g,'süre',t.toFixed(1),'son 1 sn ivme',am.toFixed(1),'sarsıntı',jm.toFixed(0));near(am,0,A,n+' ivme');near(jm,0,J,n+' sarsıntı');near(a.at(-1),0,2,n+' son ivme');
  if(i.hand){let lo=9,hi=-9;run(c,1.5,i,g,()=>{lo=Math.min(lo,c.pitch);hi=Math.max(hi,c.pitch)});near(hi-lo,.002,.02,n+' yaylanma');run(c,1.5,i,g);near(Math.abs(c.pitch),0,.001,n+' yerleşme')}}
// geri vites: durunca kısa bekleme, sonra geri; yokuşta el freni tutar
{const c=mk(30);let stop=0,rev=0,t=0;run(c,5,{down:1},1,()=>{t+=D;if(!stop&&c.vf<.15)stop=t;if(!rev&&c.rev)rev=t});near(rev-stop,.2,.6,'geri vites beklemesi');assert(c.vf<-2);run(c,3,{up:1});assert(c.vf>2&&!c.rev,'yeniden ileri')}
for(const gr of[-.1,.1]){const c=run(mk(40),9,{hand:true},.7,null,mkRoad(gr)),z=c.z;run(c,3,{hand:true},.7,null,mkRoad(gr));assert(c.v<.02&&Math.abs(c.z-z)<.02,'yokuşta el freni '+gr+' '+c.v)}
console.log('tamam');
