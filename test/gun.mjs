// node test/gun.mjs — gün akışı: adımlar, kayıttan devam, geç kalma cezası, yarım kalan iş, bütün gün dosyalarının biçimi
import assert from 'node:assert';
const E=()=>new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>'':k==='style'?{}:k==='classList'?{add(){},remove(){},toggle(){}}:k==='getContext'?()=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:1}):()=>({addColorStop(){}}),set:()=>true}):k==='offsetWidth'?1:k==='textContent'||k==='className'?'':()=>{},set:()=>true});
globalThis.document=Object.assign({},{createElement:E,getElementById:E,addEventListener(){},documentElement:E(),querySelector:E,querySelectorAll:()=>[],body:E()});globalThis.addEventListener??=()=>{};globalThis.matchMedia??=()=>({matches:false});globalThis.localStorage??={getItem:()=>null,setItem(){}};globalThis.window??=globalThis;
const{Net}=await import('../js/sokak.js'),{Gun,TATIL,GEC}=await import('../js/gunler.js'),{GUNLER}=await import('../js/gun.js'),{DS}=await import('../js/road.js');
const N=new Net(7),H=N.pose(N.homeS,N.pts[Math.round(N.homeS/DS)].hr+6.5,{});N.homePos=H;
const oyun=(gun,o={no:2,rep:TATIL().rep,puan:0})=>{const g={road:N,scene:{add(){},remove(){}},sky:{t:9/24},car:{reset(x,y,z){this.x=x;this.z=z},x:H.x,z:H.z,h:H.h,s:N.homeS,v:0},rig:{seat:{y:1,z:0}},carG:{add(){},position:{}},wallet:{pay(){},tl:9},walk:{active:false,mode:'drive',held:null,unlock(){}},phone:{render(){},push(){}},world:{update(){}},people:{l:[],add(){this.l.push({});return this.l.length},remove(){}},home:{w:(x,y,z)=>({x:H.x,y:0,z:H.z}),parked:()=>true,welcome(){}},cargo:{list:[]},opt:{name:''},toast(){},audio:null,state:'play',bitir(n){g.son=n},cam:{matrixWorld:{elements:new Array(16).fill(0)},position:{distanceToSquared:()=>0}}};return[g,new Gun(g,gun,o)]};
let n=[];const gun={id:'x',ad:'X',kisa:'x',adimlar:[{id:'a',text:'A',done:()=>n.a,dk:30},{id:'b',text:'B',puan:50,done:()=>n.b},{id:'c',text:'C',eksik:-40,done:()=>false}]};
const kos=(d,s)=>{for(let i=0;i<s*10;i++){d.update(.1)}};
{const[g,d]=oyun(gun);d.basla();kos(d,1);assert.equal(d.i,0);n.a=1;kos(d,3);assert.equal(d.i,1);assert.equal(d.puanlar,100);assert(d.saat>9.49,'dk saati ilerletir');
  const k=d.save(),[g2,e]=oyun(gun);e.load(k);e.basla();assert.equal(e.i,1);assert.equal(e.puanlar,100);assert.equal(e.liste.length,1); // kayıttan aynı adım
  g2.home.parked=()=>false;g2.sky.t=18.7/24;kos(e,2);assert.equal(e.adim.id,'don','akşam eve dönülür');assert.equal(e.puanlar,100-30-40); // B ve C yarım
  g2.car.x+=400;const r=e.rep.Annem;g2.sky.t=19.6/24;kos(e,2);assert(e.rep.Annem<r-.1,'annem kızar');assert(e.rep.Babam<.75);assert(e.puanlar<0);assert(e.ending().list.some(t=>/geç/.test(t.text)));
  g2.sky.t=21.01/24;kos(e,14);assert(e.fin&&g2.son,'gün zorla biter')}
{const[g,d]=oyun(gun);n={a:1,b:1};gun.adimlar[2].done=()=>true;d.basla();kos(d,20);assert.equal(d.i,4);assert.equal(d.adim.id,'gir');assert.equal(d.puanlar,250);const E=d.ending();assert.equal(E.stars,5);assert.equal(d.gec,0);d.kapat();assert(d.rep.Annem===.75)}
for(const G of GUNLER){assert(G.id&&G.ad&&G.kisa&&G.adimlar.length>=1);assert.equal(new Set(G.adimlar.map(a=>a.id)).size,G.adimlar.length,G.id+' tekrar eden adım');for(const a of G.adimlar)assert(a.text&&(a.to||a.done||a.update),G.id+'/'+a.id)}
{const{pack}=await import('../js/cargo.js'),{TR}=await import('../js/rig.js');for(const b of['subidon','bidonD'])assert(pack([{id:'blanket'},{id:'bread'},{id:b}],TR),'dedenin eşyaları bagaja sığmalı: '+b)}
{const w={tl:-3440,debt:0},f=GUNLER[0].adimlar.find(a=>a.id==='firin');f.update({g:{wallet:w,walk:{mode:'drive',ground:[]},sky:{snow:{layers:{}},snow2:{layers:{}}}},data:{borc:1},var:()=>false,soyle(){}});assert(w.tl-w.debt>=35,'eksideyken de ekmek alınabilmeli')}
console.log('tamam');
