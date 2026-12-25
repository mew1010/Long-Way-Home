// node test/quests.mjs — sahte arabayla yolu yürütür: görev sayısı, yapılabilirlik, kaydet/yükle
import assert from 'node:assert';import {Quests,ASKS,quota} from '../js/quests.js';import {rng} from '../js/util.js';
const T=['market','bakery','rest','cafe','mechanic','pharmacy','view','florist'];
function world(seed,km){const r=rng(seed),home=km?km*1000+800:Infinity,all=[],st=[];let i=0;for(let s=1700;s<(km||200)*1000;s+=r.range(1500,3000)){if(i++%4===3)st.push({s0:s,s1:s+128});else all.push({type:r.pick(T),s0:s,s1:s+60})}
  const g={road:{seed,home,stops:[],stations:[],events:[]},car:{s:800,v:25,hp:1,fuel:30,tank:50,lights:false},cargo:{list:[]},sky:{t:.5,type:'clear'},care:{warnings:[],dirt:.5,tyres:[{p:.8},{p:.9}]},walk:{},phone:{got:[],push(m){this.got.push(m)},render(){}}};
  g.see=()=>{g.road.stops=all.filter(p=>p.s0<g.car.s+5000);g.road.stations=st.filter(p=>p.s0<g.car.s+5000)};g.see();return g}
function drive(g,q,to,buy){let first=null;for(let n=0;g.car.s<to;n++){g.car.s+=25*.1;g.see();q.update(.1);if(first===null&&q.tasks.length)first=g.car.s;
    if(buy){const at=(l,f)=>l.find(p=>Math.abs(p.s0-g.car.s)<2&&f(p)),p=at(g.road.stops,()=>1),b=at(g.road.stations,()=>1);for(const t of[...q.open]){
      const type=b?'station':p?.type;if(!type)continue;if(t.item&&q.sells(type,t.item)){g.cargo.list.push({id:t.item});q.on('trunk',t.item)}
      else if(t.act&&{tea:['cafe','rest'],photo:['view'],tyre:['station'],dog:['rest']}[t.act]?.includes(type))q.on('act',t.act);else if(t.act==='fuel'&&b){g.car.fuel=50}else if(t.act==='hood')q.on('act','oil');else if(t.act==='wipe')g.care.dirt=0;else if(t.act==='lights')g.car.lights=true}}}return first}
assert(ASKS.length>=28);assert.equal(new Set(ASKS.map(a=>a.k)).size,ASKS.length);for(const a of ASKS){assert(a.ok&&a.r.length===2&&a.b.length===2&&(a.i||a.a),a.k);assert(!a.next||ASKS.find(b=>b.k===a.next)?.sub,a.k)}
assert.deepEqual([10,25,60,150].map(quota),[3,5,9,14]);
for(const km of[10,25,60,150])for(let seed=1;seed<=12;seed++){const g=world(seed,km),q=new Quests(g),first=drive(g,q,g.road.home-20,true),done=q.tasks.filter(t=>t.done).length;
  assert(first<1800,'ilk görev geç: '+first);assert(q.given<=quota(km)&&q.given>=quota(km)-1,`${km} km, tohum ${seed}: ${q.given} görev`);assert(done>=q.given*.65,`${km} km, tohum ${seed}: ${done}/${q.given} bitti`);
  const f=q.tasks.find(t=>t.id.endsWith('-0'));assert(f.item&&f.done&&f.p===1700,'ilk görev ilk durakta yapılamıyor');
  assert.equal(q.tasks.length,q.given,'görev listeden düştü');const e=q.ending();assert(e.got===done&&e.miss===q.given-done&&e.score===done*100-e.miss*50&&e.stars>=3);if(km===60&&seed<3)console.log(q.messages.map(m=>`${m.t} ${m.from}: ${m.text}`).join('\n'),'\n',e,'\n')}
{const g=world(5,60),q=new Quests(g);drive(g,q,g.road.home-20,false);const items=q.tasks.filter(t=>t.done&&t.item);assert(!items.length);assert.equal(q.tasks.length,q.given);const e=q.ending();assert(e.miss>=2&&e.stars<=2&&e.score<=100*e.got-100&&e.mood.some(m=>m.v<.7));
  const t=q.open.find(t=>t.item);g.cargo.list.push({id:t.item});assert.equal(q.ending().score,e.score+150); // eldeki eşya da sayılır
  const d=q.save();d.gone=[{...t,id:'x'}];const n=new Quests(world(5,60));n.load(d);assert.equal(n.tasks.length,q.tasks.length+1)} // hiçbir şey almayan oyuncu
{const g=world(9,0),q=new Quests(g);drive(g,q,150000,true);assert(q.given>20,'sınırsız: '+q.given)}
{const a=world(7,60),b=world(7,60),p=new Quests(a),q=new Quests(b);drive(a,p,20000,true);drive(b,q,20000,true);assert.deepEqual(p.save(),q.save()); // aynı tohum aynı yolculuk
  const d=JSON.parse(JSON.stringify(p.save())),c=world(7,60);Object.assign(c.car,a.car);Object.assign(c.cargo,a.cargo);const n=new Quests(c);n.load(d);assert.deepEqual(n.save(),d);n.load(undefined);drive(c,n,40000,true);assert(n.given>q.given)}
{const g=world(3,60),q=new Quests(g);drive(g,q,3000,true);q.q=[];g.car.hp=.7;for(let i=0;i<40;i++)q.update(.1);assert(!q.messages.some(m=>/ses geldi/.test(m.text)));
  const k=ASKS[0],m={id:999,from:k.f,k:k.k,text:'x',replies:[...k.r]};q.messages.push(m);q.reply(m,k.r[1],1);assert(!m.replies&&q.q[0].m.text===k.b[1]);q.reply(m,k.r[0],0);assert(q.q.filter(x=>x.m.text===k.b[0]).length===0)}
console.log('tamam');
