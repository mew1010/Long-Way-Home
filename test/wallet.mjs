// cüzdan, memleket ve "kendiliğinden yanıt gitmez" kuralı
import assert from 'node:assert/strict';
import {Wallet,START,FINE} from '../js/wallet.js';
import {townOk,biomes,ILLER} from '../js/memleket.js';
import {Quests} from '../js/quests.js';
let said=0;const g={toast(){},quests:{say(){said++}}},w=new Wallet(g);
assert.equal(w.tl,START);assert(!w.can(START+1)&&w.can(START));w.pay(START);w.pay(FINE);assert.equal(w.tl,-FINE);
w.update(1);assert.equal(w.tl,1500-FINE);assert.equal(said,1);w.update(1);assert.equal(said,1,'baba peş peşe para yollamaz');
const x=new Wallet(g);x.load(JSON.parse(JSON.stringify(w.save())));assert.equal(x.tl,w.tl);
assert.equal(townOk('  ığdır '),'Iğdır');assert.equal(townOk('istanbul'),'İstanbul');assert.equal(townOk('<b>123'),'B');assert.equal(townOk(' 1 '),'');
assert.equal(ILLER.length,81);assert(ILLER.every(biomes));assert.equal(biomes('Ürgüp'),null);
const q=Object.create(Quests.prototype);Object.assign(q,{q:[],time:0,draft:null});const m={from:'Annem',text:'?',replies:['a','b','c'],b:['1',['Babam','2'],'3']};
q.reply(m,'b',1);assert.equal(q.q[0].m.from,'Babam');assert(!m.replies);q.reply(m,'a',0);assert.equal(q.q.length,1,'aynı mesaja iki yanıt gitmez');
w.tl=100;w.debt=60;assert(!w.can(50)&&w.can(40));x.load(w.save());assert.equal(x.debt,60,'kasadaki borç kayda girer');
console.log('tamam');
