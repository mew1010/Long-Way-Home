// node test/intro.mjs — plaka ve ad biçimi, mesajlarda ad
import assert from 'node:assert';import {plateOk,plateFmt,nameOk,PLATE} from '../js/intro.js';import {Quests} from '../js/quests.js';
for(const[a,b]of[['abc 123','ABC 123'],['34 ABC 1234','34 ABC 1234'],['şığ 7','SIG 7'],['34 lwh 07',PLATE],['LWH07',PLATE],['qwx-1','QWX1'],['<b>A1','BA1'],['A',null],['',null],[undefined,null]])assert.equal(plateOk(a),b,a);
for(const[a,b]of[['  a  b','A B'],['abcd 12345 67','ABCD 12345'],['34 ','34 '],['ş!','S']])assert.equal(plateFmt(a),b,a);
assert.equal(nameOk('  Ayşe\u202e  Nur\n '),'Ayşe Nur');assert.equal([...nameOk('a'.repeat(40))].length,16);
const say=name=>{const q=new Quests({road:{home:9000,seed:1},car:{hp:.8},opt:{name}});q.send({from:'Elif',text:'{ad} naber'});q.send({from:'Annem',text:'Yaktım {ad}, gel'});return[...q.messages.map(m=>m.text),q.ending().title]};
assert.deepEqual(say('A$&'),['A$& naber','Yaktım A$&, gel','Eve vardın A$&']);assert.deepEqual(say(''),['naber','Yaktım, gel','Eve vardın']);console.log('tamam');
