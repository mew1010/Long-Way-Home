// Dokular: gerçek yüzey ve yaprak taramaları (img/, üreten: tools/assets.py) + kodla üretilen leke haritası
import * as T from '../lib/three.module.js';
import {rng} from './util.js';
const fin=(t,wrap,aniso=8)=>{t.wrapS=t.wrapT=wrap;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
// R ince tane, G orta leke, B büyük leke, A çatlak
export function surface(){const n=256,d=new Uint8Array(n*n*4),r=rng(9),L={};
  const vn=(x,y,p,s)=>{const k=p+'_'+s,a=L[k]||(L[k]=Float32Array.from({length:p*p},()=>r()));const i=Math.floor(x*p),j=Math.floor(y*p),f=x*p-i,g=y*p-j,u=f*f*(3-2*f),v=g*g*(3-2*g),q=(a_,b)=>a[(b%p)*p+a_%p];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
  const fb=(x,y,p,o,s)=>{let a=.5,t=0,w=0;for(let i=0;i<o;i++){t+=a*vn(x,y,p<<i,s+i);w+=a;a*=.55}return t/w};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n,y=j/n,k=(j*n+i)*4,st=(v,c)=>Math.max(0,Math.min(255,(.5+(v-.5)*c)*255)),e=Math.abs(fb(x,y,5,4,40)-.5);
    d[k]=st(.45*r()+.3*vn(x,y,128,1)+.25*fb(x,y,16,3,10),1.7);d[k+1]=st(fb(x,y,4,5,20),2.2);d[k+2]=st(fb(x,y,2,4,30),2.2);d[k+3]=255*Math.max(0,1-e/.012)}
  return fin(new T.DataTexture(d,n,n),T.RepeatWrapping)}
const px=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height)};
const join=(a,b)=>{for(let i=0;i<a.data.length;i+=4)a.data[i+3]=b.data[i];return new Uint8Array(a.data.buffer)};
// yüzey dizisi (rgb renk, a yükseklik) ve bitki atlası (4x2 göz); en büyük kenar 2048, 9 katman: WebGL2'nin güvence verdiği en az sınırların içinde
export const arr={value:null},leaf={value:null},litter={value:null};
const RAW=[],reg=(t,aniso)=>{RAW.push({t,full:t.image,aniso});return t};
const half=({data:s,width:w,height:h,depth:n=1})=>{const W=w>>1,H=h>>1,d=new Uint8Array(W*H*n*4);for(let l=0,o=0;l<n;l++)for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let c=0;c<4;c++,o++){const i=((l*h+y*2)*w+x*2)*4+c;d[o]=(s[i]+s[i+4]+s[i+w*4]+s[i+w*4+4]+2)>>2}return{data:d,width:W,height:H,depth:n}};
// düşük kalite: yarı çözünürlük, düşük aniso (boyut değiştiği için eski doku bırakılır)
export function texLite(on){for(const r of RAW){const im=on?r.small||(r.small=half(r.full)):r.full;if(r.t.image===im)continue;r.t.dispose();r.t.image=im;r.t.anisotropy=on?1:r.aniso;r.t.needsUpdate=true}}
// resimler gelmezse oyun düz renkle açılır: ortalama gri yüzey, yuvarlak benekli yaprak
function plain(){const a=new Uint8Array(4*4*9*4).fill(129);arr.value=fin(new T.DataArrayTexture(a,4,4,9),T.RepeatWrapping);
  const W=128,H=64,b=new Uint8Array(W*H*4).fill(255);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=x>>5,j=y>>5,k=(y*W+x)*4;if(i===2&&j)continue;b.set(j?[190,120,50]:[150,168,96],k);b[k+3]=Math.hypot(x%32-15.5,y%32-15.5)<14&&(x*7+y*5)%11>2?255:0}
  leaf.value=fin(new T.DataTexture(b,W,H),T.ClampToEdgeWrapping,1);litter.value=fin(new T.DataTexture(new Uint8Array(16),2,2),T.RepeatWrapping,1);for(const t of[arr,leaf,litter])t.value.colorSpace=T.SRGBColorSpace}
if(typeof document!=='undefined')try{const[c,h,lc,la,li]=await Promise.all(['surf.jpg','surfh.jpg','leafc.jpg','leafa.png','litter.webp'].map(f=>px('img/'+f)));
  const t=new T.DataArrayTexture(join(c,h),512,512,c.height/512);t.colorSpace=T.SRGBColorSpace;arr.value=reg(fin(t,T.RepeatWrapping),8);
  const b=join(lc,la);for(let y=512;y<526;y++)for(let x=1024;x<1040;x++)b.fill(255,(y*2048+x)*4,(y*2048+x)*4+4); // kabuk gözünün köşesi beyaz: dokusuz parçalar oradan örnekler
  const l=new T.DataTexture(b,2048,1024);l.colorSpace=T.SRGBColorSpace;leaf.value=reg(fin(l,T.ClampToEdgeWrapping,4),4);
  const r=new T.DataTexture(new Uint8Array(li.data.buffer),li.width,li.height);r.colorSpace=T.SRGBColorSpace;litter.value=reg(fin(r,T.RepeatWrapping,4),4)}catch(e){console.warn('Dokular yüklenemedi, düz renkle devam',e);plain()}
const C=(i,j)=>[i/4+.002,j/2+.004,(i+1)/4-.002,(j+1)/2-.004];
export const UV={solid:[.5025,.505],leaf:C(0,0),pine:C(1,0),grass:C(2,0),palm:C(3,0),fall:C(0,1),litter:C(1,1),bark:[.512,.53,.744,.99],dry:C(3,1)};
