// Yol üstü durakları ve benzinliklerin hava-su ünitesi. Yerel eksen: +z yola bakar (z=0 cep ağzı, eksi cebin dibi), +x geliş yönüne (geriye) bakar.
import {T,V,Geo,mat,U} from './geo.js';
import {signTex} from './signs.js';
import {rng,lerp,damp,clamp,smooth} from './util.js';
import {itemMesh,ITEMS} from './cargo.js';
import {SELL} from './quests.js';
import {PRICE,tl} from './wallet.js';
import {repairCost,repairLabel,doRepair,HUY,HUY_TL} from './care.js';
import {groundY} from './road.js';
import * as CM from './models.js';
import {platesFor} from './plate.js';
const WOOD='#8a6241',WOOD2='#a67a50',STEEL='#8b9299',PACK=['#c8372d','#e3a72f','#2f5d8a','#3f7d58','#f0ece2','#d9722e','#7c3f58','#6aa7b8','#e9d9a8'];
// şeffaf vitrin camı: nokta ışığı süt gibi dağıtmaz, içerisi net görünür
const glassM=new T.MeshBasicMaterial({color:'#8ba8b5',transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide});
// dinlenme park yerleri [kaç araç, orta x, ön kenar z]: durunca dinlenilir (needs.js), kar buradan kürenir (world.js)
export const BAY={rest:[5,2,-4],cafe:[4,3,-4.6],view:[4,3,-3.6],station:[5,21,-4.6]};
let self=null;
// kasası olan dükkânda para kasada ödenir, tezgâhta hemen
const take=(g,id,st)=>{const p=PRICE[id]||0;if(p&&!g.wallet.can(p)||!g.walk.give(id)||!p)return;if(st.till)g.wallet.debt+=p;else{g.wallet.pay(p);g.audio?.play('coin',.6);g.toast?.('−'+tl(p),1.8)}};
// masada kahve: karşında arkadaşın oturuyorsa sohbet de dinlendirir
const cay=g=>{const w=g.walk;if(!g.wallet.can(20))return;g.wallet.pay(20);g.audio?.play('place',.6);g.needs?.do('tea',1);g.quests?.on('act','tea');if(!w.masa)return g.toast('Sıcacık kahve iyi geldi · −'+tl(20),3);w.masa.cay=1;self.yudum=0;const l=(g.oda?.digerleri||[]).filter(p=>p.d?.o&&p.d.f&&Math.hypot(p.d.f[0]-w.x,p.d.f[2]-w.z)<2.2).map(p=>p.ad);if(l.length)g.needs?.do('view',1);g.toast((l.length?l.join(' ve ')+' ile karşılıklı kahve içtiniz':'Oturup kahveni içtin')+' · −'+tl(20),3.5)};
const doo=(k,snd,msg,p=0)=>g=>{if(p){if(!g.wallet.can(p))return;g.wallet.pay(p)}g.audio?.play(snd,.6);g.needs?.do(k,!!msg);g.quests?.on('act',k);if(msg)g.toast?.(p?msg.replace(/\.$/,'')+' · −'+tl(p):msg,3)};
// kurucu yardımcı: yerel çizim, çarpışma, yazı, eşya ve etkileşim noktası
export class Kit{
  constructor(W,c,S,LN,st,o,w,ry,y){Object.assign(this,{W,c,S,LN,st,o,w,ry,y,GL:new Geo(),r:rng(W.road.seed+Math.round(st.s0)*7)});st.spots=[];st.items=[];st.people=[];st.isik=[];st.rooms=[];this.n0=S.e.length;this.on()}
  on(){this.S.at(this.w.x-this.o.x,this.y,this.w.z-this.o.z,this.ry)}
  wl(x,z){const c=Math.cos(this.ry),s=Math.sin(this.ry);return{x:this.w.x+c*x+s*z,z:this.w.z-s*x+c*z}}
  at(x,y,z){const q=this.wl(x,z);return{x:q.x,y:this.y+y,z:q.z}}
  b(...a){this.S.box(...a);return this}
  col(x,z,w,d){this.c.col.push({...this.wl(x,z),h:this.ry,hw:w/2,hl:d/2})}
  post(x,z,r){this.c.col.push({...this.wl(x,z),r})}
  solid(x,y,z,w,h,d,cl,ex){this.b(x,y,z,w,h,d,cl,ex);this.col(x,z,w,d);if(y+h>1.9)this.c.col.at(-1).duvar=true}
  mesh(g,m,x,y,z,ry=0,s=1){const h=new T.Mesh(g,m),q=this.wl(x,z);h.position.set(q.x-this.o.x,this.y+y,q.z-this.o.z);h.rotation.y=this.ry+ry;h.scale.setScalar(s);this.c.grp.add(h);return h}
  text(t,x,y,z,w,h,bg='#f4f1e6',fg='#1d1f24',ry=0){const W=this.W.constructor;this.mesh(W.pg||(W.pg=new T.PlaneGeometry(1,1)),signTex('shop',{t,w,h,bg,fg}),x,y,z,ry).scale.set(w,h,1)}
  tree(k,x,z,s=1){const m=this.mesh(this.W.plants[k],this.W.mStatic.plant,x,-.1,z,this.r()*6,s);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=this.W.mStatic.plantD;this.post(x,z,.3)}
  lawn(x,z,w,d){const g=new T.PlaneGeometry(w,d,4,4).rotateX(-Math.PI/2),n=g.attributes.position.count,f=(v,k)=>new T.Float32BufferAttribute(new Array(n).fill(v).flat(),k);g.setAttribute('color',f([.16,.2,.07],3));g.setAttribute('aG',f([.15,.1],2));this.c.own.push(g);this.mesh(g,this.W.mStatic.terrain,x,.05,z).receiveShadow=true;
    for(const e of[1,-1]){this.b(x,-.3,z+e*d/2,w+.16,.38,.16,'#b9b2a6');this.b(x+e*w/2,-.3,z,.16,.38,d,'#b9b2a6')}}
  pool(x,z,r){const q=this.wl(x,z);this.W.pool(this.c,q.x-this.o.x,this.y+.07,q.z-this.o.z,r)}
  spot(label,x,y,z,o){const q=this.at(x,y,z);this.st.spots.push({id:this.st.type+this.st.s0+'_'+this.st.spots.length,pos:V(q.x,q.y,q.z),r:.3,label,max:2.4,...o})}
  item(id,label,x,y,z,n=3,ry=0){const w=ITEMS[id].size[0]+.03,st=this.st;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*w;st.items.push({id,...this.at(x+u*Math.cos(ry),y,z-u*Math.sin(ry)),ry:this.ry+ry})}this.spot(label+(PRICE[id]?' · '+tl(PRICE[id]):''),x,y+ITEMS[id].size[1]/2,z,{item:id,act:g=>take(g,id,st)})}
  man(x,z,ry,kind='musteri',pose='stand',y=0,turn=0){this.st.people.push({...this.at(x,y,z),h:this.ry+ry,kind,pose,turn})}
  // oturulabilen sandalye: ry bakılan yön
  sandalye(x,z,ry){const q=this.at(x,0,z),o={...q,yaw:this.ry+ry},dolu=g=>g.oda?.digerleri.some(p=>p.d?.o&&p.d.f&&Math.hypot(p.d.f[0]-q.x,p.d.f[2]-q.z)<.5);this.spot('Masaya otur',x,.5,z,{r:.28,on:g=>!g.walk.masa&&!g.needs?.canEat()&&!dolu(g),act:g=>g.walk.sandalye(o)})}
  ye(x,y,z,r=.65){this.spot(()=>self?.g?.needs?.canEat()==='water'?'Otur, elindekini iç':'Otur, elindekini ye',x,y,z,{r,max:2.8,on:g=>!!g.needs?.canEat(),act:g=>g.needs?.eatHeld()})}
  tamir(x,y,z,r=.5){const q=this.at(x,y,z);this.spot(()=>repairLabel(self?.g)||'',x,y,z,{r,max:3.4,on:g=>repairCost(g)>0&&Math.hypot(g.car.x-q.x,g.car.z-q.z)<60,act:g=>{g.people?.talkNear?.(q);doRepair(g)}})}
  parking(n,x0=0,z0=-4.6){const d=V(0,-1e4,0),f=(x,z)=>{const q=this.wl(x,z);return V(q.x-this.o.x,this.y+.014,q.z-this.o.z)};for(let i=0;i<=n;i++){const x=x0+(i-n/2)*2.7;this.LN.quad(f(x-.06,z0),f(x+.06,z0),f(x+.06,z0-5),f(x-.06,z0-5),'#e4e4de',0,d)}}
  // mavi çerçeveli dinlenme parkı: her yerde P, başında tabela
  dinlen([n,x0,z0]){this.parking(n,x0,z0);const W=this.W.constructor,pg=W.pg||(W.pg=new T.PlaneGeometry(1,1)),d=V(0,-1e4,0),f=(x,z)=>{const q=this.wl(x,z);return V(q.x-this.o.x,this.y+.013,q.z-this.o.z)},C='#2f6fc0',w=n*1.35,Q=(a,b,c,e)=>this.LN.quad(f(a,c),f(b,c),f(b,e),f(a,e),C,0,d);Q(x0-w,x0+w,z0-5.2,z0-4.9);Q(x0-w,x0+w,z0+.02,z0+.2);this.st.bays=[];
    for(let i=0;i<n;i++){const x=x0+(i-(n-1)/2)*2.7,m=this.mesh(pg,signTex('shop',{t:'P',w:1,h:1,bg:'#1f5fa8',fg:'#fff'}),x,.03,z0-.95);m.rotation.set(-Math.PI/2,this.ry,0,'YXZ');m.scale.set(.95,.95,1);const q=this.wl(x,z0-2.5);this.st.bays.push({...q,h:this.ry})}
    const x=x0-w-.5,z=z0-4.6;this.S.cyl(x,0,z,.05,.05,3.1,7,'#59626a');this.post(x,z,.1);this.b(x,2.13,z,1.96,.92,.05,'#e9ecef');this.text('P  REST AREA',x,2.6,z+.04,1.9,.86,'#1f5fa8','#fff');this.text('P  REST AREA',x,2.6,z-.04,1.9,.86,'#1f5fa8','#fff',Math.PI)}
  // bahçe çiti: alçak beton üstünde tel panel, zemini izler. pts: köşe listesi
  fence(pts){const R=this.W.road,gy=(x,z)=>{const q=this.wl(x,z);return clamp(groundY(R,q.x,q.z,R.project(q.x,q.z,this.st.s0+28,60),true)-this.y,-2.2,2.6)};
    for(let i=0;i<pts.length-1;i++){const[a,b]=pts[i],[c,d]=pts[i+1],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/2.6)),k=L/n,ax=Math.abs(d-b)>Math.abs(c-a);
      for(let j=0;j<=n;j++){const x=a+(c-a)*j/n,z=b+(d-b)*j/n,y=gy(x,z);this.b(x,y-.6,z,.08,2.5,.08,'#6b7278');if(j===n)continue;const X=x+(c-a)/n,Z=z+(d-b)/n,m=(x+X)/2,o=(z+Z)/2,Y=(y+gy(X,Z))/2,B=(h,t,w,cl)=>this.b(m,Y+h,o,ax?w:k,t,ax?k:w,cl);
        B(-1.2,1.55,.16,'#a7a297');for(const h of[.5,.95,1.4,1.8])B(h,.03,.03,'#6f8a78');for(let q=1;q<12;q++){const u=(q/12-.5)*k;this.b(m+(ax?0:u),Y+.35,o+(ax?u:0),.018,1.48,.018,'#6f8a78')}}
      this.col((a+c)/2,(b+d)/2,ax?.2:L,ax?L:.2)}}
  // tuvalet kapıları; p: ücret
  wc(x,z,p=0){for(const e of[-1.3,1.3])this.spot(p?'Tuvalete gir · '+tl(p):'Tuvalete gir',x+e,1.1,z,{r:.5,max:2.8,act:doo('pee','pour','Oh be, dünya varmış.',p)})}
  lamp(x,z){this.S.cyl(x,0,z,.08,.06,4.6,6,'#4a5157');this.b(x,4.6,z,.5,.12,.5,'#4a5157');this.b(x,4.53,z,.42,.08,.42,'#ffe3a3',6);this.post(x,z,.12);this.pool(x,z,6)}
  bin(x,z){this.S.cyl(x,.12,z,.24,.28,.75,10,'#3f7d58');this.S.cyl(x,.86,z,.3,.3,.06,10,'#2d5a40');this.post(x,z,.28)}
  pot(x,z,cl='#c8372d'){this.S.cyl(x,0,z,.17,.24,.36,9,'#b5613c');this.S.blob(x,.52,z,.27,.24,.27,'#4f7040',1,.2);for(let i=0;i<6;i++)this.S.blob(x+Math.cos(i*1.05)*.2,.6+(i%3)*.07,z+Math.sin(i*1.05)*.2,.06,.05,.06,cl,0,0)}
  crate(x,z,y,f){this.b(x,y,z,.62,.03,.42,WOOD2);for(const e of[1,-1]){this.b(x,y,z+e*.2,.62,.2,.025,WOOD2);this.b(x+e*.3,y,z,.025,.2,.4,WOOD)}for(let i=0;i<12;i++)this.S.blob(x-.23+(i%4)*.153,y+.17,z-.13+Math.floor(i/4)*.13,.075,.07,.07,f,1,.04)}
  // raf: dolu ürün sıraları; ax=1 ise z boyunca uzanır, f önün yönü; skip: elle alınacak ürünlere ayrılan boş katlar
  shelf(x,z,w,tiers,ax=0,f=1,skip=[],y0=.12,dy=.44){const B=(u,y,v,a,h,d,cl,ex)=>ax?this.b(x+v*f,y,z+u,d,h,a,cl,ex):this.b(x+u,y,z+v*f,a,h,d,cl,ex),H=y0+tiers*dy;B(0,0,-.2,w,H,.04,'#d9d5ca');for(const e of[1,-1])B(e*w/2,0,0,.04,H,.42,STEEL);
    for(let t=0;t<tiers;t++){const y=y0+t*dy;B(0,y-.04,0,w,.035,.42,'#e9e5da');B(0,y-.05,.215,w,.05,.012,'#f7f2dd');if(skip.includes(t))continue;let u=-w/2+.06;while(u<w/2-.16){const k=.07+this.r()*.09,h=.12+this.r()*.2,n=2+Math.floor(this.r()*3),cl=this.r.pick(PACK);for(let i=0;i<n&&u<w/2-.1;i++){B(u+k/2,y,.05,k*.92,h,.22,cl);B(u+k/2,y+h*.35,.163,k*.7,h*.3,.006,cl==='#f0ece2'?'#2f5d8a':'#f7f2e4');u+=k}u+=.03}}
    ax?this.col(x,z,.45,w):this.col(x,z,w,.45)}
  gableX(x,y,z,w,h,d,cl,wall){const q=this.wl(x,z);this.S.at(q.x-this.o.x,this.y,q.z-this.o.z,this.ry+Math.PI/2);this.S.gable(0,y,0,d,h,w,cl,wall);this.on()}
  awning(x,y,z,w,cl,L=1.4,drop=.38){const n=Math.round(w/.45),k=w/n;for(let i=0;i<n;i++){const a=x-w/2+i*k,q=[V(a,y,z),V(a+k,y,z),V(a+k,y-drop,z+L),V(a,y-drop,z+L)],e=[V(a,y-drop,z+L),V(a+k,y-drop,z+L),V(a+k,y-drop-.16,z+L),V(a,y-drop-.16,z+L)],c=i%2?'#f4efe2':cl;for(const s of[-9,9]){this.S.quad(...q,c,0,V(a,y+s,z));this.S.quad(...e,c,0,V(a,y,z+L+s))}}for(const e of[1,-1])this.b(x+e*(w/2-.05),y-drop,z+L/2,.03,.03,L,STEEL)}
  // dükkân gövdesi: sıvalı duvar, camlı cephe, boş kapı ağzı (dx); yalnızca tavan lambaları parlar
  shop({x=0,z=-11.6,w=11,d=6.8,h=3,dx=0,dw=1.9,wall='#efe3cc',trim='#8c4a34',inn='#8f8a7e',floor='#c9bfae',roof=1,aw,name,bg,fg='#fff',open}){const b=(...a)=>this.b(...a),zb=z-d,m=z-d/2;(this.st.isik||=[]).push({...this.at(x,h-.5,m),u:this.ry,w:w/2-1.5});(this.st.rooms||=[]).push({...this.at(x,0,m),h:this.ry,hw:w/2,hl:d/2,H:h+.25});
    b(x,-1.2,m,w+.3,1.24,d+.3,'#a9a294');b(x,.035,m,w-.3,.02,d-.2,floor);
    this.solid(x,0,zb+.1,w,h,.2,wall);b(x,.05,zb+.21,w-.4,h-.05,.02,inn,17);for(const e of[1,-1]){this.solid(x+e*(w/2-.1),0,m,.2,h,d,wall);b(x+e*(w/2-.21),.05,m,.02,h-.05,d-.4,inn,17);b(x+e*(w/2-.15),0,z+.02,.36,h,.3,wall)}
    b(x,h,m,w+.1,.22,d+.1,wall);b(x,h-.02,m,w-.4,.02,d-.3,'#8f8c84',17);b(x,h+.2,m,w+.4,.1,d+.5,trim);for(let i=0;i<Math.floor(w/3);i++)b(x-w/2+1.5+i*3,h-.07,m,.18,.05,Math.min(2.4,d-2),'#fffbe8',7);
    if(!open){b(x,2.35,z,w-.2,h-2.35,.2,wall);for(const e of[1,-1]){const a=e>0?dx+dw/2:-w/2+.3,q=e>0?w/2-.3:dx-dw/2,L=q-a,c=x+(a+q)/2;if(L<.3)continue;this.solid(c,0,z,L,.55,.2,wall);b(c,0,z+.1,L,.3,.05,trim);b(c,.55,z,L,.06,.3,'#d9d3c7');for(const y of[.6,2.28])b(c,y,z,L,.07,.09,'#f6f4ee');const n=Math.max(1,Math.round(L/1.5));for(let i=0;i<=n;i++)b(a+x+L*i/n,.6,z,.07,1.7,.09,'#f6f4ee');this.GL.box(c,.62,z,L,1.66,.02,'#fff')}
      b(x+dx,.035,z+.5,dw,.015,.9,'#6d675f')}
    else b(x,h-.45,z,w-.2,.45,.2,wall);
    if(roof)this.gableX(x,h+.28,m,w+1,1.5,d+1.2,'#b5512f',wall);else{b(x,h+.3,z-.1,w+.1,.5,.2,wall);b(x-w/4,h+.3,zb+1.6,1,.7,.7,'#cfd2d3')}
    if(aw)this.awning(x,2.62,z+.12,w-.4,aw);if(name){const L=Math.min(w-1,6.4),Z=roof?z+.75:z+.32;b(x,h-.28,Z,L+.12,.82,.08,'#3b4045');this.text(name,x,h+.13,Z+.05,L,.74,bg,fg)}
    this.pool(x,z+2.2,6)}
  // kasa tezgâhı ve ödeme
  till(x,z,w=1.7,cl=WOOD2,ax=0){const st=this.st,q=this.at(x,1.15,z);st.till=1;ax?this.solid(x,0,z,.6,.95,w,cl):this.solid(x,0,z,w,.95,.6,cl);ax?this.b(x,.95,z,.68,.04,w+.08,'#e9e5da'):this.b(x,.95,z,w+.08,.04,.68,'#e9e5da');this.b(x,.99,z,.34,.1,.36,'#2a2d31');this.b(x,1.09,z,.28,.2,.06,'#2a2d31');this.b(x,1.12,z+.035,.22,.13,.01,'#8fd3a8',7);
    this.spot(()=>'Parasını öde · '+tl(window.G.wallet.debt),x,1.15,z,{r:.45,max:2.8,on:()=>window.G.wallet.debt>0,act:g=>{g.people?.talkNear?.(q);g.wallet.pay(g.wallet.debt);g.wallet.debt=0;g.audio?.play('coin',.6);g.toast?.('Ödendi. İyi yolculuklar!',2.5)}})}
  // emanet koli noktası: teklif alma, teslim ve vazgeçme (tatil günlerinde kurulmaz)
  emanet(x,z,ry=0,y=0){if(this.W.road.net)return;const H=y||.78;
    if(!y){this.solid(x,0,z,.62,H,.48,WOOD);this.b(x,H-.03,z,.66,.04,.52,WOOD2)}
    for(const e of[-.2,.2])this.b(x+e,H,z-.24,.03,.34,.03,STEEL);
    this.b(x,H+.32,z-.24,.56,.22,.03,'#1f5fa8');this.text('LOCKERS',x,H+.43,z-.222,.52,.18,'#1f5fa8','#fff');
    this.st.drop={...this.at(x,H,z),ry:this.ry+ry};const q=this.at(x,H+.22,z);
    this.spot(()=>self?.g?.quests?.jobLabel?.(this.st)||'',x,H+.22,z,{r:.42,max:2.8,on:g=>!!g.quests?.jobLabel?.(this.st),act:g=>{g.people?.talkNear?.(q);g.quests?.jobAct?.(this.st)}})}
  table(x,z,cl,pic){const b=(...a)=>this.b(...a);if(pic){b(x,.7,z,1.8,.06,.8,WOOD2);for(const e of[1,-1]){b(x,.42,z+e*.72,1.8,.05,.28,WOOD2);b(x+e*.65,0,z,.09,.7,.12,WOOD);b(x+e*.65,.36,z,.08,.06,1.6,WOOD);for(const q of[1,-1])b(x+e*.65,0,z+q*.7,.08,.42,.1,WOOD)}this.col(x,z,1.8,1.5);return}
    b(x,.71,z,.9,.03,.9,WOOD);b(x,.735,z,.96,.012,.96,cl);for(let i=0;i<9;i+=2)b(x-.32+(i%3)*.32,.746,z-.32+Math.floor(i/3)*.32,.3,.004,.3,'#f7f2e4');this.S.cyl(x,0,z,.05,.05,.7,6,'#3b4045');b(x,0,z,.5,.03,.5,'#3b4045');this.col(x,z,.9,.9);
    for(const e of[1,-1]){const c=x+e*.85;b(c,.44,z,.4,.04,.4,WOOD2);b(c+e*.19,.48,z,.03,.42,.38,WOOD2);for(const p of[1,-1])for(const q of[1,-1])b(c+p*.17,0,z+q*.17,.035,.44,.035,WOOD)}
    for(const e of[1,-1]){this.S.cyl(x+e*.22,.75,z+e*.1,.034,.036,.08,10,'#f0ece2');this.S.cyl(x+e*.22,.826,z+e*.1,.03,.03,.005,10,'#3d2415');b(x+e*.26,.772,z+e*.1,.024,.04,.012,'#f0ece2')}}
  // dükkân içinde kalan yüzeyler (zemin, tezgâh, raf) kar tutmaz: tür 18; üçgen başına, yoksa tür köşeler arasında kayar
  karsiz(){const{p,e}=this.S,m=(i,k)=>(p[i*3+k]+p[i*3+3+k]+p[i*3+6+k])/3;for(let i=this.n0;i<e.length;i+=3)if(!e[i]&&!e[i+1]&&!e[i+2]&&this.st.rooms.some(r=>{const dx=m(i,0)+this.o.x-r.x,dz=m(i,2)+this.o.z-r.z,y=m(i,1)-r.y,c=Math.cos(r.h),s=Math.sin(r.h);return y>.03&&y<r.H-.3&&Math.abs(dx*c-dz*s)<r.hw-.12&&Math.abs(dx*s+dz*c)<r.hl-.08}))e[i]=e[i+1]=e[i+2]=18}
  end(){this.karsiz();this.S.m=null;if(this.GL.p.length){const g=this.GL.build();this.c.own.push(g);this.mesh(g,glassM,0,0,0).renderOrder=4}}
}
// yere boyalı ok: noktalar boyunca gövde, sonda uç
const arrow=(k,...P)=>{const up=V(0,-1e4,0),f=(x,z)=>{const q=k.wl(x,z);return V(q.x-k.o.x,k.y+.016,q.z-k.o.z)},C='#f1f1ea';P.forEach(([x,z],i)=>{const n=P[i+1];if(!n)return;const L=Math.hypot(n[0]-x,n[1]-z),a=(n[0]-x)/L,b=(n[1]-z)/L,w=.1,e=i<P.length-2?w:0,s=i?w:0,X=n[0]+a*e,Z=n[1]+b*e;x-=a*s;z-=b*s;k.LN.quad(f(x-b*w,z+a*w),f(x+b*w,z-a*w),f(X+b*w,Z-a*w),f(X-b*w,Z+a*w),C,1,up);
  if(!e)k.LN.tri(f(X-b*.42,Z+a*.42),f(X+b*.42,Z-a*.42),f(X+a*1.1,Z+b*1.1),C,1,up)})};
// çalıştığımız iş hanı: cam cepheli altı kat, aydınlık giriş, önünde küçük meydan. st.office kapı önüdür
const office=(k,x,z,sign)=>{const b=(...a)=>k.b(...a),w=21,d=13,F=3.5,n=6,m=z-d/2,ST='#b8b2a6',FR='#2c3238';
  b(x,-1.5,z/2-1.2,w+4,1.53,-z-2.4,'#a39d92');for(let i=0;i<=12;i++)b(x-w/2-1+i*1.92,.03,z/2-1.2,.03,.004,-z-2.6,'#8b857a');for(let i=0;i<4;i++)b(x,.031,-3+i*-1.8,w+4,.004,.03,'#8b857a');
  k.solid(x,-1.5,m-.3,w,F+1.5,d-.6,'#6f6b64');b(x,.03,z-.28,w-1,F-.2,.06,'#d9c9a6',17);b(x,F,m,w,F*(n-1),d,'#5d6a73');
  // giriş katı: ışıklı lobi, cam kapı, sütunlar
  for(const e of[-1,1]){b(x+e*6.6,.03,z-.1,5.6,.35,.2,ST);b(x+e*3.4,.03,z-.2,.5,F,.7,ST);b(x+e*(w/2-.35),.03,z-.2,.7,F,.7,ST);k.solid(x+e*3.4,0,z,.5,.05,.7,ST)}
  b(x,.03,z-.2,3.6,F-1,.05,'#f3e3bd',17);for(const u of[-1.7,-.03,1.7])b(x+u,.03,z-.05,.08,2.55,.1,FR);b(x,2.55,z-.05,3.5,.1,.12,FR);for(const u of[-.16,.16])b(x+u,.95,z+.02,.03,.6,.05,'#d5d9dc');
  for(let i=0;i<5;i++)for(const e of[-1,1])b(x+e*(4.3+i*1.15),.38,z-.05,.06,F-.6,.1,FR);b(x-6.5,.4,z-.2,2.4,.95,.05,'#7a5638',17);b(x+7,.4,z-.2,.9,1.5,.05,'#41603a',17);
  b(x,F-.35,z+1.1,7.4,.22,2.6,FR);b(x,F-.37,z+1.1,6.8,.02,2.2,'#fff3d2',17);b(x,.034,z+1,3.2,.012,1.5,'#4b4f54');
  // cam cephe: her pencere ayrı, gece bir kısmı yanar
  for(let f=1;f<n;f++){const y=f*F;b(x,y-.18,m,w+.24,.5,d+.24,ST);for(let i=0;i<9;i++){const u=x-w/2+1.35+i*2.29,l=k.r()<.42;b(u,y+.5,z+.03,2.0,F-.95,.08,l?'#f2d9a0':'#33434f',l?12:0);b(u,y+.5,z+.08,.05,F-.95,.05,FR);b(u-1.14,y+.3,z+.06,.2,F-.5,.16,'#cfc9bd')}
    for(let i=0;i<5;i++)for(const e of[-1,1]){const l=k.r()<.35;b(x+e*(w/2+.03),y+.5,z-1.5-i*2.5,.08,F-.95,1.9,l?'#f2d9a0':'#33434f',l?12:0)}}
  b(x,n*F-.1,m,w+.5,.35,d+.5,'#8f897d');b(x,n*F+.25,z-.1,w+.3,.6,.2,ST);b(x+4,n*F+.2,m-2,4,1.7,3,'#9aa0a3');
  sign('NORTHGATE PLAZA',x,F+.02,z+2.46,6.6,.6,0,'#1b2a3a');
  for(const e of[-1,1]){k.lamp(x+e*9.6,-3.6);k.solid(x+e*7.6,.03,-6.2,3.2,.5,1,'#8d877b');for(let i=0;i<5;i++)k.S.blob(x+e*7.6-1.2+i*.6,.72,-6.2,.36,.32,.42,'#3c5c30',1,.2)}
  k.tree('oak',x-10.9,-5.6,.55);b(x-4.3,.4,-8.6,1.7,.06,.45,WOOD2);for(const e of[-1,1])b(x-4.3+e*.7,.03,-8.6,.08,.38,.4,STEEL);k.col(x-4.3,-8.6,1.7,.5);k.bin(x+4.4,-8.8);
  k.man(x+3.1,-7.4,-2.2,'musteri','stand',.03);k.man(x+2.2,-6.7,.9,'kasiyer','stand',.03);k.man(x-14,-2.4,-1.5,'musteri','stand',.03);
  const q=k.wl(x-.6,-6.9);k.st.office={x:q.x,z:q.z,h:k.ry-.62}};
const PAINT=['#c9ccce','#2c3e57','#8c2620','#e8e6df','#4a5a4c','#77818a','#1f2226','#b08a4a'];
const DRAW={
  // başlangıç otoparkı: arka sıradan çıkılır, oklar sağa, sola ve bariyere götürür
  parking(k){const b=(...a)=>k.b(...a),st=k.st,W=k.W,X=i=>1+(i-6.5)*2.7,wh=[],GR='#b9b2a6';
    for(const z of[-3,-14.5,-19.5,-31])k.parking(14,1,z);
    const lot=(i,z,kd,back)=>{const v=CM.vehicle(kd),x=X(i),m=k.mesh(v.g,mat({lamp:true}),x,.02,z,back?Math.PI:0);m.material.userData.uPaint.value.set(PAINT[(i*3+Math.round(-z))%8]);m.castShadow=m.receiveShadow=true;if(v.plates){const p=platesFor(v,i*5+Math.round(-z));m.add(p);k.c.own.push(p.geometry,p)}k.c.own.push(m.material);m.updateMatrix();for(const w of v.wheels)wh.push(m.matrix.clone().multiply(new T.Matrix4().compose(V(w.x,w.r,w.z),new T.Quaternion(),V(w.w,w.r,w.r))));k.col(x,z,v.W,v.L)};
    const C=[[10,-33.5,'hatch'],[6,-33.5,'wagon',1],[7,-17,'sedan'],[3,-17,'oldsedan'],[11,-22,'mini',1],[4,-22,'suv'],[2,-33.5,'sedan',1],[12,-33.5,'suv'],[1,-5.5,'hatch'],[6,-5.5,'oldsedan',1],[10,-5.5,'wagon'],[9,-17,'hatch',1],[1,-22,'mini']];for(const c of W.q.lite?C.slice(0,7):C)lot(...c);
    const wm=new T.InstancedMesh(k.constructor.wg||(k.constructor.wg=CM.wheelGeo()),W.mStatic.stat,wh.length);wh.forEach((m,i)=>wm.setMatrixAt(i,m));wm.frustumCulled=false;wm.castShadow=true;k.c.own.push(wm);k.c.grp.add(wm);
    // çevre: alçak duvar ve tel çit; yola bakan yüzde çalı
    const wall=(x,z,w,d)=>{k.solid(x,-.6,z,w,1.3,d,'#aaa398');b(x,.7,z,w+.1,.07,d+.1,'#c9c2b5')};wall(1,-37.2,70,.25);wall(-34,-19.5,.25,35.4);wall(36,-23.6,.25,27.2);wall(36,-3.4,.25,3.2); // 36'daki boşluk yaya girişi
    const hedge=(x0,x1)=>{const w=x1-x0,c=(x0+x1)/2;b(c,-.3,-1.6,w,.42,1.5,GR);b(c,.1,-1.6,w-.3,.65,.9,'#2f4a27');for(let x=x0+.4;x<x1-.3;x+=.55)k.S.blob(x,.62+k.r()*.12,-1.6+(k.r()-.5)*.2,.46,.4,.58,k.r.pick(['#3c5c30','#35532b','#476a37']),1,.25);k.col(c,-1.6,w,1.5);k.c.col.at(-1).soft=true};hedge(-20.5,19.6);hedge(-33.8,-31.6);hedge(31.6,35.8);
    // alçak ada: araba da yaya da üstüne çıkabilir (road.low)
    const low=(x,z,w,d)=>(k.c.low||=[]).push({...k.wl(x,z),h:k.ry,hw:w/2,hl:d/2,t:k.y+.12});
    for(const x of[-19.5,21.5])for(const[z,d]of[[-19.5,9.6]]){b(x,-.3,z,1.6,.42,d,GR);low(x,z,1.6,d);for(const q of[2.6,-2.6]){k.tree('bush',x,z+q,.5);k.c.col.pop()}}
    for(const[x,z]of[[-19.5,-19.5],[21.5,-19.5],[1,-19.5]])k.lamp(x,z);
    // çıkış bariyeri ve görevli kulübesi (gate: Stops.update açar)
    b(-22,-.3,-6,2.2,.42,4.6,GR);low(-22,-6,2.2,4.6);k.col(-22,-6,1.5,2);b(-22,.12,-6,1.5,.95,2,'#e9e5da');b(-22,1.07,-6,1.42,1.1,1.92,'#26343d');for(const x of[-22.7,-21.3])for(const z of[-6.95,-5.05])b(x,1.05,z,.1,1.15,.1,'#f4f1e6');b(-22,2.2,-6,1.9,.14,2.4,'#2b66b1');k.man(-22.4,-7.75,Math.PI,'kasiyer','stand',.12);k.pool(-24.5,-6,5);
    const boom=(x,z,L)=>{const g=new Geo();for(let i=0;i*.6<L;i++)g.box(-.3-i*.6,-.05,0,.6,.1,.05,i%2?'#d8342a':'#f4f1e6',2);const m=k.mesh(g.build(),W.mStatic.stat,x,1,z);k.c.own.push(m.geometry);m.rotation.order='YXZ';m.castShadow=true;b(x,0,z,.32,1.12,.32,'#e3a72f');b(x,1.12,z,.14,.1,.14,'#ff5a3c',6);const n=k.c.col.length;k.col(x-L/2,z,L,.12);k.post(x,z,.2);return{m,box:k.c.col[n],col:k.c.col}};
    st.gate={...boom(-23.3,-4.6,7.8),k:0,p:k.wl(-27,-4.6),h:k.ry};boom(31.2,-4.6,8.6);
    b(-27.3,.004,-9.4,7.4,.05,.45,'#e3a72f');for(let i=0;i<7;i++)b(-30.4+i*1.05,.006,-9.4,.5,.052,.46,'#1d1f24');
    // yönlendirme: tabelalar ve yere boyalı oklar
    const sign=(t,x,y,z,w,h,ry,bg='#1c7a45')=>{const s=Math.sin(ry),c=Math.cos(ry);if(c*c>.5)b(x,y-h/2-.05,z-c*.06,w+.1,h+.1,.06,'#3b4045');else b(x-s*.06,y-h/2-.05,z,.06,h+.1,w+.1,'#3b4045');const F=signTex('shop',{t,w,h,bg,fg:'#fff'});k.mesh(W.constructor.pg||(W.constructor.pg=new T.PlaneGeometry(1,1)),F.userData.lit||(F.userData.lit=new T.MeshBasicMaterial({map:F.map,color:'#d8d8d8'})),x,y,z,ry).scale.set(w,h,1)},pole=(x,z,h)=>{b(x,0,z,.1,h,.1,'#59626a');k.post(x,z,.12)};
    pole(3.7,-24.3,2.7);sign('EXIT  →',3.7,3,-24.5,2.6,.72,Math.PI);pole(-33.3,-27.75,2);sign('←  EXIT',-33.1,2.35,-27.75,2.8,.78,Math.PI/2);
    for(const x of[-31.4,-22.2])pole(x,-3.6,3.6);b(-26.8,3.5,-3.6,9.4,.16,.16,'#59626a');sign('EXIT',-26.8,3.9,-3.72,3.4,.8,Math.PI);
    pole(-32.6,-.6,1.7);sign('→',-32.6,2,-.72,.9,.7,Math.PI,'#1f5fa8');pole(23,-.6,3.2);sign('P  PARKING',23,3.6,-.5,3.2,.9,0,'#1f5fa8');sign('P  PARKING',23,3.6,-.72,3.2,.9,Math.PI,'#1f5fa8');
    // çıkış: park yerinden koridora, koridordan bariyere
    const z=-11.2,sx=X(13);pole(20.3,-14.7,2.7);sign('←  EXIT',20.3,3,-14.6,2.6,.72,0);pole(-33.3,z,2);sign('←  EXIT',-33.1,2.35,z,2.8,.78,Math.PI/2);arrow(k,[sx,-8.5],[sx,z],[sx-3.4,z]);for(const x of[9,1,-7,-15])arrow(k,[x,z],[x-2.4,z]);arrow(k,[-23.6,z],[-27,z],[-27,-8.6]);arrow(k,[-27,-27.7],[-27,-25.2]);arrow(k,[-27,-20],[-27,-17.6]);arrow(k,[-27,-3.2],[-27,-1.2],[-29,-1.2]);
    office(k,58,-10,sign);b(40.8,-1.5,-7.5,9.7,1.53,4.4,'#a39d92');for(const q of[-5,-10])pole(36,q,3);b(36,2.35,-7.5,.12,.7,5.1,'#3b4045');sign('P  PARKING WALKWAY',36.09,2.7,-7.5,4.8,.56,Math.PI/2,'#1f5fa8');for(let i=0;i<8;i++)b(34.6-i*1.35,.004,-7.5,.62,.012,2.6,'#e9e9e2');
    st.start={...k.wl(X(13),-5.5),y:k.y,h:k.ry+Math.PI};st.yerler=[13,12,11,9].map(i=>({...st.start,...k.wl(X(i),-5.5)}))},
  market(k,n){k.parking(4,1.3);k.shop({name:n,bg:'#c8372d',aw:'#c8372d',dx:1.2});
    // arka duvar: elle alınan ürünler orta iki katta
    k.shelf(-1.2,-17.95,6,4,0,1,[1,2]);const A=['tea','Çay al','coffee','Kahve al','sugar','Şeker al','honey','Bal al','lightbulb','Ampul al'],B=['cheese','Peynir al','eggs','Yumurta al','batteries','Pil al','catfood','Kedi maması al','dogfood','Köpek maması al'];
    for(let i=0;i<5;i++){k.item(A[i*2],A[i*2+1],-3.6+i*1.2,1.02,-17.88);k.item(B[i*2],B[i*2+1],-3.6+i*1.2,.58,-17.88,i<3?2:1)}
    k.shelf(-5.0,-15,3.6,4,1);k.shelf(-2.1,-14.4,2.4,3,0,1,[2]);k.item('bread','Ekmek al',-2.8,1.02,-14.35,2);k.item('groceries','Hazır market poşetini al',-2,1.02,-14.35,1);k.item('blanket','Battaniye al',-1.4,1.02,-14.35,1);k.shelf(-2.1,-14.85,2.4,3,0,-1);
    // içecek dolabı
    k.solid(4,0,-17.85,2.2,2.2,.12,'#e8ecee',17);for(const e of[-1.1,0,1.1])k.b(4+e,0,-17.5,.07,2.2,.75,'#dfe3e6');k.b(4,2.1,-17.5,2.27,.28,.78,'#2f5d8a',17);for(const y of[.12,.75,1.38]){k.b(4,y-.04,-17.5,2.2,.03,.65,'#cfd6da',17);if(y!==.75)for(let i=0;i<13;i++)k.S.cyl(3.06+i*.155,y,-17.3,.05,.03,.3,6,PACK[(i>>1)%6],17)}k.col(4,-17.5,2.3,.8);k.item('milk','Süt al',3.45,.75,-17.35,5);k.item('water','Su al',4.55,.75,-17.35);
    k.till(3.9,-13.5,1.9,'#a67a50');k.emanet(3.25,-13.5,0,.99);k.item('parcel','Kargo kolisini al',4.95,.06,-15.4,1);k.man(3.9,-14.4,0,'kasiyer','stand',.04);k.man(.6,-16.6,Math.PI,'musteri','stand',.04);
    // önü: meyve kasaları, gazetelik, oyuncak
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){k.crate(-4.8+i*.7,-11.1+j*.46,.62-j*.26,['#d9722e','#c8372d','#7ba23f','#e3c23a'][(i+j)%4]);k.b(-4.8+i*.7,0,-11.1+j*.46,.55,.6-j*.26,.38,WOOD)}k.col(-3.75,-10.9,2.9,1);k.solid(-1.4,0,-10.95,1.4,.5,.5,WOOD);k.item('oranges','Portakal al',-1.8,.5,-10.95,1);k.item('watermelon','Karpuz al',-1.05,.5,-10.95,1);
    k.b(3.6,0,-11.1,.9,1.1,.35,STEEL);k.b(3.6,.75,-10.95,.8,.3,.12,'#efeadd');k.col(3.6,-11.1,.9,.4);k.item('newspaper','Gazete al',3.6,1.1,-11.1,1);k.solid(4.8,0,-11.1,.7,.6,.4,WOOD2);k.item('toy','Oyuncak al',4.8,.6,-11.1,2);k.pot(6,-11);k.bin(-6,-11);k.lamp(7.5,-10.4)},
  bakery(k,n){k.parking(3,.5);k.shop({name:n,bg:'#6b3f22',fg:'#ffe9bd',aw:'#a5672f',w:9,d:6.6,wall:'#e9d3ac',dx:-2.4,floor:'#b98d68'});
    // vitrin tezgâhı, arkada taş fırın
    k.solid(1.2,0,-14,4.6,.75,.7,'#7a4c2b');k.b(1.2,.75,-14,4.6,.04,.7,'#f0ece2');k.b(1.2,1.2,-14,4.6,.03,.7,'#f0ece2');k.GL.box(1.2,.78,-13.66,4.6,.42,.02,'#fff');
    for(let i=0;i<9;i++)k.S.blob(-.7+i*.24,.86,-14.05,.1,.06,.2,['#c98a45','#b87434','#d59c55'][i%3],1,.05);for(let i=0;i<6;i++)k.S.cyl(1.9+i*.25,.8,-14,.1,.1,.05,9,i%2?'#e9c98a':'#8a4b2a');
    k.item('simit','Halka çörek al',2.4,1.23,-13.95);k.item('cake','Yaş pasta al',.6,1.23,-13.95,2);k.emanet(-.65,-13.95,0,1.23);
    k.solid(2.2,0,-17.7,3.4,2.5,1,'#a4583a');k.b(2.2,2.5,-17.7,3.5,.5,1.05,'#8f4a30');k.b(2.2,1,-17.18,1.3,.6,.05,'#1d1512');k.b(2.2,1.02,-17.14,1.1,.22,.03,'#ff8a2a',7);k.b(2.2,1.62,-17.15,1.6,.12,.1,'#d8b48c');
    k.shelf(-2,-17.85,3.2,4,0,1,[0,1,2,3]);for(let t=0;t<4;t++)for(let i=0;i<8;i++)if(t!==2||i<4)k.S.blob(-3.35+i*.38,.2+t*.44,-17.8,.17,.09,.11,['#c98a45','#b87434','#d59c55'][(i+t)%3],1,.05);k.item('bread','Sıcak ekmek al',-1.1,1.02,-17.75);
    k.till(3.8,-15.4,1.2,'#7a4c2b',1);k.man(1.4,-15.2,0,'firinci','stand',.04);k.man(-1.7,-13.6,2.6,'musteri','stand',.04);
    k.table(3,-10.4,'#c8372d');k.spot('Taze çörek ye · 25 ¤',3,.85,-10.4,{act:doo('eat','place','Çörek sıcacıktı.',25)});k.pot(-4.2,-11,'#e3a72f');k.pot(4.9,-11);k.bin(-5.2,-11);k.lamp(6,-10.4);for(let i=0;i<4;i++)k.b(-6.4,i*.22,-14+(i%2)*.05,.7,.2,1.1,'#e7ddc6');k.col(-6.4,-14,.7,1.1)},
  pharmacy(k,n){k.parking(3);k.shop({name:n,bg:'#f7f5ee',fg:'#c81e1e',w:8,d:6,roof:0,wall:'#eef0ec',trim:'#c81e1e',floor:'#dfe3e0',dx:0});
    k.shelf(-1.9,-17.15,3.6,5,0,1,[2]);k.shelf(1.9,-17.15,3.6,5);k.shelf(-3.5,-14.4,3.4,4,1);k.shelf(3.5,-14.4,3.4,4,1,-1);k.item('medicine','İlaç al',-1.9,1.02,-17.1,5);
    k.till(0,-15.2,3.2,'#dfe3e0');k.emanet(-1.15,-15.2,0,.99);k.item('medicine','Reçeteli ilacı al',1.1,.99,-15.1,1);k.man(-.7,-16.1,0,'kasiyer','stand',.04);
    // ışıklı yeşil artı tabelası
    k.b(4.6,2.6,-11.1,.14,1.3,1.3,'#f7f5ee');k.b(4.3,3.1,-11.5,.7,.08,.08,STEEL);for(const e of[1,-1])k.text('+',4.6+e*.08,3.25,-11.1,1.2,1.2,'#1f9d55','#fff',e*Math.PI/2);
    k.solid(-2.4,.05,-10.4,1.5,.45,.45,WOOD2);k.pot(4.4,-10.9);k.pot(-4.4,-10.9,'#e9a7b8');k.bin(5.4,-10.9);k.lamp(6.2,-10.2)},
  mechanic(k,n){k.shop({name:n,bg:'#1f3f66',fg:'#ffd23c',w:12,d:6.8,h:3.8,roof:0,wall:'#b9bdbb',trim:'#1f3f66',inn:'#7c7f7a',floor:'#77746d',open:1});const b=(...a)=>k.b(...a),ty=(x,z,n)=>{for(let i=0;i<n;i++){k.S.cyl(x,.04+i*.23,z,.33,.33,.21,14,i%2?'#1b1c1e':'#232528');k.S.cyl(x,.05+i*.23,z,.19,.19,.212,10,'#0d0e0f')}k.post(x,z,.34)};
    // yarı açık sac kepenk, lift, tezgâh
    for(let i=0;i<4;i++)b(0,3.05+i*.09,-11.75,11.4,.08,.06,i%2?'#aeb4b0':'#9da39f');k.solid(0,0,-11.75,.3,3.6,.3,'#b9bdbb');for(const e of[1,-1]){k.solid(3+e*1.6,0,-15,.3,2.9,.4,'#c8372d');b(3+e*1,.12,-14.5,1.1,.12,.16,'#c8372d');b(3+e*1,.12,-15.5,1.1,.12,.16,'#c8372d')}b(3,2.8,-15,3.4,.16,.3,'#c8372d');
    k.solid(-3,0,-17.6,4.6,.9,.7,'#5b6167');b(-3,.9,-17.6,4.7,.06,.76,WOOD);b(-3,1.2,-18.1,4.4,1.1,.05,'#d9c49a');for(let i=0;i<14;i++)b(-5+i*.3,1.35+(i%3)*.12,-18.05,.05,.28+(i%4)*.1,.03,i%3?'#7d858c':'#c8372d');b(-4.7,.96,-17.6,.35,.2,.25,'#2f5d8a');k.item('toolbox','Alet çantası al',-3.4,.96,-17.55,1);k.item('batteries','Pil al',-2.1,.96,-17.5);
    k.shelf(-5.7,-14.6,3.2,4,1,1,[2]);k.item('oil','Motor yağı al',-5.62,1.02,-15.6,3,Math.PI/2);k.item('antifreeze','Antifriz al',-5.62,1.02,-14.6,3,Math.PI/2);k.item('washer','Cam suyu al',-5.62,1.02,-13.6,3,Math.PI/2);
    ty(-6.9,-10.9,5);ty(-6.2,-10.8,4);ty(-6.6,-10.1,3);ty(6.9,-10.9,6);ty(6.2,-10.9,3);ty(1,-17.6,5);ty(1.8,-17.7,4);k.solid(4.8,0,-10.75,.9,.45,.7,WOOD);k.item('sparetyre','Stepne al',4.8,.45,-10.75,1);
    // kompresör, varil, kahve masası
    k.S.tube(5.2,.55,-17.4,.3,1.2,14,'#c8372d');b(5.2,.86,-17.4,.5,.3,.34,'#2a2d31');for(const e of[1,-1])b(5.2+e*.45,.04,-17.4,.08,.3,.4,'#2a2d31');k.col(5.2,-17.4,1.3,.7);for(const x of[-.5,.15]){k.S.cyl(x,.04,-17.8,.29,.29,.88,14,x<0?'#2f5d8a':'#3f7d58');k.post(x,-17.8,.3)}
    k.till(-1.6,-13.6,1.1,'#5b6167');k.emanet(-2.75,-13.6);k.man(-1.6,-14.5,0,'usta','stand',.04);k.man(4,-13.2,-2.6,'usta','stand',.04);k.tamir(-1.6,1.45,-14.4);k.tamir(4,1.35,-13.2,.55);k.spot(()=>{const h=self?.g.care?.huy?.[0];return h?`${HUY[h][1]} · ${tl(HUY_TL)}`:''},-1.6,1.05,-14.3,{r:.4,max:3.2,on:g=>g.care?.huy?.length>0,act:g=>g.care.huyDuzelt()});k.table(-3.6,-10.2,'#2f5d8a');k.spot('Ustanın kahvesinden iç',-3.6,.85,-10.2,{act:doo('tea','place','Usta: "Afiyet olsun, yolun açık olsun."')});k.lamp(8.2,-10)},
  florist(k,n){k.parking(3,0,-3.6);const b=(...a)=>k.b(...a);
    for(const[x,cl]of[[-3.4,'#c8372d'],[3.4,'#3f7d58']]){for(const e of[1,-1])for(const z of[-10.4,-13.6]){k.S.cyl(x+e*2.9,0,z,.05,.05,z<-12?2.9:2.4,6,WOOD);k.post(x+e*2.9,z,.07)}k.awning(x,2.95,-13.9,6.2,cl,3.7,.5);b(x,0,-13.75,5.8,1.5,.05,'#d9c7a0');b(x,2.35,-12.2,.12,.2,.12,'#ffe3a3',7);k.pool(x,-11.5,4)}k.col(0,-13.75,12.6,.1);
    b(0,2.68,-10.02,7.1,.78,.05,WOOD);k.text(n,0,3.07,-9.98,7,.7,'#f7e7b4','#7a2d1c');
    // meyve tezgâhı
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){const y=.95-j*.22;k.crate(-6+i*.66,-12.5+j*.45,y,['#d9722e','#c8372d','#7ba23f','#e3c23a','#8c2f4a','#e58a2c','#b9c24a'][(i+j*2)%7]);b(-6+i*.66,0,-12.5+j*.45,.6,y,.4,WOOD)}k.col(-4,-12,4.9,1.5);k.item('oranges','Portakal al',-5.4,1,-12.05,1);k.item('honey','Doğal bal al',-3.9,1,-12.05);
    // karpuz yığını
    for(const[y,R]of[[.17,3],[.43,2],[.68,1]])for(let i=0;i<R*2;i++)for(let j=0;j<R;j++)k.st.items.push({id:'watermelon',...k.at(-.5+(i-R+.5)*.36,y-.17,-10.9+(j-(R-1)/2)*.31),ry:i*2+j});k.col(-.5,-10.9,2,1);k.item('watermelon','Karpuz al',-.5,.76,-10.9,1);
    // çiçekler
    for(let t=0;t<3;t++){b(3.6,0,-13.2+t*.5,4.6,.75-t*.25,.48,t%2?WOOD:WOOD2);for(let i=0;i<9;i++){const x=1.55+i*.5,z=-13.2+t*.5,y=.75-t*.25,cl=['#d6336c','#f2c037','#f4f1e6','#e2572b','#8c5bb5'][(i*2+t)%5];k.S.cyl(x,y,z,.09,.13,.24,8,i%2?'#6b7f86':'#b5613c');k.S.blob(x,y+.36,z,.17,.14,.17,'#4d7a3f',1,.25);for(let q=0;q<6;q++)k.S.blob(x+Math.cos(q*1.05+i)*.12,y+.46+(q%3)*.05,z+Math.sin(q*1.05+i)*.12,.055,.05,.055,cl,0,0)}}k.col(3.6,-12.7,4.7,1.6);k.solid(3.6,0,-11.5,1.4,.5,.4,WOOD2);k.item('flowers','Çiçek al',3.6,.5,-11.5,2);
    k.till(.2,-12.4,1,WOOD2);k.emanet(-.95,-12.4);k.man(.2,-13.1,0,'yaslikadin','stand',0,1);k.man(1.6,-10.7,Math.PI,'musteri');k.tree('oak',-8.8,-14,1);k.lamp(7.6,-9.8)},
  cafe(k,n){k.dinlen(BAY.cafe);const b=(...a)=>k.b(...a);k.shop({x:-6.5,z:-13,w:5.4,d:5,h:2.8,wall:'#dfe6d6',trim:'#3f6b4c',aw:'#3f7d58',dx:1.6,dw:1.5,name:'COFFEE BAR',bg:'#3f6b4c'});
    // kahve makinesi, kupalar, sandviç ve çörek tezgâhı
    k.solid(-7.6,0,-15,2.6,.95,.6,WOOD);b(-7.6,.95,-15,2.7,.05,.7,'#d9d5ca');b(-8.35,1,-15.05,.62,.44,.42,'#2a2d31');b(-8.35,1.44,-15.05,.64,.06,.44,'#c9ced4');b(-8.35,1.22,-14.83,.42,.1,.02,'#c9ced4');for(const x of[-8.5,-8.2])k.S.cyl(x,1.5,-15.05,.038,.038,.085,10,'#f0ece2');
    for(let i=0;i<6;i++){k.S.cyl(-7.75+(i%3)*.12,1,-14.9-(i>2)*.14,.035,.037,.082,10,'#f0ece2');k.S.cyl(-7.75+(i%3)*.12,1.078,-14.9-(i>2)*.14,.03,.03,.005,10,'#3d2415')}
    k.shelf(-7.6,-17.6,2.8,4,0,1,[2]);k.item('tea','Çay al',-7.4,1.02,-17.5);k.item('simit','Halka çörek al',-6.75,1,-14.95,2);k.till(-5,-16.6,1,WOOD);k.emanet(-7,-12.35);k.man(-7.5,-15.8,0,'cayci','stand',.04);
    // çardak altında masalar
    k.lawn(4,-15,14,8);for(const x of[-2.6,1.8,6.2,10.4])for(const z of[-11.4,-18.4]){b(x,0,z,.16,2.6,.16,WOOD);k.post(x,z,.12)}for(const z of[-11.4,-18.4])b(3.9,2.6,z,13.6,.16,.14,WOOD);for(let i=0;i<14;i++)b(-2.6+i,2.76,-14.9,.08,.12,7.6,WOOD2);for(let i=0;i<18;i++){const m=k.mesh(k.W.plants.bush,k.W.mStatic.plant,-2+(i%6)*2.4,2.72,-17.8+Math.floor(i/6)*2.5+k.r()*.5,k.r()*6);m.scale.set(1.3,.4,1.3);m.castShadow=true;m.customDepthMaterial=k.W.mStatic.plantD}
    for(let i=0;i<14;i++)k.S.blob(-2.4+i*.98,2.5-Math.sin(i*1.9)*.08,-11.4,.05,.07,.05,'#ffdf9e',0,0,6);let j=0;for(const x of[-.6,3.9,8.4])for(const z of[-13,-16.6]){k.table(x,z,['#c8372d','#2f5d8a'][j++%2]);k.pool(x,z,2.6);k.ye(x,.85,z,.55)}
    for(const[x,z]of[[-.6,-13],[3.9,-13],[-.6,-16.6],[3.9,-16.6]])k.spot('Kahve iç · 20 ¤',x,.85,z,{on:g=>!g.needs?.canEat(),act:cay});for(const[x,z,e]of[[-.6,-13,1],[-.6,-13,-1],[3.9,-13,1],[3.9,-13,-1],[8.4,-13,1],[8.4,-13,-1],[-.6,-16.6,1],[-.6,-16.6,-1],[3.9,-16.6,-1]])k.sandalye(x+e*.85,z,-e*Math.PI/2);k.spot('Sandviç ye · 140 ¤',8.4,.85,-13,{r:.45,on:g=>!g.needs?.canEat(),act:doo('eat','place','Sıcak peynirli sandviç, tam kıvamında.',140)});
    k.man(9.25,-16.6,-1.57,'yasliadam','sit');k.man(7.55,-16.6,1.57,'musteri','sit');k.man(4.75,-16.6,-1.57,'musteri','sit');k.man(-3.4,-12.4,.5,'cat');
    b(3.9,2.95,-10.9,6.4,.85,.06,'#3f6b4c');k.text(n,3.9,3.38,-10.86,6.2,.76,'#3f6b4c','#fff4d6');k.tree('plane',13,-17.6,1.1);for(const x of[2,5.9,9.8])k.pot(x,-10.5,'#e9a7b8');k.bin(-3.2,-10.8);k.lamp(12.2,-10)},
  rest(k,n){k.dinlen(BAY.rest);const b=(...a)=>k.b(...a);k.lawn(-6,-15,12,8.6);k.lawn(9,-15,8,8.6);b(2.5,0,-15,4.8,.03,8.6,'#b9b2a6');
    for(const[x,z]of[[-9.6,-13.2],[-5.4,-13.4],[-8,-17]]){k.table(x,z,0,1);k.ye(x,.78,z,.75)}k.man(-8.4,-16.28,Math.PI,'musteri','sit');k.man(-7.5,-17.72,0,'musteri','sit');
    b(.9,.42,-13.2,1.9,.06,.46,WOOD2);b(.9,.6,-13.45,1.9,.4,.05,WOOD2);for(const e of[1,-1])b(.9+e*.8,0,-13.3,.08,.95,.42,'#4a5157');k.col(.9,-13.3,1.9,.5);k.st.benchPos=k.at(.9,0,-13.2);
    // taş çeşme
    k.solid(2.5,0,-18.6,3.2,2.3,.6,'#cbb994');b(2.5,2.3,-18.6,3.5,.18,.8,'#b39f78');k.gableX(2.5,2.46,-18.6,3.5,.45,.9,'#b5512f','#cbb994');b(2.5,.55,-18.28,1.5,1.5,.05,'#a8946d');k.solid(2.5,0,-17.95,2.6,.5,.75,'#b7a57e');b(2.5,.42,-17.95,2.2,.09,.5,'#53697a');for(const e of[-.5,.5]){b(2.5+e,.98,-18.15,.06,.06,.22,'#c9ced4');k.S.cyl(2.5+e,.48,-18.05,.018,.012,.5,6,'#c9ced4')}
    k.spot('Çeşmeden su iç',2,.98,-18.1,{act:doo('water','pour','Buz gibi su.')});k.spot('Bidona su doldur',3,.98,-18.1,{act:g=>{if(g.walk.give('water'))g.audio?.play('pour',.6)}});
    // tuvalet
    k.solid(9.4,-.5,-16.6,5.4,3.3,3.2,'#e6dcc9');k.gableX(9.4,2.8,-16.6,6.2,1.1,4.2,'#b5512f','#e6dcc9');b(9.4,0,-14.96,5.5,.6,.06,'#8f8372');for(const[e,t,c]of[[-1.3,'WOMEN','#a8324a'],[1.3,'MEN','#2f5d8a']]){b(9.4+e,0,-14.95,.95,2.05,.08,c);b(9.4+e+.34,1,-14.88,.12,.05,.05,'#c9ced4');k.text(t,9.4+e,2.3,-14.9,.9,.3,c,'#fff')}k.text('WC',9.4,2.35,-14.9,.6,.45,'#1f5fa8','#fff');k.wc(9.4,-14.85,PRICE.wc);k.spot('Elini yüzünü yıka',9.4,1.05,-14.7,{r:.4,act:doo('water','pour','Yüzünü yıkadın, uykun açıldı.')});b(9.4,.75,-14.8,.55,.2,.36,'#f0ece2');k.pool(9.4,-13.4,4.5);b(9.4,2.72,-14.85,.5,.1,.14,'#ffe3a3',7);
    // çiftçi tezgâhı
    k.solid(-4,0,-10.5,3,.8,.8,WOOD2);b(-4,.8,-10.5,3.1,.02,.9,'#c8372d');k.awning(-4,2.4,-11.2,3.4,'#e3a72f',1.6,.25);for(const e of[1,-1])for(const z of[-11.1,-9.9])b(-4+e*1.55,0,z,.05,2.3,.05,WOOD);k.item('honey','Doğal bal al',-4.9,.82,-10.4,4);k.item('newspaper','Gazete al',-4,.82,-10.4,1);k.item('firewood','Odun al',-3.1,.82,-10.5,1);k.item('water','Su al',-4,0,-9.95,3);k.man(-4,-11.6,0,'yasliadam','stand',.1);
    k.tree('plane',-3,-17.8,1.05);k.tree('oak',-11.2,-17.4,1);k.tree('oak',-7.6,-11.7,.7);k.bin(-1.2,-11.2);k.bin(5.7,-10.4);for(const x of[-1.8,7])k.lamp(x,-10.3);
    b(-11,0,-10.3,.12,2.6,.12,STEEL);b(-9,0,-10.3,.12,2.6,.12,STEEL);k.text(n,-10,2.2,-10.22,2.4,.8,'#1f5fa8','#fff')},
  view(k){k.dinlen(BAY.view);const b=(...a)=>k.b(...a),Z=-17;b(0,-3,-14,22,3.05,7,'#a9a294');for(let i=0;i<11;i++)for(let j=0;j<3;j++)b(-10+i*2,.045,-11.6-j*2.2,1.94,.015,2.14,(i+j)%2?'#c2b69e':'#b5a88f');
    // taş korkuluk
    for(let i=0;i<12;i++){b(-11+i*2,0,Z-.3,.42,1.05,.42,'#b3a07c');b(-11+i*2,1.05,Z-.3,.52,.08,.52,'#d3c4a2')}b(0,0,Z-.3,22,.5,.3,'#a8946d');b(0,.86,Z-.3,22,.1,.24,'#8a6241');k.col(0,Z-.3,22.4,.45);k.st.viewPos=k.at(-.7,0,Z+.2);k.st.viewH=k.ry;
    for(const x of[-4,2.6]){k.S.cyl(x,.05,Z+.35,.16,.09,1.15,10,'#4a5157');b(x,1.2,Z+.35,.1,.12,.1,'#4a5157');for(const e of[1,-1]){b(x+e*.09,1.3,Z+.3,.14,.17,.42,'#2f5d50');b(x+e*.09,1.33,Z+.52,.11,.11,.08,'#22303c')}k.post(x,Z+.35,.18);k.spot('Dürbünle bak',x,1.38,Z+.35,{on:()=>!self?.bino,act:()=>self?.look()})}
    for(const x of[-8,-.7,6.4]){b(x,.42,-14.2,1.9,.06,.46,WOOD2);b(x,.6,-13.95,1.9,.4,.05,WOOD2);for(const e of[1,-1])b(x+e*.8,.05,-14.1,.08,.9,.42,'#4a5157');k.col(x,-14.1,1.9,.5);k.ye(x,.55,-14.2,.7);const q=k.at(x,.05,-14.25),o={...q,yaw:k.ry+Math.PI,bank:1},dolu=g=>g.oda?.digerleri.some(p=>p.d?.o&&p.d.f&&Math.hypot(p.d.f[0]-q.x,p.d.f[2]-q.z)<.5);k.spot('Banka otur',x,.55,-14.2,{r:.65,max:2.8,on:g=>!g.walk.masa&&!g.needs?.canEat()&&!dolu(g),act:g=>g.walk.sandalye(o)})}
    // bilgi panosu, kahve ve sandviç tezgâhı
    b(9.3,0,-16.4,.1,1.2,.1,WOOD);b(7.9,0,-16.4,.1,1.2,.1,WOOD);k.text('SCENIC VIEW',8.6,1.35,-16.34,1.7,.62,'#6b4a2c','#fff4d6');b(8.6,1.02,-16.4,1.8,.68,.06,WOOD);
    b(6.4,0,-11.2,1.8,1.02,.86,WOOD);b(6.4,1.02,-11.2,1.88,.05,.94,'#f0ece2');for(const e of[1,-1])for(const z of[-11.58,-10.82])b(6.4+e*.86,1.04,z,.05,1.16,.05,WOOD);k.awning(6.4,2.24,-11.75,2.1,'#3f6b4c',1.25,.18);k.col(6.4,-11.2,1.9,.95);
    k.S.cyl(5.78,1.07,-11.25,.13,.13,.32,12,'#343940');k.S.cyl(5.78,1.39,-11.25,.14,.14,.04,12,'#c9ced4');for(let i=0;i<3;i++)k.S.cyl(6.05,1.07+i*.08,-11.1,.036,.038,.075,10,'#f0ece2');
    k.text('COFFEE & SNACKS',6.4,.62,-10.76,1.6,.36,'#3f6b4c','#fff4d6');k.item('simit','Halka çörek al',6.75,1.07,-11.1,3);k.spot('Kahve iç · 20 ¤',5.85,1.2,-11.1,{act:doo('tea','pour','Manzaraya karşı sıcak kahve iyi geldi.',20)});k.man(6.4,-12.2,0,'yasliadam','stand',.05,1);k.man(-6,Z+.7,Math.PI,'musteri','stand',.05);
    k.pot(-5.6,-11.2);k.pot(1.2,-11.2,'#e3a72f');k.bin(9.6,-11.4);k.lamp(-6.8,-10.9);k.lamp(4.2,-10.9)}
};
export function buildStop(W,c,S,LN,st,o){const s=(st.s0+st.s1)/2,p=W.road.pts[Math.round(s/4)],w=W.road.pose(s,p.hr,{}),k=new Kit(W,c,S,LN,st,o,w,w.h+Math.PI/2,w.y);DRAW[st.type](k,st.name);if(st.type!=='view'&&st.type!=='parking')k.fence([[-27,-6.5],[-27,-20.2],[27,-20.2],[27,-6.5]]);k.end();st.pos={x:w.x,y:w.y,z:w.z,h:k.ry}}
// benzinlik: hava-su ünitesi ve kapı önü rafı. w: pompa adasının ortası
export function buildAir(W,c,S,LN,st,o,w){st.type='station';const k=new Kit(W,c,S,LN,st,o,w,w.h+Math.PI/2,w.y),b=(...a)=>k.b(...a),X=-24,Z=-7.6;
  b(X,0,Z,2.6,.16,1.3,'#d9d5ca');k.solid(X-.35,.16,Z-.1,.85,1.55,.5,'#f4f1e6');b(X-.35,1.71,Z-.1,.95,.12,.6,'#d8342a');b(X-.35,1.18,Z+.16,.6,.36,.02,'#1d1f24');b(X-.5,1.24,Z+.175,.22,.22,.01,'#f4f1e6',17);b(X-.44,1.3,Z+.185,.02,.13,.006,'#d8342a',17);b(X-.17,1.28,Z+.175,.16,.12,.01,'#8fd3a8',7);
  for(let i=0;i<18;i++){const a=i/18*6.283;for(const r of[.2,.25])b(X-.35+Math.cos(a)*r,.72+Math.sin(a)*r,Z+.2,.08,.05,.05,'#17181b')}b(X+.16,.95,Z+.02,.1,.06,.16,STEEL);
  k.S.cyl(X+.75,.16,Z-.1,.06,.06,.95,8,'#2f5d8a');b(X+.75,1,Z+.04,.05,.05,.24,'#c9ced4');b(X+.75,1.08,Z+.02,.16,.03,.05,'#2f5d8a');k.S.cyl(X+.75,.16,Z+.28,.13,.17,.28,10,'#c8372d');k.S.cyl(X+.75,.4,Z+.28,.14,.14,.01,10,'#53697a');k.post(X+.75,Z-.1,.2);
  b(X+.2,0,Z-.45,.1,3,.1,'#59626a');k.text('AIR - WATER',X+.2,2.6,Z-.38,1.9,.66,'#1f5fa8','#fff');b(X+.2,2.25,Z-.44,1.96,.7,.07,'#59626a');k.pool(X,Z+1,5);
  const q=k.at(X+.18,.98,Z+.06);st.air=V(q.x,q.y,q.z);
  k.spot(()=>self?.hose?'Hortumu yerine tak':'Hava hortumunu al',X+.1,.95,Z+.1,{r:.4,max:2.8,act:()=>self?.toggleHose(st)});
  k.spot('Bidona su doldur',X+.75,.95,Z+.12,{act:g=>{if(g.walk.give('water'))g.audio?.play('pour',.6)}});
  k.fence([[-34,-9.3],[-34,-19.9],[34,-19.9],[34,-9.3]]);
  k.dinlen(BAY.station);istasyon(k);st.isik.push({...k.at(0,4.3,0),u:k.ry,w:7,g:18,canopy:1});k.end()}
// benzinlik marketi: raflar, içecek dolabı, kahve ve sandviç köşesi, kasa; sağda lavabolu ayrı tuvalet
const istasyon=k=>{const b=(...a)=>k.b(...a),D=-19.3,TW='#8d9996',FY='#99a19e',IN='#8f8a7e',DOOR='#5d7d8c',PRS='#e8ecee';
  k.shop({x:0,z:-11,w:22,d:8.3,h:3.2,dx:0,dw:2,wall:'#d9d5ca',trim:'#a8322a',floor:'#a5a094',roof:0});k.c.low.push({...k.wl(0,-15.1),h:k.ry,hw:11,hl:4.2,t:k.y+.05});
  k.text('MARKET',-6.4,2.62,-10.86,2.6,.42,'#f4f1e6','#a8322a');k.text('WC',7.9,2.62,-10.86,1.1,.42,'#1f5fa8','#fff');k.text('COFFEE · SANDWICH',-2.9,2.62,-10.86,2.8,.42,'#a8322a','#fff');
  // market bölümü ile tuvalet arası duvar, geçiş ağzı önde
  const wall=(x,z,w,d,cl=IN)=>{k.solid(x,.04,z,w,3.16,d,cl,17)};wall(4.9,-16.4,.12,5.8);b(4.9,2.2,-12.25,.12,.98,2.5,IN,17);k.text('TOILETS  →',4.82,2.6,-12.4,1.7,.4,'#1f5fa8','#fff',-Math.PI/2);
  // araba ürünleri: sol duvar
  k.shelf(-10.5,-15.2,6.6,4,1,1,[1,2]);const A=(id,t,z,y,n)=>k.item(id,t,-10.42,y,z,n,Math.PI/2);A('oil','Motor yağı al',-13,1.02,4);A('antifreeze','Antifriz al',-14.7,1.02,4);A('washer','Cam suyu al',-16.3,1.02,4);A('halat','Çekme halatı al',-13.1,.58,1);A('bidon','Dolu benzin bidonu al',-14.8,.58,2);A('water','Su al',-16.6,.58,4);k.text('CAR CARE',-10.55,2.25,-15.2,2.4,.4,'#a8322a','#fff',Math.PI/2);
  // orta raflar, arka duvar, içecek dolabı
  for(const x of[-7.3,-3.9]){k.shelf(x,-15.4,2.6,3,0,1);k.shelf(x,-15.85,2.6,3,0,-1)}k.shelf(-6.6,D+.35,5.2,4,0,1,[2]);k.item('tea','Çay al',-8.2,1.02,D+.42,3);k.item('coffee','Kahve al',-6.9,1.02,D+.42,2);k.item('milk','Süt al',-5.6,1.02,D+.42,3);
  k.solid(-1.7,0,D+.12,3.4,2.2,.12,PRS,17);for(const e of[-1.7,-.57,.57,1.7])b(-1.7+e,0,D+.45,.06,2.2,.7,'#dfe3e6');b(-1.7,2.1,D+.45,3.5,.28,.74,'#2f5d8a',17);for(const y of[.1,.6,1.1,1.6]){b(-1.7,y-.03,D+.45,3.4,.03,.6,'#cfd6da',17);for(let i=0;i<20;i++)k.S.cyl(-3.3+i*.168,y,D+.6,.05,.03,.3,6,PACK[(i>>2)%8],17)}k.col(-1.7,D+.45,3.5,.75);k.GL.box(-1.7,.08,D+.82,3.4,2,.02,'#fff');
  // sıcak çikolata, kahve, sandviç köşesi
  k.solid(2.9,0,D+.4,3.4,.92,.7,WOOD);b(2.9,.92,D+.4,3.5,.05,.76,'#d9d5ca');b(1.95,.97,D+.36,.52,.52,.42,'#4a3225');b(1.95,1.49,D+.36,.54,.04,.44,'#c9ced4');b(1.95,1.3,D+.58,.32,.1,.01,'#f2c572',7);
  for(let i=0;i<6;i++){k.S.cyl(2.55+(i%3)*.12,.97,D+.5-(i>2)*.14,.035,.037,.082,10,'#f0ece2');k.S.cyl(2.55+(i%3)*.12,1.048,D+.5-(i>2)*.14,.03,.03,.005,10,'#3d2415')}
  b(3.35,.97,D+.35,.5,.6,.45,'#26292d');b(3.35,1.38,D+.58,.34,.1,.01,'#8fd3a8',7);b(4.15,.97,D+.35,.64,.36,.5,'#e9e5da');k.GL.box(4.15,1.02,D+.61,.6,.3,.02,'#fff');for(let i=0;i<3;i++)b(3.95+i*.2,1.03,D+.35,.15,.08,.22,'#d4a359');k.text('COCOA 20 · COFFEE 45 · SANDWICH 90',2.9,2.2,D+.24,3.2,.4,'#3b2a1c','#ffe9bd');
  k.spot('Sıcak çikolata iç · 20 ¤',1.95,1.15,D+.45,{act:doo('tea','pour','Sıcak çikolata içini ısıttı.',20)});k.spot('Kahve iç · 45 ¤',3.35,1.2,D+.5,{act:doo('coffee','pour','Kahve iyi geldi, uykun dağıldı.',45)});k.spot('Sandviç ye · 90 ¤',4.15,1.15,D+.5,{act:doo('eat','place','Sıcak sandviç, çıtır çıtır.',90)});
  k.table(2.6,-15.6,'#a8322a');for(const e of[1,-1])k.sandalye(2.6+e*.85,-15.6,-e*Math.PI/2);
  // kasa: girişin solunda
  k.till(-3.4,-13,2.6,'#7a6a58');k.emanet(-1.75,-13.85);b(-4.3,.99,-13,.5,.35,.3,'#e3a72f');b(-2.5,.99,-13,.35,.24,.25,'#c8372d');k.man(-3.4,-13.8,0,'kasiyer','stand',.04);k.tamir(-3.4,1.45,-13.7);k.man(-5.6,-16.9,Math.PI,'musteri','stand',.04);
  // tuvalet: ön lavabo yeri, arkada solda erkek, sağda kadın
  for(const x of[5.1,10.7])b(x+(x<8?-.12:.07),.05,-15.1,.03,2,8,FY,17);b(7.9,.052,-15.1,5.8,.012,8,'#98a5a2');for(let i=0;i<8;i++)b(5.2+i*.75,.066,-15.1,.015,.003,8,'#7c8986');for(let i=0;i<10;i++)b(7.9,.066,-11.4-i*.8,5.8,.003,.015,'#7c8986');
  b(7.9,.6,-11.18,5.7,1.7,.03,'#8ea09c',17); // ön cam buzlu (parlamadan yumuşak iç ışık)
  for(const[x,w]of[[5.35,.8],[7.85,2.1],[10.35,.9]])wall(x,-14.2,w,.12,FY);b(7.9,2.15,-14.2,5.8,.98,.12,FY,17);wall(7.9,-16.8,.12,5,FY);
  k.text('MEN',6.28,2.42,-14.12,.9,.3,'#2f5d8a','#fff');k.text('WOMEN',9.4,2.42,-14.12,.9,.3,'#a8324a','#fff');
  for(const[x,c]of[[5.78,'#2f5d8a'],[9.86,'#a8324a']])b(x,.06,-14.62,.05,2.02,.8,c); // açık duran kapılar
  const lav=(x,z)=>{b(x,.62,z,.62,.2,.46,PRS);b(x,.8,z+.02,.42,.03,.3,'#aab4b6');b(x,.82,z-.19,.05,.2,.05,'#c9ced4');b(x,.99,z-.12,.05,.04,.18,'#c9ced4');b(x,1.2,z-.24,.6,.8,.02,'#b9cdd3',10);b(x+.42,1.1,z-.2,.11,.2,.1,'#f4f1e6');k.S.cyl(x,.05,z-.05,.05,.06,.58,8,PRS)};
  for(const x of[7.4,8.3])lav(x,-13.88);k.spot('Elini yüzünü yıka',7.85,.95,-13.8,{r:.6,act:doo('water','pour','Buz gibi suyla yüzünü yıkadın, açıldın.')});b(10.62,1.15,-13,.18,.34,.3,PRS);b(10.62,1.3,-12.3,.16,.4,.32,'#c9ced4');k.bin(10.4,-11.8);for(const x of[7.16,8.68])k.text('PLEASE FLUSH',x,1.55,D+.03,1,.14,'#f4f1e6','#1d1f24');
  // kabinler: kapılar aralık
  const kabin=(x,z)=>{const w=1.34;for(const e of[1,-1])b(x+e*w/2,.2,z,.04,1.95,1.7,TW);k.col(x-w/2,z,.06,1.7);k.col(x+w/2,z,.06,1.7);b(x,2.0,z+.85,w,.15,.05,TW);b(x+w/2-.06,.2,z+1.18,.04,1.8,.68,DOOR);
    k.S.cyl(x,.06,z-.32,.13,.17,.3,12,PRS);k.S.cyl(x,.34,z-.3,.23,.2,.08,16,PRS);k.S.cyl(x,.42,z-.3,.24,.24,.03,16,'#f4f6f6');k.S.cyl(x,.452,z-.3,.15,.15,.004,14,'#7f9198');b(x,.42,z-.66,.42,.42,.18,PRS);b(x,.84,z-.66,.44,.03,.2,'#f4f6f6');b(x+.1,.72,z-.55,.08,.05,.02,'#c9ced4');k.S.cyl(x+.5,.06,z-.55,.1,.12,.3,10,'#5c7f92')
    b(x-.58,.8,z-.2,.12,.12,.14,'#f4f1e6');k.spot('Tuvaleti kullan',x,.5,z-.3,{r:.55,max:2.2,act:doo('pee','pour','Oh be, dünya varmış.')})};
  for(const x of[5.75,7.16,8.68,10.09])kabin(x,D+1.05);
  // pisuvarlar ve kadın tarafında ikinci lavabo
  for(const z of[-15.6,-16.4]){b(5.14,.55,z,.28,.75,.4,PRS);b(5.24,.72,z,.12,.4,.28,'#b9c4c6');b(5.1,1.34,z,.1,.16,.1,'#c9ced4');b(5.18,.5,z+.4,.42,.95,.03,TW)}k.spot('Pisuvarı kullan',5.3,.95,-16,{r:.6,max:2.2,act:doo('pee','pour','Oh be, dünya varmış.')});
  b(10.62,.62,-15.7,.46,.2,.6,PRS);b(10.74,1.2,-15.7,.02,.8,.6,'#b9cdd3',10);b(10.72,.82,-15.7,.05,.22,.05,'#c9ced4');
  for(const x of[6.4,9.4])b(x,3.05,-16.4,.2,.05,3.4,'#fffbe8',7);k.pool(7.9,-9.4,4)};


// hortum: N parça, M kenar
const N=26,M=6,valve=(c,i)=>{const x=i%2?-.86:.86,z=i<2?1.32:-1.3,s=Math.sin(c.h),k=Math.cos(c.h);return V(c.x+x*k+z*s,c.y+.36,c.z-x*s+z*k)};
// dükkân içi ve pompa saçağı ışığı: iki lamba, kameraya en yakın iki yerde yanar (ışık sayısı sabit kalsın diye hep sahnede)
const IC=[0,1].map(()=>new T.PointLight('#fff4e2',0,20,1.5));
export class Stops{
  constructor(g){self=this;globalThis.document?.documentElement?.classList.remove('bino');this.g=g;this.cur=null;this.hose=null;this.zoom=1;this.t=0;this.v=V(0,0,0);g.scene?.add?.(...IC)}
  isik(cam,st){const D=l=>(l.x-cam.x)**2+(l.z-cam.z)**2,S=[...st?.isik||[]].sort((a,b)=>D(a)-D(b));IC.forEach((I,i)=>{const L=S[i];I.intensity=L?(L.canopy?U.uNight.value*(L.g||18):lerp(3.2,11,U.uNight.value)):0;if(!L)return;const s=Math.sin(L.u),c=Math.cos(L.u),k=clamp((cam.x-L.x)*c-(cam.z-L.z)*s,-L.w,L.w);I.position.set(L.x+c*k,L.y,L.z-s*k)})}
  inRoom(x,y,z,pad=0){const rs=this.cur?.rooms;if(!rs)return false;for(const r of rs){if(y<r.y-.5||y>r.y+r.H)continue;const dx=x-r.x,dz=z-r.z,c=Math.cos(r.h),s=Math.sin(r.h);if(Math.abs(dx*c-dz*s)<r.hw+pad&&Math.abs(dx*s+dz*c)<r.hl+pad)return true}return false}
  sells(type){return SELL[type]||[]}
  // araca ya da yayaya yakın durak
  near(s){const q=this.g.world.sites;if(q){const w=this.g.walk?.active?this.g.walk:this.g.car,n=q.find(t=>t.on&&t.spots.length&&Math.hypot(t.x-w.x,t.z-w.z)<(t.r||20)+12);if(n)return n}const f=l=>l.find(t=>s>t.s0-35&&s<t.s1+35&&t.spots);return f(this.g.road.stops)||f(this.g.road.stations)||null}
  where(){const g=this.g;return g.walk?.active?g.walk.s??g.car.s:g.car.s}
  spots(){const st=this.cur;if(!st)return[];const L=st.spots.slice();if(this.hose){const{care,car}=this.g;for(let i=0;i<4;i++)L.push({id:'air'+i,pos:valve(car,i),r:.45,on:()=>this.g.rig.side(this.g.rig.wheels[i]),max:2.4,label:()=>{const p=care.tyres[i].p;return p>=.99?'Lastiğin havası tamam':`Lastiği şişir (basılı tut) · %${Math.round(p*100)}`},hold:dt=>this.blow(i,dt)})}return L}
  toggleHose(st){const g=this.g;if(this.hose)return this.drop();if(g.walk.held)return g.toast?.('Ellerin dolu. Önce elindekini bırak.',2.5);
    const n=(N+1)*M,x=[];for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;x.push(a,b,a+M,b,b+M,a+M)}const G=new T.BufferGeometry();for(const k of['position','normal'])G.setAttribute(k,new T.BufferAttribute(new Float32Array(n*3),3));G.setIndex(x);
    const m=new T.Mesh(G,Stops.hm||(Stops.hm=new T.MeshLambertMaterial({color:'#1b1c1f',side:T.DoubleSide})));m.position.copy(st.air);m.frustumCulled=false;m.castShadow=true;
    const h=new Geo();h.u=[];
    // tabanca gövdesi, tetik, saat, pirinç uç ve alt hortum rakoru
    h.box(0,-.09,0,.032,.11,.04,'#c8372d');h.box(0,-.025,.028,.011,.034,.014,'#23262b');h.box(0,.02,.02,.04,.04,.16,'#8b9299');h.cyl(0,.06,.01,.024,.024,.012,12,'#2a2d31');h.cyl(0,.072,.01,.019,.019,.003,12,'#f0ece2');h.box(0,.02,.135,.016,.016,.085,'#c9a24a');h.cyl(0,-.114,0,.012,.014,.026,8,'#c9a24a');
    // sağ el ve kol: sapı dıştan temizce kavrar (walk.js elde tutma üslubuyla aynı renkler)
    h.blob(-.024,-.042,-.014,.022,.042,.034,'#d9a47e',1,.04);
    for(let k=0;k<4;k++){const fy=-.012-k*.019;h.limb(V(-.02,fy,.026),V(.023,fy,.024),.0095,.0085,6,'#d9a47e');h.limb(V(.023,fy,.024),V(.022,fy,-.004),.0085,.0075,6,'#d9a47e')}
    h.limb(V(-.022,-.014,-.026),V(.02,-.002,-.025),.0105,.009,6,'#d9a47e');h.limb(V(.02,-.002,-.025),V(.024,.01,.006),.009,.008,6,'#d9a47e');
    h.limb(V(-.026,-.052,-.038),V(-.056,-.088,-.12),.028,.032,8,'#d9a47e');h.limb(V(-.052,-.084,-.11),V(-.15,-.22,-.4),.036,.052,8,'#35506b');
    const tip=new T.Mesh(h.smooth().build(),Stops.tm||(Stops.tm=mat({snow:0})));tip.frustumCulled=false;g.scene.add(m,tip);this.hose={st,m,tip,at:0,q:0};g.audio?.play('pickup',.6)}
  drop(){const h=this.hose;if(!h)return;this.g.scene.remove(h.m,h.tip);h.m.geometry.dispose();h.tip.geometry.dispose();this.hose=null;this.g.audio?.on?.('compressor',0);this.g.audio?.on?.('air_hiss',0);this.g.audio?.play('place',.6)}
  blow(i,dt){const g=this.g,h=this.hose,t=g.care.tyres[i];if(!h||t.p>=.99)return;h.at=i;h.q=.15;if(!h.on){h.on=1;g.audio?.on?.('compressor',.75);g.audio?.on?.('air_hiss',.45)}g.care.inflate(i,dt);if(t.p>=.99){h.on=0;g.audio?.on?.('compressor',0);g.audio?.on?.('air_hiss',0);g.toast?.('Lastik tamam.',2)}}
  // masadaki kupa ağza gider, bir yudum, geri konur
  ic(dt){const g=this.g,w=g.walk,m=w?.masa,t=this.yudum;if(t===undefined)return;if(!m||t>3){this.brd?.removeFromParent();this.yudum=undefined;return}
    if(!this.brd){const h=new Geo();h.cyl(0,-.038,0,.029,.031,.076,12,'#efeae0');h.cyl(0,.035,0,.026,.026,.004,12,'#3d2415');h.box(.036,-.018,0,.02,.042,.012,'#efeae0');this.brd=new T.Mesh(h.build(),g.world.mStatic.cone)}if(this.brd.parent!==g.scene)g.scene.add(this.brd);
    this.yudum+=dt;const c=g.cam,k=smooth(0,.8,t)*(1-smooth(2.1,2.9,t)),f=V(0,0,-1).applyQuaternion(c.quaternion);this.brd.position.set(m.x+Math.sin(m.yaw)*.5,m.y+.82,m.z+Math.cos(m.yaw)*.5).lerp(V(c.position.x+f.x*.26,c.position.y-.1+f.y*.26,c.position.z+f.z*.26),k);this.brd.quaternion.setFromAxisAngle(V(Math.cos(w.yaw),0,-Math.sin(w.yaw)),-smooth(.7,1.1,t)*(1-smooth(1.8,2.1,t))*.7)}
  look(){const c=this.g.cam.position;this.g.walk.pitch=.02;this.bino={x:c.x,z:c.z};doo('view','pickup','Bırakmak için geri çekil.')(this.g)}
  show(st){if(this.grp)this.g.scene.remove(this.grp);this.grp=null;this.emanetM=null;this._esig='';this.cur=st;this.key=st?.spots;if(!st)return;const G=this.grp=new T.Group(),o=st.pos;G.position.set(o.x,0,o.z);for(const i of st.items){const m=itemMesh(i.id);m.position.set(i.x-o.x,i.y,i.z-o.z);m.rotation.y=i.ry;G.add(m)}
    if(st.drop&&!this.g.road.net){const m=this.emanetM=itemMesh('emanet');m.position.set(st.drop.x-o.x,st.drop.y,st.drop.z-o.z);m.rotation.y=st.drop.ry;m.visible=!!this.g.quests?.showParcel?.(st);G.add(m)}this.g.scene.add(G)}
  update(dt){const g=this.g,car=g.car,cam=g.cam,st=this.near(this.where());if(g.wallet.debt&&(!st||this.cur&&st!==this.cur)){g.wallet.pay(g.wallet.debt);g.toast?.('Ödemeyi unuttun, karttan çekildi · −'+tl(g.wallet.debt),3);g.wallet.debt=0}if(st!==this.cur||st&&st.spots!==this.key){this.drop();this.show(st)}
    const Q=g.quests,es=(Q?.job?.from??-1)+':'+(Q?.jobDone?.length??0);if(this.emanetM&&this.cur&&es!==this._esig){this._esig=es;this.emanetM.visible=!!Q?.showParcel?.(this.cur)}
    // başlangıç otoparkı: kulübedeki görevli kornayı duyunca bariyeri kaldırır
    const G=st?.gate;if(G&&g.state==='play'){const dx=car.x-G.p.x,dz=car.z-G.p.z,z=dx*Math.sin(G.h)+dz*Math.cos(G.h),x=dx*Math.cos(G.h)-dz*Math.sin(G.h),nr=Math.abs(x)<5,own=G.own=G.open&&nr&&z<13,want=own||g.oda?.kapi()?1:0,say=(n,t)=>{if((G.say||0)<n){G.say=n;g.toast?.(t,4)}};
      if(!G.open&&g.inp?.horn&&nr&&z>-15&&z<13){G.open=1;g.toast?.('“Tamam canım, açtım. Yolun açık olsun!”',3)}if(want!==G.w){if(want)g.audio?.play('coin',.5);else if(G.open)G.open=0;G.w=want}G.k=want?Math.min(1,G.k+dt/1.3):Math.max(0,G.k-dt/1.8);G.m.rotation.z=-G.k*G.k*(3-2*G.k)*1.45;
      const i=G.col.indexOf(G.box);if(G.k>.6){if(i>=0)G.col.splice(i,1)}else if(i<0&&!want)G.col.push(G.box);
      if(nr&&z>-4)say(3,'İyi yolculuklar! Soldan gelene bak, sağa dön.')}
    // durakta durunca görev haberi (ayrılınca sıfırlanır)
    if(!st||st.gate)this.told=null;else if(this.told!==st&&Math.abs(car.v)<.3&&car.d>g.road.at(car.s).hr&&car.s>st.s0-20&&car.s<st.s1+20){this.told=st;g.quests?.on('stop',st.type)}
    this.ic(dt);this.isik(cam.position,st);
    if(this.bino&&(!g.walk?.active||Math.hypot(cam.position.x-this.bino.x,cam.position.z-this.bino.z)>.5))this.bino=null;
    const z=this.bino?6:1;if(this.zoom!==z){this.zoom=Math.abs(this.zoom-z)<.01?z:damp(this.zoom,z,6,dt);cam.zoom=this.zoom;cam.near=this.zoom>1.05?1.6:.12;cam.updateProjectionMatrix();document.documentElement.classList.toggle('bino',!!this.bino)}
    const h=this.hose;if(!h)return;if(g.walk.mode!=='out')return this.drop();
    const A=h.st.air,B=this.v,gy=A.y-.98;
    if((h.q-=dt)>0)B.copy(valve(car,h.at));else{if(h.on){h.on=0;g.audio?.on?.('compressor',0);g.audio?.on?.('air_hiss',0)}B.set(.21*Math.min(1,cam.aspect),-.19,-.46).applyQuaternion(cam.quaternion).add(cam.position)}
    const D=A.distanceTo(B);if(D>16){g.toast?.('Hortum daha fazla uzamıyor, yerine sarıldı.',3);return this.drop()}
    h.tip.position.copy(B);if(h.q>0)h.tip.lookAt(car.x,B.y,car.z);else{h.tip.quaternion.copy(cam.quaternion);h.tip.rotateY(Math.PI)}
    h.tip.updateMatrixWorld();const E=V(0,-.108,0).applyMatrix4(h.tip.matrixWorld),De=Math.max(.05,A.distanceTo(E));
    // sarkan hortum: sapın alt ucundaki rakordan çıkar, yere serilir
    const p=h.m.geometry.attributes.position,n=h.m.geometry.attributes.normal,sag=.4+(16-De)*.16,P=[],sx=(E.z-A.z)/De,sz=-(E.x-A.x)/De;for(let i=0;i<=N;i++){const t=i/N,w=Math.sin(t*Math.PI),k=Math.sin(t*9.4)*w*(16-De)*.03;P.push(V((E.x-A.x)*t+sx*k,Math.max(gy+(t<.1?.18:.02),lerp(A.y,E.y,t)-sag*4*t*(1-t))-A.y,(E.z-A.z)*t+sz*k))}
    const u=V(0,0,0),a=V(0,0,0),b=V(0,0,0);for(let i=0;i<=N;i++){u.copy(P[Math.min(N,i+1)]).sub(P[Math.max(0,i-1)]);if(u.lengthSq()<1e-8)u.set(0,1,0);else u.normalize();a.set(u.z,0,-u.x);if(a.lengthSq()<1e-6)a.set(1,0,0);else a.normalize();b.crossVectors(u,a);for(let j=0;j<M;j++){const q=j/M*6.2832,c=Math.cos(q),s=Math.sin(q),x=a.x*c+b.x*s,y=a.y*c+b.y*s,z=a.z*c+b.z*s;p.setXYZ(i*M+j,P[i].x+x*.013,P[i].y+y*.013,P[i].z+z*.013);n.setXYZ(i*M+j,x,y,z)}}p.needsUpdate=n.needsUpdate=true}
}
