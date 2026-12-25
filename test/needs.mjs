// node test/needs.mjs — ihtiyaçların artışı, giderilmesi ve yol yardımının akışı
import assert from 'node:assert';import {T} from '../js/geo.js';import {Needs} from '../js/needs.js';
const acts=[],toasts=[],road={events:[{id:0}],project:(x,z)=>({s:z,d:-x}),pose:(s,d,o={})=>Object.assign(o,{x:-d,y:0,z:s,h:0}),at:(s,o={})=>Object.assign(o,{x:0,y:0,z:s,h:0,hr:8,hl:8,pad:0,p:{s}})};
const g={T,scene:new T.Scene(),cam:{position:new T.Vector3(0,1.6,8)},road,car:{s:8,d:1,x:-1,z:8,v:25},sky:{t:.5},traffic:{v:[]},world:{live:new Map()},walk:{active:false,held:null,give(id){this.held={id}}},audio:{play(){}},quests:{on:(...a)=>acts.push(a.join())},toast:t=>toasts.push(t)};
const n=g.needs=new Needs(g);const T0=[],th=n.think.bind(n);n.think=t=>{T0.push(t);th(t)};for(let m=0;m<18000;m+=5)n.update(.2);assert(n.tired>.8&&n.tired<1&&n.fx>0,'18 km sonra yorgun: '+n.tired);assert(n.pee>.97&&n.hungry<.62&&n.lv.pee===4);assert(T0.length>=7&&T0.length<=14,'iç ses '+T0.length);
const t0=g.sky.t;n.do('rest');assert.equal(n.tired,0);assert(g.sky.t>t0);n.do('pee');assert(n.pee===0&&n.lv.pee===0);
// akü takviyesi: konuş, basılı tut, hediye, dörtlü söner, engel kalkar
const m=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());m.material.userData.uLamp={value:new T.Vector4(0,0,1,1)};const e=road.events[0];Object.assign(e,{type:'breakdown',s0:0,s1:20,dir:1,n:1,lane:0});m.position.set(-1.7,0,10);m.updateMatrixWorld();
const l={e,grp:new T.Group(),cones:[],animals:[],haz:[m.material],col:[{}],car:{m,s:10,d:1.7,v:{L:4,wheels:[]}},driver:{x:-4,y:0,z:10,m:new T.Object3D()}};g.world.live.set(0,l);g.car.v=0;g.walk.active=true;
n.spots()[0].act();const h=n.spots()[0];assert(h.hold,'takviye adımı');for(let i=0;i<60;i++)n.spots()[0]?.hold?.(.1);assert.deepEqual(acts,['act,help']);assert(g.walk.held?.id&&!l.haz.length);
g.car.s=-60;g.cam.position.set(-6,1.6,8);for(let i=0;i<400;i++)n.update(.05);assert(e.cleared&&!l.col.length&&m.position.z>100,'araç gitti');
const s=n.save(),b=new Needs(g);b.load(JSON.parse(JSON.stringify(s)));assert(b.cl.includes(0)&&b.pee===n.pee);console.log('tamam');
