import {T,V,mat} from './geo.js';
import {groundY} from './road.js';
import {clamp,lerp,smooth as sm,damp,wrapPi,rng} from './util.js';
// Duraklarda ve evde yaşayan insanlar, kedi ve köpek. Tek parça derili gövde (kişi başına bir çizim), eklemler IK ile oynar.
const C=c=>new T.Color(c),mix=(a,b,k)=>a.clone().lerp(b,k),gs=(x,s)=>Math.exp(-x*x/(s*s));
const crom=([a,b,c,d],t)=>b.map((_,q)=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t));
let LOD=1,FLAT=false; // FLAT: doku kullanılmaz (dosya gelmediyse ya da kişi Geo içine pişiyorsa); göz, kaş, dudak geometriyle kurulur
// yüz atlası (üreten: tools/faces.py, 4x3 göz). uv: [0,1] yüz gözü (alfa kenarda 0: köşe rengine erir), u 2..3 saç tutamı, u 4+ dokuma
export let faceTex=null;
if(typeof document!=='undefined')try{const t=await new T.TextureLoader().loadAsync('img/face.webp');t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;faceTex=t}catch(e){console.warn('Yüz dokusu yüklenemedi, düz renkle devam');}
FLAT=!faceTex;
// headGeo/insan gövdesi için malzeme: mat() seçenekleri + yüz, saç, dokuma ayrıntısı
export function faceMat(o={}){const m=mat({ex:false,snow:.15,...o}),base=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=s=>{base(s);s.uniforms.uFace={value:faceTex};s.vertexShader='varying vec2 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=uv;');
    s.fragmentShader='uniform sampler2D uFace;varying vec2 vF;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 fw=fwidth(vF);${faceTex?'if(vF.x<1.){vec4 t=texture2D(uFace,vF);diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb,t.a);}else ':''}if(vF.x>1.9&&vF.x<3.1){float a=(vF.x-2.)*6.2832,w=sin(vF.y*31.+a*3.)*.035+sin(vF.y*83.+a*7.)*.012,n=sin((a+w)*46.)*.5+sin((a+w*1.4)*83.+1.7)*.32+sin((a-w)*131.)*.22;
        diffuseColor.rgb*=1.+.3*n*clamp(1.4-fw.x*150.,0.,1.);}
      else if(vF.x>3.9){vec2 c=sin((vF-vec2(4.,0.))*2600.);diffuseColor.rgb*=1.+.09*c.x*c.y*clamp(1.6-max(fw.x,fw.y)*1000.,0.,1.);}}`)};
  m.customProgramCacheKey=()=>key()+'face'+!!faceTex;return m}
const uvHair=p=>[2+Math.min(.999,Math.atan2(Math.abs(p.x),p.z+.02)/6.2832+.001),p.y],uvCloth=p=>[4.5+p.x+p.z*.7,p.y];
// --- gövde biriktirici: halkalardan yumuşak hacim. halka [a,u,v,ru,rv]; ax ekseni boyunca, araları Catmull-Rom ile dolar
class Body{
  constructor(){this.p=[];this.c=[];this.si=[];this.sw=[];this.i=[];this.uv=[];this.uf=null}
  vert(p,c,w){const q=this.uf?.(p);this.uv.push(q?q[0]:0,q?q[1]:0);this.p.push(p.x,p.y,p.z);this.c.push(c.r,c.g,c.b);const s=w.reduce((a,b)=>a+b[1],0)||1;for(let k=0;k<4;k++){this.si.push(w[k]?.[0]||0);this.sw.push(w[k]?w[k][1]/s:0)}return this.p.length/3-1}
  tube(keys,{ax='y',seg=14,sub=2,n=2,col,w,off,arc,ed=.007}){ // arc(a)->[açı0,açı1]: açık yüzey (yelek, önlük)
    
    seg=Math.max(5,Math.round(seg*LOD));sub=Math.max(1,Math.round(sub*LOD));const K=keys,R=[],P=(a,u,v)=>ax==='y'?V(u,a,v):ax==='z'?V(u,v,a):V(a,u,v),wf=typeof w==='function'?w:()=>[[w,1]],cf=typeof col==='function'?col:(k=>()=>k)(C(col)),W=[],mid=[];
    for(let i=0;i<K.length-1;i++)for(let j=0;j<sub;j++){const t=j/sub,a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];R.push(crom([a,b,c,d],t))}
    R.push(K.at(-1));const st=this.i.length;
    for(const[a,u,v,ru,rv]of R){const row=[];mid.push(P(a,u,v));const ar=arc?.(a);for(let k=0;k<seg;k++){const h=ar?lerp(ar[0],ar[1],k/(seg-1)):k/seg*6.2832,co=Math.cos(h),si=Math.sin(h),e=2/n,x=Math.sign(co)*Math.abs(co)**e,y=Math.sign(si)*Math.abs(si)**e,d=(off?off(a,h,si,co):0)-(ar&&(k===0||k===seg-1)?ed:0),p=P(a,u+x*Math.max(.001,ru+d),v+y*Math.max(.001,rv+d));row.push(this.vert(p,cf(p,si,co),wf(p)))}W.push(row)}
    for(let r=0;r<W.length-1;r++)for(let k=0;k<seg-(arc?1:0);k++){const q=(k+1)%seg;this.i.push(W[r][k],W[r+1][k],W[r+1][q],W[r][k],W[r+1][q],W[r][q])}
    if(!arc)for(const[r,s]of[[0,1],[W.length-1,0]]){const o=this.vert(mid[r],cf(mid[r],0,0),wf(mid[r]));for(let k=0;k<seg;k++){const q=(k+1)%seg;this.i.push(o,s?W[r][k]:W[r][q],s?W[r][q]:W[r][k])}}
    // ax yönüne göre dış yüz (y: sağ el kuralı ters)
    let s=0;const A=V(),B=V(),D=V(),g=(t,i)=>t.fromArray(this.p,i*3);{const m=W.length>>1,a=W[m-1]||W[0],b=W[m];g(A,a[0]);g(B,b[0]).sub(A);g(D,b[1]).sub(A);s=B.cross(D).dot(A.sub(mid[Math.max(0,m-1)]))}
    if(s<0)for(let k=st;k<this.i.length;k+=3){const t=this.i[k+1];this.i[k+1]=this.i[k+2];this.i[k+2]=t}return this}
  ball(x,y,z,rx,ry,rz,col,w,seg=10){const k=[];for(let i=0;i<=6;i++){const a=(i/6-.5)*3.1416;k.push([y+Math.sin(a)*ry,x,z,Math.cos(a)*rx+.0003,Math.cos(a)*rz+.0003])}return this.tube(k,{seg,sub:1,col,w})}
  add(g,x,y,z,col,w){g=g.toNonIndexed();const a=g.attributes.position,c=C(col),b=this.p.length/3;for(let i=0;i<a.count;i++){this.vert(V(a.getX(i)+x,a.getY(i)+y,a.getZ(i)+z),c,[[w,1]]);this.i.push(b+i)}return this}
  build(){const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));f('position',this.p,3);f('color',this.c,3);f('uv',this.uv,2);f('skinWeight',this.sw,4);g.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.si,4));g.setIndex(this.i);g.computeVertexNormals();return g}
}
// --- insan (1,75 m; +z ileri, +x sol). kemikler: [ad, üst, x,y,z]
const HB=[['hip',-1,0,.95,0],['chest',0,0,1.12,0],['head',1,0,1.525,-.012],['ual',1,.178,1.425,-.01],['fal',3,.212,1.145,-.018],['uar',1,-.178,1.425,-.01],['far',5,-.212,1.145,-.018],['thl',0,.09,.93,0],['shl',7,.093,.5,.008],['thr',0,-.09,.93,0],['shr',9,-.093,.5,.008],['hal',4,.23,.895,.03],['har',6,-.23,.895,.03],['fol',8,.095,.085,-.012],['for',10,-.095,.085,-.012],['eyes',2,0,1.643,0],['jaw',2,0,1.605,0]];
const HEAD=[[1.524,0,.052,.012,.014],[1.531,0,.045,.035,.038],[1.55,0,.034,.0535,.06],[1.58,0,.018,.065,.08],[1.615,0,.005,.0705,.092],[1.65,0,-.002,.0745,.098],[1.685,0,-.006,.0755,.097],[1.715,0,-.009,.068,.087],[1.738,0,-.011,.05,.065],[1.75,0,-.012,.026,.034],[1.753,0,-.012,.006,.008]];
const headRow=y=>{const i=clamp(HEAD.findIndex(k=>k[0]>=y),1,HEAD.length-1);let l=0,h=1;const K=[HEAD[Math.max(0,i-2)],HEAD[i-1],HEAD[i],HEAD[Math.min(HEAD.length-1,i+1)]];for(let q=0;q<14;q++){const t=(l+h)/2;crom(K,t)[0]<y?l=t:h=t}return crom(K,l)};
const face=(x,y)=>{let i=HEAD.findIndex(k=>k[0]>=y);i=Math.max(1,i);const a=HEAD[i-1],b=HEAD[i],t=(y-a[0])/(b[0]-a[0]),rx=lerp(a[3],b[3],t);return lerp(a[2],b[2],t)+lerp(a[4],b[4],t)*Math.sqrt(Math.max(0,1-(x/rx)**2))};
const SK=['#d9a582','#cf9673','#e0b292','#b97f5c'];
export const KINDS={
  kasiyer:{face:0,skin:'#dba888',fem:1,hair:'#3a241a',style:'bun',top:'#e9e6df',over:'apron',oc:'#2f6b4a',bot:'#2b2f3a',shoe:'#d8d6d0'},
  firinci:{face:9,skin:'#d5a07f',jw:1.1,nz:1.1,ck:1,belly:.7,hair:'#2a2320',style:'short',top:'#f1eee6',sleeve:'short',over:'apron',oc:'#fbf8f0',bot:'#8d929a',hat:'baker',mus:1,shoe:'#e6e2da'},
  cayci:{face:6,skin:'#c98f6b',nz:1.12,belly:.35,hair:'#4b4542',style:'short',top:'#eef0ee',over:'vest',oc:'#332c30',bot:'#24262c',mus:1,shoe:'#1b1817'},
  usta:{face:7,skin:'#b67d59',jw:1.06,nz:1.1,belly:.3,hair:'#1f1b1a',style:'short',top:'#5a6068',over:'bib',oc:'#24487a',bot:'#24487a',hat:'cap',hc:'#24487a',beard:1,shoe:'#2a211b'},
  musteri0:{face:5,skin:'#cd9873',hair:'#2b2019',style:'short',top:'#7a2f2c',bot:'#39465e',shoe:'#cfccc6',beard:1,belt:1},
  musteri1:{face:2,skin:'#e2b699',jw:.95,nz:.85,fem:1,hair:'#5a3a22',style:'bob',top:'#c98a3d',bot:'#33476a',shoe:'#efebe4'},
  musteri2:{face:8,skin:'#cf9a78',jw:1.05,nz:1.08,belly:.5,hair:'#6a625d',style:'short',top:'#6d8aa3',bot:'#5d5245',shoe:'#3a2a20',mus:1,belt:1},
  musteri3:{face:3,skin:'#d2a07f',nz:.95,fem:1,top:'#5b4a6e',bot:'#3a3340',skirt:1,hat:'scarf',hc:'#b46a78',shoe:'#231d1f'},
  yaslikadin:{face:4,skin:'#d8aa8c',ck:.8,nz:1.05,fem:1,old:1,belly:.5,top:'#8a5a5e',over:'cardigan',oc:'#6f5b78',bot:'#4a4038',skirt:1,hat:'scarf',hc:'#e6dccb',brow:'#a49a92',shoe:'#2c2422'},
  yasliadam:{face:10,skin:'#d3a183',jw:.98,nz:1.2,ck:-.6,old:1,belly:.4,hair:'#d6d3ce',style:'short',top:'#dfe3e6',over:'cardigan',oc:'#6a5a43',bot:'#4d4a48',hat:'flat',hc:'#5d5546',mus:1,shoe:'#33241b'},
  cocuk:{face:11,skin:'#e2b294',jw:.96,nz:.62,ck:1.2,kid:1,hair:'#4a2f1c',style:'short',top:'#e0aa2e',sleeve:'short',bot:'#3d5f8a',shoe:'#d9483b'},
  kardes:{face:2,skin:'#dcae90',jw:.94,nz:.82,ck:.3,fem:1,hair:'#4a2a1a',style:'bob',top:'#b8433f',bot:'#3d5a80',shoe:'#efebe4'},
  arkadas:{face:5,skin:'#cd9873',jw:1,nz:1,hair:'#2b2019',style:'short',top:'#2f4f7a',beard:1,bot:'#2f3a4d',shoe:'#e8e4dc'},
  anne:{face:1,skin:'#d6a07e',jw:1.02,ck:.4,fem:1,belly:.25,hair:'#4a2d1e',style:'bob',top:'#b5525c',over:'apron',oc:'#e9dcc4',bot:'#4c5260',skirt:1,shoe:'#6b4a3b'},
  baba:{face:8,skin:'#cf9a78',jw:1.08,nz:1.12,ck:.5,belly:.55,hair:'#6d6661',style:'short',top:'#53755f',bot:'#474238',mus:1,belt:1,shoe:'#3a2a20'},
  dede:{face:10,skin:'#d3a183',jw:.95,nz:1.22,ck:-1,old:1,belly:.35,hair:'#e6e4e0',style:'bald',top:'#e8e3d6',over:'vest',oc:'#5a4a3a',bot:'#514b47',hat:'takke',mus:1,beard:1,glass:1,shoe:'#2c211b'}};
const ALIAS={cashier:'kasiyer',baker:'firinci',teaman:'cayci',waiter:'cayci',mechanic:'usta',customer:'musteri',oldwoman:'yaslikadin',oldman:'yasliadam',child:'cocuk',kid:'cocuk',mother:'anne',mom:'anne',father:'baba',dad:'baba',grandpa:'dede',florist:'musteri1',pharmacist:'kasiyer',cicekci:'musteri1',eczaci:'kasiyer',kedi:'cat',kopek:'dog'};
const fold=(p,k)=>Math.sin(p.y*46+p.x*31+Math.sin(p.z*37+p.y*19)*1.6)*k,cloth=(c,k=.1)=>p=>c.clone().multiplyScalar(1+fold(p,k)-.16*gs(p.y-.93,.05));
const pal=o=>{const skin=C(o.skin||SK[(o.top.charCodeAt(1)+o.top.charCodeAt(3))%3]);return{f:o.fem?1:0,skin,dark:mix(skin,C('#6b2f20'),.35),top:C(o.top),hair:C(o.hair||'#3a2a20'),brow:C(o.brow||o.hair||'#3a2a20'),blk:C('#17130f'),aged:o.old?1:0,fold,cloth}};
function human(o){
  const b=new Body();b.uf=uvCloth;const B=o.belly||0,{f,skin,dark,top,hair,brow,blk,aged,fold,cloth}=pal(o),bot=C(o.bot),oc=C(o.oc||o.top);
  // kumaş: kıvrım çukurları koyu, sırtları açık
  const wT=p=>{const t=sm(.98,1.2,p.y);return[[0,1-t],[1,t]]},wA=s=>p=>{const[u,l,h]=s>0?[3,4,11]:[5,6,12],a=sm(1.45,1.34,p.y)*sm(.1,.155,Math.abs(p.x)),e=sm(1.18,1.11,p.y),q=sm(.91,.88,p.y);return[[1,1-a],[u,a*(1-e)],[l,a*e*(1-q)],[h,a*e*q]]},wL=s=>p=>{const[u,l,h]=s>0?[7,8,13]:[9,10,14],a=sm(.99,.87,p.y),e=sm(.55,.45,p.y),q=sm(.12,.06,p.y);return[[0,1-a],[u,a*(1-e)],[l,a*e*(1-q)],[h,a*e*q]]};
  const TK=[[.872,.171,.18,.124,.133],[.95,.168,.173,.122,.127],[1.04,.154,.142,.112,.104],[1.13,.156,.138,.112,.1],[1.24,.17,.15,.12,.114],[1.32,.18,.158,.12,.114],[1.385,.18,.158,.104,.098],[1.425,.158,.138,.082,.077],[1.452,.108,.094,.066,.062],[1.47,.066,.06,.058,.054],[1.478,.056,.051,.052,.049]].map(k=>[k[0],0,.004+B*.035*gs(k[0]-1.05,.13)+f*.012*gs(k[0]-1.29,.07)-aged*.02*sm(1.3,1.48,k[0])-.014*sm(1.38,1.47,k[0]),lerp(k[1],k[2],f)+.01*sm(.95,.88,k[0])+B*.022*gs(k[0]-1.05,.16),lerp(k[3],k[4],f)+.012*sm(.95,.88,k[0])+B*.045*gs(k[0]-1.05,.14)]);
  const chestF=(a,h,si,co)=>(f?.022*gs(a-1.285,.05)*gs(Math.abs(co)-.5,.3)*Math.max(0,si):0)+.0035*Math.sin(a*52+co*5)*gs(a-1.02,.12)+.002*Math.sin(h*7+a*20);
  b.tube(TK,{seg:22,sub:3,n:2.25,col:p=>cloth(o.belt&&p.y<.925?bot:top)(p),w:wT,off:chestF});
  // gövdenin üstüne oturan kat: y0..y1 arası, arc açıklığı kadar
  const at=y=>{const i=clamp(TK.findIndex(k=>k[0]>=y),1,TK.length-1),K=[TK[Math.max(0,i-2)],TK[i-1],TK[i],TK[Math.min(TK.length-1,i+1)]];let l=0,h=1;for(let q=0;q<14;q++){const t=(l+h)/2;crom(K,t)[0]<y?l=t:h=t}return crom(K,l)},HP=Math.PI/2,ful=()=>[0,6.2832],shell=(y0,y1,d,c,arc=ful,seg=26,n=8)=>b.tube(Array.from({length:n+1},(_,i)=>at(lerp(y0,y1,i/n))),{seg,sub:1,n:2.25,col:typeof c==='function'?c:cloth(c,.07),w:wT,arc,off:(a,h,si,co)=>chestF(a,h,si,co)+(a<y0+.002||a>y1-.002?.003:d)});
  // yaka
const sh1=!f&&!o.kid;if(sh1){b.tube([[1.466,0,-.014,.0555,.0555],[1.488,0,-.016,.0545,.0545],[1.4945,0,-.0155,.057,.0575],[1.488,0,-.0145,.063,.064],[1.4695,0,-.012,.077,.0725],[1.4515,0,-.0095,.09,.0815]],{seg:26,sub:1,col:mix(top,C('#fff'),.04),w:1,ed:0,arc:a=>{const g=.14+.32*sm(1.49,1.452,a);return[HP+g,HP+6.2832-g]}});
    shell(.9,1.452,.0035,top.clone().multiplyScalar(1.05),()=>[HP-.13,HP+.13],4,12);shell(1.245,1.33,.005,mix(top,blk,.06),()=>[HP-.86,HP-.4],7,4);shell(1.315,1.333,.007,mix(top,blk,.2),()=>[HP-.87,HP-.39],7,2)}
  else b.tube([[1.4565,0,-.012,.089,.066],[1.464,0,-.013,.08,.0645],[1.474,0,-.0135,.066,.0605],[1.4805,0,-.014,.056,.054],[1.479,0,-.014,.05,.049]],{seg:24,sub:1,col:mix(top,C('#fff'),.14),w:1});
  if(!o.over&&!f&&!o.kid||o.over==='vest'||o.over==='cardigan')for(let i=0;i<5;i++){const y=1.4-i*.085;if(y>.9)b.ball(0,y,at(y)[2]+at(y)[4]+chestF(y,HP,1,0)+.0005,.0055,.0055,.003,mix(top,blk,.45),1,6)}
  if(o.over==='vest'||o.over==='cardigan'){const ve=o.over==='vest',op=a=>(ve?.05:.16)+.62*sm(ve?1.16:1.22,1.46,a);shell(ve?.86:.83,1.455,.0095,oc,a=>[HP+op(a),HP+6.2832-op(a)],34,14);shell(ve?.86:.83,1.455,.0125,mix(oc,blk,.3),a=>[HP+op(a),HP+op(a)+.09],4,14);shell(ve?.86:.83,1.455,.0125,mix(oc,blk,.3),a=>[HP-op(a)-.09,HP-op(a)],4,14)}
  const straps=(y,w)=>{for(const s of[1,-1]){shell(y,1.445,.013,oc,a=>{const q=HP-s*lerp(.62,.75,sm(1.3,1.44,a));return[q-w,q+w]},5,5);shell(1.0,1.445,.013,oc,a=>{const q=-HP+s*lerp(.12,.7,sm(1.05,1.44,a));return[q-w,q+w]},5,8)}};
  if(o.over==='bib'){shell(.86,1.13,.011,oc);shell(1.1,1.34,.012,oc,a=>{const q=.95-.25*sm(1.15,1.33,a);return[HP-q,HP+q]},16,5);straps(1.3,.13);shell(1.2,1.29,.016,mix(oc,blk,.22),()=>[HP-.34,HP+.34],8,3);for(const s of[1,-1])b.ball(s*.088,1.322,at(1.32)[2]+at(1.32)[4]*.86+.013,.012,.012,.006,'#c9b37a',1,8)}
  if(o.over==='apron'){shell(.95,1.33,.012,oc,a=>{const q=lerp(1.5,.68,sm(1.03,1.2,a));return[HP-q,HP+q]},20,8);straps(1.31,.1);shell(1.025,1.05,.015,mix(oc,blk,.15));
    b.tube([[.55,0,.02,.187,.157],[.56,0,.02,.19,.16],[.7,0,.02,.188,.156],[.85,0,.012+B*.012,.186+B*.008,.146+B*.018],[.97,0,.008+B*.028,.178+B*.02,.132+B*.04],[1.03,0,.004+B*.034,.166+B*.022,.124+B*.045]],{seg:24,sub:2,n:2.3,col:cloth(oc,.09),arc:()=>[HP-1.35,HP+1.35],w:p=>{const a=sm(.99,.86,p.y)*.9,s=sm(-.12,.12,p.x);return[[0,1-a],[7,a*s],[9,a*(1-s)]]},off:(a,h)=>.004*Math.sin(h*11)+(o.skirt?.03*sm(.95,.6,a)+.006:0)})}
  if(o.belt){shell(.918,.956,.008,C('#2a1d15'),ful,22,3);b.ball(0,.937,at(.937)[2]+at(.937)[4]+.008,.02,.015,.005,'#c4bda8',0,8)}
  // kollar, eller
  for(const s of[1,-1]){const sh=o.sleeve==='short',yE=sh?1.2:.9,r=k=>k*(f?.88:1),A=[[1.436,.135,-.012,.018,.026],[1.427,.149,-.012,.031,.039],[1.402,.163,-.011,.044,.05],[1.36,.176,-.012,.05,.055],[1.3,.19,-.014,.05,.053],[1.24,.202,-.016,.047,.05],[1.145,.212,-.018,.043,.046],[1.05,.219,-.004,.043,.044],[.96,.226,.016,.037,.038],[.9,.23,.029,.034,.035]].map(k=>[k[0],k[1]*s*(f?.95:1),k[2],r(k[3]),r(k[4])]);
    b.tube(sh?A.filter(k=>k[0]>yE).concat([[1.195,.206*s,-.017,r(.054),r(.057)],[1.19,.206*s,-.017,r(.045),r(.047)]]):A.concat([[.893,.2305*s,.031,.03,.03]]),{seg:12,sub:2,col:cloth(top,.11),w:wA(s),off:(a,h)=>.0035*Math.sin(a*70+Math.sin(h)*2.2)*(gs(a-1.14,.07)+.8*gs(a-.93,.04)+.5*gs(a-1.38,.05))});
    b.tube([[1.24,.2*s,-.016,r(.04),r(.043)],[1.15,.21*s,-.018,r(.036),r(.039)],[1.06,.217*s,-.003,r(.037),r(.038)],[.97,.225*s,.014,r(.029),r(.031)],[.9,.23*s,.029,r(.021),r(.027)],[.875,.232*s,.034,.018,.03],[.845,.234*s,.038,.017,.039],[.815,.235*s,.041,.0155,.04],[.8,.235*s,.042,.011,.036]].filter(k=>sh||k[0]<.95),{seg:10,sub:2,col:p=>mix(skin,dark,.15+.2*gs(p.y-.81,.02)),w:wA(s)});
    const F=LOD>.6?[[-.026,.055],[-.009,.066],[.009,.07],[.026,.064]]:[[0,.066]];for(const[q,l]of F){const z=.042+q,k=F.length<2?3.6:1,h=.0085;b.tube([[.812,.235*s,z,h,h*k],[.8-l*.35,.236*s,z+.001,h,h*k],[.8-l*.7,.231*s,z+.005,h*.9,h*k*.95],[.8-l,.222*s,z+.009,h*.72,h*k*.8],[.797-l,.221*s,z+.009,.002,.002*k]],{seg:7,sub:1,col:p=>mix(skin,dark,.12+.3*gs(p.y-.8,.008)),w:s>0?11:12})}
    b.tube([[.868,.229*s,.056,.012,.012],[.84,.224*s,.078,.011,.011],[.812,.22*s,.09,.0095,.0095],[.79,.219*s,.094,.007,.007],[.787,.219*s,.094,.002,.002]],{seg:7,sub:1,col:mix(skin,dark,.15),w:s>0?11:12});
    if(!sh)b.tube([[.945,.2275*s,.02,r(.0385),r(.0405)],[.94,.2275*s,.021,r(.041),r(.043)],[.905,.2305*s,.0285,r(.0385),r(.04)],[.897,.231*s,.03,r(.033),r(.034)]],{seg:12,sub:1,col:mix(top,blk,.1),w:wA(s)});
    // bacak
    const L=[[.985,.05,0,.05,.07],[.95,.075,-.004,.082,.1],[.87,.086,-.004,.086,.1],[.75,.09,0,.08,.086],[.62,.092,.004,.069,.074],[.5,.093,.008,.06,.064],[.4,.094,-.004,.06,.066],[.28,.095,-.01,.056,.06],[.14,.095,-.008,.054,.06],[.075,.095,-.004,.056,.066],[.068,.095,-.004,.045,.055]].map(k=>[k[0],k[1]*s,k[2],k[3],k[4]]);
    if(!o.skirt)b.tube(L,{seg:14,sub:2,n:2.15,col:p=>cloth(bot,.09)(p).multiplyScalar(1-.12*gs(p.y-.5,.03)*(p.z<0?1:0)),w:wL(s),off:(a,h)=>.004*Math.sin(a*62+Math.sin(h)*2.4)*(gs(a-.5,.08)+gs(a-.13,.07)+.6*gs(a-.9,.05))});
    else b.tube(L.filter(k=>k[0]<.6).map(k=>[k[0],k[1],k[2],k[3]*.72,k[4]*.72]),{seg:10,col:mix(skin,C('#3a2c28'),.7),w:wL(s)});
    const sc=C(o.shoe),X=.096*s;b.tube([[-.082,X,.045,.012,.02],[-.075,X,.05,.03,.043],[-.04,X,.055,.037,.05],[.02,X,.05,.037,.047],[.08,X,.04,.044,.036],[.13,X,.034,.043,.029],[.165,X,.03,.03,.022],[.178,X,.028,.01,.01]],{ax:'z',seg:12,col:p=>p.y<.02?C('#1c1917'):sc.clone().multiplyScalar(1-.25*gs(p.z-.07,.02)),w:s>0?13:14});
    b.tube([[-.085,X,.011,.02,.011],[-.07,X,.012,.036,.012],[.02,X,.012,.037,.012],[.09,X,.012,.048,.012],[.15,X,.012,.04,.012],[.184,X,.013,.012,.011]],{ax:'z',seg:12,sub:1,n:4,col:'#1c1917',w:s>0?13:14})}
  if(o.skirt)b.tube([[.985,0,.004,.12,.09],[.96,0,.004+B*.01,.165+B*.012,.12+B*.02],[.86,0,-.002,.186,.142],[.7,0,.002,.198,.158],[.5,0,.006,.212,.172],[.3,0,.006,.226,.184],[.24,0,.006,.23,.188],[.236,0,.006,.2,.16]],{seg:32,sub:2,col:p=>cloth(bot,.05)(p).multiplyScalar(1+.14*Math.sin(Math.atan2(p.z,p.x)*11)*sm(.95,.6,p.y)),w:p=>{const a=sm(.98,.82,p.y),e=sm(.58,.42,p.y),s=sm(-.09,.09,p.x);return[[0,1-a],[7,a*(1-e)*s],[9,a*(1-e)*(1-s)]].concat(a*e>.001?[[p.x>0?8:10,a*e]]:[])},off:(a,h)=>.011*Math.sin(h*11)*sm(.92,.5,a)});
  b.uf=null;return headPart(b,o,{f,skin,dark,hair,brow,blk,aged,top,cloth})}
// --- boyun, yüz, saç, başlık
// yüz kabartısı (m): kaş kemiği, göz çukuru ve küresi, burun, elmacık, dudak, çene
const relief=(x,y,o)=>{const A=Math.abs(x),f=o.fem||o.kid?1:0,nz=o.nz||(f?.9:1),tip=o.kid?1.614:1.6135,k=o.ck||0,
  br=y>tip?lerp(.0225,.003,Math.min(1,((y-tip)/.05))**.85)*sm(1.682,1.655,y):.0225*sm(1.5985+A*.35,tip+A*.15,y),w=lerp(.0092,.006,sm(tip,1.65,y));
  return nz*br*Math.exp(-((A/w)**2))+nz*.0088*gs(A-.0112,.0052)*gs(y-1.6085,.0062)
  -.0085*gs(A-.031,.0165)*gs(y-1.6455,.0125)-.0035*gs(A-.016,.007)*gs(y-1.648,.011)+(FLAT?0:.0046*gs(A-.031,.0115)*gs(y-1.643,.0078))
  +(f?.0012:.0036)*gs(y-1.668,.008)*gs(A-.024,.021)+(.0032+k*.0014)*gs(A-.043,.015)*gs(y-1.622,.013)+k*.002*gs(A-.036,.016)*gs(y-1.592,.016)-.003*gs(A-.066,.012)*gs(y-1.672,.02)
  +.004*gs(x,.026)*gs(y-1.582,.017)+(f?.0052:.0042)*gs(y-1.5825,.0042)*gs(x,.017)+(f?.0062:.005)*gs(y-1.5722,.0046)*gs(x,.0145)-.0032*gs(y-1.5775,.0017)*gs(x,.021)-.001*gs(x,.003)*gs(y-1.592,.006)
  -.0035*gs(y-1.561,.0055)*gs(x,.015)+(f?.0045:.0065)*gs(x,.017)*gs(y-1.546,.011)-(o.old?.0022*gs(A-.031-(1.6-y)*.18,.005)*gs(y-1.594,.018)+.002*gs(A-.045,.012)*gs(y-1.6,.014):0)};
function headPart(b,o,{f,skin,dark,hair,brow,blk,aged,top,cloth}){
  const jw=o.jw||(f?.95:1),front=(x,y)=>face(x,y)+relief(x,y,o),fu=o.face%4/4,fv=1-(o.face>>2)/3,tex=!FLAT&&o.face!==undefined;
  b.tube([[1.42,0,-.018,.075,.06],[1.47,0,-.018,.053,.053],[1.51,0,-.015,.048,.051],[1.56,0,-.014,.049,.054],[1.6,0,-.014,.046,.05]],{seg:18,col:p=>mix(skin,dark,.08+.3*sm(1.5,1.54,p.y)*sm(-.02,.03,p.z)),w:p=>{const t=sm(1.48,1.55,p.y);return[[1,1-t],[2,t]]},
    off:(a,h,si,co)=>(f||o.kid?.001:.005)*gs(co,.2)*Math.max(0,si)*gs(a-1.492,.012)+.003*gs(Math.abs(co)-lerp(.75,.3,sm(1.55,1.46,a)),.13)*Math.max(0,si)});
  const jaw=o.beard?p=>sm(1.6,1.575,p.y+(Math.abs(p.x)>.045?-.05:0))*sm(-.01,.02,p.z)*(1-gs(p.x,.024)*gs(p.y-1.579,.011)):()=>0;
  // yüz yüzeyi: burun ve göz çevresinde sık, ensede seyrek ağ
  {const nf=Math.round(42*LOD),nb=Math.round(14*LOD),nr=Math.round(50*LOD),R=[],W=[];
    for(let i=0;i<=nr;i++)R.push(lerp(1.5245,1.722,i/nr));for(const y of LOD>.6?[1.73,1.738,1.744,1.749,1.752,1.753]:[1.738,1.75,1.753])R.push(y);
    const base=mix(skin,dark,.04),bone=p=>{const t=sm(1.579,1.5755,p.y)*sm(-.02,.045,p.z);return t>.001?[[2,1-t],[16,t]]:[[2,1]]};
    const col=p=>{const fr=sm(.02,.06,p.z),A=Math.abs(p.x);let c=base;
      if(!tex){c=mix(c,dark,fr*(.32*gs(A-.031,.02)*gs(p.y-1.645,.013)+.2*gs(A-.043,.018)*gs(p.y-1.605,.02)+aged*.12*(.5+.5*Math.sin(p.y*420))*sm(1.67,1.69,p.y)));if(!o.fem&&!o.kid&&!o.beard)c=mix(c,C('#6f6660'),.13*sm(1.6,1.57,p.y)*fr);return mix(c,brow,.86*jaw(p))}
      if(!f&&!o.kid)c=mix(c,mix(skin,brow,.5),(o.beard?1.35:.42)*sm(1.578,1.56,p.y-.55*Math.max(0,A-.048)*1.4)*sm(-.03,.0,p.z));return c};
    b.uf=tex?p=>p.z>.004?[fu+clamp((p.x+.1)/.2,.004,.996)/4,fv-clamp((1.72-p.y)/.2,.004,.996)/3]:[0,0]:null;
    for(const y of R){const k=headRow(y),r=[],lo=sm(1.6,1.53,y);for(let i=0;i<nf+nb;i++){let h;if(i<nf){const s=1-2*i/(nf-1);h=Math.PI/2-(Math.PI/2)*(.36*s+.64*s**3)}else h=Math.PI*(1+(i-nf+1)/(nb+1));
        const co=Math.cos(h),si=Math.sin(h),x=co*k[3]*lerp(1,jw*(1+(o.ck||0)*.02),lo),fz=sm(0,.35,si),z=k[2]+k[4]*si+relief(co*k[3],y,o)*fz,p=V(x,y+lo*.045*sm(.55,-.5,si),z);if(o.hat==='scarf'){const e=1-.13*Math.max(sm(.98,1.12,Math.hypot(x/.0665,(y-1.6175)/.083)),sm(.35,0,si));p.x*=e;p.z*=e;p.y=1.632+(p.y-1.632)*(y>1.65?e:1)}
        r.push(b.vert(p,col(p),bone(p)))}W.push(r)}
    const n=nf+nb;for(let r=0;r<W.length-1;r++)for(let k=0;k<n;k++){const q=(k+1)%n;b.i.push(W[r][k],W[r+1][k],W[r+1][q],W[r][k],W[r+1][q],W[r][q])}
    b.uf=null;const o2=b.vert(V(0,1.7535,-.012),base,[[2,1]]),l=W.at(-1);for(let k=0;k<n;k++)b.i.push(o2,l[(k+1)%n],l[k])}
  for(const s of[1,-1]){const ex=.031*s,ez=face(.031,1.643)-.0135;
    if(tex){ // göz kapağı: yüzeyin 2,5 mm ardında bekler, göz kırpınca (kemik 15) öne çıkar
      const nu=8,nv=5,q=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu*2-1,v=j/nv*2-1,x=.031+u*.0168,y=1.6433+u*.0008+(v>0?.0082:.0062)*v*(1-.75*u*u),e=v<-.7;q.push(b.vert(V(x*s,y,front(x,y)-.0026-.001*u*u),e?mix(skin,blk,.75):mix(skin,dark,.28+.14*gs(v-.95,.3)),[[15,1]]))}
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=q[i*(nv+1)+j],c=q[i*(nv+1)+j+1],d=q[(i+1)*(nv+1)+j],e=q[(i+1)*(nv+1)+j+1];s>0?b.i.push(a,d,e,a,e,c):b.i.push(a,e,d,a,c,e)}}
    else{b.ball(ex,1.643,ez,.0125,.0105,.0125,'#e9e4dc',15,12);b.ball(ex*.985,1.643,ez+.0085,.0058,.0058,.0048,o.kid?'#5a3a1e':['#3a2413','#4a3319','#4d5a48'][(o.top.charCodeAt(2))%3],15,10);b.ball(ex*.985,1.643,ez+.0112,.0029,.0029,.0026,'#0b0807',15,8);
      for(const[dy,r,c]of[[.0085,.0034,mix(skin,dark,.45)],[-.0085,.0027,mix(skin,dark,.25)]])b.tube([-1,-.5,0,.5,1].map(t=>[ex+t*.0165,1.643+dy*(1-.75*t*t),ez+.0125-.0055*t*t,r*(1-.5*t*t),r*(1-.4*t*t)]),{ax:'x',seg:6,sub:1,col:c,w:2});
      b.tube([[.0145,1.6625,1],[.024,1.6668,1.25],[.036,1.6678,1.1],[.047,1.6628,.5]].map(([x,y,k])=>[x*s,y-(o.old?.001:0),front(x,y)+.0004,(f?.0021:.0035)*k,.0032]),{ax:'x',seg:7,sub:2,col:mix(brow,skin,.12),w:2})}
    // kulak: kenarı kıvrık çanak, altta meme
    if(o.hat!=='scarf')b.tube([[.0655,1.629,.004,.017,.009],[.0735,1.63,-.001,.0255,.0135],[.0795,1.6315,-.005,.0305,.0165],[.0815,1.632,-.0065,.029,.0155],[.0805,1.632,-.006,.0245,.012],[.0765,1.63,-.002,.0165,.0075],[.0745,1.628,0,.008,.004],[.0742,1.628,0,.002,.001]].map(k=>[k[0]*s,...k.slice(1)]),{ax:'x',seg:18,sub:2,col:p=>mix(skin,C('#8a3a28'),.14+.3*sm(.0785,.075,Math.abs(p.x))*gs(p.y-1.63,.02)),w:2,off:(a,h,si,co)=>-.004*sm(-.3,-1,co)*sm(.07,.078,Math.abs(a))});
    if(o.glass)b.add(new T.TorusGeometry(.0195,.0014,5,20),ex*1.05,1.641,ez+.023,'#3b3633',2).tube([[-.02,ex*1.05+.0195*s+.022*s,1.647,.0014,.0014],[.05,ex*1.05+.0195*s+.012*s,1.648,.0014,.0014],[ez+.022,ex*1.05+.0195*s,1.647,.0014,.0014]],{ax:'z',seg:5,sub:1,col:'#3b3633',w:2})}
  if(o.glass)b.tube([-.013,0,.013].map(x=>[x,1.645+(x?0:.003),front(0,1.648)+(x?.0015:.002),.0013,.0013]),{ax:'x',seg:5,sub:1,col:'#3b3633',w:2});
  if(!tex){const lip=mix(skin,C(f?'#a3423f':'#94503f'),f?.62:.42);for(const[y,r,k]of[[1.5815,.0035,0],[1.5745,.0045,1]])b.tube([-1,-.5,0,.5,1].map(t=>[t*.0225,y+(k?-.0005:.0008*Math.abs(t))+(1-k)*-.001*gs(t,.2)+.0022*t*t*(k?1.8:.2),front(t*.0225,y)-.0012,r*(1-.75*t*t),.0036*(1-.6*t*t)]),{ax:'x',seg:7,sub:2,col:mix(lip,blk,k?0:.12),w:2});
    b.tube([-1,0,1].map(t=>[t*.021,1.578+.0012*t*t,front(t*.021,1.578)+.0022,.0009,.0015]),{ax:'x',seg:5,sub:2,col:mix(lip,blk,.6),w:2})}
  if(o.mus){b.uf=p=>[2+clamp((p.x+.05)*4,.001,.99),p.y];b.tube([-1,-.6,-.2,0,.2,.6,1].map(t=>[t*.03,1.5915-.0085*t*t,front(t*.03,1.591)+.0002,.0058*(1-.6*t*t)*(t?1:.75),.0052*(1-.55*t*t)]),{ax:'x',seg:12,sub:4,col:p=>brow.clone().multiplyScalar(.95+.12*Math.sin(p.x*900)),w:2});b.uf=null}
  // saç: baş yüzeyinin dışına taşan kabuk; saç çizgisinin altı içeri gömülür
  const line=(si)=>si>0?lerp(1.632,1.713,sm(.15,.8,si)):lerp(1.632,1.556,sm(0,.45,-si));
  if(o.hair&&o.hat!=='scarf'){b.uf=uvHair;const bald=o.style==='bald'||!!o.hat,th=o.style==='short'||bald?.0085:.013;{const nk=Math.round(44*LOD),nj=Math.round(20*LOD),W=[],short=o.style==='short'||bald;for(let j=0;j<=nj;j++){const r=[],t=j/nj;for(let i=0;i<nk;i++){const h=i/nk*6.2832+Math.PI/2,si=Math.sin(h),co=Math.cos(h),l=line(si)+(short?.0025*Math.sin(h*9+1)+.004*gs(Math.abs(co)-.42,.12)*sm(0,.4,si):0),y=lerp(l-.002,bald?1.7:1.7528,t),K=headRow(y),x=K[3]*co,part=short?0:.005*gs(x,.005)*sm(-.6,0,si);
          const d=lerp(-.0015,th+.0016*Math.sin(h*15+y*70)+(bald?0:short?.006*sm(1.69,1.75,y)*(1+.5*si)+.003*Math.sin(h*5+y*40)*sm(1.68,1.74,y):.003*sm(1.69,1.75,y))-part,sm(0,short?.16:.09,t))-(bald?.006*sm(.8,1,t):0),q=V((K[3]+d)*co,y+d*.95*sm(1.69,1.753,y),K[2]+(K[4]+d)*si);
          r.push(b.vert(q,hair.clone().multiplyScalar(1+.12*Math.sin(h*23+y*60)+.1*sm(1.68,1.75,y)-.25*sm(.14,0,t)),[[2,1]]))}W.push(r)}
      for(let j=0;j<nj;j++)for(let k=0;k<nk;k++){const q=(k+1)%nk;b.i.push(W[j][k],W[j+1][k],W[j+1][q],W[j][k],W[j+1][q],W[j][q])}if(!bald){const m=b.vert(V(0,1.753+th+.008,-.012),hair,[[2,1]]);for(let k=0;k<nk;k++)b.i.push(m,W[nj][(k+1)%nk],W[nj][k])}}
    if(o.style==='bun')b.ball(0,1.768,-.062,.043,.036,.043,p=>hair.clone().multiplyScalar(1+.2*Math.sin(p.x*190+p.y*120)),2,14);
    if(o.style==='bob')b.tube([[1.43,0,-.045,.055,.028],[1.45,0,-.04,.085,.05],[1.52,0,-.032,.093,.066],[1.6,0,-.026,.09,.078],[1.67,0,-.022,.082,.082],[1.71,0,-.02,.06,.065]],{seg:26,sub:3,col:p=>hair.clone().multiplyScalar(1+.2*Math.sin(Math.atan2(p.z,p.x)*24)),w:p=>[[2,sm(1.4,1.55,p.y)+.3],[1,.3*sm(1.55,1.42,p.y)]],off:(a,h,si)=>-.02*sm(.55,.8,si)+.003*Math.sin(h*13)});b.uf=null}
  b.uf=uvCloth;const hc=C(o.hc||'#e9e4d8');
  if(o.hat==='scarf'){const pat=p=>hc.clone().multiplyScalar(1+.05*Math.sin(p.y*85+Math.abs(p.x)*70)),nk=Math.round(48*LOD),nj=Math.round(26*LOD),W=[];
    for(let j=0;j<=nj;j++){const r=[],t=(j/nj)**1.4;for(let i=0;i<nk;i++){const h=i/nk*6.2832,co=Math.cos(h),si=Math.sin(h),ex=.0665*co*(1-.1*Math.max(0,-si)),ey=1.6175+(si>0?.083:.0835)*si,e=V(ex,ey,Math.max(.006,face(ex*.94,Math.max(1.528,ey)))+.0015),
          t0=Math.acos(clamp((e.z+.006)/.108*.86,-1,1)),th=lerp(t0,3.14,t),fo=1+.022*Math.sin(h*3+th*7+(co>0?0:1.5))*sm(.05,.2,t)*sm(1,.8,t),q=V(.0895*Math.sin(th)*co*fo,1.632+.138*Math.sin(th)*si*(si<0?1.04:1)*fo,-.006+.11*Math.cos(th)*fo),p=e.lerp(q,sm(0,.3,t));p.z+=.007*sm(0,.03,t)*sm(.3,.05,t);
          r.push(b.vert(p,pat(p).multiplyScalar(1-.3*sm(.03,0,t)),[[2,1]]))}W.push(r)}
    for(let j=0;j<nj;j++)for(let k=0;k<nk;k++){const q=(k+1)%nk;b.i.push(W[j][k],W[j+1][k],W[j+1][q],W[j][k],W[j+1][q],W[j][q])}
    b.tube([[1.375,0,-.008,.168,.122],[1.38,0,-.008,.17,.124],[1.42,0,-.006,.15,.114],[1.455,0,-.002,.108,.096],[1.49,0,.002,.082,.084],[1.53,0,.004,.074,.078],[1.575,0,-.012,.07,.07]],{seg:40,sub:4,col:p=>pat(p).multiplyScalar(1+.12*Math.sin(p.y*150+Math.abs(p.x)*60)),w:p=>{const t=sm(1.45,1.53,p.y);return[[1,1-t],[2,t]]},off:(a,h,si,co)=>.004*Math.sin(a*150+Math.abs(co)*9)*sm(1.38,1.41,a)+.003*Math.sin(h*7)})}
  if(o.hat==='baker')b.tube([[1.69,0,-.008,.079,.1],[1.7,0,-.008,.083,.104],[1.735,0,-.01,.082,.103],[1.745,0,-.01,.088,.108],[1.79,0,-.014,.105,.12],[1.825,0,-.016,.095,.108],[1.845,0,-.016,.05,.06],[1.85,0,-.016,.01,.01]],{seg:30,col:cloth(C('#f8f6f0'),.05),w:2,off:(a,h)=>.004*Math.sin(h*12)*sm(1.74,1.78,a)});
  if(o.hat==='takke')b.tube([[1.695,0,-.01,.078,.098],[1.7,0,-.01,.08,.1],[1.735,0,-.012,.076,.094],[1.76,0,-.013,.05,.062],[1.767,0,-.013,.01,.012]],{seg:24,col:p=>hc.clone().multiplyScalar(.95+.08*Math.sin(Math.atan2(p.z,p.x)*30)*Math.sin(p.y*300)),w:2});
  if(o.hat==='cap'||o.hat==='flat'){const F=o.hat==='flat';b.tube(F?[[1.69,0,-.008,.081,.103],[1.705,0,-.006,.088,.112],[1.735,0,0,.097,.125],[1.758,0,-.006,.08,.1],[1.768,0,-.012,.035,.045],[1.77,0,-.012,.006,.008]]:[[1.685,0,-.008,.081,.103],[1.7,0,-.008,.083,.105],[1.74,0,-.012,.074,.092],[1.77,0,-.014,.045,.057],[1.779,0,-.014,.008,.01]],{seg:26,sub:3,col:cloth(hc,.05),w:2});
    b.tube([[.05,0,1.704,.07,.007],[.09,0,1.706,.07,.006],[F?.115:.125,0,1.702,.058,.005],[F?.13:.15,0,1.697,.03,.003]],{ax:'z',seg:14,col:mix(hc,blk,.2),w:2})}
  return b}
// yalnız baş ve boyun (js/riders.js için): k sıra no ya da kind adı; başlangıç noktası baş kemiği (ense altı), +z ileri, metre. Köşe rengi, normal ve uv taşır; malzemesi faceMat(). Dokusuz (Geo'ya katılacak) kullanım için flat=true
export const HEADS=Object.keys(KINDS);const hg=new Map();
export function headGeo(k=0,lod=1,flat=false){const n=typeof k==='number'?HEADS[k%HEADS.length]:k,q=n+lod+flat;if(!hg.has(q)){const l=LOD,F=FLAT;LOD=lod;FLAT=flat||!faceTex;const g=headPart(new Body(),KINDS[n],pal(KINDS[n])).build();g.translate(0,-1.525,.012);LOD=l;FLAT=F;hg.set(q,g)}return hg.get(q)}
// --- kedi ve köpek (köpek ölçüsünde kurulur, kedi küçültülür)
const PB=[['hip',-1,0,.45,-.2],['chest',0,0,.45,.14],['head',1,0,.56,.27],['fl',1,.065,.4,.18],['fl2',3,.066,.21,.17],['fr',1,-.065,.4,.18],['fr2',5,-.066,.21,.17],['hl',0,.07,.41,-.22],['hl2',7,.075,.22,-.2],['hr',0,-.07,.41,-.22],['hr2',9,-.075,.22,-.2],['t1',0,0,.5,-.31],['t2',11,0,.53,-.42],['t3',12,0,.57,-.53]];
function pet(cat){
  const b=new Body(),A=C(cat?'#c98a4a':'#b98d5e'),W=C('#efe6d8'),D=C(cat?'#8a5426':'#6d4a2e'),k=cat?.88:1;
  const fur=p=>{let c=mix(A,D,cat?.75*sm(.35,.8,Math.sin(p.z*62+Math.sin(p.y*22)))*sm(.3,.42,p.y):.55*sm(.46,.57,p.y)*sm(.3,-.1,p.z));c=mix(c,W,Math.max(sm(.37,.33,p.y)*(p.y>.2?.9:0),sm(.09,.05,p.y)*(cat||p.x>0?1:0)));return c.multiplyScalar(1+.09*Math.sin(p.z*210+p.y*160)*Math.sin(p.x*190))};
  const wb=p=>{const t=sm(-.12,.1,p.z),q=sm(.24,.32,p.z)*sm(.48,.58,p.y);return[[0,1-t],[1,t*(1-q)],[2,t*q]]};
  b.tube([[-.335,0,.455,.02,.03],[-.315,0,.45,.055,.07],[-.24,0,.445,.082*k,.098*k],[-.1,0,.44,.08*k,.088*k],[.04,0,.43,.092*k,.112*k],[.16,0,.435,.094*k,.126*k],[.24,0,.465,.076*k,.112*k],[.3,0,.54,.058,.08],[.35,0,.6,.05,.06],[.38,0,.63,.03,.04]],{ax:'z',seg:18,sub:3,col:fur,w:wb,off:(a,h)=>.003*Math.sin(h*9+a*60)});
  for(const s of[1,-1]){const wl=(u,l)=>p=>{const a=sm(.44,.34,p.y),e=sm(.25,.17,p.y);return[[u<7?1:0,1-a],[u,a*(1-e)],[l,a*e]]},P=(x,z)=>b.tube([[-.03+z,x,.022,.014,.014],[-.01+z,x,.024,.026,.024],[.03+z,x,.021,.03,.021],[.055+z,x,.016,.02,.014]],{ax:'z',seg:10,col:cat||s>0?W:A,w:s>0?(z>0?4:8):(z>0?6:10)});
    b.tube([[.47,.05*s,.165,.035,.05],[.4,.066*s,.18,.036,.055],[.3,.067*s,.175,.027,.036],[.21,.066*s,.168,.021,.025],[.1,.066*s,.172,.017,.019],[.03,.066*s,.176,.018,.021]],{seg:10,sub:3,col:fur,w:wl(s>0?3:5,s>0?4:6)});P(.066*s,.18);
    b.tube([[.49,.045*s,-.21,.035,.06],[.42,.068*s,-.215,.042,.078],[.32,.074*s,-.205,.035,.058],[.22,.075*s,-.205,.023,.033],[.12,.075*s,-.232,.017,.02],[.03,.075*s,-.225,.018,.021]],{seg:10,sub:3,col:fur,w:wl(s>0?7:9,s>0?8:10)});P(.075*s,-.215);
    const e=[.031*s,cat?.695:.7,cat?.452:.437];b.ball(...e,.0125,.0125,.009,cat?'#9fae3c':'#3b2210',2,10).ball(e[0]*1.02,e[1],e[2]+.0065,cat?.0032:.006,cat?.009:.006,.004,'#0b0807',2,8);
    if(cat)b.tube([[.72,.038*s,.385,.027,.014],[.75,.045*s,.385,.018,.009],[.785,.05*s,.383,.002,.002]],{seg:8,col:p=>p.z>.387?C('#d9a291'):A,w:2});
    else b.tube([[.735,.05*s,.37,.014,.02],[.73,.066*s,.372,.013,.03],[.69,.078*s,.378,.009,.032],[.64,.082*s,.385,.007,.022],[.615,.081*s,.388,.002,.006]],{seg:10,col:D,w:2})}
  b.tube([[.31,0,.665,.025,.03],[.33,0,.675,.055,.055],[.375,0,.685,cat?.071:.065,.063],[.42,0,.68,cat?.066:.058,.055],[.45,0,.667,.045,.042],...(cat?[[.468,0,.658,.03,.027],[.478,0,.657,.01,.01]]:[[.49,0,.655,.035,.033],[.53,0,.65,.031,.028],[.555,0,.65,.018,.018],[.56,0,.65,.006,.006]])],{ax:'z',seg:18,sub:3,col:p=>mix(fur(p),W,sm(cat?.445:.43,cat?.465:.5,p.z)*sm(.7,.655,p.y+(Math.abs(p.x)<.012?-.03:0))),w:2});
  b.ball(0,cat?.668:.668,cat?.478:.557,cat?.008:.015,cat?.006:.011,.008,cat?'#c97a70':'#14100f',2,8);
  b.tube([-.012,.012].map(x=>[x,cat?.65:.637,cat?.479:.545,.0014,.002]),{ax:'x',seg:5,sub:2,col:'#33201a',w:2});
  if(!cat)b.tube([0,1].map(i=>[.345+i*.012,0,.592+i*.012,.056,.068]),{ax:'z',seg:16,sub:1,col:'#b3322b',w:p=>[[1,.4],[2,.6]]});
  const t=cat?.017:.022;b.tube([[-.29,0,.485,t*1.3,t*1.3],[-.35,0,.505,t*1.15,t*1.2],[-.42,0,.53,t*1.1,t*1.3],[-.5,0,.558,t*1.05,t*1.3],[-.58,0,.59,t*.9,t],[-.63,0,.607,t*.4,t*.5]],{ax:'z',seg:9,sub:3,col:p=>mix(fur(p),cat?D:W,sm(-.55,-.6,p.z)),w:p=>{const a=sm(-.38,-.46,p.z),c=sm(-.49,-.57,p.z);return[[11,1-a],[12,a*(1-c)],[13,a*c]]}});
  return b}
const cache=new Map(),geoOf=(k,far)=>{const l0=LOD;if(far)LOD=.5;const q=k+LOD;if(!cache.has(q))cache.set(q,(k==='cat'||k==='dog'?pet(k==='cat'):human(KINDS[k])).build());LOD=l0;return cache.get(q)};
// kaza yerindeki duran kişi (Geo içine pişer; models.js bunu dışa verir)
const sc=new Map();export function person(g,cl){const q=LOD;if(!sc.has(cl)){const F=FLAT;FLAT=true;LOD=.5;const i=[...cl].reduce((a,c)=>a+c.charCodeAt(0),0);sc.set(cl,human({hair:['#2a2320','#4a3222','#6a625d'][i%3],style:'short',top:cl,bot:['#39465e','#3a3733','#5d5245'][i%3],shoe:'#1d1a19',mus:i%2,belt:1,belly:i%4*.15,skin:SK[i%4]}).build());LOD=q;FLAT=F}
  const G=sc.get(cl),P=G.attributes.position,N=G.attributes.normal,K=G.attributes.color,v=V(),n=V();for(let j=0;j<G.index.count;j++){const i=G.index.getX(j);v.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);if(g.m){v.applyMatrix4(g.m);n.transformDirection(g.m)}g.p.push(v.x,v.y,v.z);g.n.push(n.x,n.y,n.z);g.c.push(K.getX(i),K.getY(i),K.getZ(i));g.e.push(0);g.u?.push(.5,.5)}return g}
// ince belli bardak
const glass=()=>{const b=new Body(),t=C('#a8380f'),c=C('#d9e4e2');b.tube([[0,0,0,.02,.02],[.004,0,0,.021,.021],[.02,0,0,.022,.022],[.042,0,0,.0165,.0165],[.06,0,0,.0195,.0195],[.066,0,0,.021,.021]],{seg:14,sub:2,col:p=>p.y<.005?c:t,w:0}).tube([[.0655,0,0,.0212,.0212],[.082,0,0,.0245,.0245],[.083,0,0,.0235,.0235],[.068,0,0,.019,.019]],{seg:14,sub:1,col:c,w:0});return b.build()};
// iki kemikli IK: hedef ve dirsek/diz yönü kişi uzayında; son kemik (el/ayak) q yönelimini alır
const _i=new T.Matrix4(),_t=V(),_o=V(),_d=V(),_e=V(),_k=V(),_q=new T.Quaternion(),_r=new T.Quaternion();
function ik(B,a,b,c,L2,rest2,tx,ty,tz,px,py,pz,q){const A=B[a],E=B[b];_i.copy(A.parent.matrixWorld).invert();_t.set(tx,ty,tz).applyMatrix4(_i).sub(A.position);_e.set(px,py,pz).transformDirection(_i);const L1=E.position.length(),D=clamp(_t.length(),Math.abs(L1-L2)+.01,(L1+L2)*.999);_d.copy(_t).normalize();_e.addScaledVector(_d,-_e.dot(_d));if(_e.lengthSq()<1e-6)_e.set(1,0,0).cross(_d);if(_e.lengthSq()<1e-6)_e.set(0,1,0).cross(_d);_e.normalize();
  const co=clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1);_o.copy(_d).multiplyScalar(co).addScaledVector(_e,Math.sqrt(1-co*co));_t.copy(_d).multiplyScalar(D);A.quaternion.setFromUnitVectors(_k.copy(E.position).normalize(),_o);_t.addScaledVector(_o,-L1).normalize();E.quaternion.copy(_q.copy(A.quaternion).invert()).multiply(_r.setFromUnitVectors(rest2,_t));
  if(c!==undefined&&q){A.parent.matrixWorld.decompose(_k,_r,_o);_r.multiply(A.quaternion).multiply(E.quaternion).invert();B[c].quaternion.copy(_r).multiply(q)}}
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),FL=new T.Quaternion(),QF=new T.Quaternion(),EU=new T.Euler(),WAVE=Q(0,Math.PI/2,0).multiply(Q(0,0,Math.PI));
const sk=(D,n)=>{const l=D.map(([name,,x,y,z])=>{const b=new T.Bone();b.name=name;return b});D.forEach(([,p,x,y,z],i)=>{const q=D[p];l[i].position.set(x-(q?q[2]:0),y-(q?q[3]:0),z-(q?q[4]:0));l[i].userData.p=l[i].position.clone();if(q)l[p].add(l[i])});l[0].updateMatrixWorld(true);return new T.Skeleton(l)};
const dist=(D,a,b)=>V(D[b][2]-D[a][2],D[b][3]-D[a][3],D[b][4]-D[a][4]),LEG=[dist(HB,8,13),dist(HB,10,14)],ARM=[dist(HB,4,11),dist(HB,6,12)],L2=LEG[0].length(),A2=ARM[0].length();for(const v of[...LEG,...ARM])v.normalize();
const DN=V(0,-1,0),MAX=14,FAR=90;
export class People{
  constructor(g){this.g=g;this.l=[];this.id=0;this.r=rng(77);LOD=g.opt?.gfx==='low'?.6:1;this.m=faceMat();this.cup=null;this.root=new T.Group();g.scene.add(this.root);
    for(const k of[...Object.keys(KINDS),'cat','dog']){geoOf(k);geoOf(k,1)}} // yükleme ekranında kurulur, durakta takılma olmaz
  // pose: stand|sit|wave|walk|lean|work ; len: yürüme hattı (m), seat: oturma yüksekliği, cup:false çaysız oturur
  add({x,y,z,h=0,kind='musteri',pose,len=4,seat=.45,cup=true}){
    kind=ALIAS[kind]||kind;const id=++this.id,an=kind==='cat'||kind==='dog';if(!an&&!KINDS[kind])kind='musteri'+id%4;const k=KINDS[kind],s=sk(an?PB:HB),me=new T.SkinnedMesh(geoOf(kind),this.m);me.bindMode='detached';me.bind(s,new T.Matrix4());me.boundingSphere=new T.Sphere(V(0,.85,0),1.25);me.castShadow=me.receiveShadow=true;
    const G=new T.Group(),sz=an?(kind==='cat'?.56:.98):k.kid?.69:(k.fem?.94:1)*(k.old?.96:1)*(.98+this.r()*.045);G.add(me);G.scale.setScalar(sz);G.position.set(x,y,z);G.rotation.y=h;G.visible=false;this.root.add(G);
    const p={id,kind,k,an,G,me,hi3:me.geometry,lo3:geoOf(kind,1),s,B:s.bones,x,y,z,h,sz,pose:pose||(kind==='cat'?'sit':'stand'),len,seat:seat/sz,t:this.r()*20,ph:this.r()*6.28,look:0,pit:0,near:0,hi:0,gait:0,u:0,dir:1,yaw:h,glT:0,gl:0,bl:1+this.r()*3};
    if(!an&&p.pose==='sit'&&cup){p.cup=new T.Mesh(this.cup||(this.cup=glass()),this.m);p.cup.castShadow=true;G.add(p.cup)}
    this.l.push(p);return id}
  remove(id){const i=this.l.findIndex(p=>p.id===id);if(i<0)return;const p=this.l[i];this.root.remove(p.G);p.s.dispose();this.l.splice(i,1)}
  update(dt){const g=this.g,c=g.cam.position,w=g.walk?.active,P=w?c:g.car||c;for(const p of this.l)p.D=Math.hypot(p.G.position.x-c.x,p.G.position.z-c.z);
    this.l.slice().sort((a,b)=>a.D-b.D).forEach((p,i)=>{p.G.visible=p.elle?p.D<220:i<MAX&&p.D<FAR;p.me.geometry=p.D<14?p.hi3:p.lo3;if(p.G.visible)this.anim(p,dt,P,w?c.y:P.y+1.2)})}
  anim(p,dt,P,py){
    p.t+=dt;const G=p.G,B=p.B,t=p.t,dx=P.x-G.position.x,dz=P.z-G.position.z,d=Math.hypot(dx,dz),near=d<6&&d>.3&&!p.busy;
    // hat boyunca git gel; adım evresi gerçek ayak genişliğiyle eşleştirilir (ayak kaymaz, koşarken titreşmez)
    let go=0;if(p.elle){const v=p.elle.sp||0;p.sp=damp(p.sp||0,clamp(v/1.4),8,dt);p.run=damp(p.run||0,clamp((v-1.4)/2.9),8,dt);const S=lerp(.285,.48,p.run)*Math.max(.25,p.sp);p.gait+=v*dt/Math.max(.25,2*S/.6*p.sz);p.yaw=G.rotation.y}else if(p.pose==='walk'){go=near&&d<2.2?0:1;const want=p.dir>0?p.h:p.h+Math.PI,da=wrapPi(want-p.yaw);p.yaw+=clamp(da,-2.4*dt,2.4*dt);if(Math.abs(da)>.5)go*=.25;p.sp=damp(p.sp||0,go,5,dt);const v=(p.an?.8:1.05)*p.sp*dt;G.position.x+=Math.sin(p.yaw)*v;G.position.z+=Math.cos(p.yaw)*v;
      if(p.an)p.gait+=v/(.55*p.sz);else{const S=.285*Math.max(.25,p.sp);p.gait+=v/Math.max(.25,2*S/.6*p.sz)}
      if(dt>0&&this.g.road?.project){const q=this.g.road.project(G.position.x,G.position.z,p.rs??this.g.car?.s??0);p.rs=q.s;const gy=groundY(this.g.road,G.position.x,G.position.z,q);if(Math.abs(gy-G.position.y)<3)G.position.y=damp(G.position.y,gy,14,dt)}
      const rx=G.position.x-p.x,rz=G.position.z-p.z,u=rx*Math.sin(p.h)+rz*Math.cos(p.h);if(u>p.len)p.dir=-1;else if(u<0)p.dir=1;
      const o=rx*Math.cos(p.h)-rz*Math.sin(p.h);G.position.x-=Math.cos(p.h)*o*dt;G.position.z+=Math.sin(p.h)*o*dt;G.rotation.y=p.yaw}
    // bakış: yakındaki oyuncu, yoksa ara sıra etrafa
    if((p.glT-=dt)<0){p.glT=2+this.r()*4;p.gl=(this.r()-.5)*1.3}const rel=wrapPi(Math.atan2(dx,dz)-G.rotation.y),see=near&&Math.abs(rel)<2.1,eye=(p.an?.67:1.64)*p.sz,ly=see?clamp(rel,-1.25,1.25):p.gl*(p.pose==='work'?.35:1),lp=see?clamp(-Math.atan2(py-(G.position.y+eye),d),-.6,.5):p.pose==='work'?.35:.04;p.look=damp(p.look,ly,see?5:2.5,dt);p.pit=damp(p.pit,lp,4,dt);
    if(see&&!p.near){p.near=1;p.hi=2.2}else if(d>11)p.near=0;p.hi=Math.max(0,p.hi-dt);
    for(const b of B){b.position.copy(b.userData.p);b.quaternion.identity()}
    p.an?this.pet(p,see,dt):this.man(p,dt);B[0].updateMatrixWorld(true);
    if(p.cup){const h=B[12].matrixWorld;p.cup.position.set(.04,-.085,0).applyMatrix4(h);p.cup.position.y-=.014-.018*p.sip;p.cup.rotation.set(-p.sip*.6,p.look*p.sip,0,'YXZ')}}
  man(p,dt){
    const B=p.B,t=p.t,k=p.k,ps=p.pose,sit=ps==='sit',old=k.old?1:0,br=Math.sin(t*1.5+p.ph),sh=Math.sin(t*.42+p.ph),ws=sm(-.35,.35,sh)*2-1,sp=ps==='walk'?p.sp||0:0,run=p.run||0,ph=p.gait*6.2832,hb=B[0],ch=B[1],hd=B[2],up=()=>hb.updateMatrixWorld(true),rot=(i,x,y=0,z=0)=>B[i].rotation.set(x,y,z);
    const fx=s=>k.skirt?.075*s:.1*s;let cr=.02+old*.055+(ps==='work'?.09:0)+(ps==='lean'?-.06:0)+run*.1;
    if(sit){hb.position.set(0,p.seat+.095,0);hb.rotation.x=-.12;cr+=.1}
    else{hb.position.x+=ws*.028*(1-sp);hb.position.y-=.012+old*.02+sp*(.034+run*.025+(.012+run*.022)*Math.cos(ph*2));hb.rotation.z=-ws*.045*(1-sp);hb.rotation.y=-sp*(.09+run*.06)*Math.cos(ph)}
    if(ps==='lean'){hb.position.z=-.03;hb.rotation.x=-.05}
    ch.rotation.set(cr+br*.008,p.look*.18+sp*(.16+run*.08)*Math.cos(ph),-hb.rotation.z*1.3);ch.position.y+=br*.0025;
    // selam: baş eğme
    const hi=sm(0,.4,p.hi)*sm(2.2,1.8,p.hi),nod=p.hi>.9&&p.hi<1.8?Math.sin((1.8-p.hi)/.9*3.14)*.22:0;
    hd.rotation.set(p.pit-cr*.85+nod-hb.rotation.x*.8,p.look*.8,Math.sin(t*.6+p.ph)*.025,'YXZ');if(k.kid)hd.scale.setScalar(1.24);
    if((p.bl-=dt)<0)p.bl=2+this.r()*3.5;const bl=p.bl<.16?Math.sin(Math.max(0,p.bl)/.16*Math.PI):0;if(faceTex)B[15].position.z+=bl*.0048;else B[15].scale.y=1-.9*bl;{const tk=p.near?sm(0,.3,p.hi)+.35*sm(.3,.8,Math.sin(t*.7+p.ph)):0;B[16].rotation.x=tk*.055*Math.max(0,Math.sin(t*11)*Math.sin(t*4.3+1));}up();
    // ayaklar
    const S=lerp(.285,.48,run)*Math.max(.25,sp);
    [[7,8,13,1],[9,10,14,-1]].forEach(([a,b,c,s],i)=>{let x=fx(s),y=.085,z=-.012,pt=0,ry=s*.14;
      if(sit){x=.11*s;z=(k.kid?.34:.4)+(s>0?.05:-.02);if(k.kid){y=Math.max(.085,p.seat-.3);z+=Math.sin(t*2.2+i*3)*.05}pt=0}
      else if(ps==='lean'&&s<0){y=.2;z=-.13;pt=.65}
      else{if(ps!=='walk'){z+=s*.025;if(ws*s<0){z+=.045*Math.abs(ws);x+=s*.02*Math.abs(ws)}}
        if(sp>.02){const c0=((p.gait+(i?.5:0))%1+1)%1,st=.6;if(c0<st)z+=lerp(S,-S,c0/st),pt=sp*(.45*sm(.42,st,c0)-.22*sm(.1,0,c0));else{const e=(c0-st)/(1-st);z+=lerp(-S,S,sm(0,1,e));y+=sp*(.1+run*.07)*Math.sin(e*3.1416);pt=sp*lerp(.45,-.22,e)}y+=Math.max(0,pt)*.12;x*=1-.25*sp;ry*=.6}}
      QF.setFromEuler(EU.set(pt,ry,0,'YXZ'));ik(B,a,b,c,L2,LEG[i],x,y,z,s*.12,sit?.9:.05,1,QF)});
    // kollar
    const swing=-sp*(.4+run*.38)*Math.cos(ph);p.sip=0;
    if(ps==='lean'){ik(B,3,4,11,A2,ARM[0],-.1,1.19,.165,1,-.7,-.2);ik(B,5,6,12,A2,ARM[1],.1,1.225,.195,-1,-.7,-.2)}
    else if(ps==='work'){const a=t*2.1+p.ph;ik(B,3,4,11,A2,ARM[0],.13+Math.sin(a*.5)*.03,1.03,.33+Math.cos(a*.5)*.02,1,-.6,-.6);ik(B,5,6,12,A2,ARM[1],-.1+Math.sin(a)*.07,1.04+.02*Math.sin(a*2),.36+Math.cos(a)*.05,-1,-.6,-.6)}
    else if(sit){const y=p.seat+.19;ik(B,3,4,11,A2,ARM[0],.115,y+.02,.27,1,-.3,-.6);
      if(p.cup){const c=(t+p.ph)%9;p.sip=sm(0,1,c)*sm(3.2,2.2,c);const s=p.sip,m=B[2].matrixWorld;_t.set(-.092,-.015,.172).applyMatrix4(m);const X=lerp(-.13,_t.x,s),Y=lerp(y+.13,_t.y,s),Z=lerp(.3,_t.z,s);ik(B,5,6,12,A2,ARM[1],X,Y-.02*Math.sin(s*3.14),Z+.05*Math.sin(s*3.14),-.6,-1,-.1,QF.setFromEuler(EU.set(-1.5,lerp(.3,1.25+p.look,s),0,'YXZ')))}
      else ik(B,5,6,12,A2,ARM[1],-.115,y+.02,.27,-1,-.3,-.6)}
    else if(p.tasi){ik(B,3,4,11,A2,ARM[0],p.tasi,1.02,.32,1,-.7,-.5);ik(B,5,6,12,A2,ARM[1],-p.tasi,1.02,.32,-1,-.7,-.5)}
    else{rot(3,-swing+.02+br*.01,0,-.01+ws*.015);rot(4,-.16-sp*(.25+run*.7));rot(5,swing+.02+br*.01,0,.01+ws*.015);rot(6,-.16-sp*(.25+run*.7))}
    // el sallama (sürekli ya da selam)
    const wv=ps==='wave'?1:p.cup||p.tasi||ps==='work'||ps==='lean'?0:hi;if(wv>.01){const a=B[5].quaternion.clone(),b=B[6].quaternion.clone(),c=B[12].quaternion.clone(),s=Math.sin(t*7.5),H=ps==='wave'?1.66:1.5;ik(B,5,6,12,A2,ARM[1],-.33-s*.05,H,.17,-.7,-1,-.1,QF.copy(WAVE).premultiply(_r.setFromEuler(EU.set(0,0,s*.28))));B[5].quaternion.slerpQuaternions(a,B[5].quaternion.clone(),wv);B[6].quaternion.slerpQuaternions(b,B[6].quaternion.clone(),wv);B[12].quaternion.slerpQuaternions(c,B[12].quaternion.clone(),wv)}}
  pet(p,see,dt){
    const B=p.B,t=p.t,cat=p.kind==='cat',sit=p.pose==='sit',sp=p.pose==='walk'?p.sp||0:0,h=B[0],L=.19,br=Math.sin(t*(cat?2:3.2))*.004;let e=0;
    if(sit){h.position.set(0,.16,-.13);e=.72;h.rotation.x=-e}h.position.y+=br+sp*.008*Math.sin(p.gait*9.9);B[1].rotation.x=sit?.12:0;
    B[2].rotation.set(e*.85-.05+p.pit*.8,p.look*.9,Math.sin(t*.5+p.ph)*.06+(see&&!cat?Math.sin(t*.9)*.12:0),'YXZ');
    // kuyruk: birikimli evreyle sallanır, oyuncu yaklaşınca faz atlamaz
    const w=cat?1.4:see?13:5,ta=cat?.45:see?.5:.22;p.tailPh=(p.tailPh||0)+w*dt;p.tailA=damp(p.tailA??ta,ta,7,dt);const a=p.tailA;for(let i=0;i<3;i++)B[11+i].rotation.set(sit?(i?.12:e-.1):cat?.35:.25-i*.1,Math.sin(p.tailPh-i*.7)*a*(cat?.4+i*.4:1)+(sit&&cat?.5:0),0);
    h.updateMatrixWorld(true);[[3,4,1,1],[5,6,-1,1],[7,8,1,0],[9,10,-1,0]].forEach(([u,l,s,f],i)=>{let x=(f?.066:.078)*s,y=.02,z=f?.18:-.225;if(sit){z=f?.15:.06;if(!f)x=.1*s}if(sp>.02){const c=((p.gait+(i===0||i===3?0:.5))%1+1)%1;if(c<.55)z+=sp*lerp(.14,-.14,c/.55);else{const q=(c-.55)/.45;z+=sp*lerp(-.14,.14,q);y+=sp*.06*Math.sin(q*3.14)}}ik(B,u,l,undefined,L,DN,x,y,z,0,0,f?-1:1)})}
}
// js/riders.js (trafikteki sürücüler) aynı gövdeyi kendi sıklığında kurar
export {human,Body,HB,ik,sk,ARM,LEG,A2,L2 as LL};export const atLOD=(q,f)=>{const o=LOD,F=FLAT;LOD=q;FLAT=true;const r=f();LOD=o;FLAT=F;return r};
