// Dil: Türkçe metin anahtardır. Oyun içinde her şey Türkçe akar, ekrana çıkarken çevrilir; kayıtlar ve kimlikler dilden etkilenmez
let o=null;try{o=JSON.parse(localStorage.getItem('lwh.opt'))}catch{}
// yeni oyuncu İngilizce başlar, dil seçeneğinden önce oynamış olan Türkçe kalır
export const DIL=typeof MutationObserver==='undefined'?'tr':o?.dil==='en'||o?.dil==='tr'?o.dil:o?'tr':'en',EN=DIL==='en',YEREL=EN?'en-US':'tr-TR';
// oyuncu adları: "Su" ya da "Bal" adlı biri çevrilmesin
export const adlar=new Set();
const KAC=/[.*+?^$()|[\]\\]/g,harf=/\p{L}{2}/u;
export function cevirmen(S){
  const K=[],son=new Map();
  for(const k in S)if(/\{\w+\}/.test(k)){const n=[],R=s=>new RegExp('^'+s.replace(KAC,'\\$&').replace(/\{(\w+)\}/g,(_,a)=>(n.push(a),'([^]+?)'))+'$');
    K.push({r:R(k),n:[...n],e:S[k],u:k.replace(/\{\w+\}/g,'').length});
    // ad boşsa Türkçede olduğu gibi çevresiyle silinir
    if(k.includes('{ad}'))n.length=0,K.push({r:R(k.replace(/\{ad\} | ?\{ad\}/g,'')),n:[...n],e:S[k].replace(/\{ad\},? |,? ?\{ad\}/g,''),u:k.length-4})}
  K.sort((a,b)=>b.u-a.u);
  const bul=(s,ic)=>{if(adlar.has(s))return s;if(Object.hasOwn(S,s))return S[s];
    if(ic){const b=s[0].toLocaleUpperCase('tr')+s.slice(1);if(Object.hasOwn(S,b))return S[b][0].toLowerCase()+S[b].slice(1)}
    for(const{r,n,e}of K){const m=r.exec(s);if(m)return buyuk(ic?'':s,e.replace(/\{(\w+)\}/g,(_,a)=>{const v=m[n.indexOf(a)+1]??'';return a==='ad'?v:cevir(v,true)}))}
    return s},buyuk=(s,e)=>/^\p{Lu}/u.test(s)?e[0].toUpperCase()+e.slice(1):e;
  function cevir(s,ic){if(typeof s!=='string'||!harf.test(s))return s;const k=ic?'\0'+s:s;let v=son.get(k);if(v===undefined){const q=s.trim(),b=s.indexOf(q);v=s.slice(0,b)+bul(q,ic)+s.slice(b+q.length);if(son.size>3000)son.clear();son.set(k,v)}return v}
  return s=>cevir(s)}
export const t=EN?cevirmen((await import('./en.js')).default):s=>s;
if(typeof MutationObserver!=='undefined')document.documentElement.lang=DIL;
if(EN){
  const OZ=['aria-label','title','placeholder','content'],yazi=n=>{const p=n.parentNode?.nodeName;if(p==='SCRIPT'||p==='STYLE')return;const v=t(n.data);if(v!==n.data)n.data=v},oz=e=>{for(const a of OZ){const s=e.getAttribute(a),v=s&&t(s);if(v!==s)e.setAttribute(a,v)}},
    gez=n=>{if(n.nodeType===3)return yazi(n);if(n.nodeType!==1)return;oz(n);for(const c of n.childNodes)gez(c)};
  gez(document.documentElement);
  // değişen her yazı ekrana çizilmeden önce buradan geçer
  const M=new MutationObserver(L=>{for(const m of L){if(m.type==='characterData')yazi(m.target);else if(m.type==='attributes')oz(m.target);else m.addedNodes.forEach(gez)}M.takeRecords()});
  M.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:OZ})}
