// Mahalle: evler, apartmanlar, benzinlik, sokak eşyası. Yapılar bir kez kurulur, parçalara hızlı kopyalanır (ön yüz +z).
import {T,V,Geo,mat} from './geo.js';
import {rng} from './util.js';
const WIN='#ffd98a',GLASS='#22303c',FR='#d9d6cc',DARK='#2b2c2c',IRON='#33373a',PI=Math.PI;
const q=(g,x0,x1,y0,y1,z,c,ex=0)=>g.quad(V(x0,y0,z),V(x1,y0,z),V(x1,y1,z),V(x0,y1,z),c,ex,V((x0+x1)/2,(y0+y1)/2,z-1));
const slab=(g,x0,x1,y0,y1,z0,z1,c,ex)=>g.box((x0+x1)/2,y0,(z0+z1)/2,x1-x0,y1-y0,z1-z0,c,ex);
const strut=(g,x,y,z,s,h,c)=>{for(const e of[1,-1])g.quad(V(x-s,y,z+e*s),V(x+s,y,z+e*s),V(x+s,y+h,z+e*s),V(x-s,y+h,z+e*s),c,0,V(x,y+h/2,z))};
const wl=r=>r.pick([WIN,'#d99a4e','#c78a45','#e8b468','#7f98b0']); // pencere ışığı
// yüz: 0 ön, 1 sol yan, 2 arka, 3 sağ yan; içeride +z dışarı bakar
const face=(B,D,k,f)=>{B.at(0,0,0,k*PI/2);D.at(0,0,0,k*PI/2);f();B.m=D.m=null};
// pencere: gövdede çerçeve+cam, ayrıntıda söve, denizlik, perde
function win(B,D,r,x,y,z,w,h,o={}){const a=w/2,b=x-a,c=x+a,lit=r.chance(.5),fr=o.fr||FR;q(B,b-.07,c+.07,y-.07,y+h+.07,z+.02,fr);q(B,b,c,y,y+h,z+.045,lit?wl(r):GLASS,12*lit);
  if(w>.8)q(B,x-.03,x+.03,y,y+h,z+.075,fr);if(o.low)return;
  const t=.11,s=o.sv||fr;slab(D,b-t,b,y-t,y+h+t,z,z+.12,s);slab(D,c,c+t,y-t,y+h+t,z,z+.12,s);slab(D,b,c,y+h,y+h+t,z,z+.12,s);slab(D,b-.2,c+.2,y-.12,y-.03,z,z+.2,s);
  const v=r();if(v<.65){const cu=r.pick(['#b9b2a2','#a89f8d','#c3c0b6','#9c8f83']),k=w*r.range(.14,.3);q(D,b,b+k,y,y+h,z+.06,cu);q(D,c-k,c,y,y+h,z+.06,cu)}else if(v<.8)q(D,b,c,y+h*r.range(.35,.8),y+h,z+.06,'#a9a596');
  if(o.sh)for(const e of[-1,1]){const X=x+e*(a+t+.24);slab(D,X-.21,X+.21,y-.06,y+h+.06,z,z+.05,o.sh)}}
function door(B,D,x,y,z,c){q(B,x-.58,x+.58,y,y+2.22,z+.03,FR);q(B,x-.48,x+.48,y,y+2.1,z+.06,c);for(const Y of[.2,1.15])for(const X of[-.22,.22])slab(D,x+X-.16,x+X+.16,y+Y,y+Y+.72,z+.06,z+.085,c);slab(D,x+.36,x+.41,y+.95,y+1.12,z+.06,z+.14,'#c9ced4');slab(D,x-.66,x+.66,y+2.2,y+2.34,z,z+.14,FR)}
const rail=(g,x0,x1,y,z,h,c,st=.17)=>{slab(g,x0,x1,y+h-.05,y+h,z-.03,z+.03,c);slab(g,x0,x1,y+.06,y+.1,z-.02,z+.02,c);for(let x=x0+st;x<x1;x+=st)strut(g,x,y+.08,z,.012,h-.1,c)};
const railZ=(g,x,y,z0,z1,h,c)=>{slab(g,x-.03,x+.03,y+h-.05,y+h,z0,z1,c);for(let z=z0+.13;z<z1;z+=.3)slab(g,x-.012,x+.012,y,y+h-.04,z-.012,z+.012,c)};
const CL=['#a8433b','#4f6c86','#c9c4b6','#7a8a63','#c2a25a','#5a5560','#d8d5cc'];
const laundry=(g,r,x0,x1,y,z)=>{slab(g,x0,x1,y,y+.015,z-.007,z+.007,'#8b8d8e');for(let x=x0+.1;x<x1-.3;){const w=r.range(.22,.5),h=r.range(.35,.75),c=r.pick(CL);for(const e of[1,-1])g.quad(V(x,y-h,z+.03),V(x+w,y-h,z+.03),V(x+w,y,z),V(x,y,z),c,0,V(x,y,z-e));x+=w+.05}};
const dish=(g,x,y,z,ry)=>{slab(g,x-.02,x+.02,y,y+.75,z-.02,z+.02,'#8b9299');g.mat(new T.Matrix4().compose(V(x,y+.75,z),new T.Quaternion().setFromEuler(new T.Euler(1.05,ry,0,'YXZ')),V(1,1,1)));g.cyl(0,.05,0,.06,.38,.1,10,'#c5c6c3');slab(g,-.012,.012,.1,.42,-.012,.012,'#8b9299');g.m=null};
const ac=(g,x,y,z)=>{slab(g,x-.4,x+.4,y,y+.55,z,z+.3,'#cfcfc8');q(g,x-.3,x+.12,y+.07,y+.48,z+.31,'#4a4d4e');for(const Y of[.15,.25,.35])q(g,x-.3,x+.12,y+Y,y+Y+.02,z+.32,'#aeb0ac');slab(g,x-.03,x+.02,y-1.2,y,z,z+.05,'#d5d3ca')};
const pipe=(g,x,z,h,c='#b9b6ab')=>slab(g,x-.045,x+.045,.1,h,z-.045,z+.045,c);
// üst üste binen yatay kaplama tahtaları
const siding=(g,w,d,y0,y1,c)=>{const n=Math.round((y1-y0)/.32),k=(y1-y0)/n;for(let s=0;s<4;s++){g.at(0,0,0,s*PI/2);const a=(s%2?d:w)/2,z=(s%2?w:d)/2,o=V(0,(y0+y1)/2,0);for(let i=0;i<n;i++){const y=y0+i*k;g.quad(V(-a,y,z+.028),V(a,y,z+.028),V(a,y+k,z+.002),V(-a,y+k,z+.002),c,0,o);if(i)g.quad(V(-a,y,z+.028),V(a,y,z+.028),V(a,y,z),V(-a,y,z),'#55504a',0,V(0,y+1,z))}}g.m=null};
const pack=g=>({p:new Float32Array(g.p),n:new Float32Array(g.n),c:new Float32Array(g.c),e:new Float32Array(g.e)});
const WALL=['#b9ad97','#c4bba8','#a7a99f','#b59f82','#9ea6a3','#c6c0b3','#ab9a84','#8f9a91'],ROOF=['#6e5247','#5f4a42','#75594a','#55504c'];
const HN=10,TP={};const memo=(k,f)=>TP[k]||(TP[k]=f());
function mkHouse(v){const r=rng(v*977+5),B=new Geo(),D=new Geo(),Y=new Geo(),w=r.range(6.6,8.3),d=r.range(6.4,8),fl=v%5<2?1:2,b0=.45,H=b0+fl*2.8+.15,wd=v%2,wall=WALL[v%WALL.length],roof=ROOF[v%4],hw=w/2,hd=d/2,sh=wd&&r.chance(.6)?r.pick(['#4b5a50','#5a463a','#46525c']):0,sv=wd?'#d6d3c9':r.pick([FR,'#a89a85']),dc=r.pick(['#5a3d2b','#3a4d46','#6a3a30','#4a3a30']);
  B.box(0,-2,0,w+.16,2+b0,d+.16,'#7f796e');if(wd){siding(B,w,d,b0,H,wall);for(const x of[-hw,hw])for(const z of[-hd,hd])B.box(x,b0,z,.18,H-b0,.18,sv)}else{B.box(0,b0,0,w,H-b0,d,wall);if(fl>1)B.box(0,b0+2.72,0,w+.1,.14,d+.1,sv)}
  // çatı, saçak altı, oluk
  const O=.55;B.box(0,H-.02,0,w+O*2,.16,d+O*2,'#c9c4b7');const rt=v%3;if(rt===0)B.box(0,H+.14,0,w+O*2,1.9,d+O*2,roof,0,.34,.02);else if(rt===1)B.gable(0,H+.13,0,w+O*2,2.1,d+O*2,roof,wall);else{B.at(0,0,0,PI/2);B.gable(0,H+.13,0,d+O*2,2.1,w+O*2,roof,wall);B.m=null}
  B.box(hw*.5,H+.5,-hd*.4,.6,1.9,.6,'#8d6a58');D.box(hw*.5,H+2.4,-hd*.4,.75,.12,.75,'#a19a8e');for(const x of[-.14,.14])D.cyl(hw*.5+x,H+2.5,-hd*.4,.09,.09,.28,6,'#7a4a38');
  for(const e of rt===1?[0]:[1,-1])if(e)slab(D,-hw-O,hw+O,H+.02,H+.14,e*(hd+O),e*(hd+O)+e*.12,'#b9b6ab');if(rt!==2)for(const e of[1,-1])slab(D,Math.min(e*(hw+O),e*(hw+O+.12)),Math.max(e*(hw+O),e*(hw+O+.12)),H+.02,H+.14,-hd-O,hd+O,'#b9b6ab');
  for(const e of[1,-1])pipe(D,e*(hw+.09),hd+.09,H);
  if(rt===1){win(B,D,r,0,H+.45,hd+O-.35,.7,.75,{sv})}
  const dx=r.pick([-1,1])*w*.02+(v%2?-1:1)*w*.0,pw=2.2; // kapı ortada
  face(B,D,0,()=>{door(B,D,dx,b0,hd,dc);for(let f=0;f<fl;f++){for(const x of[-w*.33,w*.33])win(B,D,r,x,b0+.85+f*2.8,hd,1.25,1.25,{sv,sh});if(f){q(B,-.62,.62,b0+2.95,b0+5.05,hd+.03,sv);q(B,-.55,.55,b0+3,b0+4.98,hd+.05,...(r.chance(.5)?[wl(r),12]:[GLASS]));q(B,-.03,.03,b0+3,b0+4.98,hd+.07,sv)}}});
  for(const k of[1,3])face(B,D,k,()=>{for(let f=0;f<fl;f++)for(const x of[-d*.22,d*.24])win(B,D,r,x,b0+.85+f*2.8,hw,.95,1.2,{sv,low:k===3&&x>0})});
  face(B,D,2,()=>{for(let f=0;f<fl;f++)for(const x of[-w*.28,w*.28])win(B,D,r,x,b0+.85+f*2.8,hd,1.1,1.2,{sv,low:1})});
  D.at(0,0,0,PI/2);ac(D,-d*.02,b0+(fl>1?3.4:1.6),hw);D.m=null;dish(D,-hw*.7,H+(rt?.75:.55),hd*.3,.6);
  // sundurma, basamak, balkon
  const pz=hd+1.7;slab(B,dx-pw/2-.3,dx+pw/2+.3,-1,b0-.02,hd,pz,'#8d8880');for(let i=0;i<2;i++)slab(B,dx-.8,dx+.8,-1,b0-.17-i*.15,pz,pz+.32*(i+1),'#9b968c');for(const x of[-1,1]){slab(B,dx+x*(pw/2+.1)-.07,dx+x*(pw/2+.1)+.07,b0,b0+2.5,pz-.22,pz-.08,sv);railZ(D,dx+x*(pw/2+.1),b0,hd,pz-.2,.85,sv)}
  const px=pw/2+.4;if(fl>1){slab(B,dx-px,dx+px,b0+2.5,b0+2.72,hd,pz,'#aaa599');rail(D,dx-px+.05,dx+px-.05,b0+2.72,pz-.06,.95,IRON);for(const x of[-1,1])railZ(D,dx+x*(px-.05),b0+2.72,hd,pz-.06,.95,IRON);if(v%4===3)laundry(D,r,dx-px+.1,dx+px-.1,b0+4.1,pz-.3)}
  else{const a=V(dx-px,b0+2.95,hd),b=V(dx+px,b0+2.95,hd),c=V(dx+px,b0+2.5,pz+.15),e=V(dx-px,b0+2.5,pz+.15);B.quad(a,b,c,e,roof,0,V(dx,-9,hd));B.quad(a,b,c,e,'#bdb8ab',0,V(dx,99,hd));slab(B,dx-px,dx+px,b0+2.4,b0+2.5,pz-.05,pz+.12,sv);for(const[p,k]of[[a,e],[b,c]])for(const s of[1,-1])B.tri(p,k,V(p.x,b0+2.5,hd),wall,0,V(p.x+s,p.y,hd))}
  slab(D,dx+.75,dx+.9,b0+1.8,b0+2.05,hd,hd+.14,WIN,6);slab(D,dx-.45,dx+.45,b0-.02,b0+.01,hd+.1,hd+.65,'#5d4b3a');
  // garaj, yol, bahçe
  const gx=hw+1.55,more=[],gar=v%3!==1;if(gar){slab(B,hw,hw+3,-2,2.75,-hd,hd-1.2,wall);slab(B,hw-.02,hw+3.15,2.75,2.95,-hd-.1,hd-1,'#a9a498');q(B,gx-1.3,gx+1.3,0,2.3,hd-1.17,FR);q(B,gx-1.2,gx+1.2,0,2.2,hd-1.14,'#8f908b');for(let y=.44;y<2;y+=.44)q(D,gx-1.2,gx+1.2,y,y+.025,hd-1.12,'#4d4e4c');more.push({x:gx,z:-.6,hw:1.5,hl:hd-.6})}
  const F=hd+5.7;slab(Y,gx-1.4,gx+1.4,-.6,.05,gar?hd-1.2:hd-3,F+.9,'#8b877e');slab(Y,dx-.6,dx+.6,-.6,.055,pz+.6,F+.9,'#9c958a');for(let z=pz+1.2;z<F+.8;z+=.75)q2(Y,dx-.6,dx+.6,z,z+.04,.062,'#5f5a52');
  const st=v%4,seg=[[-7,dx-.75],[dx+.75,gx-1.5]];for(const[a,b]of seg){if(st===0){for(let x=a+.08;x<b;x+=.2)strut(Y,x,.05,F,.045,.82,'#cfccc2');for(const y of[.25,.65])slab(Y,a,b,y,y+.07,F-.06,F-.03,'#c2bfb5')}
      else if(st===1){slab(Y,a,b,-.7,.5,F-.12,F+.12,'#8d867a');slab(Y,a,b,.5,.57,F-.16,F+.16,'#aaa498');rail(Y,a,b,.57,F,.6,IRON,.22)}
      else if(st===2)slab(Y,a,b,-.7,.62,F-.11,F+.11,'#94826f');
      for(const x of[a,b])slab(Y,x-.14,x+.14,-.7,st===0?1:1.25,F-.14,F+.14,st===0?'#cfccc2':'#8d867a')}
  for(let z=F-1.5;z>-hd;z-=1.9)slab(Y,-7.05,-6.95,-.6,.95,z-.05,z+.05,'#6f5f4d');for(const y of[.4,.78])slab(Y,-7.03,-6.97,y,y+.09,-hd,F,'#7d6c58');
  slab(Y,dx+1.02,dx+1.1,-.4,1.05,F+.3,F+.38,'#5a4a3a');slab(Y,dx+.92,dx+1.2,1.05,1.3,F+.15,F+.6,['#7d2f28','#3e4a52','#4a5a48'][v%3]); // posta kutusu
  for(const[x,c]of[[0,'#3c5442'],[.62,'#4a4d50']]){const X=-hw-.75+x*.99;Y.box(X,.08,hd-.6,.46,.85,.5,c,0,1.15,1.15);Y.box(X,.93,hd-.58,.56,.08,.62,c);Y.tube(X,.09,hd-.9,.09,.5,8,'#1c1c1c')}
  const yard=[['bush',-hw+.3,hd+.75,.42],['bush',hw-.5,hd+.7,.38],['bush',-hw+1.4,hd+.7,.34]];if(st===3)for(const[a,b]of seg)for(let x=a+.5;x<b-.2;x+=.85)yard.push(['bush',x,F-.1,.42]);yard.push([v%2?'oak':'plane',-5.6,F-2.2,.62],['oak',-5,-hd-4,.95]);
  return{base:pack(B),det:pack(D),yard:pack(Y),w,d,F,more,plants:yard,car:v%5===4?null:[gx,hd+(gar?2.3:1.2)],signs:[]}}
const q2=(g,x0,x1,z0,z1,y,c)=>g.quad(V(x0,y,z0),V(x1,y,z0),V(x1,y,z1),V(x0,y,z1),c,0,V(x0,-9,z0));
// şehir dokusu: 0 eski çarşı (alçak, renkli sıva), 1 orta kat apartman, 2 yeni site (yüksek, açık renk)
const FL=[[3,2,4,3,2,3],[5,4,6,3,7,5],[9,8,10,7,9,8]],SIVA=[['#c08a5a','#b9776a','#d2bd8c','#7f97a3','#c7a57c','#8fa183'],['#b7ab98','#9fa39d','#c0b6a2','#a58d78','#b1b3ad','#bba88c'],['#d6d8d6','#aeb6bd','#e0dbd0','#8e979e','#cfd3d0','#c4b9ab']];
function mkBlock(v,th){const r=rng(v*1319+11),B=new Geo(),D=new Geo(),w=r.range(11.5,15.2),d=r.range(10,12.5),fl=FL[th][v%6],g0=3.5,H=g0+(fl-1)*3+.3,wall=SIVA[th][v%6],tr=r.pick(['#8c8272','#d0cabd','#77716a']),ac2=r.pick(['#6e5a50','#54646b','#6b6a5c','#8a8175']),hw=w/2,hd=d/2,zg=v%2?hd-1:hd,n=Math.max(3,Math.floor(w/3)),bw=w/n,signs=[];
  B.box(0,-2,(zg-hd)/2,w,g0+2,hd+zg,'#a39b8d');B.box(0,g0,0,w,H-g0,d,wall);if(v%2)B.box(0,g0-.12,0,w+.1,.14,d+.1,tr);
  for(let f=2;f<fl;f++)B.box(0,g0+(f-1)*3-.09,0,w+.14,.18,d+.14,tr);B.box(0,H,0,w+.5,.22,d+.5,tr);
  for(const[x,z,a,b]of[[0,hd,w,.2],[0,-hd,w,.2],[hw,0,.2,d],[-hw,0,.2,d]])B.box(x,H+.2,z,a,.75,b,wall);
  if(v%3===0)for(const x of[-hw+.15,hw-.15])B.box(x,g0,hd,.5,H-g0,.16,tr);if(v%4===1){B.box(0,g0,hd,bw*.94,H-g0,.1,ac2)}
  for(let f=1;f<fl;f++){const y=g0+(f-1)*3;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*bw,bal=v%3===1?i===0||i===n-1:v%3===2?(i+(v>4?f:0))%2===0:n%2?i!==(n-1)/2:i%2===0;
      if(!bal){win(B,D,r,x,y+.95,hd+(v%4===1&&Math.abs(x)<.1?.1:0),1.5,1.45,{sv:tr});if(r.chance(.28))ac(D,x+.2,y+.28,hd);continue}
      const W=bw*.86,z=hd+1.15;q(B,x-1,x+.35,y+.1,y+2.35,hd+.02,FR);q(B,x-.95,x-.33,y+.14,y+2.3,hd+.045,...(r.chance(.5)?[wl(r),12]:[GLASS]));q(B,x-.27,x+.3,y+.14,y+2.3,hd+.045,GLASS);if(bw>3)win(B,D,r,x+.95,y+.95,hd,.7,1.3,{low:1});
      slab(B,x-W/2,x+W/2,y-.1,y+.08,hd,z,tr);if(v%3===1){slab(B,x-W/2,x+W/2,y+.08,y+.95,z-.1,z,ac2);for(const e of[-1,1])slab(B,x+e*W/2-.05,x+e*W/2+.05,y+.08,y+.95,hd,z,ac2)}
      else if(v%3===0){for(const e of[-1,1])slab(D,x+e*W/2-.03,x+e*W/2+.03,y+.08,y+1.02,hd,z,'#8f999a');slab(B,x-W/2,x+W/2,y+.16,y+.98,z-.05,z-.02,'#53697a');slab(D,x-W/2,x+W/2,y+1,y+1.06,z-.07,z,'#aeb4bb')}
      else{rail(D,x-W/2,x+W/2,y+.08,z-.04,.95,IRON,.24);for(const e of[-1,1])railZ(D,x+e*W/2,y+.08,hd,z,.95,IRON)}
      const u=r();if(u<.38)laundry(D,r,x-W/2+.1,x+W/2-.1,y+1.95,z-.12);else if(u<.6)for(const e of[-.8,-.35,.7]){D.box(x+e,y+.98,z-.05,.3,.18,.2,'#7b4a35');D.blob(x+e,y+1.24,z-.05,.19,.16,.15,'#4d6236',0,.2)}else if(u<.75)dish(D,x+W/2-.25,y+.95,z-.1,.5);else if(u<.88)slab(D,x-W/2,x+W/2,y+2.55,y+2.62,hd,z+.35,r.pick(['#8c4b3c','#5d6f66','#a5946f']))}}
  for(const k of[1,3])face(B,D,k,()=>{for(let f=1;f<fl;f++)for(const x of[-d*.24,d*.2])win(B,D,r,x,g0+(f-1)*3+1,hw,1.1,1.35,{low:f%2,sv:tr});});face(B,D,2,()=>{for(let f=0;f<fl;f++)for(const x of[-w*.3,0,w*.3])win(B,D,r,x,f*3+1.2,hd,1.3,1.3,{low:1})});
  for(const x of[-1,1])pipe(D,x*(hw+.06),hd-.5,H);
  // dükkânlar
  const U=w>13?3:2,ew=1.7,sw=(w-ew-.5)/U,X0=-hw+.25;for(let i=0;i<=U;i++){const ent=i===U,a=X0+i*sw,b=ent?a+ew:a+sw,m=(a+b)/2;slab(B,a-.13,a+.13,-1,g0-.1,zg-.05,zg+.14,tr);
    if(ent){q(B,a+.25,b-.1,.12,2.5,zg+.04,GLASS);for(const x of[a+.25,m+.05,b-.15])slab(D,x-.04,x+.04,.1,2.5,zg,zg+.1,'#4a3b30');slab(D,a+.2,b,2.5,2.62,zg,zg+.7,tr);slab(D,b-.05,b+.1,1.2,1.6,zg,zg+.08,'#aeb4bb');slab(B,a+.1,b,-1,.1,zg,zg+.4,'#a29c91');continue}
    const c=r.pick(['#3a3f42','#5b4a3a','#4a4f4a','#6d6a62']),shut=r.chance(.16);slab(B,a+.13,b-.13,-1,.45,zg,zg+.08,'#6f6a61');if(shut){q(B,a+.15,b-.15,.1,2.55,zg+.06,'#8b8d8b');for(let y=.3;y<2.5;y+=.2)q(D,a+.15,b-.15,y,y+.03,zg+.075,'#5a5c5b')}
    else{q(B,a+.15,b-.15,.45,2.55,zg+.05,...(r.chance(.75)?[wl(r),12]:[GLASS]));const dr=i%2?a+.8:b-.8;q(D,dr-.5,dr+.5,.1,2.5,zg+.1,c);q(D,dr-.42,dr+.42,.3,2.4,zg+.12,GLASS);for(const x of[a+.17,m,b-.17])slab(D,x-.035,x+.035,.4,2.55,zg,zg+.11,c);slab(D,a+.13,b-.13,1.98,2.04,zg,zg+.1,c);
      for(let k=0;k<3;k++){const x=r.range(a+.3,b-.8);if(Math.abs(x-dr)>.9)q(D,x,x+r.range(.25,.5),.6,r.range(1,1.7),zg+.075,r.pick(CL))}
      if(r.chance(.7)){const cs=r.pick([['#7f3b32','#c5bfb0'],['#3f5a4c','#c5bfb0'],['#445a70','#c5bfb0'],['#8a7a5a','#a5977a']]),k=Math.round((b-a)/.4),s=(b-a-.2)/k;for(let j=0;j<k;j++){const x=a+.1+j*s,P=[V(x,2.62,zg+.1),V(x+s,2.62,zg+.1),V(x+s,2.2,zg+1.25),V(x,2.2,zg+1.25)];B.quad(...P,cs[j%2],0,V(x,-9,zg));B.quad(...P,cs[j%2],0,V(x,99,zg));D.quad(P[3],P[2],V(x+s,2.02,zg+1.25),V(x,2.02,zg+1.25),cs[j%2],0,V(x,2.1,zg))}}
      if([0,7,17].includes((v*3+i)%26)){const X=Math.abs(m-dr)<1?a+.7:m;for(let k=0;k<3;k++){D.box(X+k*.5-.4,.14,zg+.6,.44,.28+.0*k,.4,'#8a6f4d');for(let j=0;j<4;j++)D.blob(X+k*.5-.4+(j%2?.1:-.1),.44,zg+.5+(j>1?.2:0),.1,.09,.1,['#a5402f','#b8792c','#5f7a35'][k],0,0)}}}
    slab(B,a+.12,b-.12,2.62,3.3,zg,zg+.16,'#4b4c4b');signs.push({x:m,y:2.96,z:zg+.18,w:b-a-.35,h:.56,i:v*3+i})}
  // çatı: merdiven kulesi, güneş enerjisi, depo, anten
  B.box(-hw*.4,H+.2,-1,3,2.3,3,wall);B.box(-hw*.4,H+2.5,-1,3.3,.15,3.3,tr);for(let i=0;i<3;i++){const x=hw*.05+i*1.7,z=hd-2.4;D.quad(V(x-.7,H+.4,z+1),V(x+.7,H+.4,z+1),V(x+.7,H+1.4,z-.3),V(x-.7,H+1.4,z-.3),GLASS,10,V(x,-9,z));D.quad(V(x-.7,H+.4,z+1),V(x+.7,H+.4,z+1),V(x+.7,H+1.4,z-.3),V(x-.7,H+1.4,z-.3),'#777',0,V(x,99,z));D.tube(x,H+1.65,z-.45,.27,1.5,8,'#b9bcbc');for(const e of[-.6,.6])slab(D,x+e-.03,x+e+.03,H+.2,H+1.5,z-.45,z-.39,'#8b9299')}
  for(let i=0;i<4;i++)dish(D,-hw+.8+i*w*.24,H+.9,hd-.2,.3+i*.1);strut(D,-hw*.4,H+2.6,-1,.025,2.6,'#8b9299');for(const y of[4.2,4.6,5])slab(D,-hw*.4-.5,-hw*.4+.5,H+y,H+y+.03,-1.02,-.98,'#8b9299');
  return{base:pack(B),det:pack(D),w,d,zg,more:[],plants:[],car:null,signs}}
export const house=v=>memo('h'+v%HN,()=>mkHouse(v%HN)),block=(v,th=1)=>{const k=th*6+v%6;return memo('b'+k,()=>mkBlock(k,th))};
// park etmiş araba: boyası pişirilmiş, sade tekerlekli
const PC=['#8f9496','#c9c8c2','#2c2f33','#6d2b26','#39506a','#5b6156','#a59a86'];
export const parked=(vehicle,k,c)=>memo('c'+k+c,()=>{const m=vehicle(k),g=m.geo,o=new Geo(),P=new T.Color(PC[c%PC.length]);for(const w of m.wheels){o.tube(w.x,w.r,w.z,w.r,w.w,14,'#1b1c1e');o.tube(w.x,w.r,w.z,w.r*.62,w.w+.03,10,'#aeb4bb')}
  const p=new Float32Array([...g.p,...o.p]),n=new Float32Array([...g.n,...o.n]),C=new Float32Array([...g.c,...o.c]),e=new Float32Array([...g.e,...o.e]);for(let i=0;i<e.length;i++)if(e[i]===5){C[i*3]*=P.r;C[i*3+1]*=P.g;C[i*3+2]*=P.b}return{p,n,c:C,e}});
// kopyaları tek geometride toplar; z>zf bölümü zemine uysun diye eğilir (k öne, kx yana)
export function merge(L){let N=0;for(const a of L)N+=a.g.e.length;const p=new Float32Array(N*3),n=new Float32Array(N*3),c=new Float32Array(N*3),e=new Float32Array(N);let o=0;
  for(const{g,x,y,z,ry,zf=1e9,k=0,kx=0}of L){const C=Math.cos(ry),S=Math.sin(ry),P=g.p,Q=g.n,m=P.length;c.set(g.c,o);e.set(g.e,o/3);for(let i=0;i<m;i+=3){const X=P[i],Z=P[i+2],t=Z-zf;p[o+i]=x+C*X+S*Z;p[o+i+1]=y+P[i+1]+(t>0?t*k+Math.min(1,t)*X*kx:0);p[o+i+2]=z-S*X+C*Z;n[o+i]=C*Q[i]+S*Q[i+2];n[o+i+1]=Q[i+1];n[o+i+2]=C*Q[i+2]-S*Q[i]}o+=m}
  const G=new T.BufferGeometry();for(const[s,a,q]of[['position',p,3],['normal',n,3],['color',c,3],['aEx',e,1]])G.setAttribute(s,new T.BufferAttribute(a,q));G.computeBoundingSphere();return G}
// --- tabela atlası ---
const NAMES=['Öz Kardeşler Market','Yıldız Kasap','Umut Erkek Kuaförü','Gül Tuhafiye','Deniz Terzi','Anadolu Lokantası','Kardelen Pastanesi','Bizim Manav','Usta Elektrik','Kelebek Kırtasiye','Güven Emlak','Lale Kuaför','Ada Kahve','Can Telefon','Yaprak Sahaf','Aydın Optik','Nur Ev Tekstili','Köşe Büfe','Hünkâr Döner','Çınar Çiçekçilik','Bahar Züccaciye','Demir Nalburiye','Pamuk Kuru Temizleme','Tuna Ayakkabı','Moda Butik','Selin Oyuncak','MARKET','YOLPET'];
const SC=[['#7d2a24','#f2ece0'],['#e4dfd2','#2b2f33'],['#26425c','#f0eee6'],['#2f4b3b','#f0e9d2'],['#2b2c2e','#e2b65a'],['#8a6a2c','#fbf5e4']];
let tm;export const tabMat=()=>tm||(tm=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=1280;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  NAMES.forEach((s,i)=>{const X=i%2*512,Y=(i>>1)*64,[b,f]=i>25?[['#a8322a','#fff'],['#a8322a','#fff']][i-26]:SC[(i*7+(i>>2))%6];x.fillStyle=b;x.fillRect(X,Y,512,64);x.strokeStyle=f;x.globalAlpha=.35;x.lineWidth=2;x.strokeRect(X+5,Y+5,502,54);x.globalAlpha=1;x.fillStyle=f;let z=42;do x.font=`${i%3?'700':'italic 700'} ${z--}px ${i%4===1?'Georgia,serif':'"Trebuchet MS",Arial,sans-serif'}`;while(x.measureText(s).width>470);x.fillText(s,X+256,Y+34)});
  // fiyat totemi
  x.fillStyle='#a8322a';x.fillRect(0,896,256,384);x.fillStyle='#fff';x.font='700 50px "Trebuchet MS",Arial';x.fillText('YOLPET',128,936);[['Benzin','43,86'],['Motorin','44,12'],['LPG','22,75']].forEach(([a,b],i)=>{const y=976+i*98;x.fillStyle='#17191b';x.fillRect(12,y,232,88);x.fillStyle='#d5d2c8';x.font='700 22px "Trebuchet MS",Arial';x.textAlign='left';x.fillText(a,24,y+20);x.textAlign='right';x.fillStyle='#ffb338';x.font='700 48px "Courier New",monospace';x.fillText(b,234,y+58);x.textAlign='center'});
  const t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return mat({ex:false,snow:0,map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.22})})());
export function tab(G,s,x,y,z,ry){const C=Math.cos(ry),S=Math.sin(ry),a=ry+(s.ry||0),i=s.i,uv=i==='fiyat'?[0,.7,.25,1]:(i=>[i%2/2,(i>>1)*.05,i%2/2+.5,((i>>1)+1)*.05])(i<0?28+i:i%26);G.card(V(x+C*s.x+S*s.z,y+s.y,z-S*s.x+C*s.z),V(Math.cos(a)*s.w/2,0,-Math.sin(a)*s.w/2),V(0,s.h/2,0),V(Math.sin(a),0,Math.cos(a)),'#ffffff',uv)}
// --- benzinlik: yol +x tarafında, z yol boyunca; pompalar x=0, market x=-14.5 ---
export const stationSigns=[{x:-10.72,y:3.45,z:0,w:5,h:.62,ry:PI/2,i:-2},{x:5.1,y:4.92,z:-8,w:3.6,h:.45,ry:PI/2,i:-1},{x:0,y:4.92,z:-13.1,w:3.6,h:.45,ry:PI,i:-1},{x:0,y:4.92,z:13.1,w:3.6,h:.45,i:-1},{x:8.4,y:5,z:-38.2,w:3.04,h:4.56,ry:PI,i:'fiyat'},{x:8.4,y:5,z:-37.8,w:3.04,h:4.56,i:'fiyat'}];
export function station(g,glass){const R='#a8322a',WH='#c9c7bf',r=rng(77);
  slab(g,-5,5,4.6,5.25,-13,13,WH);slab(g,-5.07,5.07,4.72,5.12,-13.07,13.07,R);for(let x=-4;x<=4;x+=2)slab(g,x-.02,x+.02,4.57,4.6,-13,13,'#8e8f8c');for(const x of[-2.5,2.5])for(let z=-11;z<=11;z+=4.4){slab(g,x-.5,x+.5,4.55,4.6,z-.5,z+.5,'#8b9299');slab(g,x-.42,x+.42,4.53,4.56,z-.42,z+.42,'#fff3d8',7)}
  for(const z of[-8,0,8]){g.box(0,0,z,1.3,.16,4.4,'#a8a59c');for(const e of[-1,1])g.box(0,0,z+e*2.12,1.32,.165,.18,'#c9a53a');g.box(0,.16,z-1.7,.42,4.45,.42,'#c4c2ba');g.box(0,.16,z-1.7,.46,1,.46,R);
    const P=z+.5;g.box(0,.16,P,.62,1.95,1.1,'#d0cfc8');g.box(0,.16,P,.66,.32,1.14,'#3a3d3f');g.box(0,2.11,P,.72,.26,1.2,R);for(const s of[1,-1]){const X=s*.32;g.box(X,1.35,P,.03,.55,.8,'#1c1f22');g.box(X+s*.015,1.62,P,.02,.2,.62,'#9fd0a8',7);g.box(X+s*.015,1.42,P+.15,.02,.1,.3,'#d8d8d0');
      for(const[i,c]of[[-.36,'#2d5a3a'],[0,'#2b2c2e'],[.36,'#8a6a2c']]){g.box(X+s*.05,.92,P+i,.09,.3,.12,c);g.box(X+s*.09,1.16,P+i,.05,.05,.2,'#1b1c1e');for(let k=0;k<4;k++)g.box(X+s*(.07+.05*Math.sin(k*1.05)),.5+k*.12,P+i+.08+k%2*.01,.03,.13,.03,'#17181a')}}
    g.box(.0,.16,z+1.65,.42,.8,.42,'#4b5052');g.box(0,.96,z+1.65,.46,.12,.46,'#2c2f31');g.box(.0,.16,z-1.15,.34,.55,.3,'#8a2f28');for(const s of[1,-1]){g.cyl(s*.95,0,z-2.3,.06,.06,.95,8,'#c9a53a');g.cyl(s*.95,.5,z-2.3,.065,.065,.2,8,DARK)}}
  // market: önü camlı, içi raflı
  const x0=-18,x1=-11,zz=8.5;slab(g,x0,x1,-.1,.04,-zz,zz,'#8f8b82');slab(g,x0,x0+.2,0,3.6,-zz,zz,WH);for(const e of[-1,1]){slab(g,x0,x1,0,3.6,e*zz-.1,e*zz+.1,WH);slab(g,x1-.25,x1,0,3.6,e>0?6.6:-zz,e>0?zz:-6.6,WH)}slab(g,x1-.25,x1,2.85,3.6,-6.6,6.6,WH);slab(g,x1-.25,x1,0,.45,-6.6,-.95,'#6f6c65');slab(g,x1-.25,x1,0,.45,.95,6.6,'#6f6c65');slab(g,x0-.25,x1+.25,3.6,4.05,-zz-.25,zz+.25,R);slab(g,x0+.1,x1-.3,3.05,3.1,-zz+.1,zz-.1,'#a59d8b',6);slab(g,x0+.2,x0+.22,.04,3.05,-zz+.1,zz-.1,'#a59d8b',6);
  for(const z of[-5,-1.7,1.7,5])slab(g,-16.8,-12,3,3.04,z-.12,z+.12,'#f4ecd8',7);for(const z of[-6.6,-4.7,-2.8,-.95,.95,2.8,4.7,6.6])slab(g,x1-.18,x1+.02,.45,2.85,z-.04,z+.04,IRON);slab(g,x1-.18,x1+.02,.05,2.85,-.03,.03,IRON);for(const z of[-.3,.3])slab(g,x1,x1+.07,.9,1.4,z-.02,z+.02,'#aeb4bb');
  const pr=['#9a3a30','#c49a3c','#3f6a4c','#3c5a80','#b8b2a2','#7a4a6a','#c2703a'];for(const x of[-13.1,-15.2,-17.4])for(const s of[-1,1]){slab(g,x-.28,x+.28,.04,1.85,s*3.9-2.1,s*3.9-2.04,'#a4a5a0');slab(g,x-.28,x+.28,.04,1.85,s*3.9+2.04,s*3.9+2.1,'#a4a5a0');for(const y of[.12,.62,1.12,1.62]){slab(g,x-.28,x+.28,y,y+.04,s*3.9-2.05,s*3.9+2.05,'#8e908c',6);for(let z=-1.95;z<1.8;){const w=r.range(.2,.5),h=r.range(.18,.36);slab(g,x-.22,x+.24,y+.04,y+.04+h,s*3.9+z,s*3.9+z+w-.03,r.pick(pr),6);z+=w}}}
  slab(g,-13.9,-12.3,.04,1,-.95+7.4,-.45+7.4,'#7a6a58');slab(g,x1+.05,x1+1.35,2.86,2.96,-7.4,7.4,'#8f918d'); // tezgâh ve saçak
  g.box(-10.4,.0,-7.3,.7,1.15,1.1,'#c5c8c6');g.box(-10.04,.12,-7.3,.03,.9,.95,'#53697a');g.box(-10.4,1.15,-7.3,.72,.25,1.12,'#3c5a80');for(let i=0;i<4;i++){g.cyl(-10.5+(i>1?.36:0),.02,7.1+(i%2)*.4,.15,.15,.62,8,'#5c7f92');g.cyl(-10.5+(i>1?.36:0),.64,7.1+(i%2)*.4,.05,.05,.08,6,'#5c7f92')}
  for(const z of[1.6,-1.6]){g.cyl(-10.5,.02,z,.2,.24,.75,10,'#4b5052');g.cyl(-10.5,.77,z,.26,.2,.12,10,'#2c2f31')}ac(g,-16,4.05,-3);
  // totem ayağı
  slab(g,6.6,10.2,-1,.35,-38.6,-37.4,'#8f8b82');slab(g,6.75,10.05,2.6,7.4,-38.17,-37.83,R);for(const x of[7.3,9.5])slab(g,x-.13,x+.13,.3,2.7,-38.1,-37.9,'#7d8285');
  if(glass){for(const[a,b]of[[-6.6,-.95],[-.95,.95],[.95,6.6]])glass.quad(V(x1-.08,.45,a),V(x1-.08,.45,b),V(x1-.08,2.85,b),V(x1-.08,2.85,a),'#a9c2c6',10,V(-20,1,0));glass.quad(V(x1-.08,.05,-.95),V(x1-.08,.05,.95),V(x1-.08,.45,.95),V(x1-.08,.45,-.95),'#a9c2c6',10,V(-20,1,0))}}
// --- sokak eşyası (ön yüz yola, y=0 kaldırım üstü) ---
export function bench(g){for(const x of[-.7,.7]){slab(g,x-.03,x+.03,0,.42,-.2,.22,IRON);slab(g,x-.03,x+.03,.42,.85,-.24,-.18,IRON)}for(const z of[-.14,0,.14])slab(g,-.85,.85,.42,.46,z-.055,z+.055,'#7a5b3e');for(const y of[.56,.7])slab(g,-.85,.85,y,y+.1,-.19,-.15,'#7a5b3e')}
export function bin(g){g.cyl(0,.12,0,.17,.2,.6,10,'#4a5550');g.cyl(0,.72,0,.23,.21,.06,10,'#2c3230');g.box(0,0,0,.07,.2,.07,IRON)}
export function cabinet(g){g.box(0,0,0,.9,1.15,.4,'#8d9189');g.box(0,1.15,0,.98,.06,.48,'#74786f');q(g,-.015,.015,.1,1.1,.21,'#54574f')}
export function dumpster(g,c='#4c5f4c'){for(const x of[-.55,.55])for(const z of[-.35,.35])g.cyl(x,0,z,.08,.08,.14,6,'#1c1c1c');g.box(0,.14,0,1.2,.95,.8,c,0,1.15,1.15);g.box(0,1.09,0,1.42,.1,.98,'#3b4a3d')}
export function busStop(g){for(const x of[-1.7,1.7]){slab(g,x-.04,x+.04,0,2.4,-.6,-.52,IRON);slab(g,x-.04,x+.04,0,2.4,.42,.5,IRON);slab(g,x-.015,x+.015,.3,2.1,-.5,.4,'#53697a')}slab(g,-1.65,1.65,.3,2.1,-.58,-.55,'#53697a');slab(g,-1.95,1.95,2.4,2.52,-.75,.75,'#54646b');slab(g,-1.95,1.95,2.36,2.4,.68,.76,'#aeb4bb');slab(g,-1.2,1.2,.45,.5,-.45,-.08,'#7a5b3e');for(const x of[-1,1])slab(g,x-.03,x+.03,0,.45,-.3,-.24,IRON);slab(g,-.6,.6,2.3,2.36,-.1,.1,'#fff0cf',6);slab(g,2.35,2.41,0,2.7,.3,.36,'#8b9299');slab(g,2.16,2.6,2.2,2.75,.31,.35,'#26425c');q(g,2.24,2.52,2.42,2.58,.36,'#e4e2da')}
