// Memleket kasabası ve köyü: sokak ağının (sokak.js) görüntüsü, engelleri ve trafiği. World ve Traffic'in yerine geçer.
import {T,V,Geo,mat,U} from './geo.js';
import * as M from './models.js';
import {World} from './world.js';
import {Traffic} from './traffic.js';
import {hit} from './car.js';
import {DS,W} from './road.js';
import {H,SITES} from './sokak.js';
import {Kit} from './stops.js';
import {signTex} from './signs.js';
import {rng,clamp,lerp,damp,smooth,noise,wrapPi} from './util.js';
const TS=120,key=(x,z)=>Math.floor(x/TS)+','+Math.floor(z/TS),UP=V(0,-1e4,0);
const group=(n,e)=>Math.abs(Math.sin(at0(n,e).h))>.7?0:1; // ışık kolu: 0 doğu-batı, 1 kuzey-güney
// kavşaktan sokağa bakış: çıkış açısı
const at0=(n,e)=>{const out=e.a===n;return{out,h:n.net.pts[out?e.i0:e.i1].h+(out?0:Math.PI)}};
export const LIGHT=(n,g,t)=>{const u=(t+n.x*.05+500)%48,v=g?(u+24)%48:u;return v<18?'g':v<21?'y':'r'};
export class Kasaba extends World{
  constructor(scene,road,q){super(scene,road,q);road.low=null;this.sites=[];this.tiles=new Map();this.grid=new Map();this.R=q.lite?290:440;this.plan();this.uzak()}
  put(k,v,x,z){const t=key(x,z);if(!this.tiles.has(t))this.tiles.set(t,{runs:[],nodes:[],lots:[],sites:[]});this.tiles.get(t)[k].push(v)}
  // --- yerleşim planı: bir kez, tohuma bağlı ---
  plan(){const N=this.road,r=rng(N.seed*13+5),L=[],homeP=N.pose(N.homeS,N.pts[N.homeS/DS].hr+6.5,{});
    for(const e of N.edges)for(let i=e.i0,a=i,k=null;i<=e.i1;i++){const p=N.pts[i],t=key(p.x,p.z);if(k===null)k=t;if(t!==k||i===e.i1){const m=N.pts[a];this.put('runs',[a,i],m.x,m.z);a=i;k=t}}
    for(const n of Object.values(N.nodes))this.put('nodes',n,n.x,n.z);
    for(const s of N.stops)s.o=N.pose((s.s0+s.s1)/2,14,{});for(const s of N.stations)s.o=N.pose(s.s0+64,14,{});
    const free=(x,z,h,hw,hl,g=1.2)=>{const c=Math.cos(h),s=Math.sin(h);for(const u of[-1,0,1])for(const v of[-1,0,1]){const X=x+c*hw*u+s*hl*v,Z=z-s*hw*u+c*hl*v,q=N.project(X,Z);if(Math.abs(q.d)<N.at(q.s,{}).hr+(q.d>0?N.pts[Math.round(q.s/DS)].pad:0)+g||N.nodeAt(X,Z))return false;
          if(Math.hypot(X-homeP.x,Z-homeP.z)<35||N.stops.some(o=>Math.hypot(X-o.o.x,Z-o.o.z)<33)||N.stations.some(o=>Math.hypot(X-o.o.x,Z-o.o.z)<60)||Object.values(SITES).some(o=>Math.hypot(X-o.x,Z-o.z)<o.r))return false}
      return!L.some(o=>Math.hypot(o.x-x,o.z-z)<40&&hit(o,{x,z,h,hw,hl}))};this.free=free;
    for(const[x,z,h]of[[-62,74,-Math.PI*.75],[-318,2090,.3]])if(free(x,z,h,7,7)){const o={x,z,h,hw:7,hl:7,mq:1};L.push(o);this.put('lots',o,x,z)}
    const order=[...N.edges].sort((a,b)=>b.hw-a.hw);
    for(const e of order){const cad=e.tur==='cadde',koy=e.tur==='toprak'||e.tur==='koy',mid=N.pts[(e.i0+e.i1)>>1],city=cad||Math.hypot(mid.x,mid.z)<170,step=koy?27:city?18.4:16;
      for(const row of city||!koy?[0,1]:[0])for(const n of[1,-1])for(let s=(e.a.t||6)+9;s<e.len-(e.b.t||6)-6;s+=step){const p=N.pts[e.i0+Math.round(s/DS)],v=r(),seed=r.int(0,1e6);if(p.urban<.3||v<(koy?.35:row?.4:.07))continue;const th=cad?1:0,b=city?M.block(seed,th):M.house(seed),w=N.pose(e.i0*DS+s,n*((n>0?p.hr+p.pad:p.hl)+(city?3.4+b.zg:9.2+b.d/2+(koy?r()*7:0))+row*(city?25:28)),{}),h=w.h+(n>0?Math.PI/2:-Math.PI/2);
        // ev: bahçesiyle birlikte sığmalı
        const o={x:w.x,z:w.z,h,hw:city?b.w/2+.3:7.6,hl:b.d/2+(city?.2:1),b,city,seed,v,py:p.y};if(!free(o.x,o.z,h,o.hw,o.hl,city?1.5:3.2))continue;L.push(o);this.put('lots',o,o.x,o.z)}}
    // ağaçlar: kasabada kaldırım boyu, kırda koru
    this.trees=[];for(const e of N.edges)for(let i=e.i0+3;i<e.i1-2;i++){const p=N.pts[i],near=[e.a,e.b].some(n=>Math.hypot(p.x-n.x,p.z-n.z)<n.t+9);if(p.urban>.3){if(i%4===1&&!near)for(const n of[1,-1]){if(r.chance(.38)||n>0&&p.pad>.1)continue;const w=N.pose(p.s,n*(p.hr+.95),{});this.trees.push([r.pick(['bare','bare','spruce','birch','plane']),w.x,w.z,.5+r()*.16,1])}}
      else for(let q=0;q<5;q++){const n=r.chance(.5)?1:-1,w=N.pose(p.s+r()*4,n*(p.hr+(n>0?p.pad:0)+5+r()*r()*90),{});if(free(w.x,w.z,0,2,2,2))this.trees.push([r.pick(['pine','spruce','pine','bare','oak','bush','spruce','rock']),w.x,w.z,.8+r()*.6,0])}}
    for(let i=0;i<1500;i++){const x=r.range(-720,460),z=r.range(-430,520);if(free(x,z,0,3,3,4))this.trees.push([r.pick(['bare','spruce','pine','bush','bare','oak']),x,z,.75+r()*.4,0])}
    this.trees.forEach(t=>{const k=key(t[1],t[2]),q=this.tiles.get(k);if(q)(q.trees=q.trees||[]).push(t);else this.tiles.set(k,{runs:[],nodes:[],lots:[],sites:[],trees:[t]})});this.lots=L}
  // günün kendi yapısı: build(k) bir Kit alır (stops.js). Yerel +z, h yönüne bakar; k.spot/k.man da çalışır (yer g.gun.sites üstünden okunur)
  site(o){const s={type:'site',spots:[],items:[],people:[],s0:0,s1:0,...o,o:{x:o.x,z:o.z},pos:{x:o.x,y:0,z:o.z}};this.sites.push(s);this.put('sites',s,o.x,o.z);const k=key(o.x,o.z);if(this.chunks.has(k))this.drop(k);return s}
  // uzak arazi: tek parça, yakındakilerin altında kalır
  uzak(){const n=96,S=6400,g=new T.PlaneGeometry(S,S,n,n).rotateX(-Math.PI/2).translate(-120,0,540),p=g.attributes.position,c=new Float32Array(p.count*3),a=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,H(x,z)-5);const k=.75+.25*noise(x/90,z/90);c.set([.12*k,.14*k,.07*k],i*3);a.set([.3,.2],i*2)}
    g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aG',new T.BufferAttribute(a,2));g.computeVertexNormals();this.far=new T.Mesh(g,this.mStatic.terrain);this.scene.add(this.far)}
  dispose(){super.dispose();this.scene.remove(this.far);this.far.geometry.dispose()}
  *cols(s,x,z){const q=globalThis.G?.gun;if(q&&q.scene===this.scene)yield*q.cols();const a=Math.floor(x/16),b=Math.floor(z/16);for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const l=this.grid.get(i+','+j);if(l)yield*l}}
  // engeli dokunduğu bütün 16 m'lik gözlere yazar
  index(c,on){for(const o of c.col){const R=o.r??Math.hypot(o.hw,o.hl);for(let i=Math.floor((o.x-R)/16);i<=Math.floor((o.x+R)/16);i++)for(let j=Math.floor((o.z-R)/16);j<=Math.floor((o.z+R)/16);j++){const k=i+','+j,l=this.grid.get(k);if(on){if(l)l.push(o);else this.grid.set(k,[o])}else if(l){const q=l.indexOf(o);if(q>=0)l.splice(q,1)}}}}
  drop(k){this.index(this.chunks.get(k),false);super.drop(k)}
  update(s,back,all){const c=globalThis.G?.car,p=c&&!all&&!c.fresh?c:this.road.pose(s,0,{}),D=k=>{const[a,b]=k.split(',');return Math.hypot((+a+.5)*TS-p.x,(+b+.5)*TS-p.z)};
    for(const k of this.chunks.keys())if(D(k)>this.R+150)this.drop(k);
    const want=[];for(const k of this.tiles.keys())if(!this.chunks.has(k)&&D(k)<this.R+(all?0:40))want.push([D(k),k]);want.sort((a,b)=>a[0]-b[0]);for(const[,k]of all?want:want.slice(0,1))this.build(k);
    // tesisatın dışında kalan boş zemin gözleri
    for(const[k,h]of this.chunks){const d=D(k);for(const i of h.inst){const g=i.near||(i.near=i.geometry);if(g.far)i.geometry=this.q.lite||d>190?g.far:g;if(i.small)i.visible=d<200}for(const m of h.near)m.visible=d<(this.q.lite?150:230)}}
  build(k){const t=this.tiles.get(k),N=this.road,[a,b]=k.split(',').map(Number),o={x:(a+.5)*TS,y:0,z:(b+.5)*TS},r=rng((a*73856093^b*19349663)>>>0),grp=new T.Group();grp.position.set(o.x,0,o.z);const c={grp,own:[],inst:[],col:[],low:[],near:[],k};this.chunks.set(k,c);
    const add=(g,m,sh=1,rc=1)=>{const h=new T.Mesh(g,m);h.castShadow=!!sh;h.receiveShadow=!!rc;grp.add(h);c.own.push(g);return h},R=new Geo(),LN=new Geo(),S=new Geo(),GR=new Geo(),L={},grow=(k,x,y,z,s,ry,off=0)=>{const e=[x-o.x,y,z-o.z,s,ry];e[6]=off;(L[k]=L[k]||[]).push(e)};
    Object.assign(c,{base:[],det:[],cars:[],lot:[]});c.tab=new Geo();c.tab.u=[];
    this.arazi(o,add);const sn={p:[],e:[]};
    for(const[i0,i1]of t.runs)this.yol(c,o,R,LN,S,r,i0,i1,add);
    for(const n of t.nodes)this.kavsak(c,o,R,LN,S,GR,n,sn);
    for(const q of t.lots)this.bina(c,o,S,q,grow);
    for(const q of t.sites){const y=N.gy(q.x,q.z,N.project(q.x,q.z)),st=q,kt=new Kit(this,c,S,LN,st,o,q,q.h,y);q.y=q.pos.y=y;q.build(kt);kt.end();q.on=1}
    for(const[i0,i1]of t.runs)this.stations(c,S,LN,r,i0,i1,o);
    for(const[k,x,z,s,st]of t.trees||[]){const y=N.gy(x,z,N.project(x,z));grow(k,x,y-.1,z,s,r()*6.28,st?0:9);if(k!=='bush')c.col.push({x,z,r:k==='rock'?.8:.28})}
    for(const h of c.homeP||[])grow(...h);
    if(GR.p.length){const g=GR.build(),n=g.attributes.position.count;g.setAttribute('aG',new T.BufferAttribute(new Float32Array(n*2).fill(.12),2));add(g,this.mStatic.terrain,0,1)}
    if(R.p.length)add(R.build(),this.mStatic.road,0,1);if(LN.p.length)add(LN.build(),this.mStatic.line,0,1).renderOrder=1;
    if(sn.p.length){const g=new T.BufferGeometry(),n=sn.p.length;g.setAttribute('position',new T.Float32BufferAttribute(sn.p,3));g.setAttribute('aS',new T.Float32BufferAttribute(sn.e,4));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n).fill(1),3));const nr=new Float32Array(n);for(let i=1;i<n;i+=3)nr[i]=1;g.setAttribute('normal',new T.BufferAttribute(nr,3));add(g,this.mStatic.snow,0,1).renderOrder=1}
    const M0=this.mStatic;if(c.base.length)add(M.merge(c.base),M0.stat);const dt=[...c.det,...c.lot];if(dt.length)c.near.push(add(M.merge(dt),M0.stat));if(c.cars.length)c.near.push(add(M.merge(c.cars),M0.cone));if(c.gl)add(c.gl.build(),M0.glass||(M0.glass=mat({transparent:true,opacity:.2,depthWrite:false,snow:0})),0,0);if(c.tab.p.length)add(c.tab.build(),M.tabMat(),0,1);
    if(S.p.length)add(S.build(),M0.stat,1,1);if(c.pools)this.addPools(c);this.grow(c,L);this.index(c,true);this.scene.add(grp)}
  arazi(o,add){const n=15,st=TS/n,m=n+3,P=[],col=[],mx=[],pos=[],N=this.road,Y=[];
    for(let j=0;j<m;j++)for(let i=0;i<m;i++){const x=o.x-TS/2+(i-1)*st,z=o.z-TS/2+(j-1)*st,q=N.project(x,z),p=N.pts[Math.round(q.s/DS)],e=q.d>0?p.hr+p.pad:p.hl,off=Math.abs(q.d)-e,in_=N.nodeAt(x,z)||off<(p.urban>.5?3.2:.4);Y.push(N.gy(x,z,q)-(in_?.5:.02));P.push([x,z,p,off])}
    const pos3=[],nor=[],id=[];for(let j=1;j<m-1;j++)for(let i=1;i<m-1;i++){const k=j*m+i,[x,z,p,off]=P[k];pos3.push(x-o.x,Y[k],z-o.z);const v=V((Y[k-1]-Y[k+1])/(2*st),1,(Y[k-m]-Y[k+m])/(2*st)).normalize();nor.push(v.x,v.y,v.z);this.groundCol(p,x,z,Y[k],off);const c=World.c1;col.push(c.r,c.g,c.b);mx.push(clamp(.3+noise(x/23,z/23)*.35),noise(x/31,z/31)*.3);if(i<m-2&&j<m-2){const a=(j-1)*(m-2)+i-1,b=a+1,d=a+m-2;id.push(a,d,b,b,d,d+1)}}
    const g=new T.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new T.Float32BufferAttribute(a,s));f('position',pos3,3);f('normal',nor,3);f('color',col,3);f('aG',mx,2);g.setIndex(id);add(g,this.mStatic.terrain,0,1)}
  yol(c,o,R,LN,S,r,i0,i1,add){const N=this.road,P=N.pts,e=P[i0].e,pt=(p,d,y=0)=>V(p.x-Math.cos(p.h)*d-o.x,p.y+y,p.z+Math.sin(p.h)*d-o.z),rib=(a,b,d0,d1,y,cl)=>LN.quad(pt(a,d0,y),pt(a,d1,y),pt(b,d1,y),pt(b,d0,y),cl,0,UP),ta=e.a.t,tb=e.b.t,Y='#e0a92f',Wt='#e4e4de';
    for(let i=i0;i<i1;i++){let a=P[i],b=P[i+1];const s=a.s-e.i0*DS,rest=e.len-s,city=a.urban>.5;if(s+DS<=ta||rest<=tb)continue;
      if(s<ta)a=this.kes(e,ta);if(rest-DS<tb)b=this.kes(e,e.len-tb); // kavşak ağzında kes
      const hp=N.homePad&&a.s>=N.homeS-32&&e.b.id==='EV',tone=(a.dirt?.1:a.urban>.8?.042:.036)+noise(a.s/300,7)*.006,mt=a.dirt?[1.6,1.32,1]:[1,1,1.03],cs=[[-1e3,.96]];
      if(hp&&a.pad+b.pad>0)R.quad(pt(a,a.hr),pt(a,a.hr+a.pad),pt(b,b.hr+b.pad),pt(b,b.hr),'#94866f',0,UP);
      for(let q=-a.L;q<a.R;q++)for(const[u,k]of[[.06,1.06],[.95,.8],[1.75,1.02],[2.55,.8],[3.44,1.06]])cs.push([q*W+u,k]);cs.push([1e3,.96]);
      for(let j=0;j<cs.length-1;j++){const[d0,c0]=cs[j],[d1,c1]=cs[j+1],E=(d,p)=>d<-900?-p.hl:d>900?p.hr+(hp?0:p.pad):d,A=pt(a,E(d0,a)),B=pt(a,E(d1,a)),C=pt(b,E(d1,b)),D=pt(b,E(d0,b));for(const[v,k]of[[A,c0],[B,c1],[C,c1],[A,c0],[C,c1],[D,c0]]){R.p.push(v.x,v.y,v.z);R.n.push(0,1,0);R.c.push(tone*k*mt[0],tone*k*mt[1],tone*k*mt[2]);R.e.push(0)}}
      for(const n of[1,-1]){if(n>0&&hp)continue;const d=n>0?a.hr+a.pad:-a.hl,f=n>0?b.hr+b.pad:-b.hl;this.kaldirim(S,pt(a,d),pt(a,d+n),pt(b,f),pt(b,f+n),city)}
      if(e.hump===a.s){const y0=N.pts[i].y,H=u=>.085*(1+Math.cos(u/1.3*Math.PI))/2+.012,q=(u,d)=>{const m=N.pose(e.hump+u,d,{});return V(m.x-o.x,y0+H(u),m.z-o.z)};for(let t=0;t<8;t++)for(let l=0,n=Math.round(e.hw*2/.55),w=e.hw*2/n;l<n;l++){const u=(t/4-1)*1.3,v=((t+1)/4-1)*1.3,d=-e.hw+l*w;LN.quad(q(u,d),q(u,d+w),q(v,d+w),q(v,d),l&1?'#c9a227':'#1b1b1d',0,UP)}
        for(const n of[1,-1]){const m=N.pose(e.hump-n*24,n*(e.hw+.6),{});S.at(m.x-o.x,m.y+.1,m.z-o.z,m.h);S.box(0,0,0,.07,2.3,.07,'#8b9299');S.m=null;const g=new T.Mesh(World.pg||(World.pg=new T.PlaneGeometry(1,1)),signTex('bump',{}));g.scale.setScalar(.75);g.position.set(m.x-o.x-Math.sin(m.h)*n*.05,m.y+2.2,m.z-o.z-Math.cos(m.h)*n*.05);g.rotation.y=m.h+(n>0?Math.PI:0);c.grp.add(g)}}
      if(a.dirt)continue;const j=i-e.i0,dash=j%3===0;if(!(a.pad>1))rib(a,b,a.hr-.5,a.hr-.36,.012,Wt);rib(a,b,-a.hl+.36,-a.hl+.5,.012,Wt);
      if(e.tur==='cadde'){for(const n of[1,-1]){rib(a,b,n*.08-.05,n*.08+.05,.012,Y);if(dash)rib(a,b,n*W-.07,n*W+.07,.012,Wt)}}else if(dash)rib(a,b,-.07,.07,.012,e.tur==='koy'?Y:Wt);
      const near=s<ta+14||rest<tb+14;
      if(city&&j%8===3&&!near)for(const n of j%16===3?[1]:[-1]){if(n>0&&hp)continue;const w=pt(a,n*((n>0?a.hr+a.pad:a.hl)+.7),.12);S.at(w.x,w.y,w.z,a.h);M.lampPost(S,n);S.m=null;c.col.push({x:w.x+o.x,z:w.z+o.z,r:.15});this.pool(c,w.x+Math.cos(a.h)*n*1.7,w.y+.05,w.z-Math.sin(a.h)*n*1.7,7)}
      else if(!city&&j%9===4&&!near){const w=pt(a,-(a.hl+(a.dirt?1.6:5)),-.3);const y=N.gy(w.x+o.x,w.z+o.z,N.project(w.x+o.x,w.z+o.z,a.s));S.at(w.x,y,w.z,a.h);M.pole(S);S.m=null;c.col.push({x:w.x+o.x,z:w.z+o.z,r:.2})}
      if(city&&!near&&!(a.pad>.1))for(const n of[1,-1]){const u=(j+(n>0?0:23))%50,f=u===6&&e.tur==='cadde'?M.busStop:u===13||u===38?M.bench:u===17||u===30?M.bin:u===26?M.cabinet:0;if(!f||n>0&&hp)continue;const w=pt(a,n*(a.hr+(u===6?2.1:2.4)),.14);S.at(w.x,w.y,w.z,a.h+(n>0?Math.PI/2:-Math.PI/2));f(S);S.m=null;c.col.push({x:w.x+o.x,z:w.z+o.z,h:a.h+Math.PI/2,hw:u===6?1.9:.5,hl:u===6?.6:.25})}}
    // kar örtüsü: kavşak alanları düğümde çizilir
    const A=Math.max(i0,e.i0+Math.ceil(ta/DS)),B=Math.min(i1,e.i1-Math.ceil(tb/DS));if(B>A)this.snowRoad(P,A,B,(p,d,y)=>pt(p,d,y),add)}
  kes(e,s){const o=this.road.at(e.i0*DS+s,{});return{...o.p,x:o.x,y:o.y,z:o.z,h:o.h,hr:o.hr,hl:o.hl,pad:o.pad,s:e.i0*DS+s}}
  // a->b boyunca kaldırım; a1,b1 dışa doğru birim adım
  kaldirim(S,a,a1,b,b1,city){const q=(p,p1,k,y)=>V(p.x+(p1.x-p.x)*k,p.y+y,p.z+(p1.z-p.z)*k),y=city?.14:-.03,w=city?3:.5,f=city?'#b9b2a6':'#7d735f';S.quad(q(a,a1,0,city?.14:0),q(a,a1,w,y),q(b,b1,w,y),q(b,b1,0,city?.14:0),f,0,UP);
    if(city)S.quad(a,q(a,a1,0,.14),q(b,b1,0,.14),b,'#d9d3c7',0,q(a,a1,9,0));S.quad(q(a,a1,w,y),q(a,a1,w+1.2,-.7),q(b,b1,w+1.2,-.7),q(b,b1,w,y),'#8d8676',0,UP)}
  kavsak(c,o,R,LN,S,GR,n,sn){const N=this.road,y=n.y,P=(x,z,h=0)=>V(x-o.x,y+h,z-o.z);let ring;
    if(!n.t){if(n.k==='end'&&n.id!=='EV'){ring=[];for(let i=0;i<20;i++){const a=i/20*6.2832;ring.push([n.x+Math.cos(a)*8.5,n.z+Math.sin(a)*8.5])}}else return}
    else{const E=n.e.map(e=>{const{out,h}=at0(n,e),q=this.kes(e,out?n.t:e.len-n.t),f=[Math.sin(h),Math.cos(h)],l=[f[1],-f[0]],city=q.urban>.5;return{e,out,h,q,f,l,w:q.hr,city,L:[q.x+l[0]*q.hr,q.z+l[1]*q.hr],R:[q.x-l[0]*q.hr,q.z-l[1]*q.hr]}}).sort((a,b)=>Math.atan2(a.f[0],a.f[1])-Math.atan2(b.f[0],b.f[1]));ring=[];
      E.forEach((a,i)=>{const b=E[(i+1)%E.length],A=a.L,B=b.R,dt=wrapPi(b.h-a.h);ring.push(a.R); // açı arttıkça sola döner: a'nın solu ile b'nin sağı arasında köşe
        // köşe eğrisi: kenar çizgilerinin kesişimi denetim noktası
        const D=a.f[0]*b.f[1]-a.f[1]*b.f[0];let C=[(A[0]+B[0])/2,(A[1]+B[1])/2];if(n.k==='ring'){const m=Math.atan2(C[1]-n.z,C[0]-n.x),d=Math.hypot(C[0]-n.x,C[1]-n.z);const x=(2*19.5-d);C=[n.x+Math.cos(m)*x,n.z+Math.sin(m)*x]}else if(Math.abs(D)>.25&&dt>0){const t=((B[0]-A[0])*b.f[1]-(B[1]-A[1])*b.f[0])/D;C=[A[0]+a.f[0]*t,A[1]+a.f[1]*t]}
        const K=8,cv=[];for(let j=0;j<=K;j++){const t=j/K,u=1-t;cv.push([0,1].map(k=>u*u*A[k]+2*u*t*C[k]+t*t*B[k]))}ring.push(...cv.slice(0,-1));
        const nr=j=>{const p=cv[Math.max(0,j-1)],q=cv[Math.min(K,j+1)],d=Math.hypot(q[0]-p[0],q[1]-p[1])||1;let v=[(q[1]-p[1])/d,-(q[0]-p[0])/d];if(j===0)v=a.l;if(j===K)v=[-b.l[0],-b.l[1]];else if(v[0]*(cv[j][0]-n.x)+v[1]*(cv[j][1]-n.z)<0&&j)v=[-v[0],-v[1]];return v};
        for(let j=0;j<K;j++){const p=cv[j],q=cv[j+1],u=nr(j),v=nr(j+1);this.kaldirim(S,P(...p),P(p[0]+u[0],p[1]+u[1]),P(...q),P(q[0]+v[0],q[1]+v[1]),a.city||b.city)}
        // sokak adı tabelası
        if(a.city&&i%2===0){const m=cv[K/2],u=nr(K/2),x=m[0]+u[0]*1.6,z=m[1]+u[1]*1.6;S.at(x-o.x,y,z-o.z,0);S.cyl(0,0,0,.045,.045,2.9,6,'#8b9299');S.m=null;for(const[q,h]of[[a,2.45],[b,2.72]]){const g=new T.Mesh(World.pg||(World.pg=new T.PlaneGeometry(1,1)),signTex('shop',{t:q.e.ad,w:1.5,h:.24,bg:'#1f5fa8',fg:'#fff'}));for(const s of[0,Math.PI]){const k=s?g.clone():g;k.scale.set(1.5,.24,1);k.position.set(x-o.x+q.f[0]*.5+Math.cos(q.h+s-Math.PI/2)*0,y+h,z-o.z+q.f[1]*.5);k.rotation.y=q.h+Math.PI/2+s;k.translateZ(.012);c.grp.add(k)}}c.col.push({x,z,r:.08})}});
      // yaya geçidi, dur çizgisi, ışık direği, göbek tabelası
      for(const q of E){if(!q.city)continue;const at=(d,f)=>V(q.q.x+q.f[0]*f-q.l[0]*d-o.x,q.q.y+.014,q.q.z+q.f[1]*f-q.l[1]*d-o.z),bar=(d0,d1,f0,f1)=>LN.quad(at(d0,f0),at(d1,f0),at(d1,f1),at(d0,f1),'#e4e4de',0,UP);for(let d=-q.w+.6;d<q.w-.8;d+=1)bar(d,d+.5,.6,3.2);bar(-q.w+.5,-.15,4.2,4.6);
        const d=-(q.w+.75),x=q.q.x+q.f[0]*4.4-q.l[0]*d,z=q.q.z+q.f[1]*4.4-q.l[1]*d;
        if(n.k==='light'){S.at(x-o.x,y+.1,z-o.z,q.h);S.cyl(0,0,0,.07,.06,3.5,8,'#3a3f44');S.box(0,2.5,.02,.34,1,.22,'#17191b');S.m=null;c.col.push({x,z,r:.1});const g=group(n,q.e),b=['#ff3b28','#ffb020','#35e07a'].map((cl,i)=>{const m=new T.Mesh(World.bulb||(World.bulb=new T.CircleGeometry(.14,14)),new T.MeshBasicMaterial({color:cl}));m.scale.setScalar(.85);m.position.set(x-o.x+q.f[0]*.14,y+3.4-i*.31,z-o.z+q.f[1]*.14);m.rotation.y=q.h;c.grp.add(m);return{m,on:new T.Color(cl).multiplyScalar(2.3),off:new T.Color(cl).multiplyScalar(.13)}});(c.sig=c.sig||[]).push({n,g,b})}
        else if(n.k==='ring'){S.at(x-o.x,y+.1,z-o.z,q.h);S.box(0,0,-.03,.07,2.9,.07,'#8b9299');S.m=null;for(const[t,h]of[['ring',2.5],['yield',1.7]]){const m=new T.Mesh(World.pg||(World.pg=new T.PlaneGeometry(1,1)),signTex(t,{}));m.scale.setScalar(.75);m.position.set(x-o.x+q.f[0]*.03,y+h,z-o.z+q.f[1]*.03);m.rotation.y=q.h;c.grp.add(m)}c.col.push({x,z,r:.1})}}}
    const t=n.e[0].tur==='toprak'?.1:.042,C=P(n.x,n.z);for(let i=0;i<ring.length;i++){const a=P(...ring[i]),b=P(...ring[(i+1)%ring.length]),cc=(a.x-C.x)*(b.z-C.z)-(a.z-C.z)*(b.x-C.x)<0?[C,a,b]:[C,b,a];if(n.k!=='ring'||1)for(const v of cc){R.p.push(v.x,v.y,v.z);R.n.push(0,1,0);R.c.push(t,t,t*1.03);R.e.push(0);sn.p.push(v.x,v.y+.018,v.z);sn.e.push(1.2,v===C?9:1.6,0,0)}}
    if(n.k==='ring'){const K=28,f=(r,i,h)=>{const a=i/K*6.2832;return P(n.x+Math.cos(a)*r,n.z+Math.sin(a)*r,h)};for(let i=0;i<K;i++){S.quad(f(8.5,i,0),f(8.5,i+1,0),f(8.4,i+1,.16),f(8.4,i,.16),i%2?'#f4f4f0':'#d63a26',0,V(n.x-o.x,y,n.z-o.z));S.quad(f(8.4,i,.16),f(8.4,i+1,.16),f(8,i+1,.17),f(8,i,.17),'#d9d3c7',0,UP);GR.quad(f(8,i,.17),f(8,i+1,.17),f(3,i+1,.5),f(3,i,.5),'#3a4a22',0,UP)}
      // ortada havuzlu saat kulesi
      S.at(n.x-o.x,y+.3,n.z-o.z,.3);S.cyl(0,0,0,3,2.9,.6,20,'#a79c8a');S.cyl(0,.6,0,2.7,2.7,.02,20,'#5d7f8c');S.box(0,0,0,1.7,7,1.7,'#c9bda6',0,.86,.86);S.box(0,7,0,1.9,.2,1.9,'#a79c8a');S.box(0,7.2,0,1.5,1.7,1.5,'#d8cdb8');S.box(0,8.9,0,1.9,.18,1.9,'#a79c8a');S.box(0,9.1,0,1.7,1.5,1.7,'#5c4a3c',0,.05,.05);for(let k=0;k<4;k++){const a=k*Math.PI/2,s=Math.sin(a),q=Math.cos(a);S.box(s*.77,7.6,q*.77,q?.95:.03,.95,q?.03:.95,'#fff3cf',7);S.box(s*.79,8.05,q*.79,.05,.34,.05,'#1b1c1e');S.box(s*.79+q*.12,8.05,q*.79+s*.12,q?.26:.04,.05,q?.04:.26,'#1b1c1e')}S.m=null;c.col.push({x:n.x,z:n.z,r:3})}}
  bina(c,o,S,q,grow){const N=this.road,y=H(q.x,q.z),b=q.b,put=(k,g,x,Y,z,ry,m={})=>c[k].push({g,x:x-o.x,y:Y,z:z-o.z,ry,...m}),loc=(x,z)=>({x:q.x+Math.cos(q.h)*x+Math.sin(q.h)*z,z:q.z-Math.sin(q.h)*x+Math.cos(q.h)*z}),col=(x,z,hw,hl)=>c.col.push({...loc(x,z),h:q.h,hw,hl});
    if(q.mq){S.at(q.x-o.x,y,q.z-o.z,q.h);M.townHall(S);S.m=null;col(0,0,7,7);return}
    const Y=q.city?q.py+.1:y;put('base',b.base,q.x,Y,q.z,q.h);put('det',b.det,q.x,Y,q.z,q.h);col(0,0,b.w/2,b.d/2);for(const m of b.more)col(m.x,m.z,m.hw,m.hl);for(const g of b.signs)M.tab(c.tab,g,q.x-o.x,Y,q.z-o.z,q.h);
    if(q.city){S.at(q.x-o.x,q.py+.12,q.z-o.z,q.h);S.box(0,-1.2,b.zg+.35,b.w+1,1.2,1.5,'#a39d92');S.m=null;return}
    const gy=(x,z)=>{const a=loc(x,z);return N.gy(a.x,a.z,N.project(a.x,a.z))},zf=b.d/2+2.1;put('lot',b.yard,q.x,y,q.z,q.h,{zf,k:(gy(0,b.F+1)-y)/(b.F+1-zf),kx:(gy(6,b.F)-gy(-6,b.F))/12});for(const[k,x,z,a]of b.plants){const g=loc(x,z);grow(k,g.x,gy(x,z)-.05,g.z,a,x+z)}
    if(b.car&&q.v>.45){const[x,z]=b.car,k=loc(x,z+.9);put('cars',M.parked(M.vehicle,['hatch','sedan','oldsedan','wagon','mini','suv'][q.seed%6],q.seed>>3),k.x,gy(x,z+.9)+.06,k.z,q.h+(q.seed&4?Math.PI:0),{zf:1e9,k:0});c.col.push({...k,h:q.h,hw:.9,hl:2.2})}}
  tick(dt,t){this.tt=t;const nv=U.uNight.value>.05;for(const c of this.chunks.values()){if(c.vol)c.vol.visible=nv;for(const s of c.sig||[]){const k={r:0,y:1,g:2}[LIGHT(s.n,s.g,t)];s.b.forEach((b,i)=>b.m.material.color.copy(i===k?b.on:b.off))}}M.tabMat().emissiveIntensity=.04+U.uNight.value*(U.uBloom.value>.5?.52:.42)}
  // oyuncu kırmızıda geçti mi: kavşağa bu karede girdiyse o kolun ışığı
  gecti(x,z,h){const n=this.road.nodeAt(x,z),was=this.wn;this.wn=n;if(!n||n===was||n.k!=='light')return false;const e=n.e.reduce((a,b)=>Math.cos(at0(n,a).h+Math.PI-h)>Math.cos(at0(n,b).h+Math.PI-h)?a:b);return LIGHT(n,group(n,e),this.tt)==='r'}
}
// --- trafik: araçlar şerit çizgisini izler, kavşakta dönüş eğrisine geçer ---
const line=(p,o={})=>{const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,cum,L:cum.at(-1),...o}};
const on=(l,u)=>{u=clamp(u,0,l.L-.001);let a=0,b=l.cum.length-1;while(b-a>1){const m=a+b>>1;l.cum[m]<=u?a=m:b=m}const t=(u-l.cum[a])/(l.cum[b]-l.cum[a]||1),A=l.p[a],B=l.p[b];return[lerp(A[0],B[0],t),lerp(A[1],B[1],t),Math.atan2(B[0]-A[0],B[1]-A[1])]};
export class Sokak extends Traffic{
  constructor(...a){super(...a);this.lanes=[];const N=this.road;for(const e of N.edges)for(const dir of[1,-1]){const A=dir>0?e.a:e.b,B=dir>0?e.b:e.a,n=e.tur==='cadde'?2:1;for(let k=0;k<n;k++){const p=[],end=e.id===N.edges.length-1&&dir>0?70:0,t0=A.t||10,t1=(B.t||10)+end;for(let s=t0;s<=e.len-t1;s+=Math.min(DS,Math.max(.5,e.len-t1-s))){const q=N.pose((dir>0?s:e.len-s)+e.i0*DS,dir*(k+.5)*W,{});p.push([q.x,q.z]);if(s>=e.len-t1-.01)break}
          if(p.length>4)this.lanes.push(line(p,{e,dir,k,n,A,B,v:e.v/3.6,lane:1}))}}
    for(const l of this.lanes){l.next=this.lanes.filter(m=>m.A===l.B&&(m.e!==l.e||l.B.k==='end')&&(m.n<2||l.n<2||m.k===l.k||l.B.k==='ring'));if(!l.next.length)l.next=this.lanes.filter(m=>m.A===l.B)}
    for(const n of Object.values(N.nodes))n.in=new Set();this.cc=new Map()}
  // kavşak içi eğri
  con(a,b){const k=this.lanes.indexOf(a)+'>'+this.lanes.indexOf(b);let c=this.cc.get(k);if(c)return c;const P=a.p.at(-1),Q=b.p[0],hp=on(a,a.L).at(2),hq=on(b,0)[2],n=a.B,p=[];
    if(n.k==='ring'){const R=a.k&&b.k||a.n<2?16.5:13,t0=Math.atan2(P[1]-n.z,P[0]-n.x),t1=Math.atan2(Q[1]-n.z,Q[0]-n.x);let d=((t0-t1)%6.2832+6.2832)%6.2832;if(d<.3)d+=6.2832;const m=Math.max(6,Math.round(d*8));p.push(P);for(let i=1;i<m;i++){const u=i/m,A=t0-d*u,D0=Math.hypot(P[0]-n.x,P[1]-n.z),e=Math.min(1,Math.min(u,1-u)*d/.42);p.push([n.x+Math.cos(A)*lerp(D0,R,smooth(0,1,e)),n.z+Math.sin(A)*lerp(D0,R,smooth(0,1,e))])}p.push(Q)}
    else{const D=Math.hypot(Q[0]-P[0],Q[1]-P[1]),k=n.k==='end'?11:D*.42;for(let i=0;i<=12;i++){const t=i/12,u=1-t;p.push([0,1].map(c=>{const f=c?Math.cos:Math.sin;return u*u*u*P[c]+3*u*u*t*(P[c]+f(hp)*k)+3*u*t*t*(Q[c]-f(hq)*k)+t*t*t*Q[c]}))}}
    const l=line(p),da=Math.abs(wrapPi(hq-hp));c=Object.assign(l,{n,to:b,v:n.k==='ring'?6.5:da>1?5.5:da>.4?7.5:Math.min(a.v,11),turn:da>.5?Math.sign(wrapPi(hq-hp)):0});this.cc.set(k,c);return c}
  cross(a,b){if(a===b)return false;const k=a.id??=++this.cid||(this.cid=1),m=b.id??=++this.cid,q=k<m?k+'|'+m:m+'|'+k;let r=this.cc.get(q);if(r===undefined){r=a.p.some(p=>b.p.some(s=>Math.hypot(p[0]-s[0],p[1]-s[1])<2.5));this.cc.set(q,r)}return r}
  target(){return{9:7,17:12,26:19,38:27}[this.density]||15}
  spawn(x,z,far0,far1){const r=this.r,c=[];for(const l of this.lanes)for(let u=6;u<l.L-8;u+=14){const p=l.p[Math.min(l.p.length-1,Math.floor(u/DS))],D=Math.hypot(p[0]-x,p[1]-z);if(D>far0&&D<far1)c.push([l,u])}if(!c.length)return null;const[l,u]=r.pick(c),p=on(l,u);if(this.v.some(o=>o.P&&Math.hypot(o.P.x-p[0],o.P.z-p[1])<16))return null;
    const K=this.list||(this.list=this.kinds());let kind=r.pick(K);const v=this.make(kind);Object.assign(v,{seg:l,u,v:l.v*.6,dir:1,lane:l.k,s:0,d:0,vd:0,sig:0,brake:0,flash:0,fq:[],fcd:0,hon:0,free:null,a:0,hz:0,wait:0,tail:0,mul:r.range(.82,1.08),still:0,reck:r.chance(.12)});this.plan(v);this.v.push(v);this.place(v);return v}
  kinds(){const out=[];for(const k of KINDS_)if(!k[1]&&k[2]>0&&!/tractor|semi|truck|dump|mixer|flatbed|bus|plow/.test(k[0]))for(let i=0;i<Math.ceil(k[2]);i++)out.push(k);return out}
  plan(v){const l=v.seg;v.nx=this.r.pick(l.next);v.con=this.con(l,v.nx)}
  fill(car){for(let i=0;i<60&&this.v.length<this.target();i++)this.spawn(car.x,car.z,45,300)}
  place(v,dt=0){const P=v.P||(v.P={g:0});if(v.free){const f=v.free;P.x=f.x;P.z=f.z;P.h=f.h;P.y=this.road.gy(f.x,f.z,this.road.project(f.x,f.z,v.rs||0));return P}const a=on(v.seg,v.u+1.3),b=on(v.seg,v.u-1.3),back=v.u<1.3&&v.ps?on(v.ps,v.ps.L-1.3+v.u):b;const h=Math.atan2(a[0]-back[0],a[1]-back[1])+(v.dl||0),l=v.lat||0;P.x=lerp(a[0],back[0],.5)+Math.cos(h)*l;P.z=lerp(a[1],back[1],.5)-Math.sin(h)*l;if(P.h===undefined)P.h=h;else if(dt>0)P.h=wrapPi(P.h+wrapPi(h-P.h)*(1-Math.exp(-16*dt)));const q=this.road.project(P.x,P.z,v.rs||0);v.rs=q.s;P.y=this.road.gy(P.x,P.z,{s:q.s,d:clamp(q.d,-6,6)});return P}
  // önündeki yolun örnekleri; ilk engele kadar boşluk
  gap(v,car,ped,lat=v.latT||0,all=!!lat){const look=9+v.v*2.2,O=[];for(const o of this.v)if(o!==v&&Math.abs(o.P.x-v.P.x)+Math.abs(o.P.z-v.P.z)<60&&!(v.sab>0&&!o.free))O.push([o.P.x,o.P.z,o.P.h,o.L/2,o.W/2,o.free?0:o.v,o]);O.push([car.x,car.z,car.h,2.2,.88,car.v,car]);if(ped)O.push([ped.x,ped.z,0,.1,.5,0,ped]);let best=[1e9,0,null];
    for(let x=v.front+.4;x<v.front+look;x+=1.6){let l=v.seg,u=v.u+x;if(u>l.L){u-=l.L;l=l.lane?v.con:l.to;if(u>l.L&&!l.lane){u-=l.L;l=l.to}}const p=on(l,u);p[0]+=Math.cos(p[2])*lat;p[1]-=Math.sin(p[2])*lat;for(const[ox,oz,h,hl,hw,sp,o]of O){const dx=p[0]-ox,dz=p[1]-oz,f=dx*Math.sin(h)+dz*Math.cos(h),w=dx*Math.cos(h)-dz*Math.sin(h);if(Math.abs(f)<hl+.5&&Math.abs(w)<hw+v.W/2+.3){const c=Math.cos(h-p[2]);if(o.v>1&&c<-.5&&o!==car&&!all)continue;best=[x-v.front,Math.max(0,sp*c),o];break}}if(best[2])break}return best}
  update(dt,car,inp){if(dt<=0)return;this.me=car;this.t+=dt;this.ansT-=dt;const sn=Math.sin(car.h),cs=Math.cos(car.h),ped=this.ped;
    for(const v of[...this.v]){const D=Math.hypot(v.P.x-car.x,v.P.z-car.z);if(D>370||v.gone||(v.still>25||v.free&&v.free.t>25)&&D>40&&this.unseen(v)){v.con?.n.in.delete(v);this.remove(v)}}
    if(this.v.length<this.target()&&(this.spT=(this.spT||0)-dt)<0){this.spT=.4;this.spawn(car.x,car.z,170,330)}
    for(const v of this.v){if(v.free){this.slide(v,dt);continue}const l=v.seg,inC=!l.lane;let want=(inC?l.v:l.v*v.mul)*(this.cover>.3?.92:1),stop=1e9;const rest=l.L-v.u-v.front;v.hon=Math.max(0,v.hon-dt);v.sab=Math.max(0,(v.sab||0)-dt);
      if(!inC){const c=v.con,n=c.n,hu=l.e.hump;if(hu){const q=l.e.hp||(l.e.hp=this.road.pose(hu,0,{})),x=q.x-v.P.x,z=q.z-v.P.z,f=x*Math.sin(v.P.h)+z*Math.cos(v.P.h);if(f>-3&&f<32)want=Math.min(want,5.5+Math.max(0,f)*.3)}want=Math.min(want,Math.sqrt(c.v*c.v+4.4*Math.max(0,rest)));v.sig=rest<45?c.turn:0;
        if(!n.in.has(v)&&rest<Math.max(16,v.v*v.v/5+6)){let ok=true;if(n.k==='light')ok=LIGHT(n,group(n,l.e),this.t)==='g';
          if(ok&&n.t)for(const o of n.in)if(o!==v&&(o.con===c||o.seg===c?false:this.cross(o.seg.lane?o.con:o.seg,c))&&!(n.k==='ring'&&this.uzakta(o,v))){ok=false;break}
          // oyuncu kavşaktaysa bekle
          if(ok&&n.t&&car.v>1&&this.road.nodeAt(car.x,car.z)===n&&Math.hypot(car.x-v.P.x,car.z-v.P.z)<30&&rest>1)ok=false;
          // önündeki izin almadan sıraya girmez, yoksa birbirini beklerler
          if(ok&&rest<14&&!this.v.some(o=>o!==v&&o.seg===l&&o.u>v.u&&!n.in.has(o)))n.in.add(v);else if(!ok)stop=Math.max(.1,rest-(n.t&&this.road.pts[l.e.i0].urban>.5?5:1))}}
      else v.sig=l.turn;
      const[g,sp,who]=this.gap(v,car,ped),am=v.heavy?1.2:2.2,ss=2.2+Math.max(0,v.v*1.2+v.v*(v.v-sp)/(2*Math.sqrt(am*3.2)));
      let a=am*(1-(v.v/Math.max(want,.5))**(v.v>want?2:4));if(who)a-=am*(ss/Math.max(g,.5))**2;if(stop<90)a-=am*((1.2+v.v*1.1+v.v*v.v/(2*Math.sqrt(am*3.2)))/Math.max(stop,.5))**2;if(stop<.9&&v.v<1.6||who&&g<1)a=-6;a=clamp(a,-8,am);v.v=Math.max(0,v.v+a*dt);if(v.v<.05&&a<0)v.v=0;v.a=a;v.brake=a<-.7||v.v<.2?1:0;v.nod=damp(v.nod||0,a,6,dt);
      v.still=v.v<.3?v.still+dt:0;if(who&&who!==car&&who!==ped&&v.still>7&&stop>50&&!who.free&&(inC||!who.seg.lane)&&Math.cos(who.P.h-v.P.h)<.7){v.sab=2.5;v.still=0} // iki araç birbirini bekliyorsa biri geçer
      // yolda duran arabanın (ya da kazanın) solundan, karşı şerit boşsa geçer
      if(!inC&&who&&!v.latT&&v.still>3.5&&(who===car?car.v<.4:who.free)&&rest>26){const o=this.gap(v,car,ped,3.1,true);if(!o[2]||o[0]>32)Object.assign(v,{latT:3.1,latS:3})}else if(v.latT&&(v.latS-=dt)<0){const o=this.gap(v,car,ped,0);if(!o[2]||o[0]>14||rest<14)v.latT=0}
      {const o=v.lat||0,s=clamp((v.latT||0)-o,-Math.min(1.7,v.v*.45)*dt,Math.min(1.7,v.v*.45)*dt);v.lat=o+s;v.dl=damp(v.dl||0,Math.atan2(s/dt,Math.max(v.v,2)),6,dt)}
      if(who===car&&v.still>5&&car.v<.6&&v.hon<=0&&stop>50){v.hon=this.r.range(7,14);this.sound('horn',v)}
      const du=v.v*dt;v.u+=du;v.sp+=du;while(v.u>v.seg.L){v.u-=v.seg.L;v.ps=v.seg;if(v.seg.lane)v.seg=v.con;else{v.seg.n.in.delete(v);v.seg=v.seg.to;this.plan(v)}}
      // kavşak ve dönel kavşak eğriliğine göre ön tekerlek dönüş açısı
      {const h1=on(v.seg,v.u+2.4)[2],h0=on(v.seg,v.u-1.2)[2];v.st=damp(v.st||0,clamp(wrapPi(h1-h0)*1.15+(v.dl||0)*.7,-.42,.42),10,dt)}
      this.place(v,dt);if(v.fq.length){if((v.fq[0]-=dt)<=0)v.fq.shift()}v.flash=v.fq.length%2;v.hz=Math.max(0,v.hz-dt);
      if(inp?.flash&&v.fcd<=0&&Math.cos(v.P.h-car.h)<-.8&&Math.hypot(v.P.x-car.x,v.P.z-car.z)<50){v.fq=[.3,.2];v.fcd=9}v.fcd-=dt}
    // main ve hud araçları oyuncunun ekseninde s,d ile okur
    for(const v of this.v){const x=v.P.x-car.x,z=v.P.z-car.z,c=Math.cos(v.P.h-car.h);v.s=car.s+x*sn+z*cs;v.d=car.d+(-x*cs+z*sn);v.dir=c>=0?1:-1}
    this.clash()}
  // göbekte karşı taraftaki araç yolu kesmez
  uzakta(o,v){return Math.hypot(o.P.x-v.P.x,o.P.z-v.P.z)>21}
  clash(){for(const a of this.v){if(!a.free)continue;for(const b of this.v){if(a===b||Math.abs(a.P.x-b.P.x)+Math.abs(a.P.z-b.P.z)>12)continue;let k;for(const A of this.boxes(a))for(const B of this.boxes(b))k||=hit(A,B);if(k&&Math.hypot(a.free.vx,a.free.vz)>1){const f=this.hitBy(b);f.vx+=-k.nx*1.5;f.vz+=-k.nz*1.5;a.free.vx*=.6;a.free.vz*=.6}}}}
  slide(v,dt){v.s=v.rs||0;super.slide(v,dt);v.rs=v.s;v.limp=false;if(!v.free)return;v.con?.n.in.delete(v);if(v.v<.3&&v.free.t>5&&!v.wreck)this.geri(v)}
  // hafif çarpılan araç kendi şeridine döner
  geri(v){const f=v.free,l=v.seg;let b=[1e9,0];for(let u=0;u<l.L;u+=1){const p=on(l,u),D=Math.hypot(p[0]-f.x,p[1]-f.z);if(D<b[0])b=[D,u]}if(b[0]<1.6&&Math.cos(on(l,b[1])[2]-f.h)>.9){v.free=null;v.u=b[1];v.v=0}else if(f.t>12&&this.unseen(v))v.gone=true}
  soft(v){if(v.free)this.geri(v);v.hz=4}
}
import {KINDS as KINDS_} from './models.js';
