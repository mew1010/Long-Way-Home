// node test/start.mjs — şehir otoparkı içine alır, sonraki şehir aynı adı taşımaz, saat akşam çıkışı sabaha karşı varışa bağlar
import assert from 'node:assert';import {Road,LOT} from '../js/road.js';
for(const seed of[1,5,31,777]){const r=new Road(seed,60800);r.ensure(60000);const c=r.towns[0];assert(c.city&&c.s0<LOT-60&&c.s1>LOT+60);assert(!r.towns.slice(1).some(t=>t.city&&t.name===c.name),'aynı şehir '+seed);assert(!r.events.some(e=>e.s0<c.s1),'şehirde olay')}
const src=(await import('node:fs')).readFileSync(new URL('../js/sky.js',import.meta.url),'utf8').match(/\(h>=20[^)]*\)/)[0],rate=new Function('h','return '+src);
let h=.73*24;const trip=59200/1000/66*3600;for(let i=0;i<59200/1000/80*3600;i++){h=(h+1/trip/rate(h%24))}assert(h>27&&h<31,'varış '+h%24);console.log('tamam, varış',(h%24).toFixed(1));
