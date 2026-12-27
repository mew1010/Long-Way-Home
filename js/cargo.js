// Eşyalar (3B modeller, ortak etiket atlası) ve bagaj: yerleştirme, kayma (yere bırakılanlar walk.js'te)
import {Geo,mat,T,V,FX} from './geo.js';
import {clamp,lerp} from './util.js';
const PI=Math.PI,KR='#b98b58',PAPER='#c8a173',GREEN='#3f7a2c';
// --- etiket atlası: 4x6 göz, 1024² ---
const CELL=['kargo','milk','tea','coffee','sugar','cat','dog','battery','bulb','oil','anti','washer','water','honey','med','news','toy','egg','melon','orange','wood','plaid','firin','market'];
const uv=k=>{const i=CELL.indexOf(k),x=i%4,y=i>>2;return[(x*256+7)/1024,(y*1024/6+7)/1024,(x*256+249)/1024,((y+1)*1024/6-7)/1024]};
const atlas=()=>{if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1024,1024);
  const W=256,H=1024/6,fr=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},tx=(s,x,y,z,f='#fff',b='900',a='center')=>{g.fillStyle=f;g.textAlign=a;g.font=`${b} ${z}px Arial,sans-serif`;g.fillText(s,x,y,236)};
  const lab=(bg,band,t,s,fc='#fff',sc='#333')=>()=>{fr(0,0,W,H,bg);fr(0,34,W,72,band);tx(t,128,88,t.length>7?36:48,fc);tx(s,128,140,22,sc,'700')},r=(a,b)=>a+(b-a)*((q=(q*16807)%2147483647)/2147483647);let q=77;
  const blot=(n,f,s)=>{for(let i=0;i<n;i++)fr(r(0,W),r(0,H),r(1,s),r(1,s),f)};
  const D={
    kargo(){fr(0,0,W,H,'#f6f5f0');fr(0,0,W,30,'#c8321f');tx('PARCEL POST',128,22,20);tx('TO: HOME',14,58,20,'#111','700','left');tx('7 Pine Street',14,80,16,'#222','400','left');tx('HANDLE WITH CARE',14,102,16,'#c8321f','700','left');for(let x=14;x<236;){const w=r(1,5);fr(x,112,w,46,'#111');x+=w+r(2,5)}},
    milk:lab('#f4f7fa','#1f63b5','MILK','Whole • 1 L'),tea:lab('#a51d1d','#7d1212','TEA','Black tea • 1000 g','#f3d27a','#f3d27a'),coffee:lab('#3a2115','#d9b98a','COFFEE','Ground • 250 g','#3a2115','#e8d2ae'),sugar:lab('#f3f3f0','#d0402c','SUGAR','Cubes • 1 kg'),
    cat:lab('#7a3f8f','#f0c04a','CAT','Cat food','#4a1f5c','#fff'),dog:lab('#28603d','#f0a63a','DOG','Dog food • 10 kg','#1c3d28','#fff'),battery:lab('#17191c','#c9812e','BATTERY','AA • 8 pack','#17191c','#eee'),bulb:lab('#f2d24a','#ffffff','BULB','LED 9 W • E27','#22406e','#22406e'),
    oil:lab('#1d1f23','#d6a02a','5W-30','Engine oil • 4 L','#16181b','#f1f1f1'),anti:lab('#ffffff','#1c8f86','ANTIFREEZE','-40 °C • 3 L'),washer:lab('#ffffff','#1f6fd0','WASHER','Winter • 5 L'),water:lab('#e8f4fb','#2a7fc4','SPRING','Water • 5 L'),honey:lab('#fbe7b0','#c9771a','HONEY','Meadow • 850 g'),
    med(){fr(0,0,W,H,'#ffffff');fr(0,130,W,H-130,'#d3202c');fr(20,30,64,18,'#d3202c');fr(43,7,18,64,'#d3202c');tx('PHARMACY',168,58,26,'#d3202c');tx('Once a day, after food',128,104,18,'#333','400')},
    news(){fr(0,0,W,H,'#e9e6dc');tx('THE ROAD POST',128,34,32,'#151515');fr(10,42,236,2,'#222');fr(12,50,108,66,'#8b8f92');fr(12,90,108,26,'#5b625c');fr(130,50,116,8,'#222');for(let y=66;y<160;y+=6)fr(130,y,r(96,116),2,'#777');for(let y=124;y<160;y+=6)fr(12,y,r(90,108),2,'#777')},
    toy:lab('#f7c531','#e0453a','TOYS','Ages 3 and up','#fff','#3b3b3b'),egg:lab('#8fae5c','#f7f3e4','FARM EGGS','10 eggs','#4d6a22','#fff'),
    melon(){fr(0,0,W,H,'#4d8a35');blot(500,'#5b9a40',6);for(let i=0;i<8;i++){g.strokeStyle='#17381a';g.beginPath();const x0=i*32+16;for(let y=-4;y<H+8;y+=7){g.lineWidth=6;g.lineTo(x0+r(-7,7),y)}g.stroke();for(let y=8;y<H;y+=9)fr(x0+r(-14,6),y,r(6,14),3,'#1d4420')}},
    orange(){fr(0,0,W,H,'#e2790f');blot(900,'#cf6a0a',3);g.strokeStyle='#a81f14';g.lineWidth=2.5;for(let i=-H;i<W+H;i+=22)for(const s of[1,-1]){g.beginPath();g.moveTo(i,s>0?0:H);g.lineTo(i+H,s>0?H:0);g.stroke()}},
    wood(){fr(0,0,W,H,'#d0a56c');for(let i=9;i>0;i--){g.strokeStyle=i>8?'#5a4028':'#a97a45';g.lineWidth=i>8?9:3;g.beginPath();g.ellipse(128,H/2,i*13.5,i*9,0,0,7);g.stroke()}},
    plaid(){fr(0,0,W,H,'#8f2f2f');for(let x=0;x<W;x+=64){fr(x,0,26,H,'rgba(24,34,52,.55)');fr(x+44,0,4,H,'rgba(240,220,170,.8)')}for(let y=0;y<H;y+=57){fr(0,y,W,24,'rgba(24,34,52,.55)');fr(0,y+39,W,4,'rgba(240,220,170,.8)')}},
    firin(){fr(0,0,W,H,PAPER);tx('BAKERY',128,76,42,'#6b3414');tx('Fresh every day',128,112,24,'#6b3414','700')},market(){fr(0,0,W,H,'#eef0f0');tx('CORNER',128,66,40,'#d2342a');tx('MARKET',128,116,50,'#d2342a')}};
  CELL.forEach((k,i)=>{g.save();g.beginPath();g.rect(i%4*W,(i>>2)*H,W,H);g.clip();g.translate(i%4*W,(i>>2)*H);D[k]();g.restore()});
  fr(508,512,16,14,'#fff'); // Geo'nun etiketsiz üçgenleri buradan örnekler (UV.solid)
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
// --- küçük yapı taşları ---
const lab=(g,k,o,r,t)=>g.card(o,r,t,r.clone().cross(t).normalize(),'#ffffff',uv(k)); // düz etiket: merkez, sağ yarı, üst yarı
const two=(g,k,y,w,h,z,x=0)=>{lab(g,k,V(x,y,z),V(w/2,0,0),V(0,h/2,0));lab(g,k,V(x,y,-z),V(-w/2,0,0),V(0,h/2,0))}; // ön ve arka
const top=(g,k,y,w,h,x=0,z=0)=>lab(g,k,V(x,y,z),V(-w/2,0,0),V(0,0,h/2)); // bagaja arkadan bakana düz okunur
const wrap=(g,k,y,r,h,arc=2,x=0,z=0)=>{const[u0,v0,u1,v1]=uv(k),n=8;for(const s of[0,PI])for(let i=0;i<n;i++){const a=s+(i/n-.5)*arc,b=s+((i+1)/n-.5)*arc,A=V(x+Math.sin(a)*r,y,z+Math.cos(a)*r),B=V(x+Math.sin(b)*r,y,z+Math.cos(b)*r),R=B.clone().sub(A).multiplyScalar(.5),t=V(0,h/2,0);g.card(A.add(R),R,t,R.clone().cross(t).normalize(),'#ffffff',[lerp(u0,u1,i/n),v0,lerp(u0,u1,(i+1)/n),v1])}};
const rod=(g,a,b,r,n,col,r1=r,ex=0)=>{const d=b.clone().sub(a),L=d.length();g.mat(new T.Matrix4().compose(a,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.divideScalar(L)),V(1,1,1)));g.cyl(0,0,0,r,r1,L,n,col,ex);return g.mat(null)};
const torus=(g,o,R,r,n,k,col,f=(a,b)=>V(Math.cos(a)*(R+Math.cos(b)*r),Math.sin(b)*r,Math.sin(a)*(R+Math.cos(b)*r)),a1=2*PI)=>{const P=(i,j)=>f(i/n*a1,j/k*2*PI).add(o);for(let i=0;i<n;i++){const c=f((i+.5)/n*a1,0).add(f((i+.5)/n*a1,PI)).multiplyScalar(.5).add(o);for(let j=0;j<k;j++)g.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),typeof col==='string'?col:col(i,j),0,c)}return g};
const handle=(g,o,R,r,col,sy=1)=>torus(g,o,R,r,9,6,col,(a,b)=>V(Math.cos(a)*(R+Math.cos(b)*r),Math.sin(a)*(R+Math.cos(b)*r)*sy,Math.sin(b)*r),PI); // dikey yarım halka
const ball=(g,k,o,rx,ry,rz,nu=20,nv=12)=>{const[u0,v0,u1,v1]=uv(k),P=(i,j)=>{const a=i/nu*2*PI,b=j/nv*PI;return[o.x+Math.sin(b)*Math.cos(a)*rx,o.y+Math.cos(b)*ry,o.z+Math.sin(b)*Math.sin(a)*rz,lerp(u0,u1,i/nu),lerp(v0,v1,j/nv)]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];for(const t of[0,1,2,0,2,3]){const p=q[t];g.p.push(p[0],p[1],p[2]);g.n.push(0,1,0);g.c.push(1,1,1);g.e.push(0);g.u.push(p[3],p[4])}}};
const carton=(g,w,h,d,col,tape='#d9c08d')=>{g.box(0,0,0,w,h,d,col);g.box(0,h-.001,0,.052,.003,d+.003,tape);for(const s of[1,-1])g.box(0,h-.075,s*d/2,.052,.076,.003,tape)};
const jug=(g,w,h,d,col,cap,k,ex=0)=>{g.box(0,.006,0,w,h*.72,d,col,ex);g.box(0,0,0,w*.94,.006,d*.94,col,ex);g.box(0,h*.72+.006,0,w,h*.14,d,col,ex,.62,.62);g.cyl(-w*.2,h*.86,0,.026,.026,h*.05,12,col);g.cyl(-w*.2,h*.89,0,.03,.029,h*.1,14,cap);handle(g,V(w*.13,h*.82,0),w*.17,.013,col,1);two(g,k,h*.4,w*.86,h*.42,d/2+.002)};
const bottle=(g,r,h,col,cap,k)=>{g.cyl(0,0,0,r*.95,r,.012,18,col,10);for(let i=0;i<4;i++){g.cyl(0,.012+i*h*.17,0,r,r*.965,h*.085,18,col,10);g.cyl(0,.012+i*h*.17+h*.085,0,r*.965,r,h*.085,18,col,10)}g.cyl(0,.012+h*.68,0,r,.03,h*.2,18,col,10);g.cyl(0,.012+h*.88,0,.031,.031,h*.08,12,cap);wrap(g,k,h*.37,r+.004,h*.3)};
const bag=(g,w,h,d,col)=>{const n=20,P=(i,t)=>{const a=i/n*2*PI,c=Math.cos(a),s=Math.sin(a),q=p=>Math.sign(p)*Math.abs(p)**.55,k=(.86+.16*Math.sin(t*2.6))*(1+.035*Math.sin(i*2.7+t*9));return V(q(c)*w/2*k,h*(t+(t>.9?.035*Math.sin(i*1.9):0)),q(s)*d/2*k)},R=[0,.12,.4,.7,.88,1];for(let i=0;i<n;i++){g.tri(P(i,0),P(i+1,0),V(0,0,0),col,0,V(0,1,0));for(let j=0;j<5;j++)g.quad(P(i,R[j]),P(i+1,R[j]),P(i+1,R[j+1]),P(i,R[j+1]),col,0,V(0,h*(R[j]+R[j+1])/2,0))}}; // ağzı açık poşet/kese
const loaf=(g,x,y,z,r,l,tilt=0)=>{const m=new T.Matrix4().makeRotationZ(tilt).setPosition(x,y,z);g.mat(m);g.blob(0,0,0,r,l,r*.85,'#b8712c',2,.05);for(let i=-2;i<3;i++)g.box(0,i*l*.3,r*.8,r*1.0,.012,.012,'#e2b878');g.mat(null)};
const leaves=(g,x,y,z,n,l,col=GREEN)=>{for(let i=0;i<n;i++){const a=i*2.4,k=.25+.5*(i%5)/5,b=V(x+Math.cos(a)*l*k,y+l*(.75+.25*(i%3)/2),z+Math.sin(a)*l*k*.7);rod(g,V(x,y,z),b,.003,4,'#7da653');g.blob(b.x,b.y,b.z,.026,.03,.02,i%2?col:'#55943a',1,.35)}};
const flower=(g,x,y,z,r,col)=>{for(let i=0;i<6;i++){const a=i/6*2*PI;g.blob(x+r*.12,y+Math.cos(a)*r*.62,z+Math.sin(a)*r*.62,r*.3,r*.46,r*.46,col,1,.1)}g.blob(x+r*.35,y,z,r*.25,r*.33,r*.33,'#e3b32c',1,.1)};
const simit=(g,o)=>{const R=.053,r=.021;torus(g,o,R,r,22,10,(i,j)=>j>=3&&j<=6?'#e5bc7e':(i*5+j*3)%4?'#c57a31':'#b36924');for(let i=0;i<24;i++){const a=i*2.399,b=.65+(i*.618%1)*1.7,c=R+Math.cos(b)*r;g.box(o.x+Math.cos(a)*c,o.y+Math.sin(b)*r+.001,o.z+Math.sin(a)*c,.005,.0025,.0035,'#f0e2be')}};
// --- eşya listesi: size kutu ölçüsü (m), kg ağırlık, flat üstüne eşya konabilir, soft üste konmalı (ezilir), acc belirtme hâli ---
const I=(name,acc,size,kg,f,o={})=>({name,acc,size,kg,f,...o}),FL={flat:1},SO={soft:1};
export const ITEMS={
  oil:I('Motor yağı','Motor yağını',[.21,.29,.11],3.6,g=>jug(g,.2,.27,.1,'#23262b','#c33324','oil')),
  antifreeze:I('Antifriz','Antifrizi',[.21,.29,.12],3.3,g=>jug(g,.2,.27,.11,'#1c9a8e','#f2f2f2','anti')),
  washer:I('Cam suyu','Cam suyunu',[.23,.32,.15],5,g=>jug(g,.22,.3,.14,'#2f86dc','#16375f','washer',10)),
  water:I('Su','Suyu',[.18,.36,.18],5.1,g=>{bottle(g,.082,.33,'#9cc9e2','#1f5fae','water');handle(g,V(0,.3,0),.05,.006,'#1f5fae',.9)}),
  bread:I('Ekmek','Ekmeği',[.23,.33,.15],.8,g=>{bag(g,.19,.205,.12,PAPER);two(g,'firin',.105,.12,.08,.0665);loaf(g,-.042,.19,0,.042,.13,.07);loaf(g,.042,.18,.01,.044,.13,-.09)},SO),
  simit:I('Halka çörek','Halka çörekleri',[.27,.09,.2],.4,g=>{g.box(0,0,0,.25,.004,.18,'#e8dcc2');simit(g,V(-.042,.025,0));simit(g,V(.042,.025,.006));simit(g,V(0,.064,-.002))},SO),
  milk:I('Süt','Sütü',[.09,.24,.09],1,g=>{g.box(0,0,0,.075,.175,.075,'#f4f7fa');g.box(0,.175,0,.075,.04,.075,'#1f63b5',0,1,.12);g.box(0,.213,0,.075,.018,.008,'#f4f7fa');two(g,'milk',.09,.073,.12,.0385);for(const s of[1,-1])lab(g,'milk',V(s*.0385,.09,0),V(0,0,-s*.036),V(0,.06,0))}),
  eggs:I('Yumurta','Yumurtaları',[.27,.09,.13],.7,g=>{const c='#8c8f86';g.box(0,0,0,.24,.04,.105,c,0,1.06,1.1);for(let i=0;i<5;i++)for(const s of[1,-1])g.blob(-.096+i*.048,.047,s*.025,.02,.027,.02,i%2?'#d9a97c':'#e6c29c',2,0);for(let i=0;i<6;i++)g.box(-.12+i*.048,.036,0,.008,.014,.11,c,0,.5,1);two(g,'egg',.02,.11,.032,.057)},SO),
  cheese:I('Peynir','Peyniri',[.15,.13,.15],1,g=>{g.cyl(0,0,0,.062,.066,.1,20,'#f1f4f6');g.cyl(0,.1,0,.069,.069,.013,20,'#2764a8');g.cyl(0,.113,0,.06,.058,.003,20,'#f8f2dc');g.box(0,.03,.0635,.07,.045,.003,'#2f7d43');g.box(0,.03,-.0635,.07,.045,.003,'#2f7d43')}),
  tea:I('Çay','Çayı',[.14,.21,.09],1,g=>{g.box(0,0,0,.125,.18,.07,'#a51d1d');g.box(0,.18,0,.125,.015,.07,'#7d1212',0,1,.3);two(g,'tea',.09,.12,.13,.0365)}),
  coffee:I('Kahve','Kahveyi',[.1,.15,.1],.3,g=>{g.cyl(0,0,0,.042,.042,.115,18,'#3a2115');g.cyl(0,.115,0,.045,.045,.014,18,'#c9ced4');g.cyl(0,0,0,.044,.044,.005,18,'#c9ced4');wrap(g,'coffee',.06,.0435,.085)}),
  sugar:I('Şeker','Şekeri',[.19,.09,.13],1,g=>{g.box(0,0,0,.17,.07,.11,'#f3f3f0');two(g,'sugar',.035,.12,.066,.0565);top(g,'sugar',.0715,.15,.095)},FL),
  watermelon:I('Karpuz','Karpuzu',[.35,.28,.29],7,g=>{const n=g.p.length;ball(g,'melon',V(0,0,0),.13,.16,.13,28,16);for(let i=n;i<g.p.length;i+=3){const x=g.p[i],y=g.p[i+1];g.p[i]=y;g.p[i+1]=-x+.13}rod(g,V(.155,.13,0),V(.17,.142,.01),.006,6,'#6f7a35',.003)}),
  oranges:I('Portakal','Portakalları',[.26,.27,.24],2,g=>{for(const[x,y,z]of[[-.06,.04,-.045],[.03,.04,-.06],[.075,.042,.02],[-.015,.04,.05],[-.075,.045,.035],[-.03,.105,-.01],[.04,.105,.0],[.005,.1,.055],[.005,.155,.01]])ball(g,'orange',V(x,y,z),.042,.04,.042,12,8);g.cyl(0,.17,0,.05,.012,.045,10,'#a81f14');g.cyl(0,.215,0,.012,.03,.03,8,'#a81f14');g.box(.02,.2,.012,.04,.025,.003,'#f4f4f0')}),
  groceries:I('Market poşeti','Market poşetini',[.35,.46,.25],4,g=>{bag(g,.32,.27,.21,'#e9ecec');two(g,'market',.13,.17,.11,.1155);for(const s of[1,-1])handle(g,V(0,.255,s*.09),.05,.006,'#e9ecec',1.1);loaf(g,-.085,.27,.0,.043,.16,.18);leaves(g,.02,.2,-.035,17,.2);g.box(.1,.12,.03,.07,.19,.07,'#f4f7fa');g.box(.1,.31,.03,.07,.035,.07,'#1f63b5',0,1,.12);for(const[x,z]of[[.02,.05],[-.02,.03],[.045,.01]])g.blob(x,.24,z,.034,.032,.034,'#b92a1c',2,.03)}),
  parcel:I('Kargo kolisi','Koliyi',[.42,.31,.32],3,g=>{carton(g,.4,.29,.3,KR);two(g,'kargo',.14,.17,.115,.1515,-.09);top(g,'kargo',.2915,.17,.115,.11,-.05);g.box(.13,.05,.15,.05,.07,.002,'#7a5a35');g.box(.13,.05,-.15,.05,.07,.002,'#7a5a35')},FL),
  medicine:I('İlaç','İlaçları',[.17,.21,.09],.2,g=>{g.box(0,0,0,.145,.16,.06,'#fbfbf9',0,1,.8);g.box(0,.16,0,.145,.02,.048,'#fbfbf9',0,1,.15);lab(g,'med',V(0,.08,.0285),V(.066,0,0),V(0,.046,-.0035));lab(g,'med',V(0,.08,-.0285),V(-.066,0,0),V(0,.046,.0035));g.box(.03,.12,0,.05,.08,.018,'#3b7fb8')},SO),
  flowers:I('Çiçek buketi','Çiçekleri',[.56,.25,.26],.5,g=>{const C=['#c8283a','#f3f0ea','#e07aa6','#8b4fae','#f0a42c'];const m=new T.Matrix4().makeRotationZ(-PI/2).setPosition(-.13,.115,0);g.mat(m);g.cyl(0,0,0,.028,.108,.27,16,'#efe3cf');g.cyl(0,.0,0,.031,.045,.045,14,'#b3203a');g.mat(null);
    for(let i=0;i<7;i++)rod(g,V(-.12,.115+Math.cos(i)*.012,Math.sin(i)*.012),V(-.26,.115+Math.cos(i*.9)*.03,Math.sin(i*.9)*.03),.004,5,'#4f7d33');leaves0(g);for(let i=0;i<13;i++){const a=i*2.4,q=.085*Math.sqrt(i/12);flower(g,.185-q*.45,.12+Math.cos(a)*q,Math.sin(a)*q,.036,C[i%5])}},SO),
  cake:I('Pasta','Pastayı',[.3,.2,.3],1.2,g=>{g.box(0,0,0,.27,.135,.27,'#fbf4f2');g.box(0,.115,0,.28,.035,.28,'#f3c9d3');{const y=0;g.box(0,.1505,0,.03,.002,.282,'#b3203a');g.box(0,.1505,0,.282,.002,.03,'#b3203a');for(const s of[1,-1]){g.box(0,y,s*.1355,.03,.15,.01,'#b3203a');g.box(s*.1355,y,0,.01,.15,.03,'#b3203a');torus(g,V(s*.035,.168,0),.026,.009,12,6,'#c52a47',(a,b)=>V(Math.cos(a)*(.03+Math.cos(b)*.006),Math.sin(a)*.016+Math.cos(b)*.003,Math.sin(b)*.014));rod(g,V(0,.156,0),V(s*.06,.154,.06),.008,5,'#c52a47')}}g.blob(0,.166,0,.013,.012,.014,'#a01a34',1,0)},SO),
  catfood:I('Kedi maması','Kedi mamasını',[.3,.11,.2],1.5,g=>{pillow(g,.27,.085,.18,'#7a3f8f');top(g,'cat',.0895,.17,.115)},FL),
  dogfood:I('Köpek maması','Köpek mamasını',[.58,.17,.38],10,g=>{pillow(g,.55,.14,.35,'#28603d');top(g,'dog',.1445,.33,.22)},FL),
  batteries:I('Pil','Pilleri',[.13,.03,.11],.2,g=>{g.box(0,0,0,.11,.004,.09,'#17191c');for(let i=0;i<4;i++){const x=-.036+i*.024;rod(g,V(x,.011,-.035),V(x,.011,.004),.008,10,'#17191c');rod(g,V(x,.011,.004),V(x,.011,.014),.008,10,'#c9812e');rod(g,V(x,.011,.014),V(x,.011,.017),.003,8,'#c9ced4')}top(g,'battery',.0045,.1,.022,0,.031)},SO),
  lightbulb:I('Ampul','Ampulü',[.09,.13,.09],.1,g=>{g.box(0,0,0,.07,.11,.07,'#f2d24a');two(g,'bulb',.055,.068,.05,.0358)},SO),
  toolbox:I('Alet çantası','Alet çantasını',[.44,.25,.23],6,g=>{g.box(0,0,0,.42,.12,.2,'#b7261f');g.box(0,.12,0,.425,.012,.205,'#1b1d21');g.box(0,.132,0,.42,.045,.2,'#c42c24',0,.94,.8);for(const s of[1,-1]){g.box(s*.12,.1,.102,.035,.05,.008,'#c9ced4');g.box(s*.12,.1,-.102,.035,.05,.008,'#c9ced4');g.box(s*.075,.176,0,.018,.035,.025,'#1b1d21')}rod(g,V(-.09,.215,0),V(.09,.215,0),.011,10,'#1b1d21')},FL),
  sparetyre:I('Stepne','Stepneyi',[.62,.21,.62],14,g=>{const P=[[.19,.02],[.2,.006],[.25,0],[.285,.012],[.3,.035],[.3,.165],[.285,.188],[.25,.2],[.2,.194],[.19,.18]],n=36,Q=(i,[r,y])=>V(Math.cos(i/n*2*PI)*r,y,Math.sin(i/n*2*PI)*r);for(let i=0;i<n;i++){for(let j=0;j<9;j++){const c=Q(i+.5,[.245,.1]);g.quad(Q(i,P[j]),Q(i+1,P[j]),Q(i+1,P[j+1]),Q(i,P[j+1]),'#191a1c',0,c)}for(const y of[.045,.085,.125]){const a=i/n*2*PI;g.at(Math.cos(a)*.3,y,Math.sin(a)*.3,-a);g.box(0,0,0,.008,.03,.034,'#232427');g.mat(null)}}
    g.cyl(0,.05,0,.19,.19,.09,28,'#5d6268');torus(g,V(0,.175,0),.183,.01,28,6,'#aeb4bb');g.cyl(0,.14,0,.075,.06,.035,20,'#aeb4bb');for(let i=0;i<5;i++){const a=i/5*2*PI;g.at(Math.cos(a)*.115,.138,Math.sin(a)*.115,-a);g.box(0,0,0,.14,.025,.045,'#aeb4bb');g.mat(null);g.cyl(Math.cos(a+.6)*.045,.172,Math.sin(a+.6)*.045,.009,.009,.01,6,'#3a3d42')}},FL),
  firewood:I('Odun','Odunları',[.5,.26,.33],9,g=>{const W=['#6b4d33','#7a5a3c','#5f452f'];[[-.1,.052],[.0,.05],[.1,.052],[-.05,.13],[.052,.132],[0,.205]].forEach(([z,y],i)=>{const r=.048+.003*(i%2),l=.225+.012*(i%3);rod(g,V(-l,y,z),V(l,y,z),r,9,W[i%3]);for(const s of[1,-1])lab(g,'wood',V(s*(l+.001),y,z),V(0,0,-s*r*.8),V(0,r*.8,0))});for(const x of[-.12,.12]){const P=[[-.155,.045],[-.055,.2],[0,.257],[.055,.2],[.155,.045],[.1,.003],[-.1,.003]];P.forEach(([z,y],i)=>{const[c,d]=P[(i+1)%7];rod(g,V(x,y,z),V(x,d,c),.004,5,'#d8c48e')})}},FL),
  honey:I('Bal','Balı',[.11,.15,.11],1.2,g=>{g.cyl(0,0,0,.044,.047,.01,18,'#c97a12',10);g.cyl(0,.01,0,.047,.047,.09,18,'#c97a12',10);g.cyl(0,.1,0,.047,.036,.014,18,'#c97a12',10);g.cyl(0,.113,0,.042,.042,.022,18,'#d9b44a',11);wrap(g,'honey',.055,.0485,.06)}),
  newspaper:I('Gazete','Gazeteyi',[.33,.03,.24],.3,g=>{for(let i=0;i<4;i++)g.box(i*.0012,i*.0045,-i*.001,.3,.004,.21,i%2?'#dedbd0':'#e9e6dc');top(g,'news',.0182,.296,.205,.0036,-.003)},SO),
  toy:I('Oyuncak','Oyuncağı',[.3,.2,.2],.9,g=>{g.box(0,0,0,.28,.17,.17,'#f7c531');two(g,'toy',.085,.2,.13,.0865);top(g,'toy',.1715,.2,.12);for(const s of[1,-1])g.box(s*.125,-.0,0,.02,.171,.171,'#e0453a')},FL),
  blanket:I('Battaniye','Battaniyeyi',[.42,.2,.32],1.8,g=>{for(let i=0;i<4;i++){pillow(g,.39-.006*(i%2),.047,.29-.005*(i%3),i%2?'#6f2529':'#8f2f2f',i*.044);const y=i*.044+.0235;for(const s of[1,-1])lab(g,'plaid',V(0,y,s*.1465),V(s*.17,0,0),V(0,.017,0))}top(g,'plaid',.1805,.35,.25)},FL),
  bidon:I('Benzin bidonu','Benzin bidonunu',[.29,.36,.17],8.4,g=>{const c='#b3231c',d='#8f1a15';g.box(0,.008,0,.25,.24,.15,c);g.box(0,0,0,.235,.008,.135,d);g.box(0,.248,0,.25,.035,.15,c,0,.86,.7);for(const s of[1,-1]){for(const e of[1,-1]){rod(g,V(-.1*e,.035,s*.077),V(.1*e,.225,s*.077),.007,6,d)}g.box(0,.12,s*.0765,.09,.045,.004,'#e8c23a')}for(const s of[1,-1])g.box(-.02+s*.055,.283,0,.02,.045,.03,d);rod(g,V(-.095,.332,0),V(.055,.332,0),.012,8,d);rod(g,V(.085,.27,0),V(.108,.318,0),.022,10,c);rod(g,V(.104,.31,0),V(.114,.33,0),.027,10,'#1b1d21')},FL),
  halat:I('Çekme halatı','Çekme halatını',[.34,.09,.34],2.2,g=>{for(let i=0;i<4;i++)torus(g,V(0,.018+i*.016,0),.13-(i%2)*.014,.013,26,6,(a,b)=>(a+b)%5?'#d9731f':'#e9a25c');for(const s of[1,-1]){g.box(s*.125,.0,0,.05,.082,.03,'#2a2d31');torus(g,V(s*.045,.05,.06*s),.028,.007,12,6,'#aeb4bb')}},SO),
  // en sona eklenir: eski çok oyunculu sürümlerdeki 0..31 eşya indeksleri değişmez
  chair:I('Kamp sandalyesi','Kamp sandalyesini',[.16,.16,.74],3.2,g=>{const FR='#34383d',CV='#3b5a42',C2='#2f4a36',ST='#c8aa74',DK='#1b1d20';
    for(const sx of[-.048,.048])for(const sy of[.026,.118]){rod(g,V(sx,sy,-.335),V(sx,sy,.335),.0085,7,FR);g.cyl(sx,sy-.012,-.352,.011,.011,.024,7,DK);g.cyl(sx,sy-.012,.332,.012,.012,.024,7,DK)}
    pillow(g,.134,.118,.52,CV,.022);g.box(0,.028,-.01,.138,.102,.34,C2,0,.96,.95);
    for(const z of[-.15,.13]){g.box(0,.018,z,.142,.126,.024,ST);g.box(0,.142,z,.03,.01,.028,'#26282b')}
    rod(g,V(-.06,.145,-.12),V(-.06,.145,.12),.006,6,ST)},FL),
  // yol üstü taşıma kolisi: aile kargosundan (parcel) ayrı indeks ve görünüm (0..32 değişmez)
  emanet:I('Emanet koli','Emanet koliyi',[.4,.28,.3],3.4,g=>{carton(g,.38,.26,.28,'#c69a63','#2b66b1');for(const x of[-.11,.11])g.box(x,0,0,.016,.264,.284,'#e3a72f');g.box(.02,.262,-.02,.14,.003,.1,'#f6f4ee');g.box(.02,.264,-.04,.1,.002,.016,'#2b66b1');for(const s of[1,-1]){g.box(-.06,.14,s*.141,.13,.09,.003,'#f6f4ee');g.box(-.06,.165,s*.1425,.09,.016,.002,'#2b66b1');g.box(-.06,.125,s*.1425,.08,.012,.002,'#444')}},FL)};
function pillow(g,w,h,d,col,y0=0){const n=28,q=(p,e)=>Math.sign(p)*Math.abs(p)**e,P=(i,t)=>{const a=i/n*2*PI,k=[.86,.985,1,.985,.86][t];return V(q(Math.cos(a),.35)*w/2*k,y0+h*[0,.2,.5,.8,1][t],q(Math.sin(a),.35)*d/2*k)};for(let i=0;i<n;i++){for(let t=0;t<4;t++)g.quad(P(i,t),P(i+1,t),P(i+1,t+1),P(i,t+1),col,0,V(0,y0+h/2,0));g.tri(P(i,4),P(i+1,4),V(0,y0+h,0),col,0,V(0,y0,0));g.tri(P(i,0),P(i+1,0),V(0,y0,0),col,0,V(0,y0+h,0))}}
function leaves0(g){for(let i=0;i<9;i++){const a=i/9*2*PI;g.blob(.13,.12+Math.cos(a)*.092,Math.sin(a)*.092,.035,.03,.03,i%2?GREEN:'#55943a',1,.35)}}
const geos={};let M,AT;
export const itemGeo=id=>{if(!geos[id]){const g=new Geo();g.u=[];ITEMS[id].f(g);geos[id]=g.smooth(.75).build()}return geos[id]};
export function itemMesh(id){if(!M||M.userData._lite!==FX.lite){M?.dispose();M=mat({map:AT||(AT=atlas()),snow:0,side:T.DoubleSide,shadowSide:T.BackSide})}const m=new T.Mesh(itemGeo(id),M);m.castShadow=m.receiveShadow=true;m.userData.item=id;return m}
// açılıp kapanabilen kamp sandalyesi (t: 0 katlı, 1 kurulu; +z oturma yönü)
let CG=null,CM=null;
function chairParts(){if(CG)return CG;const FR='#34383d',CV='#3b5a42',TR='#d2c198',DK='#1b1d20',mk=f=>{const g=new Geo();f(g);return g.smooth(.7).build()};
  // ön bacak + makas ekseni (pivot y=0.22)
  const front=mk(g=>{for(const s of[1,-1]){rod(g,V(s*.24,-.22,.22),V(s*.24,.21,-.18),.011,7,FR);rod(g,V(s*.24,-.22,-.18),V(s*.24,.21,.22),.011,7,FR);g.cyl(s*.24,-.22,.22,.015,.015,.02,7,DK);g.cyl(s*.24,-.22,-.18,.015,.015,.02,7,DK)}rod(g,V(-.24,-.12,.14),V(.24,-.12,.14),.008,6,FR);rod(g,V(-.24,.21,.22),V(.24,.21,.22),.009,6,FR)});
  // sırtlık direkleri + kumaş sırt (pivot y=0.43, z=-0.19)
  const back=mk(g=>{for(const s of[1,-1]){rod(g,V(s*.24,0,0),V(s*.245,.45,-.09),.0115,7,FR);g.blob(s*.245,.45,-.09,.015,.015,.015,DK,1,0)}
    g.mat(new T.Matrix4().makeRotationX(-.2).setPosition(0,.25,-.048));g.box(0,-.15,0,.47,.34,.024,CV,0,.97,.95);for(const s of[1,-1])g.box(s*.235,-.15,0,.018,.34,.028,TR);g.box(0,.185,0,.48,.018,.028,TR);g.mat(null)});
  // oturak kumaşı + yan destek çubukları (pivot y=0.43, z=0)
  const seat=mk(g=>{g.box(0,-.012,.01,.47,.026,.41,CV,0,.98,.98);for(const s of[1,-1]){rod(g,V(s*.235,0,-.19),V(s*.235,0,.21),.0095,6,FR);g.box(s*.235,.006,.01,.016,.016,.41,TR)}g.box(0,.008,.21,.47,.014,.018,TR)});
  // kolçaklar + sağda bardaklık (pivot y=0.43, z=-0.18)
  const arms=mk(g=>{for(const s of[1,-1]){rod(g,V(s*.245,0,.38),V(s*.25,.2,.38),.01,6,FR);g.box(s*.25,.19,.18,.052,.024,.44,CV,0,.92,.95);g.box(s*.25,.202,.36,.054,.016,.11,DK)}
    g.cyl(-.27,.14,.35,.038,.04,.07,10,'#202422');g.cyl(-.27,.205,.35,.043,.043,.01,10,DK)});
  return CG={front,back,seat,arms}}
export function campChairMesh(){if(!CM||CM.userData._lite!==FX.lite){CM?.dispose();CM=mat({snow:.06,side:T.DoubleSide})}const P=chairParts(),G=new T.Group(),add=(geo,y,z)=>{const m=new T.Mesh(geo,CM);m.castShadow=m.receiveShadow=true;m.position.set(0,y,z);G.add(m);return m};
  const fr=add(P.front,.22,0),bk=add(P.back,.43,-.19),st=add(P.seat,.43,0),ar=add(P.arms,.43,-.18);
  const setOpen=t=>{const u=clamp(t),e=u*u*(3-2*u);fr.scale.set(lerp(.32,1,e),lerp(1.22,1,e),lerp(.22,1,e));fr.position.y=lerp(.27,.22,e);st.scale.set(lerp(.32,1,e),1,lerp(.18,1,e));st.rotation.x=lerp(1.25,0,e);st.position.set(0,lerp(.36,.43,e),lerp(-.06,0,e));bk.scale.set(lerp(.34,1,e),1,1);bk.rotation.x=lerp(.24,0,e);bk.position.set(0,lerp(.32,.43,e),lerp(-.05,-.19,e));ar.scale.set(lerp(.32,1,e),1,lerp(.15,1,e));ar.position.set(0,lerp(.34,.43,e),lerp(-.04,-.18,e))};
  setOpen(1);return{group:G,setOpen}}
// --- yerleştirme: kutular x,z merkez, y taban; zemin F={x0,x1,z0,z1,h} ---
const GAP=.015,EPS=1e-4,turn=r=>Math.abs(Math.sin(r))>.5;
export const dims=(id,ry)=>{const[a,h,b]=ITEMS[id].size;return turn(ry)?[b,h,a]:[a,h,b]};
const cross=(a,b,g=0)=>{const[w,,d]=dims(a.id,a.ry),[u,,e]=dims(b.id,b.ry);return[(w+u)/2+g-Math.abs(a.x-b.x),(d+e)/2+g-Math.abs(a.z-b.z)]};
export const clash=(a,b)=>{const[x,z]=cross(a,b);return x>EPS&&z>EPS&&a.y<b.y+ITEMS[b.id].size[1]-EPS&&b.y<a.y+ITEMS[a.id].size[1]-EPS};
export const inside=(a,F)=>{const[w,h,d]=dims(a.id,a.ry);return a.x-w/2>=F.x0-EPS&&a.x+w/2<=F.x1+EPS&&a.z-d/2>=F.z0-EPS&&a.z+d/2<=F.z1+EPS&&a.y>=-EPS&&a.y+h<=F.h+EPS};
const under=(a,b)=>{const[x,z]=cross(a,b);return x>EPS&&z>EPS&&Math.abs(b.y+ITEMS[b.id].size[1]-a.y)<.003}; // b, a'nın altında
const held=(a,L)=>{if(a.y<EPS)return true;const[w,,d]=dims(a.id,a.ry),A=ITEMS[a.id];let s=0;for(const b of L)if(b!==a&&under(a,b)){const B=ITEMS[b.id];if(!B.flat||B.kg<A.kg*.6)return false;const[u,,e]=dims(b.id,b.ry);s+=Math.min(cross(a,b)[0],w,u)*Math.min(cross(a,b)[1],d,e)}return s>w*d*.7};
export function find(id,L,F){const I=ITEMS[id],ys=[...new Set([0,...L.filter(b=>ITEMS[b.id].flat).map(b=>b.y+ITEMS[b.id].size[1])])].sort((a,b)=>a-b);if(I.soft&&ys.length>1)ys.push(ys.shift()); // ezilecekler önce üst katı dener
  for(const y of ys){let best=null,bs=1e9;for(const ry of[0,PI/2]){const[w,,d]=dims(id,ry),X=[F.x0+w/2,F.x1-w/2],Z=[F.z1-d/2,F.z0+d/2];for(const b of L){const[u,,e]=dims(b.id,b.ry);X.push(b.x+(u+w)/2+GAP,b.x-(u+w)/2-GAP,b.x+(u-w)/2,b.x-(u-w)/2);Z.push(b.z+(e+d)/2+GAP,b.z-(e+d)/2-GAP,b.z+(e-d)/2,b.z-(e-d)/2)}
      const uq=(l,a,b)=>[...new Set(l.map(v=>+v.toFixed(5)))].filter(v=>v>=a-EPS&&v<=b+EPS),zs=uq(Z,F.z0+d/2,F.z1-d/2);for(const x of uq(X,F.x0+w/2,F.x1-w/2))for(const z of zs){const s=(F.z1-z)+d*.5+Math.abs(x-F.x1)*.2;if(s>=bs)continue;const a={id,x,y,z,ry};if(inside(a,F)&&!L.some(b=>clash(a,b)||!I.flat&&under(b,a))&&held(a,L)){best=a;bs=s}}}
    if(best)return best}return null}
// yer kalmadıysa hepsini baştan dizer: ağır ve düz olanlar alta
export function pack(L,F){const o=L.map((b,i)=>i).sort((i,j)=>{const a=ITEMS[L[i].id],b=ITEMS[L[j].id];return(a.soft||0)-(b.soft||0)||(b.flat||0)-(a.flat||0)||b.size[0]*b.size[2]-a.size[0]*a.size[2]||b.kg-a.kg}),out=[];for(const i of o){const p=find(L[i].id,out,F);if(!p)return null;out.push(p);p.i=i}return out.sort((a,b)=>a.i-b.i)}
// yük kayması: birbirine değen yığınlar tek parça kayar; a: aracın ivmesi (yerel x,z)
export function slide(L,F,ax,az,dt){const mu=3.6,A=Math.hypot(ax,az);if(A<mu&&!L.some(b=>b.vx||b.vz))return false;let moved=false;const seen=new Set();
  for(const b of[...L].sort((p,q)=>(p.x-q.x)*ax+(p.z-q.z)*az)){if(seen.has(b))continue;const S=[b];seen.add(b);for(let i=0;i<S.length;i++)for(const c of L)if(!seen.has(c)&&(under(c,S[i])||under(S[i],c))){seen.add(c);S.push(c)}
    let vx=(b.vx||0)-ax*dt,vz=(b.vz||0)-az*dt;const v=Math.hypot(vx,vz),k=Math.max(0,1-mu*dt/(v||1));vx=clamp(vx*k,-.5,.5);vz=clamp(vz*k,-.5,.5);
    for(const e of['x','z']){const d=(e==='x'?vx:vz)*dt;if(!d)continue;for(const c of S)c[e]+=d;if(S.some(c=>!inside(c,F)||L.some(o=>!S.includes(o)&&clash(c,o)))){for(const c of S)c[e]-=d;if(e==='x')vx=0;else vz=0}else moved=true}
    for(const c of S){c.vx=vx;c.vz=vz}}
  return moved}
const jig=b=>(b.id.length*7+b.id.charCodeAt(1))%9/9*.05-.025; // dizilişe el değmiş gibi küçük açı
const T1=.62,T2=.95,w=new T.Vector3();
export class Cargo{
  constructor(g){this.g=g;this.list=[];this.grp=new T.Group()}
  get F(){const f=this.g.rig?.trunkFloor;return f&&{...f,h:f.h||.46}}
  get open(){return(this.g.rig?.parts?.trunk?.v||0)>.6}
  mesh(b){const m=itemMesh(b.id);this.grp.add(m);b.m=m;return b}
  put(id,from,sus){const F=this.F;if(!F||!ITEMS[id])return false;let p=find(id,this.list,F);
    if(!p){const n=pack([...this.list,{id}],F);if(!n){if(!sus)this.g.toast?.('Bagajda yer kalmadı. Önce bir şey çıkar.',3);return false}p=n.pop();this.list.forEach((b,i)=>this.glide(b,n[i]))}
    const b=this.mesh({id,x:p.x,y:p.y,z:p.z,ry:p.ry});this.attach();if(from){this.g.carG.updateWorldMatrix(true,false);w.copy(from);this.g.carG.worldToLocal(w);w.y-=F.y}else w.set(0,.5,F.z0-.4);
    b.a={t:0,x:w.x,y:w.y,z:w.z,ry:p.ry+1.1,fly:1};this.list.push(b);return true}
  glide(b,n){if(b.x!==n.x||b.y!==n.y||b.z!==n.z||b.ry!==n.ry)b.a={t:0,x:b.m.position.x,y:b.m.position.y,z:b.m.position.z,ry:b.m.rotation.y,fly:b.a?.fly};b.x=n.x;b.y=n.y;b.z=n.z;b.ry=n.ry;b.vx=b.vz=0}
  take(i){const[b]=this.list.splice(i,1);if(!b)return null;b.m.removeFromParent();const L=this.list; // üstündekiler alçalır; dengesiz kalan olursa yeniden dizilir
    for(const c of[...L].sort((p,q)=>p.y-q.y)){let y=0;for(const o of L)if(o!==c&&o.y<c.y-EPS){const[x,z]=cross(c,o);if(x>EPS&&z>EPS)y=Math.max(y,o.y+ITEMS[o.id].size[1])}if(y<c.y-EPS)this.glide(c,{...c,y})}
    if(L.some(c=>!held(c,L))){const n=pack(L,this.F);if(n)L.forEach((c,k)=>this.glide(c,n[k]))}return b.id}
  attach(){const p=this.g.carG;if(p&&this.grp.parent!==p)p.add(this.grp);const F=this.F;if(F)this.grp.position.y=F.y}
  spots(){const g=this.g,h=g.walk?.held,o=[],F=this.F;
    if(h){if(F&&this.open)o.push({id:'trunkput',pos:g.carG.localToWorld(V((F.x0+F.x1)/2,F.y+.15,(F.z0*2+F.z1)/3)),r:.55,label:'Bagaja koy',max:2.6,act:()=>{const m=h.mesh;if(this.put(h.id,m?m.getWorldPosition(new T.Vector3()):g.cam.position)){m?.removeFromParent();g.walk.held=null}}});return o}
    if(F&&this.open)this.list.forEach(b=>{if(b.a)return;const s=ITEMS[b.id].size;o.push({id:'cargo'+b.id+this.list.indexOf(b),pos:g.carG.localToWorld(V(b.x,F.y+b.y+s[1]*.6,b.z)),r:Math.max(.1,Math.max(...s)*.45),label:ITEMS[b.id].acc+' al',max:2.6,act:()=>{const i=this.list.indexOf(b);if(i>=0){this.take(i);g.walk.give(b.id)}}})});
    return o}
  update(dt){const g=this.g,F=this.F;this.attach();this.grp.visible=!g.oda?.bindi&&(g.rig?.parts?.trunk?.v||0)>.02;if(!F)return;
    if(g.car&&!g.oda?.bindi&&this.list.length&&!this.list.some(b=>b.a))for(let t=Math.min(dt,.1);t>0;t-=.02)slide(this.list,F,g.car.ay||0,g.car.ax||0,Math.min(t,.02)); // sıra: +x sol (ay), +z ileri (ax)
    for(const b of this.list){const m=b.m,a=b.a,j=jig(b);if(!a){m.position.set(b.x,b.y,b.z);m.rotation.set(0,b.ry+j,0);continue}
      const t0=a.t;a.t+=dt;if(a.fly){const k=clamp(a.t/T1),e=k*k*(3-2*k),u=clamp((a.t-T1)/(T2-T1));m.position.set(lerp(a.x,b.x,e),lerp(a.y,b.y,k*k)+Math.sin(k*PI)*.28+Math.sin(u*PI)*.022*(1-u*.5),lerp(a.z,b.z,e));m.rotation.set(Math.sin(k*PI)*.18+Math.sin(u*2*PI)*.02*(1-u),lerp(a.ry,b.ry+j,e),0);if(t0<T1&&a.t>=T1)g.audio?.play('place',.8);if(a.t>=T2){b.a=null;g.quests?.on('trunk',b.id)}}
      else{const k=clamp(a.t/.45),e=k*k*(3-2*k);m.position.set(lerp(a.x,b.x,e),lerp(a.y,b.y,e)+Math.sin(k*PI)*.05,lerp(a.z,b.z,e));m.rotation.set(0,lerp(a.ry,b.ry+j,e),0);if(k>=1)b.a=null}}}
  save(){const f=v=>+v.toFixed(4),q=b=>({id:b.id,x:f(b.x),y:f(b.y),z:f(b.z),ry:f(b.ry)});return{list:this.list.map(b=>b.a?.fly?{...q(b),n:1}:q(b))}}
  load(d){for(const b of this.list)b.m.removeFromParent();this.list=[];if(!d)return;
    for(const b of d.list||[])if(ITEMS[b.id]){const c=this.mesh({id:b.id,x:b.x,y:b.y,z:b.z,ry:b.ry});if(b.n)c.a={t:T1,x:b.x,y:b.y,z:b.z,ry:b.ry,fly:1};this.list.push(c)} // n: kayıt anında havadaydı, görev olayı daha gitmedi
    const F=this.F,n=F&&this.list.some(b=>!inside(b,F))&&pack(this.list,F);if(n)this.list.forEach((b,i)=>Object.assign(b,{x:n[i].x,y:n[i].y,z:n[i].z,ry:n[i].ry})); // valizden önceki kayıtta eşya valizin yerinde durabilir
  }
}
