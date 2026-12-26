// 1. gün düzeltmeleri: çizilen arazinin yüksekliği (ağaçlar havada kalmasın) ve arabanın altındaki ot
import assert from 'node:assert';import {readFileSync as R} from 'node:fs';
const w=R('js/world.js','utf8'),i=w.indexOf('  zem(x,z,s){'),f=w.slice(i,w.indexOf('  build(k){',i)),UC=[-100,-50,0,50,100],DS=4,lerp=(a,b,t)=>a+(b-a)*t;
const zem=new Function('UC','DS','lerp','return function '+f.trim())(UC,DS,lerp),o={road:{pts:Array.from({length:200},(_,i)=>({x:0,z:i*4}))},kose:(p,c)=>({t:{y:p.z*.1+UC[c]*UC[c]*.01}})};
assert(Math.abs(zem.call(o,0,102,102)-10.2)<1e-9,'yol üstü');
assert(Math.abs(zem.call(o,-25,100,100)-22.5)<1e-9,'iki sütun arası düz geçer: '+zem.call(o,-25,100,100)); // eğrinin kendisi 16.25 verirdi
assert(zem.call(o,500,100,100)>1e8,'ağın dışında karışmaz');
assert(/uCar/.test(R('js/geo.js','utf8'))&&/U\.uCar\.value\.set/.test(R('js/main.js','utf8')));
console.log('ilkgun tamam');
