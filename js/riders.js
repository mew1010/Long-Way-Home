import {Geo,V,T,mat,FX} from './geo.js';
import {clamp,lerp,damp,smooth as sm} from './util.js';
import {KINDS,human,Body,HB,ik,sk,ARM,LEG,A2,LL,atLOD} from './people.js';
// Trafikteki sürücü, yolcu ve motorcular. people.js gövdesi oturur pozda pişirilir; geometriler ortak, kişi başına baş + sol kol + gövde.
const G1='#141517',LOOK={
  emre:{hair:'#2a1c15',style:'short',top:'#2f4f7a',bot:'#222',beard:1,skin:'#cf9673'},
  selin:{fem:1,skin:'#efcdb4',hair:'#b5803f',style:'bob',top:'#b8433f',bot:'#222'},
  hasan:{belly:.6,skin:'#7d5238',hair:'#57504b',style:'short',top:'#d9dde0',bot:'#222'},
  fatma:{fem:1,belly:.3,hair:'#7a4a2c',style:'bob',top:'#5c6f86',bot:'#222'},
  kemal:{old:1,hair:'#d6d3ce',style:'short',top:'#8a6f52',bot:'#222',hat:'flat',hc:'#4e4a44',mus:1,glass:1},
  deniz:{skin:'#8a5a3c',hair:'#17120f',style:'short',top:'#e6e2d8',bot:'#222',sleeve:'short',hat:'cap',hc:'#a83232',shades:1},
  zeynep:{fem:1,skin:'#ecc3a2',hair:'#17130f',style:'bun',top:'#3f7a6a',bot:'#222',glass:1},
  murat:{hair:'#3a2a20',style:'bald',top:'#4b4e6d',bot:'#222',beard:1,skin:'#6b4630'},
  polis:{hair:'#1f1916',style:'short',top:'#23365c',bot:'#222',hat:'cap',hc:'#18243f',shades:1},
  can:{kid:1,hair:'#4a2f1c',style:'short',top:'#e0aa2e',bot:'#222',skin:'#e0b292'},
  elif:{kid:1,fem:1,skin:'#8a5a3c',hair:'#1d1411',style:'bob',top:'#d9738a',bot:'#222'},
  ciftci:{belly:.4,hair:'#4b4542',style:'short',top:'#a5673f',bot:'#3a4a63',shoe:'#2a211b',hat:'cap',hc:'#4f6b45',skin:'#d9a582'},
  baba:KINDS.baba,dede:KINDS.dede,kardes:KINDS.kardes,arkadas:KINDS.arkadas,
  m0:{top:'#1d1f24',bot:'#1b1c20',helm:'#c8372d',full:1,trim:'#c8372d'},
  m1:{hair:'#2a1c15',style:'short',beard:1,top:'#4a2f22',bot:'#2c3a55',helm:'#22242a',trim:'#33211a',shades:1},
  m2:{top:'#39424c',bot:'#23262b',helm:'#eceae4',full:1,trim:'#e3a72f'},
  m3:{fem:1,hair:'#4a2a1a',style:'bob',top:'#7a2430',bot:'#1f2024',helm:'#efe2c4',trim:'#efe2c4',glass:1},
  musteri0:KINDS.musteri0,musteri1:KINDS.musteri1,musteri2:KINDS.musteri2,musteri3:KINDS.musteri3,yasliadam:KINDS.yasliadam,
  m4:{belly:.4,hair:'#6d6661',style:'short',mus:1,top:'#53604a',bot:'#4a4238',helm:'#2f5d8a',trim:'#c9b37a'}};
const DR=['emre','selin','hasan','fatma','kemal','deniz','zeynep','murat'],MO=['m0','m1','m2','m3','m4'],KID=['can','elif'];
const gE=s=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,s,0),V(0,0,-1),V(-s,0,0))); // gidonu üstten kavrayan el
const bone=(B,i)=>B[i].getWorldPosition(V());
// oturuşlar: d direksiyonda, y yolcu, m motorcu, t traktör
function pose(B,m,f){const h=B[0],c=B[1],a=(L,x,y,z,p,q)=>{const i=L>0?0:1;ik(B,i?5:3,i?6:4,i?12:11,A2,ARM[i],x,y,z,...p,q)},leg=(s,x,y,z)=>{const r=s<0;ik(B,r?9:7,r?10:8,r?14:13,LL,LEG[r?1:0],x,y,z,s*.35,.9,.6,new T.Quaternion().setFromEuler(new T.Euler(m==='m'?.12:-.15,s*.1,0)))};
  if(m==='m'){h.position.set(0,.955,-.3);h.rotation.x=.16;c.rotation.x=.2;B[2].rotation.x=-.3}
  else if(m==='t'){h.position.y=.95;B[2].rotation.x=0}
  else{h.rotation.x=-.05;c.rotation.x=-.07;B[2].rotation.x=.12}
  h.updateMatrixWorld(true);
  for(const s of[1,-1]){
    if(m==='m'){a(s,.33*s,1.15,.31,[s,-.5,-.35],gE(s));leg(s,.215*s,.47,-.16)}
    else if(m==='y')a(s,.1*s,1.02,.26,[s,-.5,-.5]);
    else{const w=bone(B,2);a(s,s*.19,w.y-.29,w.z+.33,[s,-.9,-.3],new T.Quaternion().setFromEuler(new T.Euler(-1.45,0,-s*.25,'YXZ')));if(m==='t')leg(s,.17*s,.56,.42)}}
  h.updateMatrixWorld(true)}
const WC=V(0,-.27,.42); // direksiyon göbeği (baş eklemine göre)
// ayrık parçaları bul: baş, sol kol, gövde ayrı pişer
function comps(g){const S=g.attributes.skinIndex,W=g.attributes.skinWeight,I=g.index.array,n=S.count,p=Array.from({length:n},(_,i)=>i),f=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i};for(let i=0;i<I.length;i+=3){p[f(I[i])]=f(I[i+1]);p[f(I[i+1])]=f(I[i+2])}
  const o=new Map(),N={};for(let i=0;i<n;i++){const k=f(i);N[k]=(N[k]||0)+1;let s=o.get(k);if(!s)o.set(k,s=new Set());for(let q=0;q<4;q++)if(W.getComponent(i,q)>.02)s.add(S.getComponent(i,q))}return Object.assign(i=>o.get(f(i)),{f,big:i=>N[f(i)]>250})}
// aynı parçada aynı hücreye düşen köşeleri birleştirir: silueti bozmadan üçgen azaltır
function thin(g,cs,cell){const P=g.attributes.position,I=g.index.array,m=new Map(),to=new Uint32Array(P.count),v=V();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const c=cell(v,cs(i),cs.big(i));if(!c){to[i]=i;continue}const k=[cs.f(i),Math.round(v.x/c),Math.round(v.y/c),Math.round(v.z/c)].join();if(!m.has(k))m.set(k,i);to[i]=m.get(k)}
  const o=[];for(let i=0;i<I.length;i+=3){const a=to[I[i]],b=to[I[i+1]],c=to[I[i+2]];if(a!==b&&b!==c&&a!==c)o.push(a,b,c)}g.setIndex(o)}
function helmet(o,col){const D=(g,ex)=>({g:g.build(),ex,helm:1}),H=Math.PI/2,sh=new Body(),K=[[1.53,0,-.012,.092,.108],[1.55,0,-.008,.112,.134],[1.6,0,-.004,.122,.148],[1.66,0,-.006,.126,.15],[1.72,0,-.01,.116,.137],[1.765,0,-.014,.088,.104],[1.79,0,-.016,.05,.06],[1.797,0,-.016,.008,.01]],L=[];
  if(o.full){sh.tube(K,{seg:20,sub:1,col,w:2});const v=new Body(),t=new Body();v.tube([[1.612,0,0,.1265,.1545],[1.64,0,0,.1285,.158],[1.675,0,-.001,.128,.157],[1.708,0,-.003,.122,.148]],{seg:12,sub:1,col:'#20272e',w:2,arc:()=>[H-1.25,H+1.25]});
    t.tube([[1.6,0,0,.1265,.1535],[1.614,0,0,.1285,.156]],{seg:12,sub:1,col:G1,w:2,arc:()=>[H-1.35,H+1.35]}).ball(0,1.565,.133,.032,.012,.014,G1,2,6);for(const s of[1,-1])t.ball(.127*s,1.655,.02,.006,.02,.02,G1,2,6);t.tube([[-.14,0,1.772,.012,.008],[-.05,0,1.803,.022,.009],[.07,0,1.789,.018,.009],[.11,0,1.762,.01,.006]],{ax:'z',seg:6,sub:1,col:G1,w:2});L.push(D(v,10),D(t,0))}
  else{sh.tube(K.slice(1),{seg:22,sub:1,col,w:2,arc:a=>{const q=a>1.715?0:1.2;return[H+q,H+6.2832-q]}});const t=new Body();t.tube([[.1,0,1.728,.098,.006],[.15,0,1.722,.09,.006],[.185,0,1.712,.06,.004]],{ax:'z',seg:10,sub:1,col:G1,w:2});for(const s of[1,-1])t.tube([[1.535,.03*s,.045,.012,.006],[1.58,.073*s,.02,.006,.012],[1.65,.082*s,.01,.004,.012]],{seg:5,sub:1,col:'#2a2320',w:2});L.push(D(t,0))}
  L.push(D(sh,5));return L}
const shades=()=>{const b=new Body();for(const s of[1,-1])b.ball(.032*s,1.641,.093,.022,.016,.007,'#101418',2,8).tube([[-.02,.076*s,1.65,.0025,.003],[.09,.054*s,1.648,.0025,.003]],{ax:'z',seg:4,sub:1,col:G1,w:2});b.tube([[-.02,1.646,.098,.003,.002],[.02,1.646,.098,.003,.002]],{ax:'x',seg:4,sub:1,col:G1,w:2});return{g:b.build(),ex:10,helm:1}};
function wheel(){const g=new Geo(),n=12,p=(a,b)=>V(Math.cos(a)*(.18+Math.cos(b)*.014),Math.sin(a)*(.18+Math.cos(b)*.014),Math.sin(b)*.014);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i/n*6.2832,b=(i+1)/n*6.2832,u=k*1.5708,v=u+1.5708,m=(a+b)/2;g.quad(p(a,u),p(b,u),p(b,v),p(a,v),G1,0,V(Math.cos(m)*.18,Math.sin(m)*.18,0))}g.box(0,-.045,-.01,.13,.08,.04,'#26282c');g.box(0,-.014,0,.34,.028,.012,'#1c1d20');g.box(0,-.17,0,.03,.14,.012,'#1c1d20');return g}
export const memo={};
function make(name,m,lo){const id=name+m+(lo?1:0);if(memo[id])return memo[id];const o={shoe:'#17181a',...LOOK[name]},moto=m==='m',B=sk(HB).bones;pose(B,m);
  const src=[],h=q=>atLOD(q,()=>human(o).build());if(lo)src.push({g:h(.3),ex:0});else src.push({g:h(.5),ex:0,only:'h'},{g:h(.36),ex:0,only:'b'});
  if(o.helm)src.push(...atLOD(lo?.5:1,()=>helmet(o,o.helm)));if(o.shades)src.push(atLOD(lo?.6:1,shades));
  const M=B.map((b,i)=>b.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(-HB[i][2],-HB[i][3],-HB[i][4]))),hp=bone(B,2),ap=bone(B,3),out={h:new Geo(),a:new Geo(),b:new Geo()},v=V(),t=V(),glove=new T.Color(G1),leather=new T.Color(o.trim||G1),A=V(),Bv=V();
  for(const{g,ex,only,helm}of src){const P=g.attributes.position,C=g.attributes.color,S=g.attributes.skinIndex,W=g.attributes.skinWeight,cs=comps(g),kind=i=>{const s=cs(i);return s.has(2)||s.has(15)?'h':s.has(3)||s.has(4)||s.has(11)?'a':'b'},N=P.count,_=helm||thin(g,cs,lo?(v,s)=>s.has(15)?.016:s.has(2)&&v.y>1.5?(v.z>.05?.021:.045):.062:(v,s,big)=>s.has(2)||s.has(15)?(big?(v.z>.05&&v.y<1.69&&v.y>1.555?.0145:v.z>.01&&v.y<1.63&&v.y>1.54?.022:.05):v.z<.04?.024:.0088):s.has(11)||s.has(12)?.024:.064),I=g.index.array,q=new Float32Array(N*3),c=new Float32Array(C.array);
    for(let i=0;i<N;i++){v.fromBufferAttribute(P,i);const b=S.getX(i),s=b===11?1:b===12?-1:0;let hand=0;for(let k=0;k<4;k++)if(S.getComponent(i,k)===11||S.getComponent(i,k)===12)hand+=W.getComponent(i,k);
      if(s&&v.y<.805&&m!=='y'){const R=.026,r=R+v.x*s-.2355,th=Math.min(2.6,(.805-v.y)/R);v.x=s*(.2355-R+r*Math.cos(th));v.y=.805-r*Math.sin(th)} // parmaklar simidi/gidonu kavrar
      if(moto){if(hand>.4){const k=v.y>.875?.12:1;glove.clone().lerp(leather,1-k).toArray(c,i*3)}
        else if((cs(i).has(3)||cs(i).has(5))&&P.getY(i)>1.27&&P.getY(i)<1.33)leather.toArray(c,i*3)}
      t.set(0,0,0);for(let k=0;k<4;k++){const w=W.getComponent(i,k);if(w)t.addScaledVector(A.copy(v).applyMatrix4(M[S.getComponent(i,k)]),w)}
      q[i*3]=t.x;q[i*3+1]=t.y;q[i*3+2]=t.z}
    const tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(q,3));tg.setIndex(g.index);tg.computeVertexNormals();const n=tg.attributes.normal.array;
    for(let i=0;i<I.length;i+=3){const k=kind(I[i]);if(only==='h'&&k!=='h'||only==='b'&&k==='h')continue;const s=cs(I[i]),X=(a,z)=>(a[I[i]*3+z]+a[I[i+1]*3+z]+a[I[i+2]*3+z])/3,py=X(P.array,1),px=X(P.array,0),pz=X(P.array,2);
      if((m==='d'||m==='y')&&(k==='b'&&py<1&&!s.has(5)&&!s.has(12)||[7,8,9,10,13,14].some(z=>s.has(z))))continue; // döşemenin altı
      if(k==='h'&&!helm){A.fromBufferAttribute(P,I[i]);Bv.fromBufferAttribute(P,I[i+1]).sub(A);v.fromBufferAttribute(P,I[i+2]).sub(A);Bv.cross(v);if(py>1.5&&Bv.x*px+Bv.y*(py-1.65)+Bv.z*(pz+.01)<0)continue; // başın içine bakan yüzler
        if(o.helm&&(o.full?py>1.545:(py>1.69||pz<.01&&py>1.55)))continue}
      const G=out[k==='a'&&lo?'b':k==='h'&&lo?'b':k],off=G===out.a?ap:hp;for(const j of[I[i],I[i+1],I[i+2]]){G.p.push(q[j*3]-off.x,q[j*3+1]-off.y,q[j*3+2]-off.z);G.n.push(n[j*3],n[j*3+1],n[j*3+2]);G.c.push(c[j*3],c[j*3+1],c[j*3+2]);G.e.push(ex)}}}
  if(m==='d'||m==='t'){const w=wheel().mat(new T.Matrix4()),r=new T.Matrix4().makeRotationX(.42).setPosition(WC);const g=new Geo().mat(r);for(let i=0;i<w.e.length;i+=3){const u=[0,1,2].map(k=>V().fromArray(w.p,(i+k)*3)),cl=new T.Color().fromArray(w.c,i*3);g.tri(...u,cl)}out.b.p.push(...g.p);out.b.n.push(...g.n);out.b.c.push(...g.c);out.b.e.push(...g.e)}
  const R={tris:(out.h.e.length+out.a.e.length+out.b.e.length)/3,b:out.b.build(),hp,arm:ap.sub(hp)};if(!lo){R.h=out.h.build();R.a=out.a.build()}return memo[id]=R}
// --- motosiklet: gövde (model yerelinde) ve telli jant
const rod=(g,a,b,r,col,n=6,r1=r)=>{const d=b.clone().sub(a).normalize(),x=(Math.abs(d.y)>.9?V(1,0,0):V(0,1,0)).cross(d).normalize(),z=d.clone().cross(x),p=(o,R,i)=>o.clone().addScaledVector(x,Math.cos(i/n*6.2832)*R).addScaledVector(z,Math.sin(i/n*6.2832)*R),o=a.clone().add(b).multiplyScalar(.5);for(let i=0;i<n;i++){g.quad(p(a,r,i),p(a,r,i+1),p(b,r1,i+1),p(b,r1,i),col,0,o);g.tri(p(a,r,i),p(a,r,i+1),a,col,0,o);g.tri(p(b,r1,i),p(b,r1,i+1),b,col,0,o)}};
const CR='#c9ced4',EN='#5d6268',FR='#1d1f22';
export function motoModel(){const g=new Geo(),L=2.1,ov=(z,w,y0,y1)=>({z,ring:[[w*.45,y0],[w*.92,y0+(y1-y0)*.25],[w,y0+(y1-y0)*.55],[w*.8,y0+(y1-y0)*.85],[w*.35,y1]]});
  g.loft([ov(-.09,.07,.8,.9),ov(0,.125,.76,.97),ov(.12,.155,.75,1.02),ov(.25,.15,.77,1.02),ov(.34,.1,.8,.97),ov(.38,.04,.85,.92)],'#ffffff',5);g.cyl(0,1.005,.17,.035,.03,.02,10,CR); // depo, kapak
  g.loft([ov(-.72,.07,.87,.94),ov(-.6,.12,.83,.95),ov(-.42,.14,.8,.9),ov(-.25,.135,.79,.865),ov(-.08,.09,.8,.88)],'#17181a'); // sele
  g.loft([ov(-.92,.05,.83,.89),ov(-.75,.11,.76,.88),ov(-.5,.12,.7,.82),ov(-.3,.1,.68,.8)],'#ffffff',5); // kuyruk
  for(let i=0;i<9;i++){const a=.25+i*.27,b=a+.27,q=(t,x,r)=>V(x,.32+Math.sin(t)*r,.72+Math.cos(t)*r);for(const s of[1,-1])g.quad(q(a,0,.37),q(b,0,.37),q(b,.075*s,.355),q(a,.075*s,.355),'#ffffff',5,V(0,.32,.72))} // ön çamurluk
  for(let i=0;i<7;i++){const a=.9+i*.27,b=a+.27,q=(t,x,r)=>V(x,.32+Math.sin(t)*r,-.68+Math.cos(t)*r);for(const s of[1,-1])g.quad(q(a,0,.39),q(b,0,.39),q(b,.09*s,.375),q(a,.09*s,.375),FR,0,V(0,.32,-.68))}
  // motor: karter, V silindirler, kanatçıklar
  g.box(0,.27,.02,.27,.26,.44,EN,0,.9,.85);g.tube(0,.42,-.08,.12,.33,14,'#74797f');g.tube(0,.4,.13,.095,.31,14,'#8a8f95');for(const[z0,z1]of[[.1,.24],[-.04,-.14]]){rod(g,V(0,.5,z0),V(0,.75,z1),.075,'#4a4e54',8);for(let i=0;i<5;i++){const t=.18+i*.17;rod(g,V(0,lerp(.5,.75,t),lerp(z0,z1,t)),V(0,lerp(.5,.75,t)+.014,lerp(z0,z1,t)),.1,'#a9aeb3',8)}}
  for(const s of[1,-1]){rod(g,V(.07*s,.84,.3),V(.115*s,.34,.2),.018,FR);rod(g,V(.115*s,.34,.2),V(.115*s,.32,-.22),.018,FR);rod(g,V(.115*s,.32,-.22),V(.09*s,.82,-.3),.018,FR);rod(g,V(.1*s,.36,-.2),V(.11*s,.32,-.68),.024,FR); // şasi, salıncak
    rod(g,V(.13*s,.4,-.6),V(.115*s,.8,-.46),.022,CR,8);rod(g,V(.13*s,.5,-.56),V(.12*s,.72,-.485),.036,'#1a1b1d',8); // amortisör
    rod(g,V(.095*s,.32,.72),V(.095*s,.66,.6),.03,'#8d9298',8);rod(g,V(.095*s,.64,.607),V(.095*s,1.06,.46),.021,CR,8); // çatal
    rod(g,V(.02*s,1.07,.44),V(.17*s,1.13,.42),.013,CR);rod(g,V(.17*s,1.13,.42),V(.24*s,1.13,.4),.013,CR);rod(g,V(.24*s,1.13,.4),V(.4*s,1.12,.36),.019,'#101113',8);rod(g,V(.25*s,1.14,.43),V(.38*s,1.125,.41),.006,CR,4); // gidon, manet
    rod(g,V(.23*s,1.13,.41),V(.31*s,1.31,.42),.006,FR,4);g.blob(.33*s,1.34,.425,.062,.042,.016,FR,1,0);g.box(.33*s,1.312,.408,.09,.056,.003,'#9fb4c4',11);
    rod(g,V(.11*s,.36,-.12),V(.25*s,.37,-.13),.013,'#202224');g.blob(.17*s,.97,.55,.032,.026,.026,'#d98a2b',1,0,s>0?3:4);g.blob(.14*s,.83,-.84,.03,.024,.024,'#c77a22',1,0,s>0?3:4)}
  // egzoz sağda, zincir solda
  rod(g,V(-.05,.62,.28),V(-.13,.3,.27),.024,CR,8);rod(g,V(-.13,.3,.27),V(-.16,.28,-.2),.024,CR,8);rod(g,V(-.16,.28,-.2),V(-.185,.36,-.86),.04,CR,10,.052);rod(g,V(-.185,.36,-.86),V(-.186,.363,-.9),.035,'#101010',8);
  for(const dy of[.045,-.045])for(let i=0;i<14;i++){const z=-.68+i*.04;g.box(.13,.32+dy*(1+(i/13)*.0)+i*.0022-.008,z,.014,.016,.026,i%2?'#3b3d40':'#7d8186')}g.tube(.13,.35,-.13,.05,.012,10,'#8d9298');
  g.box(.15,.62,-.2,.03,.13,.2,'#ffffff',5);g.box(-.15,.62,-.2,.03,.13,.2,'#ffffff',5);
  // far, gösterge, stop, plaka
  g.blob(0,.98,.6,.1,.1,.1,FR,2,0);for(let i=0;i<16;i++){const p=(j,r,z)=>V(Math.cos(j/16*6.2832)*r,.98+Math.sin(j/16*6.2832)*r,z),c=V(0,.98,.4);g.quad(p(i,.098,.66),p(i+1,.098,.66),p(i+1,.084,.7),p(i,.084,.7),CR,0,c);g.tri(p(i,.084,.698),p(i+1,.084,.698),V(0,.98,.715),'#eef2f4',1,c)}
  for(const s of[1,-1])g.cyl(.045*s,1.08,.47,.036,.036,.03,10,FR);g.box(0,.845,-.915,.13,.05,.03,'#8f1a16',2);
  rod(g,V(0,.8,-.85),V(0,.66,-.97),.012,FR,4);g.box(0,.58,-.985,.2,.14,.012,'#eeeee8');for(const[y,l]of[[.665,'34'],[.6,'MTR 7']]){let x=.055;for(const c of l){if(c!==' ')g.box(x,y,-.993,.018,.04,.004,'#15171a');x-=.027}}
  return{geo:g,wheels:[],spokes:[.72,-.68],L,W:.8,H:1.9,lampY:.94,mass:280}}
function bikeWheel(){const g=new Geo(),tor=(R,r,n,k,col)=>{const p=(a,b)=>V(Math.cos(b)*r*1.05,Math.sin(a)*(R+Math.sin(b)*r),Math.cos(a)*(R+Math.sin(b)*r));for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i/n*6.2832,b=(i+1)/n*6.2832,u=j/k*6.2832,v=(j+1)/k*6.2832,m=(a+b)/2;g.quad(p(a,u),p(b,u),p(b,v),p(a,v),col,0,V(0,Math.sin(m)*R,Math.cos(m)*R))}};
  tor(.272,.048,24,7,'#1b1c1e');tor(.226,.013,24,4,CR);g.tube(0,0,0,.035,.12,10,'#8d9298');for(let i=0;i<20;i++){const a=i/20*6.2832,s=i%2?1:-1,b=a+(i%4<2?.35:-.35);rod(g,V(.045*s,Math.sin(b)*.033,Math.cos(b)*.033),V(0,Math.sin(a)*.224,Math.cos(a)*.224),.0028,'#dfe3e6',3)}
  for(let i=0;i<20;i++){const p=(j,r)=>V(-.066,Math.sin(j/20*6.2832)*r,Math.cos(j/20*6.2832)*r);g.quad(p(i,.075),p(i+1,.075),p(i+1,.125),p(i,.125),'#a9aeb3',0,V(0,0,0));g.quad(p(i,.075),p(i+1,.075),p(i+1,.125),p(i,.125),'#a9aeb3',0,V(-.2,0,0))}return g.smooth().build()}
// --- araca bindir
let M=null,MW=null;
export function warm(){const l=FX.lite?[1]:[0,1];for(const f of l){for(const n of[...DR,'polis'])make(n,'d',f);for(const n of['selin','hasan','fatma','emre','zeynep'])make(n,'y',f);for(const n of KID)make(n,'y',f);for(const n of MO)make(n,'m',f);make('ciftci','t',f)}MW??=bikeWheel()}
const body=(G,n,mode,x,y,z,sz=1,r=Math.random)=>{const N=make(n,mode,1),F=FX.lite?null:make(n,mode),g=new T.Group(),o={g,ph:r()*50,lo:new T.Mesh(N.b,M),mode};g.position.set(x,y,z);g.scale.setScalar(sz);g.add(o.lo);if(F){o.hi=[F.b,F.h,F.a].map(q=>new T.Mesh(q,M));o.hi[2].position.copy(F.arm);g.add(...o.hi)}if(mode==='m'||mode==='t')for(const q of g.children)q.castShadow=true;G.add(g);return o};
// oyuncunun arabasındaki kişi: liven() ile canlanır
export function sit(n,mode,x,y,z,sz){M??=mat({snow:.1});const G=new T.Group(),v={dir:1,met:true,wv:null,id:1,k:'yolcu',crew:{G,L:[body(G,n,mode,x,y,z,sz)]}};return v}
export function board(v,r){const old=v.mesh.userData.crew;old?.removeFromParent();v.mesh.userData.crew=null;v.crew=null;const m=v.m,s=m.seat,moto=v.k==='moto',tr=v.k==='tractor';if(!s&&!moto&&!tr)return;
  M??=mat({snow:.1});const G=new T.Group(),L=[],put=(n,mode,x,y,z,sz=1)=>L.push(body(G,n,mode,x,y,z,sz,r));
  if(moto){const n=r.pick(MO),h=make(n,'m',1).hp;put(n,'m',h.x,h.y,h.z);v.spin=m.spokes.map(z=>{const w=new T.Mesh(MW,M);w.position.set(0,.32,z);w.castShadow=true;G.add(w);return w})}
  else if(tr){const h=make('ciftci','t',1).hp;put('ciftci','t',0,1.5+(h.y-.95)*.92,-.78,.92)}
  else{const y=k=>s.y-.265*k,d=v.kim||(v.k==='police'?'polis':r.pick(DR)),k=.94;put(d,'d',s.x,y(k),s.z,k);if(!v.kim&&(v.k==='police'||r.chance(.5))){const n=v.k==='police'?'polis':r.pick(['selin','hasan','fatma','emre','zeynep'].filter(q=>q!==d));put(n,'y',-s.x,y(.92),s.z,.92)}
    if(s.rear!==undefined&&!v.kim&&v.k!=='police'&&r.chance(.35))put(r.pick(KID),'y',r.chance(.5)?.32:-.32,Math.min(s.belt+.1,s.y-.2),s.rear,.74)}
  v.wv=null;v.met=false;v.roll=0;v.mesh.add(G);v.mesh.userData.crew=G;v.crew={G,L}}
const smo=(a,b,x)=>sm(0,.35,x-a)*sm(0,.35,b-x);
// v: araç, far: kamera uzaklığının karesi, t: trafik saati, k: yol eğriliği (araç yönünde, sol +)
export function liven(v,far,t,k,dt=0,st=0){const C=v.crew;if(!C)return;C.G.visible=far<(v.spin?230*230:140*140);if(!C.G.visible)return;const near=far<3600;
  if(v.dir<0&&!v.met&&far<34*34){v.met=true;if(v.id%9===4||v.spin&&v.id%3===1)v.wv=t}
  if(v.spin){v.spin.forEach((w,i)=>{w.rotation.order='YXZ';w.rotation.x=v.sp/.32%6.2832;if(!i)w.rotation.y=st});
    // motor şerit değiştirirken döndüğü yöne yatar; duraklatmada donar
    const tgt=v.free?0:clamp(-Math.atan(v.v*v.v*k/9.8)*1.15+(v.vd||0)*v.dir*.09,-.5,.5);
    if(dt>0)v.roll=damp(v.roll,tgt,5.5,dt);v.mesh.rotation.z=v.roll}
  C.L.forEach((o,i)=>{o.lo.visible=!o.hi||!near;if(!o.hi)return;for(const q of o.hi)q.visible=near;if(!near)return;const u=t+o.ph,g=Math.sin(u*.37)+Math.sin(u*.83+1),yan=o.mode==='y';o.hi[1].rotation.set(Math.sin(u*.9)*.03,clamp(k*22,-.35,.35)+Math.sign(g)*sm(1.3,1.9,Math.abs(g))*(yan?.75:.45),v.spin?-v.roll*.6:Math.sin(u*.6)*.03,'YXZ');
    const w=!i&&v.wv!==null?t-v.wv:9,a=w<1.7?smo(0,1.7,w):0;o.hi[2].rotation.set(-.8*a,0,a*(.25+Math.sin(w*11)*.12),'YXZ')})}
