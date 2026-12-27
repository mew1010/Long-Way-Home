// node test/needs.mjs — ihtiyaçların artışı, giderilmesi ve yol yardımının akışı
import assert from 'node:assert';import {T} from '../js/geo.js';import {Needs} from '../js/needs.js';import {Road} from '../js/road.js';
const acts=[],toasts=[],road={events:[{id:0}],project:(x,z)=>({s:z,d:-x}),pose:(s,d,o={})=>Object.assign(o,{x:-d,y:0,z:s,h:0}),at:(s,o={})=>Object.assign(o,{x:0,y:0,z:s,h:0,hr:8,hl:8,pad:0,p:{s}})};
const g={T,scene:new T.Scene(),cam:{position:new T.Vector3(0,1.6,8)},road,car:{s:8,d:1,x:-1,z:8,v:25},sky:{t:.5},traffic:{v:[]},world:{live:new Map()},walk:{active:false,held:null,give(id){this.held={id}}},audio:{play(){}},quests:{on:(...a)=>acts.push(a.join())},toast:t=>toasts.push(t)};
const n=g.needs=new Needs(g);const T0=[],th=n.think.bind(n);n.think=t=>{T0.push(t);th(t)};for(let m=0;m<18000;m+=5)n.update(.2);assert(n.tired>.3&&n.tired<.45,'18 km sonra az yorgun: '+n.tired);n.tired=.85;for(let i=0;i<20;i++)n.update(.2);assert(n.fx>0);assert(n.pee>.97&&n.hungry<.62&&n.lv.pee===4);assert(T0.length>=7&&T0.length<=14,'iç ses '+T0.length);
const t0=g.sky.t;n.do('rest');assert.equal(n.tired,0);assert(g.sky.t>t0);n.do('pee');assert(n.pee===0&&n.lv.pee===0);
// akü takviyesi: konuş, basılı tut, hediye, dörtlü söner, engel kalkar
const m=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial());m.material.userData.uLamp={value:new T.Vector4(0,0,1,1)};const e=road.events[0];Object.assign(e,{type:'breakdown',s0:0,s1:20,dir:1,n:1,lane:0});m.position.set(-1.7,0,10);m.updateMatrixWorld();
const l={e,grp:new T.Group(),cones:[],animals:[],haz:[m.material],col:[{}],car:{m,s:10,d:1.7,v:{L:4,wheels:[]}},driver:{x:-4,y:0,z:10,m:new T.Object3D()}};g.world.live.set(0,l);g.car.v=0;g.walk.active=true;
n.spots()[0].act();const h=n.spots()[0];assert(h.hold,'takviye adımı');for(let i=0;i<60;i++)n.spots()[0]?.hold?.(.1);assert.deepEqual(acts,['act,help']);assert(g.walk.held?.id&&!l.haz.length);
g.car.s=-60;g.cam.position.set(-6,1.6,8);for(let i=0;i<400;i++)n.update(.05);assert(e.cleared&&!l.col.length&&m.position.z>100,'araç gitti');
const s=n.save(),b=new Needs(g);b.load(JSON.parse(JSON.stringify(s)));assert(b.cl.includes(0)&&b.pee===n.pee);console.log('tamam');
// mavi çizgili P yerinde durunca bir kez mola verilir, kalkıp gelmeden ikincisi olmaz
{const c=g.car,o={...c};road.stops=[{type:'rest',s0:0,s1:9,bays:[{x:50,z:50,h:0}]}];n.sleep=0;g.walk.active=false;c.v=0;c.x=50;c.z=50.5;n.tired=.7;for(let i=0;i<60;i++)n.update(.1);assert(n.tired<.05,'park yerinde dinlenmedi');n.tired=.7;for(let i=0;i<60;i++)n.update(.1);assert(n.tired>.6,'kalkmadan ikinci mola');c.x=90;c.v=5;n.update(.1);c.v=0;for(let i=0;i<60;i++)n.update(.1);assert(n.tired>.6,'park yeri dışında dinlendi');Object.assign(c,o);road.stops=[]}
// sessiz do(), elde yiyecek yeme, kaya yuvarlarken oyuncunun kayayla yürümesi ve sürücünün dönmesi
{const n0=toasts.length;n.do('tea',1);assert.equal(toasts.length,n0,'quiet=1 mesaj basmaz');
  g.walk.held={id:'simit'};assert.equal(n.canEat(),'eat');n.hungry=.8;assert.equal(n.eatHeld(),true);assert(g.walk.held===null&&n.hungry<.1);
  const R=new Road(20261,60800);R.ensure(3000);const rs=2000,p0=R.pose(rs,0,{}),re={id:1,type:'rock',s0:rs-10,s1:rs+10,dir:1,cleared:false},rm=new T.Object3D(),rock={x:p0.x,y:p0.y,z:p0.z,s:rs,d:0,r:1,m:rm,col:{x:p0.x,z:p0.z}};
  R.events.push(re);const rl={e:re,grp:new T.Group(),cones:[],animals:[],rocks:[rock],col:[rock.col]};
  const g2={...g,road:R,car:{...g.car,s:rs},world:{live:new Map([[1,rl]])},walk:{...g.walk,active:true,mode:'out',x:p0.x+1,y:p0.y,z:p0.z,s:rs,yaw:0,step:0,sp:0}};
  const n2=new Needs(g2),hs=n2.spots().find(s=>s.id==='rock1_0');assert(hs);
  for(let i=0;i<50;i++)hs.hold(.1);assert(re.cleared&&Math.hypot(g2.walk.x-(p0.x+1),g2.walk.z-p0.z)>2&&g2.walk.step>0,'oyuncu kayayla yürüdü')}
