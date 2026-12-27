// "Dede ile köye git": karlı bir günde yol, kara saplanan komşu, köy evi, soba, tavuklar, çay.
import {T,V,U,Geo,mat} from './geo.js';
import {DS} from './road.js';
import {SITES} from './sokak.js';
import {ITEMS} from './cargo.js';
import {clamp,smooth,wrapPi} from './util.js';

// --- yerler: köy evi yolun sonuna (K2), çeşme yola bakar. Yerel eksen: +z öne, L() dünyaya çevirir ---
const D0={...SITES.dede,h:Math.atan2(-28,-32)},C0={...SITES.cesme,h:-1.03};
const cev=o=>(x,z)=>({x:o.x+Math.cos(o.h)*x+Math.sin(o.h)*z,z:o.z-Math.sin(o.h)*x+Math.cos(o.h)*z}),L=cev(D0),LC=cev(C0);
const KAPI={...L(0,21),r:8,ad:'Dedemin evi'},SOBA=[2.6,-9.1],MASA=[-1.75,-7.9],SEDIR=[-3.35,-7.9],KUMES=[9.5,-1.2],TEYZE=[-27,31.5];
const YIGIN=[13.3,10.2,7.1,4,.9];

// --- güne özel eşyalar: elde, bagajda ve yerde öbürleri gibi davranır ---
const bidon=g=>{g.box(0,0,0,.2,.3,.15,'#e8e6dc');g.box(0,.3,0,.2,.05,.15,'#e8e6dc',0,.55,.6);g.cyl(.05,.34,0,.028,.028,.04,12,'#2f66a8');g.box(-.03,.36,0,.11,.018,.025,'#d5d2c6');for(const x of[-.075,.015])g.box(x,.33,0,.018,.035,.025,'#d5d2c6');for(const y of[.09,.17])g.box(0,y,0,.205,.012,.155,'#d9d6ca')};
const tavuk=(g,c='#a3552b',k='#5d2f1c')=>{g.blob(0,.23,0,.1,.1,.15,c,2,.06);g.blob(0,.27,-.13,.05,.09,.07,k,1,.1);g.blob(0,.31,.1,.055,.09,.06,c,1,.05);g.blob(0,.41,.13,.042,.045,.045,c,1,.04);g.box(0,.445,.13,.012,.035,.06,'#c8281f');g.box(0,.37,.165,.016,.03,.014,'#c8281f');g.box(0,.405,.185,.018,.016,.035,'#e0a02c');for(const s of[1,-1]){g.blob(s*.09,.24,-.01,.025,.07,.11,k,1,.08);g.box(s*.038,.425,.155,.008,.012,.012,'#141210');g.box(s*.045,0,.01,.012,.15,.012,'#d9962c');g.box(s*.045,0,.03,.045,.012,.07,'#d9962c')}};
const kurek=g=>{g.limb(V(0,.05,-.2),V(0,.13,.6),.016,.016,8,'#a67a50');g.box(0,.115,.61,.13,.03,.03,'#8a6241');g.box(0,.015,-.38,.36,.02,.34,'#b9bec4');for(const s of[1,-1])g.box(s*.18,.015,-.38,.015,.05,.34,'#9aa0a6');g.box(0,.015,-.21,.36,.07,.015,'#9aa0a6')};
Object.assign(ITEMS,{
  bidonD:{name:'Dolu bidon',acc:'Su bidonunu',size:[.23,.4,.17],kg:10,f:bidon},
  kurek:{name:'Kar küreği',acc:'Küreği',size:[.4,.17,1.24],kg:2,f:kurek},
  tavuk:{name:'Tavuk',acc:'Tavuğu',size:[.24,.48,.42],kg:2,soft:1,f:g=>tavuk(g)},
  subidon:{name:'Boş bidon',acc:'Bidonu',size:[.23,.4,.17],kg:.6,f:bidon}}); // 'bidon' cargo.js'teki benzin bidonudur, ezilmez; yeni eşya sona eklenir (sıra ağ dizini)

// --- geometriler bir kez kurulur ---
let GM;const M_=()=>{if(GM)return GM;const m=mat({snow:0,det:'stat'}),kar=mat({snow:0}),g=f=>{const q=new Geo();f(q);return q};
  const yig=g(q=>{for(let i=0;i<16;i++)q.blob(-.62+(i%4)*.41,.16+.05*Math.sin(i*2.3),-1.25+Math.floor(i/4)*.83,.42,.32+.07*Math.sin(i*1.7),.56,'#e9eef4',2,.1)}).smooth(.4).build();
  const yan=g(q=>{for(let i=0;i<7;i++)q.blob(.12*Math.sin(i*2),.1,-1.3+i*.43,.36,.3+.08*Math.sin(i*1.9),.36,'#e3e9f0',1,.2)}).smooth(.4).build();
  const tas=g(q=>{q.box(0,0,0,1.75,.03,3.12,'#6d665b');for(let i=0;i<14;i++)q.box(-.6+(i%3)*.6+.05*Math.sin(i*3),.01,-1.35+Math.floor(i/3)*.62+.04*Math.sin(i*5),.5,.035,.5,['#8b857a','#7c766b','#969084'][i%3])}).build();
  const alev=g(q=>{q.box(SOBA[0],.42,SOBA[1]+.262,.2,.14,.01,'#ff7a1e',7);q.box(SOBA[0],.44,SOBA[1]+.268,.1,.07,.01,'#ffd060',7);q.box(SOBA[0],.25,SOBA[1]+.262,.2,.03,.01,'#ff5a14',7)}).build();
  const buz=g(q=>{q.blob(0,1.02,.42,.1,.12,.12,'#cfe6f2',1,.3);for(let i=0;i<7;i++)q.cyl(-.21+i*.07,.62+.07*(i%3),.42+.03*(i%2),.004,.026,.36-.07*(i%3),6,'#d8ecf6')}).smooth(.3).build();
  const su=g(q=>{q.cyl(0,.58,.5,.018,.014,.42,8,'#bfe0ef');q.cyl(0,.575,.5,.13,.13,.006,14,'#e6f4fa')}).build();
  const ip=g(q=>q.box(0,-.014,0,.028,.028,1,'#c9a45c')).build(),tahta=g(q=>{q.box(0,0,0,.5,.55,.04,'#7a5636');q.box(0,.1,.025,.46,.05,.02,'#5f4630');q.box(0,.4,.025,.46,.05,.02,'#5f4630')}).build();
  const cay=g(q=>{q.cyl(0,0,0,.16,.16,.012,20,'#b9bec4');for(const s of[1,-1]){q.cyl(s*.07,.012,0,.045,.045,.006,14,'#f0ece2');q.cyl(s*.07,.018,0,.02,.028,.07,12,'#a8401c')}}).build();
  const renk=(a,b)=>g(q=>tavuk(q,a,b)).smooth(.5).build();
  // baca dumanı: tek çizim, saat gölgelendiriciden
  const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:72},(_,i)=>i%3?0:i/72),3));
  const dm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uNight:U.uNight},vertexShader:`uniform float uTime;varying float a;void main(){float f=fract(uTime*.11+position.x);vec3 p=vec3(f*1.9+sin(f*7.+position.x*40.)*.16*f,f*4.6,f*.5+cos(f*6.+position.x*30.)*.14*f);a=smoothstep(0.,.1,f)*(1.-f)*.7;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(.35+f*1.5)*projectionMatrix[1][1]*420./max(1.,-v.z);}`,fragmentShader:`uniform float uNight;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.55)*(1.-.75*uNight),a*smoothstep(.5,.05,r));}`});
  return GM={m,kar,yig,yan,tas,alev,buz,su,ip,tahta,cay,hen:[renk('#a3552b','#5d2f1c'),renk('#e9e3d5','#b9b0a0'),renk('#3b3230','#1f1a1a')],dg,dm,ic:ic()}};
const mk=(g,m,golge=1)=>{const h=new T.Mesh(g,m||GM.m);h.castShadow=!!golge;h.receiveShadow=true;return h};

// köy evinin içi ve sundurma altı: üstüne kar yağmayan parçalar
function ic(){const g=new Geo();g.u=[];const b=(...a)=>g.box(...a),W='#6b4a30',W2='#8f6a45',DV='#e4d9c0',LB='#7f9c92';
  b(0,.02,-7.2,8,.03,6.2,'#4a3423');for(let i=0;i<18;i++)b(-3.76+i*.4425,.03,-7.2,.43,.03,6.2,['#8a6544','#80603f','#93704c'][i%3]);b(0,2.52,-7.2,8,.04,6.2,'#c9b48e');for(const z of[-5.2,-7.2,-9.2])b(0,2.38,z,8,.15,.16,W);
  const ast=(x,z,w,d,y0=0,y1=2.52)=>{if(y0<.95)b(x,y0,z,w,Math.min(.95,y1)-y0,d,LB);if(y1>.95)b(x,Math.max(.95,y0),z,w,y1-Math.max(.95,y0),d,DV);if(y0<.95&&y1>1)b(x,.93,z,w+.02,.05,d+.03,W2)};
  ast(0,-10.26,8,.03);for(const s of[1,-1]){ast(s*3.96,-7.2,.03,6.2);ast(s*3.55,-4.11,.9,.03);ast(s*1.13,-4.11,1.14,.03);ast(s*2.4,-4.11,1.4,.03,0,.9);ast(s*2.4,-4.11,1.4,.03,2,2.52);for(const e of[1,-1]){b(s*2.4+e*.67,.88,-4.03,.07,1.15,.3,'#3f6f8c');b(s*2.4+e*.52,.95,-4.2,.3,1.05,.03,e*s>0?'#efe6d2':'#e8dcc2')}b(s*2.4,.88,-4.03,1.4,.06,.32,'#3f6f8c');b(s*2.4,2,-4.03,1.4,.06,.32,'#3f6f8c');b(s*2.4,.9,-4,.05,1.1,.05,'#3f6f8c');b(s*2.4,2.02,-4.17,1.5,.03,.03,W)}
  // kapı: kanat içeri açık
  for(const s of[1,-1])b(s*.55,0,-4,.09,2.08,.34,'#3f6f8c');b(0,2.03,-4,1.18,.09,.34,'#3f6f8c');b(.53,.05,-4.68,.05,1.96,1,'#4a7f9e');for(const y of[.25,1.1])b(.495,y,-4.68,.02,.65,.72,'#3f6f8c');b(.48,1,-5.08,.03,.04,.1,'#c9ced4');
  // soba, boru, altındaki sac
  const[X,Z]=SOBA;b(X,.06,Z+.1,1,.012,1.1,'#7d8287');for(const s of[1,-1])for(const e of[1,-1])b(X+s*.18,.06,Z+e*.16,.04,.16,.04,'#24262a');b(X,.2,Z,.5,.72,.5,'#2d2f34');b(X,.92,Z,.58,.04,.58,'#1f2125');b(X,.2,Z,.54,.04,.54,'#1f2125');b(X,.38,Z+.252,.28,.24,.015,'#3a3d43');b(X,.23,Z+.252,.28,.09,.015,'#3a3d43');b(X+.1,.49,Z+.27,.05,.02,.03,'#c9ced4');b(X,.27,Z+.27,.08,.02,.03,'#c9ced4');g.cyl(X+.1,.96,Z-.1,.065,.065,1.6,14,'#8b9299');for(const y of[1.25,1.9])g.cyl(X+.1,y,Z-.1,.072,.072,.03,14,'#6c7278');
  // odun kasası, maşa, çaydanlık
  for(const s of[1,-1]){b(X-1.1+s*.33,.06,Z-.3,.03,.3,.44,W2);b(X-1.1,.06,Z-.3+s*.21,.66,.3,.03,W2)}b(X-1.1,.06,Z-.3,.64,.02,.42,W);b(X-.36,.06,Z-.7,.02,.5,.02,'#3a3d43');g.cyl(X-.12,.96,Z+.08,.09,.075,.1,14,'#aeb4bb');g.cyl(X-.12,1.06,Z+.08,.07,.03,.03,14,'#aeb4bb');g.cyl(X-.12,1.09,Z+.08,.055,.05,.08,14,'#aeb4bb');g.blob(X-.12,1.19,Z+.08,.018,.018,.018,'#24262a',1,0);b(X-.25,1.0,Z+.08,.07,.02,.02,'#aeb4bb');b(X-.01,.99,Z+.08,.02,.07,.02,'#24262a');
  // sedir: minder, yastıklar; kilim; alçak masa
  b(-3.45,.06,-7.9,.95,.3,3.4,W2);b(-3.45,.36,-7.9,.95,.1,3.4,'#8f2f2f');for(let i=0;i<8;i++)b(-3.45,.462,-9.4+i*.43,.952,.004,.1,i%2?'#e3cfa0':'#2f4f5a');for(let i=0;i<4;i++)g.blob(-3.82,.68,-9.2+i*.87,.1,.21,.36,['#2f4f5a','#a5672f'][i%2],2,.05);
  b(-1.2,.061,-7.7,2.7,.008,3.1,'#8f3a30');for(let i=0;i<6;i++){b(-1.2,.066,-9+i*.52,2.5,.006,.12,['#e3cfa0','#2f4f5a','#c98a3a'][i%3]);for(let j=0;j<5;j++)b(-2.2+j*.5,.07,-8.75+i*.52,.16,.005,.16,['#e3cfa0','#c98a3a'][(i+j)%2])}
  const[x,z]=MASA;g.cyl(x,.38,z,.48,.48,.035,24,W2);for(let i=0;i<3;i++){const a=i*2.09;b(x+Math.cos(a)*.28,.06,z+Math.sin(a)*.28,.05,.33,.05,W)}g.cyl(x,.415,z,.4,.4,.004,24,'#efe6d2');
  // dolap, tabaklar, resim, takvim, duvar saati, askıda palto, ampul
  b(-.9,.06,-10,1.4,.85,.42,W);b(-.9,.91,-10,1.5,.04,.48,W2);for(const s of[1,-1]){b(-.9+s*.35,.14,-9.78,.62,.68,.02,W2);b(-.9+s*.08,.48,-9.76,.03,.06,.02,'#c9ced4')}b(-.9,1.5,-10.12,1.4,.03,.24,W2);b(-.9,1.85,-10.12,1.4,.03,.24,W2);for(let i=0;i<5;i++){g.cyl(-1.45+i*.27,1.53,-10.1,.05,.07,.12,12,['#e9e6df','#6f9aa8','#c98a3a'][i%3]);g.cyl(-1.45+i*.27,1.88,-10.1,.045,.05,.14,10,['#a5672f','#e9d9a8'][i%2])}g.cyl(-.5,.95,-10.05,.08,.1,.24,14,'#b5613c');b(-1.35,.95,-10.02,.34,.2,.2,'#4a3a2c');b(-1.35,.98,-9.915,.24,.12,.01,'#c9b48e');
  b(.9,1.65,-10.22,.36,.46,.05,W);b(.9,1.7,-10.19,.28,.36,.01,'#8d8576');b(.86,1.74,-10.18,.1,.2,.01,'#3b3632');b(.97,1.74,-10.18,.08,.17,.01,'#cfc6b5');b(1.45,1.7,-10.22,.24,.3,.03,'#efe9da');b(1.45,1.9,-10.2,.24,.1,.02,'#b8352a');b(3.92,1.6,-6.2,.05,.62,.32,W);b(3.89,1.95,-6.2,.02,.22,.22,'#f3ecd8');b(3.88,2.05,-6.2,.01,.09,.015,'#1b1b1b');b(3.88,2.05,-6.17,.01,.015,.07,'#1b1b1b');b(3.88,1.68,-6.2,.01,.2,.05,'#c9a24a');
  b(3.9,1.75,-5,.05,.06,.8,W2);b(3.82,.95,-5.2,.14,.82,.42,'#4d4a48',0,1,.6);b(3.84,1.5,-4.78,.08,.26,.26,'#7c3f58');b(0,2.1,-7.2,.012,.3,.012,'#24262a');g.blob(0,2.07,-7.2,.045,.06,.045,'#ffe3a3',1,0,7);b(0,.062,-4.75,.9,.012,.5,'#7b5a3a');
  // sundurma altı: sıra, ayakkabılar, biber ve sarımsak dizileri, çuval, iki kürek, süpürge
  b(-2.4,.4,-3.45,1.6,.05,.36,W2);for(const s of[1,-1])b(-2.4+s*.7,.03,-3.45,.07,.38,.3,W);for(const q of[.05,.18,.45,.58])b(1.0+q,.03,-3.62,.09,.08,.25,q<.3?'#2b2320':'#5a3f2a');
  for(let i=0;i<5;i++)for(let j=0;j<7;j++)g.blob(1.7+i*.2,2.05-j*.09,-3.74,.022,.05,.022,i%2?'#a51d1d':'#c8442a',1,.1);for(let j=0;j<6;j++)g.blob(3.3+(j%2?.03:-.03),2-j*.09,-3.74,.045,.045,.045,'#efe6d2',1,.1);g.blob(3.35,.32,-3.4,.24,.34,.2,'#b99c6b',2,.06);g.blob(2.85,.28,-3.45,.22,.29,.19,'#a98c5d',2,.06);
  for(const[a,c]of[[-3.55,'#c8372d'],[-3.9,'#b9bec4']]){g.limb(V(a,.42,-3.55),V(a,1.45,-3.8),.016,.016,7,'#a67a50');b(a,.03,-3.5,.34,.42,.04,c);b(a,1.43,-3.8,.13,.03,.03,W)}g.limb(V(.85,.3,-3.6),V(.85,1.35,-3.82),.014,.014,7,'#a67a50');b(.85,.03,-3.55,.22,.32,.09,'#c9a45c',0,.5,.6);
  return g.build()}

// --- köy evi: gövde, çatı, sundurma, odunluk, kümes, çit ---
function ev(k){const b=(...a)=>k.b(...a),S=k.S,DV='#e9e2d2',TS='#8d867b',W='#5f4630',W2='#8a6241',r=k.r;
  for(const s of[1,-1]){k.solid(s*3.65,0,-4,1.1,2.6,.2,DV);k.solid(s*2.4,0,-4,1.4,.9,.2,DV);b(s*2.4,2,-4,1.4,.6,.2,DV);k.solid(s*1.125,0,-4,1.15,2.6,.2,DV);k.solid(s*4.1,0,-7.2,.24,2.6,6.6,DV);for(const z of[-3.95,-10.4])b(s*4.16,0,z,.24,2.62,.24,W);b(s*4.16,-.2,-7.2,.26,.72,6.7,TS);b(s*2.42,-.2,-3.96,3.7,.68,.24,TS);b(s*4.2,1.55,-7.2,.1,.14,6.5,W);k.GL.box(s*2.4,.92,-4,1.34,1.08,.02,'#fff');
    b(s*4.23,1.05,-7.4,.04,1,.9,'#22303c');for(const e of[1,-1])b(s*4.24,1,-7.4+e*.68,.05,1.1,.42,'#3f6f8c')}
  b(0,2.05,-4,1.1,.55,.2,DV);k.solid(0,0,-10.4,8.4,2.6,.24,DV);b(0,-.2,-10.46,8.5,.72,.26,TS);b(0,2.55,-7.2,8.5,.12,6.7,W);b(0,-.3,-3.2,8.6,.33,2.7,'#8b857a');
  k.gableX(0,2.67,-7.2,9.3,1.6,7.9,'#a84c2c',DV);b(SOBA[0]+.1,2.9,SOBA[1]-.1,.62,2.05,.62,'#9a5f45');b(SOBA[0]+.1,4.95,SOBA[1]-.1,.78,.1,.78,TS);for(const s of[1,-1])b(SOBA[0]+.1+s*.28,5.05,SOBA[1]-.1,.1,.2,.6,'#9a5f45');b(SOBA[0]+.1,5.25,SOBA[1]-.1,.8,.06,.8,TS);
  const cati=(x0,x1,y0,z0,y1,z1,c)=>{for(const s of[9,-9])S.quad(V(x0,y0,z0),V(x1,y0,z0),V(x1,y1,z1),V(x0,y1,z1),c,0,V((x0+x1)/2,(y0+y1)/2+s,(z0+z1)/2))};
  cati(-4.5,4.5,2.78,-3.6,2.3,-1.5,'#9d4528');b(0,2.18,-1.75,8.8,.14,.12,W);for(const x of[-4,-1.5,1.5,4]){b(x,0,-1.8,.14,2.2,.14,W);k.post(x,-1.8,.1);b(x,2,-1.8,.6,.08,.1,W)}for(let i=0;i<22;i++){const l=.12+.16*r();S.cyl(-4.3+i*.41,2.29-l,-1.5,.002,.018,l,5,'#d8ecf6')}
  // odunluk: arkası kapalı, istif; önünde kütük ve balta
  const ox=-9.6,oz=-5.4;for(const s of[1,-1]){for(const z of[-.8,.75]){b(ox+s*1.75,0,oz+z,.12,z<0?1.9:2.25,.12,W);k.post(ox+s*1.75,oz+z,.1)}}cati(ox-2.1,ox+2.1,2.35,oz+1.15,1.85,oz-1.1,'#7d8287');k.solid(ox,0,oz-.85,3.6,1.8,.05,W2);k.col(ox,oz-.3,3.4,1.1);
  for(let j=0;j<8;j++)for(let i=0;i<14-(j>5?4*(j-5):0);i++)istif(k,ox-1.52+i*.23+(j%2)*.1,.1+j*.19,oz-.28,.092+r()*.012,r());
  S.cyl(ox+3,0,oz+1.9,.27,.25,.5,12,W2);S.cyl(ox+3,.5,oz+1.9,.23,.23,.01,12,'#d9b583');k.post(ox+3,oz+1.9,.27);b(ox+3.05,.5,oz+1.9,.03,.7,.04,'#a67a50');b(ox+3.05,.48,oz+1.98,.035,.14,.2,'#7d8287');for(let i=0;i<9;i++)b(ox+2.3+r()*1.5,.03,oz+1.3+r()*1.6,.08,.05,.28,'#c99f6c');
  // kümes, tavuk merdiveni, yemlik
  const[cx,cz]=KUMES;for(const s of[1,-1])for(const e of[1,-1])b(cx+s*.75,0,cz+e*.5,.09,.5,.09,W);k.solid(cx,.45,cz,1.75,1,1.2,W2);b(cx,.5,cz+.605,.5,.55,.02,'#1d1712');cati(cx-1.05,cx+1.05,1.72,cz+.85,1.42,cz-.85,'#7d8287');for(let i=0;i<6;i++)if(i!==2&&i!==3)b(cx-.73+i*.29,.48,cz+.6,.02,.95,.02,W);for(let i=0;i<5;i++)b(cx,.08+i*.085,cz+1.25-i*.13,.42,.03,.06,W);b(cx+1.7,0,cz+.9,.8,.16,.25,'#7d8287');b(cx+1.7,.13,cz+.9,.7,.02,.17,'#d9b04a');
  // ahşap çit; kapı açıklığı z=15'te
  const cit=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/1.9),ax=Math.abs(z1-z0)>Math.abs(x1-x0),e=(ax?z1-z0:x1-x0)/n;for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;b(x,-.2,z,.11,1.3+.08*r(),.11,W);if(i<n)for(const y of[.35,.8])b(x+(ax?0:e/2),y+.05*r(),z+(ax?e/2:0),ax?.05:Math.abs(e),.1,ax?Math.abs(e):.05,W2)}k.col((x0+x1)/2,(z0+z1)/2,ax?.15:Math.abs(x1-x0),ax?Math.abs(z1-z0):.15)};
  cit(-13,15,-1.7,15);cit(1.7,15,13,15);cit(13,15,13,-13);cit(-13,15,-13,-13);cit(-13,-13,13,-13);for(const s of[1,-1]){b(s*1.7,0,15,.2,2.1,.2,W);k.post(s*1.7,15,.12)}b(0,2.1,15,3.8,.16,.24,W);b(0,2.26,15,4.1,.05,.5,W2);for(let i=0;i<6;i++)b(-2.02,.15,15.35+i*.27,.05,.95,.12,W2);for(const y of[.35,.85])b(-1.99,y,16.05,.05,.09,1.6,W);
  // bahçe: ağaçlar, ot yığını, kızak, küp, yarım kalmış kardan adam
  k.tree('bare',-8.5,8.5,.8);k.tree('bare',10.5,11.5,.65);k.tree('spruce',-11,-10.5,.8);k.tree('bush',5.5,-11,.9);S.blob(-9.6,.75,.6,1.35,1.15,1.2,'#b99a55',2,.12);k.post(-9.6,.6,1.15);S.cyl(-9.6,0,.6,.05,.05,2.5,6,W);
  for(const s of[1,-1]){b(-5.6+s*.24,.04,2,.05,.06,1.3,W);b(-5.6+s*.24,.1,2.3,.04,.14,.04,W);b(-5.6+s*.24,.1,1.6,.04,.14,.04,W)}for(let i=0;i<4;i++)b(-5.6+(i-1.5)*.15,.24,1.95,.12,.03,1.15,W2);
  S.blob(-4.8,.4,8.6,.5,.45,.5,'#e9eef4',2,.05);S.blob(-4.8,1.02,8.6,.34,.32,.34,'#e9eef4',2,.05);k.post(-4.8,8.6,.45);S.blob(5,.35,-2.2,.3,.42,.3,'#b5613c',2,0);
  const h=k.mesh(M_().ic,GM.m,0,0,0);h.castShadow=h.receiveShadow=true;k.col(SOBA[0],SOBA[1],.56,.56);k.col(-3.45,-7.9,.95,3.4);k.col(...MASA,.8,.8);k.col(-.9,-10,1.5,.5);k.pool(0,-1.2,4)}
// tek kütük: ucu z yönüne bakar
function istif(k,x,y,z,R,t){const S=k.S,n=7,c=['#6b4d33','#7a5a3c','#5f452f'][t*3|0],P=(a,d)=>V(x+Math.cos(a)*R,y+Math.sin(a)*R,z+d);for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;S.quad(P(a,.42),P(b,.42),P(b,-.42),P(a,-.42),c,0,V(x,y,z));S.tri(P(a,.42),P(b,.42),V(x,y,z+.42),'#d2a876',0,V(x,y,z))}}
function cesme(k){const b=(...a)=>k.b(...a),TS=['#9a948a','#8a847a','#a59f94'];k.solid(0,0,-.05,2.7,2.1,.5,'#8d877d');for(let j=0;j<7;j++)for(let i=0;i<6;i++){const x=-1.1+i*.44+(j%2)*.1-.05;if(Math.abs(x)<.92&&j<6)continue;b(x,.03+j*.3,.205,.4,.27,.03,TS[(i+j*2)%3])}
  b(0,.5,.2,1.24,1.32,.02,'#b9b3a6');for(const s of[1,-1])b(s*.68,.4,.24,.14,1.5,.12,'#a59f94');b(0,1.86,.24,1.5,.14,.12,'#a59f94');b(0,2.1,-.05,3,.12,.8,'#a59f94');k.gableX(0,2.22,-.05,3,.45,1,'#7c766b','#8d877d');k.text('KÖY ÇEŞMESİ',0,1.62,.225,.95,.17,'#d8d2c4','#3a352e');k.text('1954',0,1.42,.225,.34,.14,'#d8d2c4','#3a352e');
  b(0,.98,.33,.05,.05,.32,'#8b9299');b(0,.96,.49,.06,.05,.05,'#6c7278');
  k.solid(0,0,.62,2.2,.12,.8,'#8a847a');for(const s of[1,-1]){b(0,.1,.62+s*.35,2.2,.42,.12,'#9a948a');b(s*1.04,.1,.62,.12,.42,.8,'#9a948a')}b(0,.42,.62,2,.02,.62,'#3a4652');b(0,-.2,1.8,4.2,.23,2.6,'#7c766b');k.solid(2.2,.03,.7,.5,.42,1.4,'#9a948a');for(let i=0;i<4;i++)b(-1.7-i*.02,.03+i*.13,.5,.44,.12,.5,TS[i%3]);k.tree('bare',-3.4,-1.6,.85)}

// --- küçük yardımcılar ---
const elde=d=>d.g.walk.held?.id,yaya=d=>d.g.walk.mode==='out',bagaj=(d,id)=>d.g.cargo.list.some(b=>b.id===id),nerede=(d,id)=>d.var(id)||d.g.walk.ground.some(i=>i.id===id);
const D_=(o,p)=>Math.hypot(o.x-p.x,o.z-p.z),yer=(d,m,o)=>d.koy(m,D0.x,D0.z,{h:D0.h,kal:1,...o});
const sus=d=>{d.soru=null;d.hat.length=0;d.sozT=0;d.el.className=''};
const LS=(d,x,z,o)=>d.spot({...L(x,z),...o});
const alSpot=(d,id,p,m,o)=>d.spot({...p,label:ITEMS[id].acc+' al',act:(d,s)=>{if(d.ver(id)){d.kaldir(m);d.spotSil(s)}},...o});
// kaybolan ya da yenen eşyanın yedeği evde bulunur
const yedek=(d,id,x,z,y)=>{if(nerede(d,id))return;const p=L(x,z);alSpot(d,id,p,d.esyaKoy(id,p.x,p.z,{y}),{y:y+.15,on:()=>!elde(d)})};
// getirilecek eşya nerede: bagajda, yere bırakılmış ya da evdeki yedek
const neresi=(d,id,e)=>{const g=d.g.walk.ground.find(i=>i.id===id);return bagaj(d,id)?uc(d.g.car,-1,3):g?{x:g.m.position.x,z:g.m.position.z}:L(...e)};
const git=(d,k,p)=>{if(k!==d.gitK){d.gitK=k;d.hedefle({...p,r:1.5,yaya:1})}};
// dede: adımdan adıma kaldığı yerde durur (d.data.dp), yol noktalarını sırayla yürür
function dede(d,p,h,pose='stand'){if(d.ded)d.kisiSil(d.ded);d.data.dp=[p.x,p.z,h,pose];d.dyol=null;return d.ded=d.kisi({x:p.x,z:p.z,h,kind:'dede',pose,ad:'Dedem',...(pose==='sit'?{seat:.48,cup:!!d.data.cay}:{})})}
const dedeKur=(d,p,h)=>{const q=d.data.dp;return q?dede(d,{x:q[0],z:q[1]},q[2],q[3]):dede(d,p,h)};
function yuru(d,yol,son){d.dyol=yol.slice();d.dson=son;adimAt(d)}
function adimAt(d){const o=d.ded?.o,p=d.dyol?.[0];if(!o)return;const G=o.G.position;if(!p){d.dyol=null;o.pose='stand';o.busy=0;d.data.dp=[G.x,G.z,o.G.rotation.y,'stand'];const f=d.dson;d.dson=null;f?.();return}
  Object.assign(o,{yaw:o.pose==='walk'?o.yaw:o.G.rotation.y,x:G.x,z:G.z,h:Math.atan2(p.x-G.x,p.z-G.z),len:99,dir:1,pose:'walk',busy:1})}
const otur=d=>dede(d,L(...SEDIR),D0.h+Math.PI/2,'sit');
// evin içine kar yağmaz
const kar=(d,k)=>{d.g.sky.snow.layers.mask=d.g.sky.snow2.layers.mask=k};
const ice=d=>{if(!yaya(d))return false;const w=d.g.walk,x=w.x-D0.x,z=w.z-D0.z,s=Math.sin(D0.h),c=Math.cos(D0.h),v=x*s+z*c;return Math.abs(x*c-z*s)<4.1&&v<-4&&v>-10.4};
function tik(d){kar(d,ice(d)?0:1);if(!d.dyol||!d.ded)return;const o=d.ded.o,G=o.G.position,p=d.dyol[0];G.y=d.zemin(G.x,G.z);if(!p||(p.x-o.x)*(p.x-G.x)+(p.z-o.z)*(p.z-G.z)<=0||D_(p,G)<.2){d.dyol.shift();adimAt(d)}}
const arabada=d=>{if(d.ded)d.kisiSil(d.ded);d.ded=d.dyol=null;d.data.dp=null;d.data.yan=1;d.yolcu('dede');d.g.audio.play('door_open',.5)};
const kapiYani=d=>{const c=d.g.car,s=Math.sin(c.h),k=Math.cos(c.h);return{x:c.x-k*1.55-s*.1,z:c.z+s*1.55-k*.1}};
const inDede=d=>{d.yolcu(null);d.data.yan=0;d.g.audio.play('door_open',.5);return dede(d,kapiYani(d),d.g.car.h-Math.PI/2)};

// --- köy evinin güne göre hali: yüklemede yeniden kurulur ---
function hal(d){const q=d.data,m=M_();d.yol_=YIGIN.map((z,i)=>{const o={tas:yer(d,mk(m.tas,m.m,0)),yan:yer(d,mk(m.yan,m.kar)),kar:yer(d,mk(m.yig,m.kar))},p=L(0,z),s=L(i%2?1.35:-1.35,z);for(const k of['tas','kar'])o[k].position.set(p.x,o[k].position.y+(k==='tas'?.01:0),p.z);o.yan.position.set(s.x,o.yan.position.y,s.z);karHal(o,i<(q.kure||0)?1:0);return o});
  for(let i=0;i<(q.odun||0);i++)odunKoy(d,i);if(q.ates)atesYak(d);d.kapak=yer(d,mk(m.tahta));kapak(d);buzHal(d)}
const karHal=(o,k)=>{o.kar.visible=k<.98;o.kar.scale.set(1-.25*k,1-.85*k,1-.6*smooth(.5,1,k));o.yan.visible=k>.05;o.yan.scale.set(.4+.6*k,.2+.8*k,1);o.tas.visible=k>.1};
const odunKoy=(d,i)=>{const p=L(SOBA[0]-1.1,SOBA[1]-.3);d.esyaKoy('firewood',p.x,p.z,{y:.08+i*.24,h:D0.h+i*.12,kal:1})};
const atesYak=d=>{const p=L(SOBA[0]+.1,SOBA[1]-.1);yer(d,mk(GM.alev,GM.m,0));const s=new T.Points(GM.dg,GM.dm);s.frustumCulled=false;s.renderOrder=6;d.koy(s,p.x,p.z,{y:5.3,kal:1})};
const kapak=d=>{const p=d.data.kumes?L(KUMES[0],KUMES[1]+.64):L(KUMES[0]+.52,KUMES[1]+.66);d.kapak.position.set(p.x,d.zemin(p.x,p.z)+.5,p.z)};
const buzHal=d=>{if(d.akan)d.kaldir(d.akan);d.akan=d.koy(mk(d.data.buz?GM.su:GM.buz,GM.kar,0),C0.x,C0.z,{h:C0.h,kal:1})};

// --- Kadir Amca'nın saplanan arabası ---
const LK=2.1,yolS=d=>(d.g.road.find('N2','K0').i0+348)*DS;
function kadirAraba(d){const N=d.g.road,s=yolS(d),q=N.pose(s,0,{}),a=N.pose(s,q.hr+2.3,{}),A=d.kA=d.arac({kind:'sedan',x:a.x,z:a.z,h:q.h-.3,renk:'#5f7f9a',kal:1});A.me.rotation.z=-.07;A.s0=s;A.h0=q.h;A.yol=0;return A}
const kadirSil=d=>{const A=d.kA;if(A){d.aracSil(A);const i=d.araclar.indexOf(A);if(i>=0)d.araclar.splice(i,1);d.kA=null}};
const uc=(o,e,l)=>({x:o.x+Math.sin(o.h)*l*e,z:o.z+Math.cos(o.h)*l*e});
const kadirYer=A=>{const p=uc(A,-1,1.9);return{x:p.x-Math.cos(A.h)*1.9,z:p.z+Math.sin(A.h)*1.9}};
function ip(d,a,b){const m=d.ip||(d.ip=d.koy(mk(GM.ip),a.x,a.z)),ya=d.zemin(a.x,a.z)+.42,yb=d.zemin(b.x,b.z)+.42,l=Math.hypot(D_(a,b),yb-ya);m.position.set((a.x+b.x)/2,(ya+yb)/2,(a.z+b.z)/2);m.rotation.set(-Math.asin((yb-ya)/l),Math.atan2(b.x-a.x,b.z-a.z),0,'YXZ');m.scale.z=l}
const ipSil=d=>{if(d.ip)d.kaldir(d.ip);d.ip=null;d.bag=0};
// oyuncunun arabasını Kadir'inkinin önüne çağırır
const onune=d=>{const N=d.g.road,p=N.pose(N.project(d.kA.x,d.kA.z,d.kA.s0).s+9.5,1.9,{});d.data.d=2;d.hedefle({x:p.x,z:p.z,r:5.5})};
function bagla(d){const A=d.kA;d.spot({...uc(A,1,LK+.1),y:.5,r:.5,max:3,sure:2,ses:'tock',label:'Halatı bağla (basılı tut)',act:d=>{const g=D_(uc(A,1,LK),uc(d.g.car,-1,2.2));if(g>11){d.g.toast('Halat yetişmiyor. Arabayı biraz daha yanaştır.',3);return bagla(d)}d.bag=Math.max(4.5,g+1.2);d.data.d=4;d.hedefle(null);d.soyle([['Kadir Amca','Bağladık. Ağır ağır öne çek, birden asılma, halat kopar.']])}})}
// halat gerginken araç römork gibi peşinden gelir, oyuncunun arabasını da yavaşlatır
// halat en çok bir kez kopar, oyuncu burada takılıp kalmasın
function cek(d,dt){const c=d.g.car,A=d.kA,r=uc(c,-1,2.2),f=uc(A,1,LK),g=D_(r,f);ip(d,f,r);if(g<=d.bag){d.ger=0;return false}
  if(!d.kop&&!d.ger&&c.v>3&&A.yol<6){ipSil(d);d.kop=1;d.g.audio.play('clap',.9);d.soyle([['Kadir Amca','Koptu! Dur, düğümleyelim. Geri gel, bu sefer daha yavaş.']]);onune(d);return false}
  d.ger=1;const k=(g-d.bag)/g,nx=f.x+(r.x-f.x)*k,nz=f.z+(r.z-f.z)*k,B=uc(A,-1,1.3),h=Math.atan2(nx-B.x,nz-B.z),m=D_({x:nx,z:nz},f);A.yol+=m;A.tasi(nx-Math.sin(h)*LK,nz-Math.cos(h)*LK,h);A.me.rotation.z=-.07*(1-smooth(0,5,A.yol));
  const y=Math.exp(-(A.yol<4?2.6:.9)*dt);c.vx*=y;c.vz*=y;if((d.gt=(d.gt||0)-dt)<0&&m>.002){d.gt=.7;d.g.audio.play('gravel',.5,.7)}
  const q=d.g.road.project(A.x,A.z,A.s0);return A.yol>9&&q.d<2.9||A.yol>32}
// iterek çıkarma: araç önce sallanır, sonra yola tırmanır; oyuncu arkasından yürür
function it(d){const N=d.g.road,A=d.kA,x0=A.x,z0=A.z,h0=A.h,e=N.pose(A.s0+11,2.1,{}),w=d.g.walk,s=d.spot({...uc(A,-1,LK+.1),y:.95,r:.75,max:3,sure:10,ses:'gravel',aralik:1.1,label:'Arabayı it (basılı tut)',act:d=>{d.data.d=9}}),f=s.hold;let t=0,laf=0;
  s.hold=dt=>{const k=f(dt);t+=dt;const u=smooth(.38,1,k),b=k<.42?.16*Math.sin(t*4.2)*smooth(0,.1,k):0,a0=uc(A,-1,LK);A.tasi(x0+(e.x-x0)*u+Math.sin(h0)*b,z0+(e.z-z0)*u+Math.cos(h0)*b,h0+wrapPi(e.h+.2*(1-u)-h0)*smooth(0,.5,u));A.me.rotation.z=-.07*(1-u);const a1=uc(A,-1,LK);w.x+=a1.x-a0.x;w.z+=a1.z-a0.z;w.track();const p=uc(A,-1,LK+.1);s.pos.x=p.x;s.pos.z=p.z;
    if(!laf&&k>.18){laf=1;d.g.audio.play('gravel',.65,1.3,1.35);d.soyle([['Kadir Amca','Patinaj yapıyor! Kar yüzüne geldi değil mi? Az daha dayan!',2.6]])}return k}}

// --- tavuklar ---
let HN=[];
function tavuklar(d){const n=d.data.tut||0;HN=[[4.5,8.5],[8.5,9.5],[6.5,4.5]].slice(n).map(([x,z],i)=>{const p=L(x,z),h={m:d.koy(mk(GM.hen[i+n]),p.x,p.z),lx:x,lz:z,a:i*2,g:3.2,t:i,ph:i};h.s=d.spot({...p,y:.35,r:.55,max:2.6,label:'Tavuğu yakala',on:()=>!elde(d)&&!h.yem,act:d=>{if(d.ver('tavuk'))tavukAl(d,h)}});return h})}
const tavukAl=(d,h)=>{d.spotSil(h.s);d.kaldir(h.m);HN.splice(HN.indexOf(h),1)};
function tavukGez(d,dt){const p=d.g.walk,dx=p.x-D0.x,dz=p.z-D0.z,s=Math.sin(D0.h),c=Math.cos(D0.h),px=dx*c-dz*s,pz=dx*s+dz*c;for(const h of HN.slice()){const X=h.lx-px,Z=h.lz-pz,D=Math.hypot(X,Z);h.t-=dt;let hz=0,a=h.a;
    if(h.yem){const kx=KUMES[0]-h.lx,kz=KUMES[1]+1.1-h.lz;a=Math.atan2(kx,kz);hz=1.5;if(Math.hypot(kx,kz)<.35){tavukAl(d,h);d.g.audio.play('tock',.4);continue}}
    else if(D<3&&yaya(d)&&h.g>0){a=Math.atan2(X,Z)+Math.sin(h.t*3+h.ph)*.7;hz=3;h.g-=dt}
    else{h.g=Math.min(3.2,h.g+dt*(D>4?.8:.12));if(h.t<0){h.t=1+Math.random()*2.5;h.w=Math.random()<.5?.5:0;h.a+=Math.random()*2.4-1.2}hz=h.w||0;a=h.a}
    if(!h.yem&&Math.hypot(h.lx-6,h.lz-7)>5.8)a=Math.atan2(6-h.lx,7-h.lz);
    h.a+=clamp(wrapPi(a-h.a),-7*dt,7*dt);h.lx+=Math.sin(h.a)*hz*dt;h.lz+=Math.cos(h.a)*hz*dt;h.ph+=hz*dt*9;const q=L(h.lx,h.lz),y=d.zemin(q.x,q.z);h.m.position.set(q.x,y+Math.abs(Math.sin(h.ph))*.03*Math.min(1,hz),q.z);h.m.rotation.set(hz?0:.35*smooth(.3,.9,Math.sin(d.time*2+h.ph)),D0.h+h.a,0,'YXZ');h.s.pos.set(q.x,y+.3,q.z)}}

// --- adımlar. d.data.d adım içi evre sayacı ---
const ESYA=[['blanket',1.25,-4.9],['subidon',1.85,-4.9]]; // bahçe kapısından görünsün, duvar örtmesin
const alinacak=d=>!ESYA.some(([i])=>i===elde(d))&&ESYA.find(([i])=>!bagaj(d,i));
const A=[
{id:'yukle',ad:'Eşyayı bagaja koy',ikon:'🧳',dk:5,text:d=>d.data.d>1?'Dedeyle arabaya bin':({subidon:'Bidonu al',blanket:'Battaniyeyi al'})[alinacak(d)?.[0]]||'Eşyayı bagaja koy',
  begin(d){const w=(x,z)=>d.g.home.w(x,0,z),p=w(2.6,-6.9),u=w(0,-8.9);dede(d,p,Math.atan2(u.x-p.x,u.z-p.z));d.gitK='';
    ESYA.forEach(([id,x,z])=>{if(nerede(d,id))return;const p=w(x,z);alSpot(d,id,p,d.esyaKoy(id,p.x,p.z,{h:x}),{y:.2,r:.4})});
    d.soyle([['Dedem','Günaydın {ad}. Battaniyeyle bidonu bagaja atıver, gidelim.'],['Dedem','Köyde sular donmuştur. Bidonu çeşmeden doldururuz.']])},
  update(d){const e=alinacak(d),y=e&&(d.g.walk.ground.find(i=>i.id===e[0])?.m.position||d.g.home.w(e[1],0,e[2]));git(d,e?e[0]+y.x:'araba',e?y:uc(d.g.car,-1,3));
    if(!d.data.d&&bagaj(d,'blanket')&&bagaj(d,'subidon')){d.data.d=2;d.soyle([['Dedem','Tamamdır. Ben geçtim yerime, sen de bin.']]);yuru(d,[kapiYani(d)])}
    if(d.data.d&&d.g.walk.mode==='drive'){arabada(d);return true}}},
{id:'firin',ad:'Ekmek ve simit al',ikon:'🥖',dk:5,to:'bakery',text:d=>d.var('bread')?d.var('simit')?'Parasını öde':'Bir de simit al':'Fırından ekmek al',
  begin(d){d.soyle([['Dedem','Önce fırına uğra. Bize ekmek, komşumuz Hatice\'ye de simit alalım.'],['Dedem','Eli boş gidilmez.']])},
  update(d){const w=d.g.wallet,v=d.var('bread')&&d.var('simit');if(w.tl-w.debt<35&&!v){const eksi=w.tl<0;w.tl=w.debt+60;d.soyle([['Dedem',eksi?'Kartın eksideymiş, kapattım. Al şu altmış lirayı da, söyleme annene.':'Paran mı bitti? Al şu altmış lirayı, söyleme annene.']])}return v&&!w.debt}},
{id:'yol',gizli:1,to:KAPI,text:'Köye doğru sür',
  begin(d){if(!d.kA)kadirAraba(d);const p=kadirYer(d.kA);d.kisi({...p,h:d.kA.h0+Math.PI,kind:'yasliadam',pose:'wave',ad:'Kadir Amca'});
    d.soyle([['Dedem','Eskiden bu yolu yürürdük. Sabah çıkar, öğlen varırdık.'],['Dedem','Karda acele etme. Köy yerinde duruyor, kaçmıyor.',4]]);
    d.sor('Dedem','E anlat bakalım, şehirde işler nasıl?',['İyi gidiyor dede','Yoruluyorum biraz','Boş ver, sen anlat'],i=>{d.saygi('Dedem',i===2?0:.03);d.soyle([['Dedem',['İyi, iyi. Sen iyi ol yeter bana.','Yorulursun tabii. Bugün telefona bakma, köyün havası iyi gelir.','Ne anlatayım, dizim ağrıyor. Kar daha çok yağacak demek ki.'][i]]])})},
  update:d=>D_(d.kA,d.yon.p)<95||d.vardi()},
{id:'kurtar',ad:'Kadir Amca\'yı kardan çıkar',ikon:'🛻',dk:8,puan:150,eksik:-50,text:d=>['Arabanın yanında dur','Kadir Amca\'yla konuş','Arabayı önüne çek','Halatı bağla','Ağır ağır çek'][d.data.d]||'Arabayı iterek çıkar',
  begin(d){sus(d);kadirSil(d);const K=kadirAraba(d),N=d.g.road,p=kadirYer(K),y=N.pose(K.s0-9,1.8,{});d.ip=null;d.bag=d.ger=d.kop=0;d.data.it=0;d.kad=d.kisi({...p,h:K.h0+Math.PI,kind:'yasliadam',pose:'wave',ad:'Kadir Amca'});d.hedefle({x:y.x,z:y.z,r:26});
    for(const[e,x,l]of[[1,.95,1.45],[1,-.95,1.5],[-1,-.95,1.3]]){const q=uc(K,e,l);d.koy(mk(GM.yan,GM.kar),q.x+Math.cos(K.h)*x,q.z-Math.sin(K.h)*x,{h:K.h}).scale.set(1,.9,.45)}
    d.soyle([['Dedem','Dur dur! Şuradaki bizim Kadir değil mi? Kara saplanmış.']])},
  update(d,dt){const q=d.data;
    if(q.d===0&&d.vardi()){q.d=1;d.kad.o.pose='stand';d.soyle([['Kadir Amca','Allah razı olsun! Tavşan çıktı önüme, direksiyonu kırınca buraya oturdum.'],['Dedem','Tavşan mı çıktı, uyudun mu Kadir?'],['Kadir Amca','Uyumadım be! Bagajda halat var.']]);
      d.sor('Kadir Amca','İtsek mi, halatla mı çeksek?',['Ben iterim','Halatla çekelim'],i=>{if(i){onune(d);d.soyle([['Kadir Amca','O zaman arabanı benimkinin önüne al, arkan bana dönük olsun.']])}else{q.d=5;q.it=1;d.hedefle({...uc(d.kA,-1,3.2),r:1.5,yaya:1});it(d);d.soyle([['Kadir Amca','Ben gaza basayım, sen arkadan yüklen. Botların sağlam mı?']])}})}
    if(q.d===2&&d.g.car.v<.3&&d.vardi()&&yaya(d)&&Math.cos(d.g.car.h-d.kA.h0)>.5){q.d=3;d.hedefle({...uc(d.kA,1,3.2),r:1.5,yaya:1});bagla(d)}
    if(q.d===4&&d.bag&&cek(d,dt)){ipSil(d);q.d=9}
    if(q.d===9&&!d.konusuyor){q.d=10;q.kadir=1;if(q.it){d.puan(20,'Omuz verdin');d.saygi('Dedem',.05)}else if(!d.kop)d.puan(20,'Halatı koparmadın');
      d.soyle([['Kadir Amca','Çıktık! Eline sağlık {ad}. Ben bir motoru dinleyeyim, arkanızdan gelirim.'],['Dedem',q.it?'Aferin sana, belini de incitme ama.':'İyi çektin. Ben olsam ben de öyle yapardım.']])}
    return q.d===10&&!d.konusuyor},
  birak:ipSil},
{id:'su',ad:'Çeşmeden su doldur',ikon:'🚰',dk:5,to:{...C0,r:15,ad:'Köy çeşmesi'},text:d=>!d.data.buz?'Çeşmeye uğra':elde(d)==='bidonD'||d.data.d>1?'Bidonu bagaja koy':'Bidonu çeşmeden doldur',
  begin(d){const dolu=nerede(d,'bidonD');if(!nerede(d,'subidon')&&!dolu){const p=LC(1.2,1.6);alSpot(d,'subidon',p,d.esyaKoy('subidon',p.x,p.z),{y:.2})}
    const p=LC(0,.45),dol=()=>dolu||d.spot({...p,y:.9,r:.5,max:2.6,sure:6,ses:'pour',aralik:1.6,label:'Bidonu doldur (basılı tut)',on:()=>elde(d)==='subidon',act:d=>{d.elinden('subidon');d.ver('bidonD');d.data.d=2;d.soyle([['Dedem','Buz gibi! Dişin sızlar içince. Haydi, bagaja koy.']])}});
    if(d.data.buz)dol();else d.spot({...p,y:1,r:.45,max:2.6,sure:3.5,ses:'glass',aralik:.8,label:'Buzu kır (basılı tut)',act:d=>{d.data.buz=1;buzHal(d);d.g.audio.play('glass',1);d.puan(15,'Çeşmenin buzunu kırdın');d.soyle([['Dedem','Hah, akıyor! Bidonu getir, dolduralım.']]);dol()}})},
  update(d){if(!d.data.d&&d.vardi()){d.data.d=1;if(!d.data.buz)d.soyle([['Dedem','Gördün mü, çeşme de donmuş. Ucuna vur, buz kırılsın.']])}if(d.kA&&D_(d.kA,d.yon.p)>140)kadirSil(d);return bagaj(d,'bidonD')}},
{id:'kure',ad:'Evin yolunu küre',ikon:'❄️',dk:10,puan:120,to:KAPI,text:d=>!d.data.d?'Dedenin evine var':elde(d)==='kurek'?`Yolun karını küre (${d.data.kure||0}/5)`:'Küreği al',
  begin(d){d.data.kure=d.data.kure||0;kadirSil(d);if(!d.data.yan)dedeKur(d,L(2.6,17.2),D0.h+Math.PI);
    d.engel=YIGIN.map((z,i)=>{if(i<d.data.kure)return null;const o={me:new T.Group(),col:{...L(0,z),h:D0.h,hw:1.1,hl:1.2}};d.araclar.push(o);return o});
    if(!nerede(d,'kurek')){const p=L(2.15,15.7);alSpot(d,'kurek',p,d.esyaKoy('kurek',p.x,p.z,{h:D0.h+.4}),{y:.3,r:.6,max:3})}
    const sira=i=>{if(i>4)return;const o=d.yol_[i],s=LS(d,0,YIGIN[i]+.5,{y:.45,r:.95,max:3.2,sure:3.4,ses:'scrape',aralik:.9,label:'Karı küre (basılı tut)',on:()=>elde(d)==='kurek',act:d=>{d.data.kure=i+1;karHal(o,1);d.g.walk.held?.mesh?.rotation.set(0,0,0);const j=d.araclar.indexOf(d.engel[i]);if(j>=0)d.araclar.splice(j,1);if(i===1)d.soyle([['Dedem','Belinle değil, dizinle kaldır. Yarın kalkamazsın.']]);sira(i+1)}}),f=s.hold;
      s.hold=dt=>{const k=f(dt),m=d.g.walk.held?.mesh;if(k<1)karHal(o,k);if(m){d.kt=(d.kt||0)+dt;d.kAkt=1;m.rotation.set(-.25*Math.sin(d.kt*5),.25*Math.cos(d.kt*2.5),0)}return k}};sira(d.data.kure)},
  update(d,dt){const q=d.data,H=d.g.walk.held;if(H?.id==='kurek'){if(!H.al){H.al=1;for(const c of H.rig.children)c.position.y-=.24}if(!d.kAkt&&dt>0){const k=1-Math.exp(-12*dt);H.mesh.rotation.x*=1-k;H.mesh.rotation.y*=1-k}d.kAkt=0} // kürek görüşü kapatmasın ve bırakınca düzelsin
    if(!q.d&&d.vardi()){q.d=1;d.hedefle({...L(0,16.4),r:2,yaya:1})}
    if(q.d===1&&q.yan&&yaya(d)){q.d=2;inDede(d);d.soyle([['Dedem','Oh, köyümün havası. Kapıya kadar kar dolmuş ama.'],['Dedem','Kürek kapının yanında. Sen önden aç, ben arkandan gelirim.']]);yuru(d,[L(2.6,17.2)],()=>{d.ded.o.G.rotation.y=D0.h+Math.PI;d.data.dp[2]=D0.h+Math.PI})}
    if(q.kure>4){if(elde(d)==='kurek')d.elinden('kurek');d.soyle([['Dedem','Eline sağlık, saray yolu gibi oldu.']]);return true}}},
{id:'odun',ad:'Sobaya odun taşı',ikon:'🪵',dk:8,text:d=>elde(d)==='firewood'?'Odunu sobaya götür':`Odunluktan odun al (${d.data.odun||0}/2)`,to:{...L(-9.6,-4),r:1.5,yaya:1},
  begin(d){d.data.odun=d.data.odun||0;d.odE=false;dedeKur(d,L(2.6,17.2),D0.h+Math.PI);if(d.data.dp[3]!=='sit')yuru(d,[L(0,16.4),L(0,-3),L(0,-5.2),L(-2.5,-5.9)],()=>otur(d));
    d.soyle([['Dedem','Ev buz kesmiştir. Odunluktan iki kucak odun getir, sobayı yakalım.']]);
    LS(d,-9.6,-5.1,{y:.9,r:1.1,max:3,label:'Bir kucak odun al',on:()=>!elde(d)&&d.data.odun<2,act:d=>{if(d.ver('firewood'))d.g.audio.play('tock',.7)}});
    LS(d,SOBA[0]-1.1,SOBA[1]-.3,{y:.4,r:.7,max:3,label:'Odunu kasaya bırak',on:()=>elde(d)==='firewood',act:d=>{d.elinden('firewood');odunKoy(d,d.data.odun++);d.g.audio.play('place',.8);if(d.data.odun===1)d.soyle([['Dedem','Bir kucak daha getir, akşama kadar yetsin.']])}})},
  update(d){const e=elde(d)==='firewood';if(e!==d.odE){d.odE=e;d.hedefle({...(e?L(SOBA[0]-1.1,SOBA[1]+.7):L(-9.6,-4)),r:1.5,yaya:1})}return d.data.odun>1}},
{id:'soba',ikon:'🔥',dk:10,puan:120,text:'Sobayı yak',to:{...L(SOBA[0],SOBA[1]+1),r:1.5,yaya:1},
  begin(d){otur(d);const yak=(sn,l,f)=>LS(d,SOBA[0],SOBA[1]+.25,{y:.5,r:.5,max:2.8,sure:sn,ses:'scrape',aralik:1.5,label:l,act:f}),son=(p,l)=>d=>{if(!d.data.ates)atesYak(d);d.data.ates=1;d.g.audio.play('place',.6);if(p)d.puan(p,'Sobayı tek seferde yaktın');d.soyle([['Dedem',l],['Dedem','Bak, borudan ses geldi. Çekiyor.']],()=>{d.data.d=9})};
    d.sor('Dedem','Neyle tutuşturacaksın?',['Çırayla','Eski gazeteyle','Kütüğü direkt atarım'],i=>{
      if(i===0)yak(4,'Çırayı tutuştur (basılı tut)',son(20,'Aferin, köyde büyümüş gibi yaktın.'));
      else if(i===1)yak(5,'Gazeteyi tutuştur (basılı tut)',son(0,'Yandı. Biraz duman yaptı ama olsun.'));
      else yak(4,'Kütüğü tutuştur (basılı tut)',d=>{d.soyle([['Dedem','Kütük kibritle yanar mı hiç? Çırayı koy altına, çırayı.']]);yak(5,'Çırayı tutuştur (basılı tut)',son(0,'Hah, şimdi oldu.'))})})},
  update:d=>d.data.d===9&&!d.konusuyor},
{id:'tavuk',ad:'Tavukları kümese sok',ikon:'🐔',dk:5,puan:120,text:d=>d.data.d>5?'Kümesi kapat':elde(d)==='tavuk'?'Tavuğu kümese koy':d.data.yem?'Tavuklara yem serp':`Kaçan tavukları topla (${d.data.tut||0}/3)`,to:{...L(6,6),r:4,yaya:1},
  begin(d){otur(d);const q=d.data;q.tut=q.tut||0;q.yem=0;d.tvE=elde(d)==='tavuk';if(d.tvE)d.elinden('tavuk');d.tvE=false;tavuklar(d);d.kisi({...L(KUMES[0]-1.6,KUMES[1]+1.5),h:D0.h+.3,kind:'dog',pose:'sit',ad:'Karabaş'});d.g.audio.play('clap',.5);
    LS(d,KUMES[0],KUMES[1]+.7,{y:.75,r:.7,max:3,label:'Tavuğu kümese koy',on:()=>elde(d)==='tavuk',act:d=>{d.elinden('tavuk');q.tut++;d.g.audio.play('tock',.6);if(q.tut===1)d.soyle([['Dedem (içeriden)','Birini duydum! Karabaş\'a da kız biraz.']])}});
    d.soyle([['Dedem','O ses ne? Tavuklar! Karabaş yine kümesin kapağını açmış.']]);
    if(!q.tut)d.sor('Dedem','Kovalar mısın, yem mi serpersin?',['Kovalarım','Yem serperim'],i=>{if(!i)return d.soyle([['Dedem','Koş koş, yoruldukları yerde yakalarsın.']]);if(q.tut||elde(d)==='tavuk')return;q.yem=1;d.hedefle({...L(KUMES[0]+1.7,1.4),r:1.6,yaya:1});LS(d,KUMES[0]+1.7,KUMES[1]+.9,{y:.3,r:.8,max:3.2,sure:3,ses:'gravel',aralik:.8,label:'Yem serp (basılı tut)',act:d=>{HN.forEach(h=>{h.yem=1});d.g.toast('Tavuklar yeme koşuyor.',2.5)}})})},
  update(d,dt){tavukGez(d,dt);const q=d.data,e=elde(d)==='tavuk';if(e!==d.tvE&&!q.yem&&!q.d){d.tvE=e;d.hedefle({...(e?L(KUMES[0],KUMES[1]+1.6):L(6,6)),r:e?1.4:4,yaya:1})}
    // elden bırakılan tavuk yeniden kaçar
    const W=d.g.walk,g=W.ground.findIndex(i=>i.id==='tavuk');if(g>=0){d.scene.remove(W.ground[g].m);W.ground.splice(g,1);HN.slice().forEach(h=>tavukAl(d,h));tavuklar(d)}
    if(!q.d&&(q.yem?!HN.length:q.tut>2)){q.d=6;if(!q.yem)d.puan(30,'Tavukları tek tek yakaladın');d.hedefle({...L(KUMES[0],KUMES[1]+1.6),r:1.4,yaya:1});LS(d,KUMES[0]+.3,KUMES[1]+.7,{y:.75,r:.7,max:3,label:'Kümesin kapağını kapat',act:(d,s)=>{d.spotSil(s);q.kumes=1;kapak(d);d.g.audio.play('door_close',.5);q.d=7;d.soyle([['Dedem (içeriden)','Tamam mı? Gel içeri, elin ayağın üşümüştür.']])}})}
    return q.d===7},
  birak:d=>{if(elde(d)==='tavuk')d.elinden('tavuk')}},
{id:'cay',ad:'Dedeyle çay iç',ikon:'🍵',dk:5,puan:120,text:d=>{const q=d.data;return q.d>2?'Dedeni dinle':q.d>1?'Çayını iç':!q.suK?bagaj(d,'bidonD')?'Bagajdan suyu getir':'Suyu sobaya getir':bagaj(d,'bread')?'Bagajdan ekmeği getir':'Ekmeği sofraya getir'},
  begin(d){otur(d);const q=d.data;q.suK=q.ekK=0;d.gitK='';yedek(d,'bidonD',1.6,-6,.06);yedek(d,'bread',-.9,-9.95,.95);
    d.soyle([['Dedem','Soba ısındı. Bidonu getir de çay koyalım. Ekmeği de getir, sobada kızartırız.']]);
    LS(d,SOBA[0]-.1,SOBA[1]+.1,{y:1.02,r:.6,max:2.8,sure:2.5,ses:'pour',aralik:2,label:'Çaydanlığı doldur (basılı tut)',on:()=>elde(d)==='bidonD',act:d=>{d.elinden('bidonD');q.suK=1;const p=L(3.5,-8.3);d.esyaKoy('bidonD',p.x,p.z,{y:.06,h:1});d.g.audio.play('place',.6)}});
    LS(d,...MASA,{y:.5,r:.65,max:3,label:'Ekmeği sofraya koy',on:()=>elde(d)==='bread',act:d=>{d.elinden('bread');q.ekK=1;const p=L(MASA[0]-.05,MASA[1]-.22);d.esyaKoy('bread',p.x,p.z,{y:.42,h:D0.h});d.g.audio.play('place',.6)}});
    LS(d,SEDIR[0]+.3,SEDIR[1],{y:.75,r:.6,max:2.8,label:'Battaniyeyi dedenin dizine ört',on:()=>elde(d)==='blanket',act:(d,s)=>{d.elinden('blanket');d.spotSil(s);const p=L(SEDIR[0]+.32,SEDIR[1]);d.esyaKoy('blanket',p.x,p.z,{y:.56,h:D0.h+Math.PI/2}).scale.set(1.25,.35,1.1);d.saygi('Dedem',.06);d.puan(20,'Dedeni üşütmedin');d.soyle([['Dedem','Sağ ol canım. Bu dizler kışı hiç sevmiyor.']])}})},
  update(d){const q=d.data;if(!q.d){const e=elde(d),i=q.suK?'bread':'bidonD';if(e==='bidonD')git(d,e,L(SOBA[0],SOBA[1]+1));else if(e==='bread')git(d,e,L(MASA[0]+.9,MASA[1]));else git(d,i+bagaj(d,i)+'?',neresi(d,i,q.suK?[-.9,-9.2]:[1.6,-6]))
      if(q.suK&&q.ekK){q.d=1;d.atla(20,'Çay demlendi, ekmekler kızardı',()=>{q.cay=1;otur(d);const p=L(MASA[0]+.12,MASA[1]+.12);d.koy(mk(GM.cay),p.x,p.z,{y:.42,h:D0.h});q.d=2;d.hedefle({...L(MASA[0]+.9,MASA[1]),r:1.5,yaya:1});LS(d,MASA[0]+.12,MASA[1]+.12,{y:.48,r:.5,max:2.8,sure:3,label:'Çayını yudumla (basılı tut)',act:hikaye})})}}
    return q.d===9&&!d.konusuyor}},
{id:'komsu',ad:'Hatice Teyze\'ye simit bırak',ikon:'🥯',dk:5,to:{...L(...TEYZE),r:3,yaya:1},text:d=>elde(d)==='simit'||d.data.d?'Simidi Hatice Teyze\'ye ver':bagaj(d,'simit')?'Bagajdan simidi al':'Simidi al',
  begin(d){otur(d);d.gitK='';yedek(d,'simit',-.45,-9.8,.95);const p=L(...TEYZE);d.kisi({...p,h:D0.h+Math.PI*.45,kind:'yaslikadin',ad:'Hatice Teyze'});if(d.data.kadir){d.arac({kind:'sedan',...L(-21,35.5),h:D0.h+1.4,renk:'#5f7f9a'});d.kisi({...L(-25.4,32.6),h:D0.h+Math.PI*.5,kind:'yasliadam',ad:'Kadir Amca'})}
    d.soyle([['Dedem','Simidi soğutmadan Hatice\'ye bırak gel. Yandaki ev.']]);
    d.spot({...p,y:1.1,r:.7,max:3,label:'Simidi ver',on:()=>elde(d)==='simit',act:(d,s)=>{d.elinden('simit');d.spotSil(s);d.data.d=1;d.saygi('Dedem',.03);d.soyle([['Hatice Teyze','Ay zahmet etmişsiniz! Sen {ad} değil misin? Kocaman olmuşsun.'],...(d.data.kadir?[['Kadir Amca','Arabayı kardan çıkaran da bu işte.']]:[])]);
      const bal=()=>d.soyle([['Hatice Teyze','Al, bu balı da annene götür. Selam söyle.']],()=>{d.ver('honey');d.data.d=2});
      d.sor('Hatice Teyze','Çorba koydum, bir tabak içmeden bırakmam.',['İçerim tabii','Dedem bekliyor, yola çıkacağız'],i=>{if(i)return bal();d.saygi('Dedem',.03);d.atla(25,'Sıcak çorba içildi',()=>{d.puan(15,'Hatice Teyze\'nin gönlü oldu');d.soyle([['Hatice Teyze','Afiyet olsun, yanağına renk geldi.']]);bal()})})}})},
  update(d){const e=elde(d)==='simit'||d.data.d>0;git(d,e+'',e?L(TEYZE[0]+1.2,TEYZE[1]+.8):neresi(d,'simit',[-.45,-9.2]));return d.data.d>1&&!d.konusuyor}},
{id:'don',ad:'Dedeyi eve getir',ikon:'🏡',puan:120,text:d=>d.data.yan?'Dedeyi eve götür':elde(d)==='honey'?'Balı bagaja koy':'Dedeyle arabaya bin',
  begin(d){d.data.cay=0;if(d.data.yan)return d.hedefle('ev');const c=d.g.car;d.hedefle({x:c.x,z:c.z,r:4,yaya:1});dede(d,L(0,13),D0.h);yuru(d,[L(0,17),kapiYani(d)]);d.soyle([['Dedem','Sobayı kıstım, kapıyı çektim. Hava kararmadan çıkalım.']])},
  update(d){if(!d.data.yan){if(d.g.walk.mode!=='drive')return;arabada(d);d.hedefle('ev');d.soyle([['Dedem','Bugün iyi ki geldik. Yalnız gelince tadı olmuyor.']]);
      d.sor('Dedem','Baharda fidan dikelim diyorum. Gelir misin?',['Gelirim, söz','İşlere bağlı dede'],i=>{d.data.soz=!i;d.saygi('Dedem',i?-.02:.06);d.soyle([['Dedem',i?'İş bitmez. Neyse, haber edersin.':'Söz verdin bak. Kiraz dikeriz kapının önüne.']])})}
    if(d.g.home.parked()){sus(d);inDede(d).kal=1;d.soyle([['Dedem','Geldik. Ellerine sağlık {ad}, güzel sürdün.']]);return true}}}];

// sobanın başında eski bir hikâye
function hikaye(d){d.data.d=3;d.sor('Dedem','Oh, mis. Ne anlatayım sana?',['Babaannemle nasıl tanıştınız?','Eskiden kış nasıl geçerdi?','Babam küçükken nasıldı?'],i=>{
  const H=[['Bu köyde bir düğün vardı. Davulcunun yanındayım, on dokuz yaşındayım.','Babaannen halayın başında. Baktım, bir daha bakamadım. Utandım.','Ertesi gün çeşmeye indim. Üç testi doldurdum, üçünü de döktüm, gelir diye.','Dördüncüde geldi. "Suyu bitirdin" dedi bana.'],
    ['Bir sene kar dama kadar çıktı. Kapıyı açtık, önümüz bembeyaz duvar.','Babam pencereden çıktı, komşuya kadar tünel kazdı. Dört gün öyle gidip geldik.','Ekmek bitti, Kadir\'in babası un gönderdi. Biz de onlara odun.','Kimse aç kalmadı. Ama o tünelde ne çok kaydık, bir bilsen.'],
    ['Baban mı? Yaramazdı. Şu damdan kızakla kaymaya kalktı bir gün.','Kızak gitti, bu bacaya asılı kaldı. "Baba, ben burada iyiyim" diyor.','Kadir\'le merdiven bulana kadar yarım saat bekledi. Yüzü gözü is olmuş.','Sana araba dersi veren adam bu işte. Benden duymuş olma.']][i];
  const[s,o,c]=[['Ne cevap vermişimdir, bil bakalım?',['"Kusura bakma" demişsindir','Hiçbir şey diyememişsindir'],['Yok canım! "Al benimkini, beraber içelim" dedim. Kırk yedi sene içtik.','Nereden bildin? Testiyi eline tutuşturup kaçtım. O testi hâlâ dolapta.']],['Sen olsan ne yapardın?',['Tünele yardım ederdim','Sobanın başından kalkmazdım'],['Edersin, bugün gördüm. O yolu tek başına açtın.','Doğru söyledin. Ben de aynısını yapmıştım, babam kızdıydı.']],['Bunu babana söyler misin?',['Söylemem, aramızda','İlk fırsatta söylerim'],['Aferin, sır tutan gibisi yok.','Eyvah! Akşam sofrada belli etme bari.']]][i];
  d.data.hik=i;d.soyle(H.map(t=>['Dedem',t]));d.sor('Dedem',s,o,j=>{d.saygi('Dedem',.04);d.soyle([['Dedem',c[j]]],()=>{d.data.d=9})})})}

export default {id:'dede',ad:'Dede ile köye git',kisa:'Dedem köydeki evi özlemiş. Yol karlı, soba soğuk.',saat:9,hava:'snow',
  basla(d){M_();HN=[];d.ded=d.dyol=d.kA=d.akan=d.ip=null;d.site({...D0,build:ev});d.site({...C0,build:cesme});hal(d);if(d.data.yan)d.yolcu('dede')},
  // yarım kalan günde dede köyde bırakılmaz
  yarim(d,i){sus(d);kar(d,1);if(d.ded)d.kisiSil(d.ded);d.ded=d.dyol=null;if(i>0&&!d.data.yan){d.data.yan=1;d.yolcu('dede');d.soyle([['Dedem','Kalanı başka güne kalsın. Ben arabaya geçtim, gel hadi.']])}},
  kapanis(d,gec){if(gec>0||!d.liste.some(l=>l.id==='don'&&l.ok))return null;const l=[['Annem','Hoş geldiniz! Dedenin yüzü gülüyor, ne yaptınız siz?']];if(d.var('honey'))l.push(['Annem','Hatice Teyze bal mı göndermiş? Ah canım benim.']);l.push(['Dedem',d.data.soz?'{ad} söz verdi, baharda kiraz dikeceğiz.':'Sobayı yaktık, çay içtik. Daha ne olsun.']);if(d.data.hik===2)l.push(['Babam','Baca hikâyesini mi anlattı yine? Baba, kaç kere söyledim!']);return l},
  // ad: adım bitince ya da hiç başlamadan listede görünen kısa hali
  adimlar:A.map(a=>({...a,text:d=>a.ad&&(d.bt||d.adim?.id!==a.id)?a.ad:typeof a.text==='function'?a.text(d):a.text,begin(d){d.bt=0;a.begin(d)},update(d,dt){tik(d);return d.bt=a.update(d,dt)}}))};
