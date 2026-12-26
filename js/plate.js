// Plakalar: tek plaka dokusu (oyuncu) + trafik için 32'lik atlas
import * as T from '../lib/three.module.js';
import {rng} from './util.js';
import {U} from './geo.js';
export const PW=512,PH=112,COLS=2,ROWS=18; // 32 plaka + 4 firma yazısı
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
const FIRMS=['UZUN YOL TURİZM','GÖKÇEGÜL TUR','PAPATYA NAKLİYAT','KEDİCİK LOJİSTİK'];
let AT=null,PM=null;
const atlas=()=>AT||(AT=tex(PW*COLS,PH*ROWS,c=>{const r=rng(3407);for(let i=0;i<36;i++){const x=i%COLS*PW,y=(i/COLS|0)*PH;if(i<32){drawPlate(c,randPlate(r),x,y);continue}
  c.save();c.translate(x+PW/2,y+PH/2+22);c.textAlign='center';c.font='italic bold 62px Arial,sans-serif';const t=FIRMS[i-32],k=Math.min(1,480/c.measureText(t).width);c.scale(k,1);c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#17263d';c.strokeText(t,0,0);c.fillStyle='#fbf6e6';c.fillText(t,0,0);c.restore()}}));
const pmat=()=>{if(PM)return PM;PM=new T.MeshLambertMaterial({map:atlas(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  PM.onBeforeCompile=s=>{s.uniforms.uNight=U.uNight;s.vertexShader='attribute vec2 aOff;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=uv/vec2(${COLS}.,${ROWS}.)+aOff;`);
    s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*uNight*.16;')};return PM};
const m0=new T.Matrix4(),m1=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
// araç malzemesi saydam sırada çizildiği için plaka ondan sonra gelir (renderOrder)
// tek çizimde bütün plaka ve firma yazıları. liste: [x,y(orta),z,ry,genişlik=.56,firma?]
export class Plates extends T.InstancedMesh{
  constructor(n=260){const g=new T.PlaneGeometry(1,PH/PW);g.setAttribute('aOff',new T.InstancedBufferAttribute(new Float32Array(n*2),2));super(g,pmat(),n);this.max=n;this.count=0;this.frustumCulled=false;this.renderOrder=1}
  put(M,list,id){for(const[x,y,z,ry=0,w=.56,firm=0]of list){if(this.count>=this.max)return;const i=firm?30+firm*2+id%2:id%32,k=this.count++;m0.compose(new T.Vector3(x,y,z),q.setFromAxisAngle(Y,ry),new T.Vector3(w,w,1));m1.multiplyMatrices(M,m0);m1.elements[12]-=this.bx||0;m1.elements[14]-=this.bz||0;this.setMatrixAt(k,m1);this.geometry.attributes.aOff.setXY(k,i%COLS/COLS,1-((i/COLS|0)+1)/ROWS)}}
  end(){this.instanceMatrix.needsUpdate=this.geometry.attributes.aOff.needsUpdate=true}}
// duran tek araç için (araç ağına çocuk olarak eklenir)
export function platesFor(m,id){const p=new Plates(m.plates.length);p.put(new T.Matrix4(),m.plates,id);p.end();return p}
