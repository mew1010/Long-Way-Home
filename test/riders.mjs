// node test/riders.mjs — trafikteki kişilerin üçgen bütçesi ve sağlam sayılar
import assert from 'node:assert';import {warm,memo,motoModel} from '../js/riders.js';import {vehicle} from '../js/models.js';
warm();let mx=[0,0];for(const k in memo){const m=memo[k],lo=k.endsWith('1')?1:0,lim=lo?1500:2100;if(process.argv[2])console.log(k,m.tris);mx[lo]=Math.max(mx[lo],m.tris);assert(m.tris>300&&m.tris<lim,k+' üçgen '+m.tris);for(const g of[m.b,m.h,m.a])if(g)assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite),k)}
assert(motoModel().geo.e.length/3<3500);for(const k of['hatch','mini','sedan','suv','sport','taxi','pickup']){const m=vehicle(k);assert(m.seat&&m.seat.y<m.H&&m.seat.belt<m.seat.y,k)}console.log('tamam',mx.join('/'));
