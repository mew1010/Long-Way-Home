// node test/yolda.mjs — yol kenarındaki yolcular ve arabanın huyları
import assert from 'node:assert';import {Road} from '../js/road.js';import {yerler,KISI} from '../js/yolda.js';import {huySec,HUY,Care} from '../js/care.js';
let n=0;const T0=performance.now();for(const seed of[2000000001,2000000777,2100020261,758078811,31]){const R=new Road(seed,60800);R.ensure(60800);const L=yerler(R);n+=L.length;assert.deepEqual(L.map(l=>l.s),yerler(R).map(l=>l.s));
  for(const l of L){const p=R.at(l.s,{});assert(!p.tun&&!(p.br>.05)&&l.h.s0>l.s+3000&&p.pad>8&&l.h.s1<60800-2900);assert(R.stops.includes(l.h))}if(L[1])assert(L[1].s>L[0].h.s1,'iki yolcu çakışır')}
assert(n>=8,'yolcu az: '+n);
for(const k in KISI){assert.equal(KISI[k].b.length,3);for(const b of KISI[k].b)assert(b[0]&&b[1].length===3&&b[2]&&b[3]&&b[4])}
const say={};for(let s=1;s<400;s++){const h=huySec(s*7919);assert(h.length>0&&h.length<3&&new Set(h).size===h.length);for(const k of h){assert(HUY[k]);say[k]=(say[k]||0)+1}}assert(Object.keys(say).length===5&&Math.min(...Object.values(say))>30,JSON.stringify(say));
{const g={car:{},rng:()=>.5,road:{seed:5},wallet:{can:()=>true,pay(){}}},c=new Care(g),a=c.huy.length;assert(c.huyDuzelt()&&c.huy.length===a-1);const d=new Care(g);d.load(c.save());assert.deepEqual(d.huy,c.huy);const e=new Care(g),o=c.save();delete o.huy;e.load(o);assert(e.huy.length===a,'eski kayıt huyunu tohumdan alır')}
console.log('tamam',n,Math.round(performance.now()-T0)+' ms');process.exit();
