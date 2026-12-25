// node test/intro.mjs — plaka ve ad biçimi, mesajlarda ad
import assert from 'node:assert';import {plateOk,plateFmt,nameOk,PLATE} from '../js/intro.js';import {Quests} from '../js/quests.js';
for(const[a,b]of[['34abc123','34 ABC 123'],['06 i 1234','06 I 1234'],['81ıı99','81 II 99'],['34 LWH 07',PLATE],['82 A 123',null],['00 A 123',null],['34 QA 123',null],['34 ŞA 12',null],['34 ABCD 12',null],['34 AB 1',null],['',null],[undefined,null]])assert.equal(plateOk(a),b,a);
for(const[a,b]of[['34a','34 A'],['34 ','34'],['x34wabcd12345','34 ABC 1234'],['3a','3'],['şi','']])assert.equal(plateFmt(a),b,a);
assert.equal(nameOk('  Ayşe\u202e  Nur\n '),'Ayşe Nur');assert.equal([...nameOk('a'.repeat(40))].length,16);
const say=name=>{const q=new Quests({road:{home:9000,seed:1},car:{hp:.8},opt:{name}});q.send({from:'Elif',text:'{ad} naber'});q.send({from:'Annem',text:'Yaktım {ad}, gel'});return[...q.messages.map(m=>m.text),q.ending().title]};
assert.deepEqual(say('A$&'),['A$& naber','Yaktım A$&, gel','Eve vardın A$&']);assert.deepEqual(say(''),['naber','Yaktım, gel','Eve vardın']);console.log('tamam');
