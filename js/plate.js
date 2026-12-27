// Plakalar: tek plaka dokusu (oyuncu) + trafik için 32'lik atlas
import * as T from '../lib/three.module.js';
import {rng} from './util.js';
import {U} from './geo.js';
export const PW=512,PH=112,COLS=4,ROWS=16; // 32 plaka + 8 otobüs firması + 8 nakliyat firması + 8 otobüs hat tabelası + 8 dolmuş tabelası
const LET='ABCDEFGHJKLMNPRSTUVYZ';
export function randPlate(r){const a=r(),L=n=>Array.from({length:n},()=>LET[r()*LET.length|0]).join(''),N=n=>String(1+(r()*(10**n-1)|0)).padStart(n,'0');
  return String(1+(r()*81|0)).padStart(2,'0')+' '+(a<.25?L(1)+' '+N(4):a<.65?L(2)+' '+N(3+(r()*2|0)):L(3)+' '+N(2+(r()*2|0)))}
export function drawPlate(c,text,x=0,y=0){c.save();c.translate(x,y);c.fillStyle='#0c0d0e';c.fillRect(0,0,PW,PH);
  const bg=c.createLinearGradient(0,6,0,PH-6);bg.addColorStop(0,'#f7f7f2');bg.addColorStop(1,'#e7e7e0');c.fillStyle=bg;c.fillRect(6,6,PW-12,PH-12);
  c.strokeStyle='#c9cac2';c.lineWidth=2;c.strokeRect(8,8,PW-16,PH-16);
  c.fillStyle='#1b3d94';c.fillRect(6,6,48,PH-12);
  c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle='#fff';c.font='bold 27px Arial,sans-serif';c.fillText('TR',30,PH-17);
  c.font='bold 98px "Arial Narrow","Liberation Sans Narrow","Roboto Condensed",Arial,sans-serif';
  const w=c.measureText(text).width,k=Math.min(1,432/w);c.save();c.translate(279,PH-21);c.scale(k,1);
  // hafif kabartma kenarı: pres baskı alüminyum hissi
  c.lineWidth=4;c.strokeStyle='#ffffffb0';c.strokeText(text,-1.5,-1.5);c.fillStyle='#0b0c0d';c.lineWidth=3;c.strokeStyle='#0b0c0d';c.strokeText(text,0,0);c.fillText(text,0,0);c.restore();
  for(const u of[66,PW-14]){c.fillStyle='#8d9194';c.beginPath();c.arc(u,PH/2,4,0,7);c.fill();c.fillStyle='#4c5053';c.fillRect(u-3,PH/2-.7,6,1.4)}
  c.restore()}
const tex=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'));const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
export const plateTex=text=>tex(PW,PH,c=>drawPlate(c,text));
const BUS_F=['UZUN YOL TURİZM','GÖKÇEGÜL TUR','ANADOLU EKSPRES','YILDIZ SEYAHAT','GÜNEŞ TURİZM','TOROS SEYAHAT','MAVİ YOL TURİZM','KARADENİZ TUR'];
const TRK_F=['PAPATYA NAKLİYAT','KEDİCİK LOJİSTİK','DORUK LOJİSTİK','BOZKIR NAKLİYAT','KARADENİZ KARGO','MARMARA DAĞITIM','ÇINAR TAŞIMACILIK','ÖZDEMİR NAKLİYAT'];
const BUS_R=['01 YEŞİLHİSAR - OTOGAR','14 AYDINKENT EKSPRES','34 İSTANBUL - ANKARA','35 LİMANKÖY - İZMİR','16 TAŞKÖPRÜ - BURSA','07 MAVİŞEHİR - SAHİL','55 DEMİRKAPI - SAMSUN','42 KIZILCIK - KONYA'];
const DOL_R=['MERKEZ - OTOGAR','ÇARŞI - SANAYİ','İSTASYON - SAHİL','HASTANE - MEYDAN','TERMİNAL - PAZAR','KÖPRÜ - ÇAMLIK','İSKELE - BELEDİYE','GÜNEŞLİ - MERKEZ'];
let AT=null,PM=null;
const atlas=()=>AT||(AT=tex(PW*COLS,PH*ROWS,c=>{const r=rng(3407);
  const fit=(t,maxW)=>{const w=c.measureText(t).width;return Math.min(1,maxW/Math.max(w,1))};
  for(let i=0;i<64;i++){const x=i%COLS*PW,y=(i/COLS|0)*PH;
    if(i<32){drawPlate(c,randPlate(r),x,y);continue}
    c.save();c.translate(x,y);
    if(i<48){ // firma yazısı (32..39 otobüs, 40..47 nakliyat)
      const t=i<40?BUS_F[i-32]:TRK_F[i-40];
      c.translate(PW/2,PH/2+21);c.textAlign='center';c.font='italic bold 60px Arial,sans-serif';c.scale(fit(t,476),1);
      c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#152136';c.strokeText(t,0,0);c.fillStyle='#fbf6e6';c.fillText(t,0,0);
    }else if(i<56){ // otobüs / midibüs LED güzergâh tabelası (koyu panel + parlak kehribar LED yazı)
      const t=BUS_R[i-48];
      c.fillStyle='#090a0c';c.fillRect(0,0,PW,PH);c.strokeStyle='#24282e';c.lineWidth=6;c.strokeRect(3,3,PW-6,PH-6);
      // ince LED matris çizgisi dokusu
      c.fillStyle='#14161a';for(let yy=12;yy<PH-10;yy+=8)c.fillRect(10,yy,PW-20,2);
      c.translate(PW/2,PH/2+20);c.textAlign='center';c.font='bold 58px "Courier New",monospace';c.scale(fit(t,468),1);
      c.lineWidth=5;c.strokeStyle='#8a3e08';c.strokeText(t,0,0);c.fillStyle='#ffae2c';c.fillText(t,0,0);
    }else{ // dolmuş / minibüs ışıklı hat tabelası (sıcak krem zemin + koyu net yazı)
      const t=DOL_R[i-56];
      c.fillStyle='#191c20';c.fillRect(0,0,PW,PH);
      const bg=c.createLinearGradient(0,8,0,PH-8);bg.addColorStop(0,'#fff5d1');bg.addColorStop(1,'#f2df9e');c.fillStyle=bg;c.fillRect(8,8,PW-16,PH-16);
      c.strokeStyle='#b83226';c.lineWidth=5;c.strokeRect(13,13,PW-26,PH-26);
      c.translate(PW/2,PH/2+20);c.textAlign='center';c.font='bold 56px Arial,sans-serif';c.scale(fit(t,452),1);
      c.fillStyle='#1b2434';c.fillText(t,0,0);
    }
    c.restore()}}));
const pmat=()=>{if(PM)return PM;PM=new T.MeshLambertMaterial({map:atlas(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  PM.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;
    s.vertexShader='attribute vec2 aOff;attribute float aEm;varying float vEm;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\nvEm=aEm;vMapUv=uv/vec2(${COLS}.,${ROWS}.)+aOff;`);
    s.fragmentShader='uniform float uNight;varying float vEm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','float emK=vEm>.5?mix(vEm*.55,vEm,uNight):uNight*vEm;totalEmissiveRadiance+=diffuseColor.rgb*emK;')};return PM};
const m0=new T.Matrix4(),m1=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
// araç malzemesi saydam sırada çizildiği için plaka ondan sonra gelir (renderOrder)
// tek çizimde bütün plaka, firma ve güzergâh yazıları. liste: [x,y(orta),z,ry,genişlik=.56,tur?,boyOlcek?]
// tur: 0 plaka, 1 otobüs firması, 2 nakliyat firması, 3 otobüs LED hat, 4 dolmuş hat
export class Plates extends T.InstancedMesh{
  constructor(n=460){const g=new T.PlaneGeometry(1,PH/PW);g.setAttribute('aOff',new T.InstancedBufferAttribute(new Float32Array(n*2),2));g.setAttribute('aEm',new T.InstancedBufferAttribute(new Float32Array(n),1));super(g,pmat(),n);this.max=n;this.count=0;this.frustumCulled=false;this.renderOrder=1}
  put(M,list,id){const u=Math.abs(id|0);for(const[x,y,z,ry=0,w=.56,firm=0,hs=1]of list){if(this.count>=this.max)return;
    const i=firm===1?32+u%8:firm===2?40+u%8:firm===3?48+u%8:firm===4?56+u%8:u%32;
    const em=firm===3?1.05:firm===4?.82:firm?.06:.16,k=this.count++;
    m0.compose(new T.Vector3(x,y,z),q.setFromAxisAngle(Y,ry),new T.Vector3(w,w*hs,1));m1.multiplyMatrices(M,m0);m1.elements[12]-=this.bx||0;m1.elements[14]-=this.bz||0;
    this.setMatrixAt(k,m1);this.geometry.attributes.aOff.setXY(k,i%COLS/COLS,1-((i/COLS|0)+1)/ROWS);this.geometry.attributes.aEm.setX(k,em)}}
  end(){this.instanceMatrix.needsUpdate=this.geometry.attributes.aOff.needsUpdate=this.geometry.attributes.aEm.needsUpdate=true}}
// duran tek araç için (araç ağına çocuk olarak eklenir)
export function platesFor(m,id){const p=new Plates(m.plates.length);p.put(new T.Matrix4(),m.plates,id);p.end();return p}
