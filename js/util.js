export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(b,a,Math.exp(-k*dt));
export function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.range=(a,b)=>a+(b-a)*f();f.int=(a,b)=>Math.floor(f.range(a,b+1));f.pick=l=>l[Math.floor(f()*l.length)];f.chance=p=>f()<p;return f}
const hash=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)*2-1}
export const fbm=(x,y,o=3)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*noise(x*f+i*17.3,y*f-i*9.1);a*=.5;f*=2.03}return s};
export const wrapPi=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
