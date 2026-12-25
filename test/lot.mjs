// node test/lot.mjs — başlangıç otoparkının yolu düz ve düzdür, cep derinliği sığar; ev yakınsa otopark kurulmaz
import assert from 'node:assert';import {Road,LOT} from '../js/road.js';
for(const seed of[1,5,9,20261,777]){const r=new Road(seed,60800),st=r.stops[0];assert.equal(st.type,'parking');const a=r.at(st.s0,{}),b=r.at(st.s1,{});
  assert(Math.abs(a.h-b.h)<.01,'yol düz değil '+seed);assert(Math.abs(a.y-b.y)<1,'eğim '+seed+' '+Math.abs(a.y-b.y));assert(Math.abs(r.at(LOT,{}).pad-39)<.01);assert(r.at(LOT,{}).R===1);assert(!r.stops.slice(1).some(t=>t.s0<LOT+300))}
assert(!new Road(3,2000).stops.some(t=>t.type==='parking'));console.log('tamam');
