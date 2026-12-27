import {T,V,U,Geo,mat,crumple,innerMat,innerGlass} from './geo.js';
import {car,pane} from './models.js';
import {plateTex} from './plate.js';
import {Pile,shell,shellMat} from './pile.js';
import {tyreStep} from './care.js';
import {clamp,lerp,damp} from './util.js';
// Oyuncu arabası: gövde kabuğu bölgelere kesilir, kapaklar menteşeli gruplara taşınır. Bütün köşeler araba yerelinde kalır (+z ileri, +x sol).
const W='#ffffff',L='#5b3a29',B='#23201f',CR='#c9b48c',CH='#c9ced4',K='#141517',G1='#6d7277',G2='#9aa0a5',CARPET='#3a302b';
const C=[-1.42,-.88,.3,.98],YB=.92,H=1.38,WB=.792,WT=.634,IX=.765;
const add=(a,b)=>{for(const k of'pnce')for(const v of b[k])a[k].push(v);return a};
// hortum/kablo/çubuk: noktalardan geçen yumuşak boru
const hose=(g,pts,r,col,n=10,m=6,closed=false,ex=0)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),closed),f=typeof r==='function',t=new T.TubeGeometry(c,n,f?1:r,m,closed),p=t.attributes.position,i=t.index.array,v=k=>{const a=V(p.getX(k),p.getY(k),p.getZ(k));if(f){const u=Math.floor(k/(m+1))/n,o=c.getPointAt(u);a.sub(o).multiplyScalar(r(u)).add(o)}return a};for(let k=0;k<i.length;k+=3)g.tri(v(i[k]),v(i[k+1]),v(i[k+2]),col,ex);t.dispose()};
// dikiş: iki nokta arasında kesik iplik; f yüzün baktığı yön
const stitch=(g,a,b,f,n,col='#d8c49a')=>{const A=V(...a),B=V(...b),w=B.clone().sub(A).cross(V(...f)).setLength(.0022);for(let i=0;i<n;i++){const p=A.clone().lerp(B,i/n),q=A.clone().lerp(B,(i+.6)/n);face(g,[p.clone().sub(w),q.clone().sub(w),q.add(w),p.add(w)],f,col)}}
// yöne bakan levha: f normalin istenen yönü
const face=(g,pts,f,col,ex=0)=>{const P=pts.map(p=>p.isVector3?p:V(...p)),c=P.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(1/P.length).sub(V(...f));for(let i=1;i<P.length-1;i++)g.tri(P[0],P[i],P[i+1],col,ex,c)};
const pl=(nx,ny,nz,d,edge=1)=>({n:[nx,ny,nz],d,edge}),dist=(q,v)=>q.n[0]*v[0]+q.n[1]*v[1]+q.n[2]*v[2]-q.d;
// (z,y) çokgeninden kapı hücresi; flags: kenar gerçek kapı kenarı mı
const cell=(s,pts,flags)=>{const c=[0,1].map(k=>pts.reduce((a,p)=>a+p[k],0)/pts.length);return[pl(s,0,0,.6,0),...pts.map((p,i)=>{const q=pts[(i+1)%pts.length];let nz=p[1]-q[1],ny=q[0]-p[0];const l=Math.hypot(nz,ny);nz/=l;ny/=l;if(nz*(c[0]-p[0])+ny*(c[1]-p[1])<0){nz=-nz;ny=-ny}return pl(0,ny,nz,nz*p[0]+ny*p[1],flags[i])})]};
// kabuğu keser: [içeride kalan, dışarıda kalan]. lipIn/lipOut: kesik kenarın döndüğü iç nokta (sac kalınlığı)
function carve(g,cells,lipIn,lipOut,col=W){const A=new Geo(),O=new Geo(),E=1e-6,cut=(P,q)=>{const a=[],b=[];P.forEach((v,i)=>{const w=P[(i+1)%P.length],d=dist(q,v),e=dist(q,w);if(d>=-E)a.push(v);if(d<=E)b.push(v);if(d>E&&e<-E||d<-E&&e>E){const t=d/(d-e),m=v.map((x,k)=>x+(w[k]-x)*t);a.push(m);b.push(m)}});return[P.some(v=>dist(q,v)>E)&&a.length>2?a:null,P.some(v=>dist(q,v)<-E)&&b.length>2?b:null]};
  for(let i=0;i<g.e.length;i+=3){const P=[0,1,2].map(k=>[...g.p.slice((i+k)*3,(i+k)*3+3),...g.n.slice((i+k)*3,(i+k)*3+3)]),c=g.c.slice(i*3,i*3+3),ex=g.e[i];let rest=[P];
    const put=(o,F)=>{for(let k=1;k<F.length-1;k++)for(const v of[F[0],F[k],F[k+1]]){o.p.push(v[0],v[1],v[2]);o.n.push(v[3],v[4],v[5]);o.c.push(...c);o.e.push(ex)}};
    const lip=(o,F,fn,sg)=>{if(ex!==5||!fn)return;F.forEach((v,k)=>{const w=F[(k+1)%F.length],m=v.map((x,j)=>(x+w[j])/2);for(const Z of cells){if(Z.some(q=>dist(q,m)<-1e-4))continue;const q=Z.find(q=>q.edge&&Math.abs(dist(q,v))<1e-5&&Math.abs(dist(q,w))<1e-5);if(!q)continue;face(o,[v,w,fn(w,q),fn(v,q)].map(a=>V(a[0],a[1],a[2])),q.n.map(x=>x*sg),col,col===W?5:0);break}})};
    for(const Z of cells){const nx=[];for(const R of rest){let cur=R;const out=[];for(const q of Z){const[a,b]=cut(cur,q);if(b)out.push(b);cur=a;if(!cur)break}if(cur){put(A,cur);lip(A,cur,lipIn,-1);nx.push(...out)}else nx.push(R)}rest=nx}
    for(const F of rest){put(O,F);lip(O,F,lipOut,1)}}
  return[A,O]}
// sacın iç yüzü: boyalı üçgenler ters çevrilip içeri kaydırılır
const lining=(g,src,dx,dy,dz,k=.62)=>{const n=src.e.length;for(let i=0;i<n;i+=3){if(src.e[i]!==5)continue;const nx=src.n[i*3],ny=src.n[i*3+1],nz=src.n[i*3+2];if(Math.abs(nx)>.93)continue;for(const j of[0,2,1]){const o=(i+j)*3;g.p.push(src.p[o]+dx,src.p[o+1]+dy,src.p[o+2]+dz*(nz<-.5||nz>.5?1:0));g.n.push(-src.n[o],-src.n[o+1],-src.n[o+2]);g.c.push(k,k,k);g.e.push(5)}}};
const S=(s,z,v)=>V(s*lerp(WB,WT,v),lerp(YB,H,v),z); // yan cam düzlemi
const ARCH=[[-.855,.34],[-.875,.42],[-.92,.527],[-1,.624],[-1.08,.68]];
const DOOR={ // hücreler (z,y), cam çerçevesi (z,v), kol konumu
  f:{cells:s=>[cell(s,[[.82,.34],[-.34,.34],[-.34,1],[.82,1]],[1,1,0,1])],glass:[[-.34,0],[.82,0],[.3,.9],[-.34,.9]],hz:-.23,z0:-.34,z1:.82,axis:.81},
  r:{cells:s=>[cell(s,[[-.34,.34],[-.855,.34],[-.855,1],[-.34,1]],[1,0,0,1]),...ARCH.slice(1).map((q,i)=>cell(s,[ARCH[i],q,[q[0],1],[ARCH[i][0],1]],[1,i===3?1:0,0,0]))],glass:[[-1.08,0],[-.34,0],[-.34,.9],[-.82,.9]],hz:-.95,z0:-1.08,z1:-.34,axis:-.35}};
const SM={x:.96,y:1.035,z:.675,a:.16,rx:.078,ry:.05};
function sideMirrorGeo(){const n=24,pos=[],nrm=[],uv=[],idx=[];pos.push(0,0,-.0265);nrm.push(0,0,-1);uv.push(.5,.5);for(let i=0;i<=n;i++){const t=i/n*6.2832,c=Math.cos(t),s=Math.sin(t),x=Math.sign(c)*Math.abs(c)**.6*SM.rx,y=Math.sign(s)*Math.abs(s)**.6*SM.ry;pos.push(x,y,-.0265);nrm.push(0,0,-1);uv.push(.5+x/(2*SM.rx),.5+y/(2*SM.ry))}for(let i=1;i<=n;i++)idx.push(0,i+1,i);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g}
function door(ext,int,s,f){const d=DOOR[f?'f':'r'],o=V(0,1.15,-.2),X=s*IX;
  {const g=new Geo();pane(g,int,o,...d.glass.map(([z,v])=>S(s,z,v)),V(s*.012,.003,0),.05,.09,.028);add(ext,g.subdivide(.4).smooth())}
  // iç panel: alt cep, kumaş orta, kolçak, kol, cam kolu
  const pan=f?[[.82,.34],[-.34,.34],[-.34,.93],[.82,.93]]:[[-.34,.34],...ARCH,[-1.08,.93],[-.34,.93]],ins=[-s,0,0];
  if(f)face(int,pan.map(([z,y])=>[X,y,z]),ins,L);else for(let i=0;i<ARCH.length;i++){const p=i?ARCH[i-1]:[-.34,.34],q=ARCH[i];face(int,[[X,p[1],p[0]],[X,q[1],q[0]],[X,.93,q[0]],[X,.93,p[0]]],ins,L)}
  const m=(d.z0+d.z1)/2,w=d.z1-d.z0;int.box(s*.772,.905,m,.05,.03,w-.01,B);face(int,[[X-s*.004,.7,d.z0+.06],[X-s*.004,.7,d.z1-.08],[X-s*.004,.87,d.z1-.08],[X-s*.004,.87,d.z0+.06]],ins,CR);
  for(const y of[.688,.872])int.box(X-s*.006,y,m,.008,.008,w-.14,CH);
  const az=f?.08:-.62;int.box(s*.735,.6,az,.065,.045,f?.42:.3,B,0,.85,.96);int.box(X-s*.012,.775,az+(f?.26:.12),.02,.05,.13,CH);int.box(X-s*.028,.79,az+(f?.24:.1),.014,.02,.09,'#e2e5e8');
  hose(int,[[X,.53,az+.12],[X-s*.035,.53,az+.12],[X-s*.035,.49,az+.05],[X-s*.035,.455,az]],.008,CH,8,5);int.blob(X-s*.045,.455,az,.016,.016,.016,B,1,0);
  if(f){int.box(s*.735,.38,.3,.06,.13,.72,'#3e271b',0,.8,1);int.box(s*.7,.505,.3,.012,.006,.7,CH)}
  // dış kol, kilit; önde dikiz aynası
  const hw=new Geo();
  hw.box(s*.853,.785,d.hz,.012,.05,.2,'#2a0b08');hose(hw,[[s*.848,.812,d.hz-.088],[s*.876,.814,d.hz-.078],[s*.884,.814,d.hz],[s*.876,.814,d.hz+.078],[s*.848,.812,d.hz+.088]],.0095,CH,12,8);hw.tube(s*.875,.814,d.hz+.055,.013,.03,12,CH);if(f){hw.tube(s*.862,.752,d.hz+.055,.013,.02,12,CH);hw.box(s*.873,.744,d.hz+.055,.002,.016,.004,K)}
  {const q=(z,v)=>{const p=S(s,z,v);return[p.x+s*.015,p.y+.002,p.z]},G=d.glass,a=.05;for(let i=0;i<4;i++){const j=(i+1)%4,c=G.reduce((t,p)=>[t[0]+p[0]/4,t[1]+p[1]/4],[0,0]),k=p=>q(lerp(p[0],c[0],a),lerp(p[1],c[1],a*1.6));hose(hw,[k(G[i]),k(G[j])],.0055,CH,3,5)}
    if(f){hose(hw,[q(.54,.05),q(.54,.47)],.009,RL,3,6);hose(hw,[q(.545,.05),q(.545,.47)].map(p=>[p[0]+s*.006,p[1],p[2]]),.0045,CH,3,5);hose(int,[q(.56,.09),q(.56,.16)].map(p=>[p[0]-s*.04,p[1],p[2]]),.008,CH,2,6)}} // kelebek cam (yan aynanın önünü kapatmaz)
  if(f){hose(hw,[[s*.8,.95,.71],[s*.86,.978,.705],[s*.93,1.005,.695]],.011,CH,6,8);const ca=Math.cos(s*SM.a),sa=Math.sin(s*SM.a),n=24,R=[[.084,.056,-.024],[.088,.06,-.016],[.088,.06,.016],[.073,.049,.042],[.04,.028,.056],[0,0,.06]],mPt=(lx,ly,lz)=>V(s*SM.x+lx*ca+lz*sa,SM.y+ly,SM.z-lx*sa+lz*ca),p=([a,b,z],i)=>{const t=i/n*6.2832,c=Math.cos(t),y=Math.sin(t);return mPt(Math.sign(c)*Math.abs(c)**.6*a,Math.sign(y)*Math.abs(y)**.6*b,z)},cn=mPt(0,0,.008),nf=[-sa,0,-ca];for(let k=0;k<5;k++)for(let i=0;i<n;i++)hw.quad(p(R[k],i),p(R[k],i+1),p(R[k+1],i+1),p(R[k+1],i),CH,0,cn);face(hw,Array.from({length:n},(_,i)=>p([SM.rx,SM.ry,-.025],i)),nf,'#8ea4b5',10);face(hw,Array.from({length:n},(_,i)=>p([.084,.056,-.0235],i)),nf,K)}
  add(ext,hw.smooth());
  // dikişler, cep ağzı
  for(const y of[.697,.862])stitch(int,[X-s*.0075,y,d.z0+.08],[X-s*.0075,y,d.z1-.1],ins,f?44:22);stitch(int,[s*.752,.9365,d.z0+.03],[s*.752,.9365,d.z1-.03],[0,1,0],f?44:28);if(f)stitch(int,[s*.69,.49,-.02],[s*.69,.49,.62],ins,26);
  // fitil
  hose(int,(f?[[.81,.36],[.81,.9]]:[[-.355,.36],[-.355,.9]]).map(([z,y])=>[s*.775,y,z]),.008,K,2,4)}
function seat(g,x){g.mat(null);g.box(x,.34,-.13,.36,.07,.42,B);g.box(x,.4,-.12,.46,.12,.5,L,0,.92,.94);g.box(x,.515,-.1,.27,.018,.42,CR,0,.95,.97);for(const k of[1,-1])g.box(x+k*.21,.41,-.12,.07,.15,.48,'#6a4532',0,.7,.95);
  g.mat(new T.Matrix4().makeRotationX(-.2).setPosition(x,.47,-.36));g.box(0,0,-.05,.46,.55,.12,L,0,.88,.75);g.box(0,.06,.008,.26,.42,.012,CR,0,.95,1);for(let i=0;i<4;i++)g.box(0,.12+i*.09,.018,.25,.006,.004,'#8d7a55');for(const k of[1,-1])g.box(k*.2,.03,-.02,.06,.46,.14,'#6a4532',0,.8,.8);for(const k of[1,-1])stitch(g,[k*.137,.07,.02],[k*.137,.46,-.012],[0,0,1],18);g.mat(null);for(const k of[1,-1])stitch(g,[x+k*.14,.5345,-.3],[x+k*.14,.5345,.09],[0,1,0],18)}
const headrest=(g,x)=>{g.mat(new T.Matrix4().makeRotationX(-.2).setPosition(x,.47,-.36));for(const k of[1,-1])g.cyl(k*.06,.53,-.05,.008,.008,.09,5,CH);g.box(0,.6,-.05,.25,.15,.09,L,0,.9,.8);g.mat(null)};
function interior(){const g=new Geo(),q=(P,f,c)=>face(g,P,f,c);
  // taban, tünel, yan ve ön duvarlar, eşikler
  q([[-IX,.335,-1.1],[IX,.335,-1.1],[IX,.335,1],[-IX,.335,1]],[0,1,0],CARPET);q([[-IX,.3,1],[IX,.3,1],[IX,.95,1],[-IX,.95,1]],[0,0,-1],'#1d1b1a');
  for(const s of[1,-1]){q([[s*IX,.33,.82],[s*IX,.33,1],[s*IX,.95,1],[s*IX,.95,.82]],[-s,0,0],B);g.box(s*.755,.335,.25,.05,.02,1.15,CH);g.box(s*.755,.335,-.6,.05,.02,.46,CH);g.box(s*.34,.34,.42,.52,.012,.6,'#2a2422');
    // orta direk, arka yan döşeme
    g.box(s*.745,.33,-.34,.045,.62,.075,'#34302d');hose(g,[[s*.745,.94,-.34],[s*.61,1.345,-.34]],.03,'#34302d',2,5);g.box(s*.7,.33,-1.14,.16,.56,.12,L);g.box(s*.69,.33,-.985,.15,.3,.2,B,0,1,.6);
    // emniyet kemeri, güneşlik
    hose(g,[[s*.6,1.2,-.36],[s*.66,.9,-.375],[s*.7,.42,-.38]],.012,'#17181a',4,4);
    hose(g,[[s*.52,1.336,.268],[s*.14,1.336,.268]],.005,CH,2,6);g.box(s*.33,1.334,.205,.36,.012,.12,'#dccfb2',0,.97,.9);stitch(g,[s*.33-.17,1.3335,.155],[s*.33+.17,1.3335,.155],[0,-1,0],24,'#7d735f');
    for(let i=0;i<9;i++)g.box(s*.34,.351,.2+i*.055,.42,.006,.014,'#1c1918');g.box(s*.34,.34,-.62,.5,.012,.34,'#2a2422')}
  g.box(0,.33,.12,.2,.17,1.2,CARPET,0,.75,1);g.box(0,.49,-.06,.17,.05,.42,L,0,.9,.96);g.box(0,.49,.35,.15,.03,.28,B);
  // vites, el freni, pedallar, direksiyon mili
  g.box(0,.513,.36,.13,.01,.13,CH,0,.94,.94);for(let i=0;i<4;i++)g.cyl(0,.52+i*.013,.36,.05-i*.008,.043-i*.008,.014,16,'#17181a');stitch(g,[.075,.541,-.25],[.075,.541,.13],[0,1,0],18);stitch(g,[-.075,.541,-.25],[-.075,.541,.13],[0,1,0],18);hose(g,[[.05,.54,-.02],[.05,.6,.16]],.012,CH,2,6);hose(g,[[.05,.57,.07],[.05,.61,.18]],.017,B,2,6);
  for(const[x,w,h]of[[.21,.05,.13],[.35,.08,.07],[.47,.08,.07]]){g.mat(new T.Matrix4().makeRotationX(-.45).setPosition(x,.4,.84));g.box(0,0,0,w,h,.018,K);for(let i=0;i<3;i++)g.box(0,h*(.2+i*.28),-.012,w*.8,.007,.006,CH);g.mat(null);hose(g,[[x,.46,.84],[x,.62,.96]],.008,G1,2,4)}hose(g,[[.36,.795,.46],[.36,.64,.9]],.03,B,2,8);for(const[s,y]of[[1,.0],[-1,-.01]]){hose(g,[[.36+s*.03,.78+y,.5],[.36+s*.12,.792+y,.49],[.36+s*.2,.805+y,.48]],.0055,CH,6,7);hose(g,[[.36+s*.185,.802+y,.482],[.36+s*.232,.81+y,.476]],t=>.008+.004*t,K,3,9);g.blob(.36+s*.232,.81+y,.476,.012,.012,.012,K,1,0)}
  // torpido: gövde, üst siperlik, gömme gösterge yuvası, torpido gözü, radyo, havalandırma
  g.box(0,.62,.815,1.53,.29,.37,L,0,1,.8);g.box(0,.9,.79,1.55,.034,.4,B);for(const x of[-.36,.36])g.box(x,.935,.91,.42,.004,.04,'#141517');
  // gömme gösterge yuvası (torpido üst çizgisinin hemen üzerinde, direksiyon simidinin üstünde eksiksiz görünür)
  g.box(.36,.93,.82,.44,.155,.22,B,0,.96,.85);g.box(.36,1.07,.755,.45,.022,.30,B,0,.92,.85);for(const s of[1,-1])g.box(.36+s*.214,.934,.75,.026,.145,.26,B,0,.9,.85);
  g.box(.36,.934,.695,.39,.012,.04,B);g.box(.36,1.06,.69,.39,.012,.03,'#1a1c1f');for(const s of[1,-1])g.box(.36+s*.192,.936,.69,.01,.132,.025,'#2a2d30');
  g.box(-.38,.7,.624,.44,.14,.02,CR);g.box(-.38,.85,.622,.44,.006,.02,CH);g.box(-.38,.81,.612,.05,.018,.02,CH);
  g.box(0,.63,.63,.26,.25,.05,B);for(const x of[-.62,-.08,.08,.68]){g.box(x,.8,.605,.13,.075,.02,'#0e0e0f');for(let i=0;i<4;i++)g.box(x,.808+i*.017,.594,.115,.005,.012,'#4a4a4c')}
  g.box(0,.72,.602,.2,.054,.012,K);g.box(0,.736,.595,.094,.022,.005,'#6b9e76',6);g.box(0,.718,.596,.082,.008,.004,'#1a1b1d');for(const x of[-.08,.08])g.tube(x,.745,.592,.013,.03,8,CH);for(let i=0;i<5;i++)g.box(-.05+i*.025,.722,.595,.018,.007,.008,'#8d9399');g.box(.082,.77,.596,.022,.016,.008,'#a8241c',6);
  g.box(0,.636,.604,.215,.066,.006,'#26282b');for(let i=0;i<2;i++){const y=.65+i*.028;g.box(0,y,.6,.17,.005,.004,'#050505');g.box([.035,-.045][i],y-.007,.594,.016,.019,.016,CH,0,.8,.8);g.box(.094,y-.002,.6,.012,.009,.003,'#b3261c');g.box(-.094,y-.002,.6,.012,.009,.003,'#2b63b8')}
  stitch(g,[-.74,.936,.6],[.12,.936,.6],[0,1,0],60);stitch(g,[-.585,.832,.6135],[-.175,.832,.6135],[0,0,-1],30);stitch(g,[-.585,.71,.6135],[-.175,.71,.6135],[0,0,-1],30,'#7a6a48');g.box(-.38,.874,.603,.5,.02,.01,'#6b3f22');
  seat(g,.36);seat(g,-.36);
  // arka koltukta katlı ekose battaniye, kitap; tavanda dikiş payları
  for(let i=0;i<3;i++){g.box(-.42,.505+i*.03,-.79,.3-i*.008,.028,.24-i*.008,'#7d2f2a',0,.98,.96);for(const x of[-.09,.02,.1])g.box(-.42+x,.506+i*.03,-.79,.018,.0285,.243-i*.008,'#d9c79c',0,.98,.96)}for(const z of[-.06,.05])g.box(-.42,.5935,-.79+z,.28,.0015,.016,'#24452f');g.mat(new T.Matrix4().makeRotationY(.4).setPosition(.36,.503,-.76));g.box(0,0,0,.13,.022,.19,'#2f5d6a');g.box(.003,.003,0,.13,.016,.182,'#efe6cf');g.mat(null);
  for(const z of[-.72,-.48,-.34])g.box(0,1.3465,z,1.2,.004,.008,'#857b68');headrest(g,-.36);
  // arka koltuk ve rafı
  g.box(0,.34,-.8,1.24,.15,.42,L,0,.98,.9);for(const x of[-.31,.31])g.box(x,.488,-.79,.46,.014,.34,CR);g.mat(new T.Matrix4().makeRotationX(-.22).setPosition(0,.44,-.95));g.box(0,0,-.05,1.26,.5,.13,L,0,.98,.8);for(const x of[-.31,.31]){g.box(x,.08,.012,.46,.34,.012,CR);for(let i=0;i<3;i++)g.box(x,.15+i*.09,.021,.44,.006,.004,'#8d7a55')}g.mat(null);
  g.box(0,.89,-1.255,1.56,.025,.36,B);for(const s of[1,-1]){g.box(s*.45,.915,-1.26,.26,.008,.16,K);for(let i=0;i<5;i++)g.box(s*.45,.922,-1.32+i*.03,.22,.004,.01,G1)}
  // tavan döşemesi (sunroof deliği çevresinde), iç lamba
  const X=WT*.98,y=1.35,hz=[-.26,.16],hx=.32;for(const[a,b,c,d]of[[-X,X,-.88,hz[0]],[-X,X,hz[1],.3],[-X,-hx,...hz],[hx,X,...hz]])q([[a,y,c],[b,y,c],[b,y,d],[a,y,d]],[0,-1,0],'#d2c8b2');
  for(const s of[1,-1])hose(g,[[s*.6,1.335,-.5],[s*.6,1.3,-.52],[s*.6,1.3,-.68],[s*.6,1.335,-.7]],.009,'#8f8676',8,5);g.box(0,1.315,.285,1.2,.035,.03,'#a0957f');g.box(0,1.334,-.4,.12,.016,.07,'#efe9d8',6);
  // sabit direklerin iç yüzü ve A-direği kenar fitilleri (kabinden ışık sızmaz)
  for(const s of[1,-1]){const o=V(s*.02,0,0),P=(z,v)=>S(s,z,v).sub(o),O=(z,v)=>S(s,z,v);for(const Q of[[[.98,0],[.82,0],[.3,.9],[.368,.9]],[[.368,.9],[.3,1],[-.88,1],[-.934,.9]],[[-1.42,0],[-1.08,0],[-.82,.9],[-.934,.9]]])q(Q.map(a=>P(...a)),[-s,-.3,0],'#9a907d');
    q([P(.82,0),O(.82,0),O(.3,.9),P(.3,.9)],[0,0,-1],K);q([O(.98,0),P(.98,0),P(.368,.9),O(.368,.9)],[0,0,1],K);hose(g,[P(.82,0).toArray(),P(.3,.9).toArray()],.011,K,2,5)}
  // iç dikiz aynası ayağı: tavan ön kenarından ayna gövdesine bağlanır
  g.box(0,1.324,.32,.042,.014,.045,K);hose(g,[[0,1.328,.33],[0,1.295,.31],[0,1.272,.29]],.0085,K,4,6);g.blob(0,1.272,.292,.015,.014,.015,K,1,0);
  return g}
// motor bölmesi. ext: boyalı sac; fan ayrı döner
function bay(g,fan){const q=(P,f,c,ex)=>face(g,P,f,c,ex);
  q([[-.7,.3,1.02],[.7,.3,1.02],[.7,.3,2.02],[-.7,.3,2.02]],[0,1,0],'#17181a');q([[-.704,.3,1.02],[.704,.3,1.02],[.704,.92,1.02],[-.704,.92,1.02]],[0,0,1],'#9a9a9a',5);q([[-.704,.3,2.02],[.704,.3,2.02],[.704,.79,2.02],[-.704,.79,2.02]],[0,0,-1],'#8a8a8a',5);
  for(const s of[1,-1]){q([[s*.63,.3,1.02],[s*.63,.3,2.02],[s*.63,.78,2.02],[s*.63,.8,1.02]],[-s,0,0],'#8c8c8c',5);q([[s*.63,.78,2.02],[s*.63,.8,1.02],[s*.705,.86,1.02],[s*.705,.81,2.02]],[-s,1,0],'#b4b4b4',5);
    g.cyl(s*.54,.62,1.36,.11,.075,.17,14,'#8c8c8c',5);g.cyl(s*.54,.79,1.36,.055,.05,.02,12,K);for(let i=0;i<3;i++){const a=i*2.09;g.cyl(s*.54+Math.cos(a)*.04,.8,1.36+Math.sin(a)*.04,.007,.007,.015,6,G2)}}
  // blok, silindir kafası, külbütör kapağı
  g.box(0,.34,1.47,.3,.24,.54,'#4a4f54');for(let i=0;i<4;i++)for(const s of[1,-1])g.tube(s*.152,.46,1.27+i*.13,.028,.012,10,G1);g.box(0,.31,1.45,.24,.05,.46,'#1f2123',0,1,1);
  g.box(0,.58,1.47,.32,.085,.55,G2);for(let i=0;i<9;i++)g.box(0,.6,1.24+i*.057,.335,.012,.012,G1);g.box(0,.664,1.47,.24,.014,.53,K);g.box(0,.676,1.47,.23,.06,.52,'#a32a1c',0,.82,.96);for(let i=0;i<5;i++)g.box((i-2)*.03,.735,1.42,.01,.006,.34,'#c9ced4');for(const z of[1.24,1.7])for(const s of[1,-1])g.cyl(s*.085,.72,z,.011,.011,.022,6,CH);
  g.cyl(0,.735,1.655,.036,.034,.026,16,'#17181a');g.cyl(0,.76,1.655,.026,.026,.012,16,'#e0b02a'); // yağ kapağı
  hose(g,[[-.17,.5,1.62],[-.185,.66,1.63],[-.18,.78,1.64]],.007,G1,6,6);hose(g,[[-.18,.775,1.64],[-.2,.81,1.64],[-.18,.835,1.64],[-.16,.81,1.64]],.006,'#e8b820',14,5,true); // yağ çubuğu
  // distribütör, buji başlıkları ve kabloları
  g.cyl(-.2,.56,1.24,.032,.032,.1,10,G1);g.cyl(-.2,.66,1.24,.046,.034,.05,12,'#b5451f');for(let i=0;i<4;i++){const z=1.3+i*.115,a=i*1.57+.5;g.cyl(-.145,.655,z,.014,.012,.045,8,'#17181a');hose(g,[[-.2+Math.cos(a)*.022,.705,1.24+Math.sin(a)*.022],[-.24-i*.012,.77-i*.004,1.27+i*.035],[-.2,.76,z-.02],[-.146,.695,z]],.0075,'#2b5fa8',12,5)}
  // hava filtresi, emme borusu, karbüratör
  g.box(.2,.6,1.42,.1,.12,.16,G1);g.cyl(.24,.725,1.42,.15,.15,.05,28,K);g.cyl(.24,.775,1.42,.158,.15,.014,28,CH);g.cyl(.24,.789,1.42,.02,.014,.022,8,G2);for(let i=0;i<3;i++)hose(g,[[.2,.63,1.3+i*.12],[.15,.62,1.3+i*.12]],.028,G2,2,8);hose(g,[[.33,.75,1.52],[.38,.74,1.68],[.36,.72,1.9]],.036,K,10,10);
  // egzoz manifoldu
  for(let i=0;i<4;i++)hose(g,[[-.15,.6,1.27+i*.13],[-.22,.57,1.27+i*.13],[-.24,.42,1.4+i*.04]],.021,'#7a5f4c',7,7);
  // radyatör, üst tank, kapak, davlumbaz
  g.box(0,.36,1.945,.86,.4,.05,'#202225');for(let i=0;i<34;i++)g.box(-.41+i*.0248,.37,1.917,.004,.38,.006,'#4d5257');g.box(0,.755,1.945,.9,.055,.07,K);g.cyl(-.18,.81,1.945,.034,.032,.024,14,G2);g.box(-.18,.832,1.945,.085,.012,.022,G2);g.box(0,.835,2.0,1.36,.02,.05,'#7a7a7a',5);
  hose(g,Array.from({length:14},(_,i)=>[Math.cos(i/14*6.283)*.2,.56+Math.sin(i/14*6.283)*.2,1.885]),.014,K,28,6,true);for(let i=0;i<4;i++){const a=i*1.571+.785;hose(g,[[Math.cos(a)*.2,.56+Math.sin(a)*.2,1.885],[Math.cos(a)*.27,.56+Math.sin(a)*.27,1.92]],.009,K,2,4)}
  // hortumlar, kasnaklar, kayış
  hose(g,[[.1,.62,1.73],[.13,.74,1.78],[.2,.79,1.86],[.22,.78,1.94]],.024,'#1c1d1f',12,9);hose(g,[[-.1,.42,1.7],[-.2,.36,1.8],[-.3,.4,1.94]],.024,'#1c1d1f',10,9);for(const p of[[.12,.7,1.765],[.215,.79,1.9]])g.blob(...p,.029,.029,.01,G2,1,0);
  const wh=(x,y,z,r,c=G1)=>{const o=V(x,y,z);for(let i=0;i<18;i++){const a=i/18*6.2832,b=(i+1)/18*6.2832,p=(t,Z,R=r)=>V(x+Math.cos(t)*R,y+Math.sin(t)*R,Z);g.quad(p(a,z-.02),p(b,z-.02),p(b,z+.012),p(a,z+.012),c,0,o);g.tri(p(a,z+.012),p(b,z+.012),V(x,y,z+.004),c,0,V(x,y,z-.1))}};wh(0,.4,1.79,.07);wh(0,.56,1.79,.055);wh(-.25,.6,1.79,.036);hose(g,[[-.25,.6,1.64],[-.25,.6,1.77]],.06,G2,2,14);hose(g,[[.07,.4,1.79],[.055,.57,1.79],[0,.617,1.79],[-.24,.64,1.79],[-.287,.6,1.79],[-.26,.565,1.79],[-.05,.345,1.79],[.03,.337,1.79]],.0085,'#0c0c0d',40,5,true);
  // akü, kutup başları, kabloları, tutucu
  g.box(.45,.44,1.14,.24,.02,.2,G1);g.box(.45,.46,1.14,.22,.17,.17,'#1a1b1e');g.box(.45,.63,1.14,.225,.02,.175,'#2a2c30');g.box(.45,.5,1.227,.16,.08,.003,'#e0b02a');for(let i=0;i<6;i++)g.cyl(.37+i*.032,.65,1.14,.01,.01,.008,8,'#e0b02a');
  g.cyl(.53,.65,1.1,.014,.012,.022,8,'#c62a20');g.cyl(.37,.65,1.1,.014,.012,.022,8,G2);g.box(.53,.665,1.1,.045,.018,.04,'#c62a20');g.box(.37,.665,1.1,.045,.018,.04,K);hose(g,[[.53,.68,1.1],[.5,.73,1.06],[.3,.7,1.05],[.18,.5,1.12]],.01,'#c62a20',12,6);hose(g,[[.37,.68,1.1],[.33,.7,1.12],[.28,.5,1.15]],.01,K,8,6);
  // fren servosu, hidrolik kabı
  hose(g,[[.2,.72,1.03],[.2,.72,1.09]],.075,'#1f2124',2,18);face(g,Array.from({length:18},(_,i)=>[.2+Math.cos(i/18*6.283)*.075,.72+Math.sin(i/18*6.283)*.075,1.09]),[0,0,1],'#2a2c30');hose(g,[[.2,.72,1.09],[.2,.72,1.19]],.02,G2,2,8);g.box(.2,.735,1.15,.05,.045,.08,'#e9e4cf');g.box(.2,.78,1.15,.045,.014,.07,'#2a2c30');
  // kap ayakları, gözlü su kabı/bidon kapakları ve etiketleri, motor kulakları, tesisat
  for(const[x,z,c]of[[-.5,1.72,'#17181a'],[.5,1.72,'#2166b8']]){g.box(x,.56,z,.17,.012,.25,'#2a2c30');g.cyl(x,.79,z-.05,.034,.032,.03,14,c);for(const y of[.62,.74])g.box(x-Math.sign(x)*.079,y,z+.04,.003,.004,.07,K)}
  hose(g,[[-.5,.79,1.82],[-.4,.83,1.88],[-.24,.82,1.93],[-.18,.81,1.945]],.009,K,10,6);hose(g,[[.5,.6,1.6],[.58,.72,1.4],[.5,.86,1.08]],.006,K,8,5);hose(g,[[-.6,.76,1.95],[-.61,.78,1.5],[-.55,.8,1.08],[-.2,.84,1.045],[.3,.84,1.045]],.013,'#111213',20,6);for(const s of[1,-1])hose(g,[[s*.14,.4,1.5],[s*.45,.34,1.5]],.03,'#2a2c30',2,6);
  g.box(-.42,.84,1.03,.2,.05,.006,'#e9e4cf');for(let i=0;i<4;i++)g.box(-.42,.848+i*.009,1.035,.16,.003,.003,G1);
  for(let i=0;i<6;i++){const a=i/6*6.2832,c=Math.cos(a),n=Math.sin(a),p=(r,t,z)=>V(c*r-n*t,n*r+c*t,z),b=[p(.03,-.02,-.012),p(.175,-.045,-.02),p(.18,.04,.018),p(.03,.02,.012)];fan.quad(...b,'#d9a32a',0,V(0,0,-5));fan.quad(...b,'#d9a32a',0,V(0,0,5))}hose(fan,[[0,0,-.06],[0,0,.02]],.036,G1,2,12);face(fan,Array.from({length:12},(_,i)=>[Math.cos(i/12*6.283)*.036,Math.sin(i/12*6.283)*.036,.02]),[0,0,1],G2)}
// bagaj içi: halı, yan paneller, stepne kapağı ve koltuk sırtına dayalı sabit valiz (tıklanmaz)
export const TR={x0:-.6,x1:.6,z0:-2.06,z1:-1.3,y:.43,h:.46};
function boot(g){const q=(P,f,c,ex)=>face(g,P,f,c,ex),{y,z0}=TR,zB=-1.08,X=.64,R='#2b2827',F='#38322f';q([[-X,y,z0],[X,y,z0],[X,y,zB],[-X,y,zB]],[0,1,0],F);q([[-X,y,zB],[X,y,zB],[X,.89,zB],[-X,.89,zB]],[0,0,-1],R);q([[-.7,.885,zB],[.7,.885,zB],[.7,.885,-1.46],[-.7,.885,-1.46]],[0,-1,0],B);
  q([[-X,y,z0],[X,y,z0],[.7,.77,-2.13],[-.7,.77,-2.13]],[0,.2,1],R);q([[-.7,.77,-2.13],[.7,.77,-2.13],[.7,.79,-2.2],[-.7,.79,-2.2]],[0,1,.2],'#b4b4b4',5);g.box(0,.782,-2.15,.36,.012,.05,CH);
  for(const s of[1,-1]){q([[s*X,y,z0],[s*X,y,zB],[s*.68,.82,zB],[s*.68,.77,-2.13]],[-s,0,0],R);q([[s*.68,.82,zB],[s*.68,.77,-2.13],[s*.7,.8,-2.18],[s*.7,.93,-1.5],[s*.7,.9,zB]],[-s,.2,0],'#8c8c8c',5);g.box(s*.655,.55,-1.62,.02,.12,.4,'#201d1c');g.box(s*.65,.56,-1.62,.02,.004,.36,G1)}
  // valiz: koltuk sırtına dayalı (z=-1.28..-1.09), yük alanının (TR.z1=-1.30) dışında kalır, alınmaz
  {const vx=-.16,vz=-1.185,vw=.62,vh=.33,vd=.185,LC='#5b3a24',LD='#342116',ST='#a67c4e',BR='#c9a64b';
    g.box(vx,y+.004,vz,vw,vh,vd,LC,0,.97,.95);
    for(const sx of[-1,1])for(const sy of[0,1])for(const sz of[-1,1])g.box(vx+sx*(vw/2-.018),y+.004+sy*(vh-.04),vz+sz*(vd/2-.014),.046,.042,.038,LD);
    for(const sx of[-.17,.17]){g.box(vx+sx,y+.004,vz,.032,vh+.008,vd+.01,ST);g.box(vx+sx,y+vh*.54,vz-vd/2-.008,.042,.036,.012,BR);g.box(vx+sx,y+vh-.01,vz-vd/2-.004,.044,.018,.014,BR)}
    hose(g,[[vx-.075,y+vh+.004,vz],[vx-.065,y+vh+.042,vz],[vx+.065,y+vh+.042,vz],[vx+.075,y+vh+.004,vz]],.01,LD,8,6);
    for(const sx of[-.075,.075])g.box(vx+sx,y+vh,vz,.022,.014,.024,BR);
    g.box(vx+.12,y+vh*.7,vz-vd/2-.009,.065,.038,.004,'#efe6ce')}
  // stepne kapağı: halıda yuvarlak derz ve çekme kulpu
  const o=V(0,y+.004,-1.66);for(let i=0;i<32;i++){const a=i/32*6.2832,b=(i+1)/32*6.2832,p=(t,r)=>V(Math.cos(t)*r,y+.004,o.z+Math.sin(t)*r);g.tri(p(a,.32),p(b,.32),o,'#423b37',0,V(0,-9,o.z));g.quad(p(a,.33),p(b,.33),p(b,.315),p(a,.315),'#191716',0,V(0,-9,o.z))}g.box(0,y+.004,-1.92,.09,.008,.035,G1);g.box(0,y+.008,-1.92,.07,.006,.018,K);g.box(.5,.8,-1.24,.09,.03,.03,'#efe9d8',6)}
// vites kolu: dibi (0,.56,.36) çevresinde oynar
function kolGeo(){const g=new Geo();hose(g,[[0,0,0],[0,.14,-.025]],.0065,CH,3,8);g.cyl(0,.135,-.024,.011,.015,.012,12,CH);g.blob(0,.168,-.029,.026,.028,.026,'#17130f',2,0);g.cyl(0,.194,-.029,.012,.009,.003,12,'#efe9d8');return g.smooth().build()}
function wheelGeo(hands){const g=new Geo(),R=.175,r=.0115;if(hands){const SK='#d9a27a',SD='#c98f69',NL='#f0c9b0';
    {const s=hands,a=.38,c=Math.cos(a),n=Math.sin(a),P=(o,t,z)=>[s*((R+o)*c-t*n),(R+o)*n+t*c,z]; // o dışa, t simit boyunca yukarı, z sürücüden uzağa
      // dört parmak simidi dıştan arkaya, oradan içe sarar
      [[.034,.0088],[.0145,.0094],[-.005,.0092],[-.0235,.008]].forEach(([t,f],i)=>{const q=(d,k,u)=>P(Math.cos(d)*k,t+u,Math.sin(d)*k),e=i===3?.93:1;hose(g,[q(-.35,.034,-.006),q(.35,.034,-.002),q(1.15,.027*e,0),q(2.0,.0235*e,0),q(2.85,.0225*e,0),q(3.55,.0215*e,.001)],u=>f*(1.12-.24*u),SK,14,8);g.blob(...q(3.6,.0215*e,.001),f*.9,f*.92,f*.9,SK,1,0);g.blob(...q(3.62,.0275*e,.001),f*.62,f*.62,f*.4,NL,1,0);g.blob(...q(.3,.036,-.001),f*1.12,f*1.08,f*1.1,SD,1,0)});
      // el ayası, başparmak yastığı, başparmak
      hose(g,[P(.03,.044,-.006),P(.031,.02,-.012),P(.031,-.01,-.018),P(.036,-.045,-.034),P(.043,-.066,-.05)],u=>.017+.0125*Math.sin(Math.min(1,u*1.5+.25)*1.9),SK,12,10);g.blob(...P(.03,.046,-.006),.0165,.013,.0165,SK,2,0);
      hose(g,[P(.034,-.034,-.034),P(.018,-.012,-.034),P(.004,.014,-.029),P(-.001,.036,-.0245),P(-.002,.052,-.0225)],u=>.0148-.0052*u,SK,12,9);g.blob(...P(-.002,.053,-.0223),.0096,.0098,.0092,SK,1,0);g.blob(...P(-.003,.05,-.031),.0062,.0075,.0032,NL,1,0);
      // bilek, manşet, kol
      const w=P(.043,-.066,-.05),m=[s*(R+.045),-.075,-.13],e=[s*(R+.075),-.2,-.3];hose(g,[P(.038,-.05,-.038),w,m],u=>.0235+.004*u,SK,8,12);hose(g,[[lerp(w[0],m[0],.45),lerp(w[1],m[1],.45),lerp(w[2],m[2],.45)],m,e,[s*(R+.08),-.2,-.52],[s*(R+.03),-.08,-.78]],u=>.033+.03*u,'#3f5f7e',18,14);hose(g,[[lerp(w[0],m[0],.4),lerp(w[1],m[1],.4),lerp(w[2],m[2],.4)],[lerp(w[0],m[0],.75),lerp(w[1],m[1],.75),lerp(w[2],m[2],.75)]],.0355,'#34506b',2,14)}
    return g.smooth(.35).build()}
  hose(g,Array.from({length:16},(_,i)=>[Math.cos(i/16*6.2832)*R,Math.sin(i/16*6.2832)*R,0]),r,'#1d1512',72,10,true);
  // üç delikli krom kol, deri göbek, korna düğmesi, simitte dikiş
  for(const a of[.12,Math.PI-.12,-Math.PI/2]){const c=Math.cos(a),n=Math.sin(a),p=(q,t,z)=>V(c*q-n*t,n*q+c*t,z);for(const z of[-1,1])g.quad(p(.035,-.017,.012+z*.002),p(R-.004,-.011,z*.002),p(R-.004,.011,z*.002),p(.035,.017,.012+z*.002),CH,0,V(0,0,-z));for(let i=0;i<3;i++){const q=.085+i*.03,k=.0062-i*.0009;face(g,Array.from({length:12},(_,j)=>{const b=j/12*6.2832,u=q+Math.cos(b)*k;return p(u,Math.sin(b)*k,.012*(1-(u-.035)/(R-.039))-.0026)}),[0,0,-1],'#0c0c0d')}}
  dish(g,0,0,[[.05,.018],[.05,-.006],[.044,-.017],[.03,-.021],[.027,-.021]],-1,L,0,28);dish(g,0,0,[[.027,-.02],[.027,-.025],[.022,-.027]],-1,CH,0,24);dish(g,0,0,[[.022,-.026],[.012,-.03],[0,-.031]],-1,'#17130f',0,24);
  for(let i=0;i<60;i++){const a=i/60*6.2832,b=a+.05,p=(t,q)=>V(Math.cos(t)*q,Math.sin(t)*q,-r-.0006);if(i%60)face(g,[p(a,R-.001),p(b,R-.001),p(b,R+.0012),p(a,R+.0012)],[0,0,-1],'#7d6748')}
  return g.smooth().build()}
// iç bükey ya da bombeli yuvarlak: halkalar [yarıçap,z]; e yönü
const dish=(g,x,y,rs,e,col,ex=0,n=22)=>{const p=([r,z],i)=>V(x+Math.cos(i/n*6.2832)*r,y+Math.sin(i/n*6.2832)*r,z);for(let k=0;k<rs.length-1;k++)for(let i=0;i<n;i++)g.quad(p(rs[k],i),p(rs[k+1],i),p(rs[k+1],i+1),p(rs[k],i+1),col,ex,V(x,y,Math.min(rs[k][1]*e,rs[k+1][1]*e)*e-e))};
// pahlı mercek dilimi
const lens=(g,x0,x1,y0,y1,z,e,col,ex)=>{const q=(d,w)=>[V(x0+d,y0+d,z+w*e),V(x1-d,y0+d,z+w*e),V(x1-d,y1-d,z+w*e),V(x0+d,y1-d,z+w*e)],A=q(0,0),B=q(.009,.016),o=V((x0+x1)/2,(y0+y1)/2,z-e*.05);for(let i=0;i<4;i++)g.quad(A[i],A[(i+1)%4],B[(i+1)%4],B[i],col,ex,o);g.quad(...B,col,ex,o)};
const frame=(g,x0,x1,y0,y1,z,e,t=.012,d=.035)=>{const x=(x0+x1)/2,y=(y0+y1)/2;for(const Y of[y0,y1])g.box(x,Y-t/2,z+e*d/2,x1-x0+t,t,d,CH);for(const X of[x0,x1])g.box(X,y0,z+e*d/2,t,y1-y0,d,CH)};
// gövdenin (x,z) noktasındaki üst yüksekliği
const topY=(g,x,z)=>{let Y=0;for(let i=0;i<g.e.length;i+=3){if(g.e[i]!==5)continue;const P=k=>g.p.slice((i+k)*3,(i+k)*3+3),[a,b,c]=[P(0),P(1),P(2)],d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(Math.abs(d)<1e-9)continue;const u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/d,v=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/d;if(u>=-1e-4&&v>=-1e-4&&u+v<=1.0001)Y=Math.max(Y,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]))}return Y};
const RL='#17181a',PLATE=[[0,.342,2.366,1],[0,.592,-2.232,-1]]; // x, alt y, z, yön
function trim(g){const F=2.2;
  // tamponlar: yuvarlak köşeli krom profil, ortada lastik şerit
  for(const e of[1,-1]){const half=[[.9,1.83],[.902,1.96],[.885,2.09],[.83,2.19],[.73,2.25],[.5,2.283],[.25,2.297]],c=new T.CatmullRomCurve3([...half,[0,2.3],...half.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>V(x,0,z*e))),n=48,pr=[[-.04,0],[.012,.002],[.034,.02],[.042,.05],[.043,.075],[.042,.1],[.034,.13],[.012,.148],[-.04,.15]],y0=.32;
    const sw=(P,col,a=0,b=n)=>{for(let i=a;i<b;i++){const at=j=>{const p=c.getPointAt(j/n),t=c.getTangentAt(j/n),N=V(t.z,0,-t.x);if(N.x*p.x+N.z*(p.z-e*1.5)<0)N.negate();return P.map(([d,y])=>p.clone().addScaledVector(N,d).setY(y0+y))},A=at(i),B=at(i+1),o=c.getPointAt((i+.5)/n).multiplyScalar(.93).setY(y0+.075);for(let k=0;k<P.length-1;k++)g.quad(A[k],B[k],B[k+1],A[k+1],col,0,o)}for(const j of[a,b]){const p=c.getPointAt(j/n),t=c.getTangentAt(j/n),N=V(t.z,0,-t.x);if(N.x*p.x+N.z*(p.z-e*1.5)<0)N.negate();face(g,P.map(([d,y])=>p.clone().addScaledVector(N,d).setY(y0+y)),t.multiplyScalar(j===a?-1:1).toArray(),col)}};
    sw(pr,CH);const st=[[.036,.055],[.05,.06],[.053,.075],[.05,.09],[.036,.095]];if(e>0){sw(st,RL,1,18);sw(st,RL,30,n-1)}else sw(st,RL,1,n-1);
    for(const s of[1,-1]){const x=s*.36;g.box(x,.312,e*2.32,.045,.168,.07,CH,0,.8,.8);g.box(x,.35,e*2.352,.022,.095,.022,RL)}}
  // ön: koyu yuva, krom çerçeve, derin ızgara
  g.box(0,.522,F,1.45,.196,.012,'#0b0c0e');g.box(0,.53,F-.06,1.44,.186,.06,W,5);frame(g,-.729,.729,.522,.718,F,1,.013,.05);frame(g,-.342,.342,.54,.7,F,1,.009,.044);for(let i=0;i<7;i++)g.box(0,.5555+i*.0205,F+.022,.675,.006,.026,CH,0,1,.5);for(let i=-5;i<=5;i++)g.box(i*.062,.545,F+.014,.005,.15,.012,'#585d63');
  dish(g,0,.62,[[.036,F+.03],[.036,F+.05],[.03,F+.054]],1,CH);dish(g,0,.62,[[.03,F+.052],[0,F+.056]],1,'#7d1610');for(const x of[-.009,.009])g.box(x,.606,F+.055,.006,.028,.004,CH);
  for(const s of[1,-1])for(const[x,r]of[[.633,.078],[.443,.078]]){const X=s*x,Y=.62;dish(g,X,Y,[[r+.007,F+.01],[r+.007,F+.05],[r+.002,F+.058],[r-.006,F+.052]],1,CH);dish(g,X,Y,[[r-.005,F+.05],[r*.75,F+.022],[r*.35,F+.012],[0,F+.01]],1,'#e4e9ec',1);dish(g,X,Y,[[.017,F+.01],[.017,F+.034],[0,F+.04]],1,'#fff6dc',1,10);
    for(let i=-3;i<=3;i++){const h=Math.sqrt((r-.012)**2-(i*.019)**2);g.box(X+i*.019,Y-h,F+.05,.0022,h*2,.003,'#aeb8bf',1)}dish(g,X,Y,[[r-.004,F+.053],[r*.72,F+.066],[r*.38,F+.073],[0,F+.076]],1,'#c3d2da',15)}
  // sinyaller tamponun üstünde, çamurlukta yan sinyal ve reflektör
  for(const s of[1,-1]){const ex=s>0?3:4;g.box(s*.6,.478,F+.012,.27,.038,.02,RL);lens(g,Math.min(s*.48,s*.72),Math.max(s*.48,s*.72),.482,.512,F+.023,1,'#e08a25',ex);
    g.box(s*.866,.63,1.86,.014,.034,.1,CH);g.box(s*.872,.636,1.86,.014,.022,.085,'#e08a25',ex);g.box(s*.862,.63,-1.98,.014,.034,.1,CH);g.box(s*.868,.636,-1.98,.014,.022,.085,'#a01a14')}
  // arka: dilimli stoplar, krom bagaj çıtası ve kedi gözleri
  for(const s of[1,-1]){const o=(a,b)=>[Math.min(s*a,s*b),Math.max(s*a,s*b)];g.box(s*.525,.565,-F,.47,.182,.014,'#0d0e10');frame(g,...o(.29,.76),.565,.747,-F,-1,.012,.034);
    for(let i=0;i<3;i++){const y=.574+i*.057,L3=(a,b,c,ex)=>lens(g,...o(a,b),y,y+.052,-F-.01,-1,c,ex);L3(.505,.75,'#a8130f',2);L3(.395,.5,'#d9781c',s>0?3:4);L3(.3,.39,'#e9ecec',9);if(i)g.box(s*.525,y-.003,-F-.021,.462,.004,.016,'#1a1b1d')}g.box(s*.5025,.57,-F-.022,.0055,.172,.022,CH);g.box(s*.3925,.57,-F-.022,.0055,.172,.022,CH);
    g.box(s*.62,.496,-F-.004,.16,.024,.014,CH);g.box(s*.62,.5,-F-.01,.14,.016,.012,'#a81914')}
  g.box(0,.752,-F-.004,1.52,.011,.02,CH);
  // plaka yuvası, plaka lambaları, bagaj kilidi
  g.box(0,.578,-F-.004,.55,.142,.03,'#101113');g.box(0,.722,-F-.024,.57,.022,.06,CH,0,.96,.8);for(const s of[1,-1])g.box(s*.12,.716,-F-.035,.07,.006,.02,'#fff1cf',6);dish(g,0,.766,[[.02,-F-.004],[.02,-F-.014],[.014,-F-.018],[0,-F-.018]],-1,CH,0,14);g.box(0,.757,-F-.019,.004,.018,.003,RL);
  g.box(0,.336,2.352,.55,.126,.02,'#101113');
  // alt şasi, diferansiyel, arka aks, paçalıklar ve egzoz
  g.box(0,.255,-.05,1.28,.04,3.6,'#121315');g.box(0,.27,1.36,1.16,.06,.18,'#1c1e21');hose(g,[[-.68,.31,-1.28],[.68,.31,-1.28]],.036,'#282b2f',2,10);g.blob(0,.31,-1.28,.1,.1,.11,'#2d3035',1,0);
  for(const s of[1,-1])for(const z of[.98,-1.66])g.box(s*.76,.18,z,.21,.16,.018,'#141517');
  hose(g,[[-.5,.25,-1.7],[-.5,.235,-2.05],[-.5,.23,-2.31]],.03,CH,6,14);dish(g,-.5,.23,[[.03,-2.31],[.024,-2.312],[.024,-2.25],[0,-2.25]],-1,'#0c0c0d',0,14);hose(g,[[-.5,.25,-1.35],[-.5,.25,-1.75]],.07,'#4b4d50',2,12);
  // yan çıta (krom, içi lastik), marşpiyel çizgisi, çamurluk ağzı kromu, tavan yağmur oluğu
  for(const s of[1,-1]){g.box(s*.88,.553,.05,.024,.036,1.78,CH);g.box(s*.888,.562,.05,.018,.018,1.76,RL);g.box(s*.886,.335,.04,.012,.012,1.6,CH);for(const z of[1.364,-1.276])hose(g,Array.from({length:11},(_,i)=>{const a=-.02+i*.3183;return[s*.9,.3135+Math.sin(a)*.4,z+Math.cos(a)*.4]}),.008,CH,26,6);
    hose(g,[.88,.34,-.88,-1.32].map((z,i)=>{const p=S(s,z,i===0?.12:i===3?.22:.965);return[p.x+s*.012,p.y+.006,p.z]}),.0055,CH,14,5)}
  // yakıt kapağı ve bagaj/kaput kesim derzleri (kesik çizgisinin hemen dışında kalır)
  {const x=-.874,L='#0a0b0c';for(const y of[.68,.8])g.box(x,y,-1.6,.008,.006,.16,L);for(const z of[-1.68,-1.52])g.box(x,.68,z,.008,.126,.006,L);g.box(x-.002,.735,-1.54,.008,.018,.012,L)}
  // ön/arka cam lastik fitili ve kromu
  for(const[a,b,z,w]of[[.98,.3,1,.03],[-1.42,-.88,-1,.035]]){const p=(u,v,d=0)=>{const q=S(1,lerp(a,b,v),v);return[q.x*u,q.y+.016+d,q.z+z*(.016+d)]},u=1-w*2;hose(g,[p(-u,.022,-.002),p(u,.022,-.002)],.01,RL,8,5);hose(g,[p(-u,.972,-.002),p(u,.972,-.002)],.01,RL,8,5);hose(g,[p(-u,.03),p(u,.03)],.0055,CH,8,5);hose(g,[p(-u,.965),p(u,.965)],.0055,CH,8,5);for(const s of[1,-1]){hose(g,[p(s*u,.022,-.002),p(s*u,.972,-.002)],.01,RL,8,5);hose(g,[p(s*u,.03),p(s*u,.965)],.0055,CH,8,5)}}
  // kaput: orta çıta, iki kabartma; bagaj kapağı derzi; panjur; anten; silecek mili
  const ln=(x,z0,z1,r,col,ex,up)=>hose(g,Array.from({length:8},(_,i)=>{const z=lerp(z0,z1,i/7);return[x,topY(g,x,z)+up,z]}),r,col,14,6,false,ex),ty=(x,z)=>topY(g,x,z);
  ln(0,1.1,1.98,.0055,CH,0,.003);for(const s of[1,-1]){ln(s*.47,1.08,1.95,.014,W,5,-.004);ln(s*.708,-2.16,-1.454,.0055,'#0a0b0c',0,.001)}
  hose(g,Array.from({length:9},(_,i)=>{const x=lerp(-.708,.708,i/8);return[x,ty(x,-1.454)+.001,-1.454]}),.0055,'#0a0b0c',10,4);
  for(const s of[1,-1])for(let i=0;i<9;i++){const x=s*(.16+i*.05);g.box(x,ty(x,1.045)+.001,1.052,.034,.004,.008,RL)}
  {const x=-.77,y=ty(x,1.2);g.cyl(x,y-.012,1.2,.02,.014,.03,12,RL);hose(g,[[x,y,1.2],[x-.015,y+.36,1.1],[x-.03,y+.74,.99]],t=>.0042-.0026*t,CH,8,5);g.blob(x-.03,y+.745,.988,.005,.005,.005,CH,1,0)}
  for(const x of[.3,-.3]){g.cyl(x,.94,.985,.016,.012,.022,10,RL);hose(g,[[x,.957,.985],[x-.08,.975,.955],[x-.19,.988,.94]],.0055,RL,6,5)}}
// jant kapağı: krom kase, delikler, göbek (r=1 ölçülü, dış yüz +x)
// iki plaka tek ağda; sacla birlikte göçebilsin diye bölmeli ve renk öznitelikli
function plateGeo(){const l=PLATE.map(([x,y,z,e])=>{const q=new T.PlaneGeometry(.52,.11375,8,2);if(e<0)q.rotateY(Math.PI);return q.translate(x,y+.0569,z).toNonIndexed()}),o=new T.BufferGeometry();for(const k of['position','normal','uv'])o.setAttribute(k,new T.Float32BufferAttribute(l.flatMap(q=>[...q.attributes[k].array]),k==='uv'?2:3));o.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count*3).fill(1),3));o.computeBoundingSphere();return o}
let PM; // model bir kez üretilir
export function carModel(){if(PM)return PM;const cab=new Geo(),m=car({cab,rig:1,rim:4,L:4.4,W:1.76,H,hood:.92,belt:.94,trunk:.95,c:C,r:.33,chrome:1,grille:1,roof:W,roofEx:5,stripe:1,ww:.23,pipe:[-.5],lw:.32}),g=m.geo,o=V(0,1.15,-.2);
  // ortak gövdenin tampon, far, ızgara, plaka ve kromu yerine bu arabanınki takılır
  {const n=g.e.length,k=[];for(let i=0;i<n;i+=3){const z=[2,5,8].map(j=>Math.abs(g.p[i*3+j]));if(g.e[i]===11||g.e[i]!==5&&Math.min(...z)>1.85)continue;k.push(i,i+1,i+2)}for(const a of'pnc')g[a]=k.flatMap(i=>g[a].slice(i*3,i*3+3));g.e=k.map(i=>g.e[i])}trim(g);
  for(const s of[1,-1])for(const Q of[[[.98,0],[.82,0],[.3,.9],[.368,.9]],[[.368,.9],[.3,1],[-.88,1],[-.934,.9]],[[-1.42,0],[-1.08,0],[-.82,.9],[-.934,.9]]])g.quad(...Q.map(a=>S(s,...a)),W,5,o);
  g.subdivide(.34);const q=new Geo(); // kabinin altındaki gövde üstü atılır
  for(let i=0;i<g.e.length;i+=3){const v=[0,1,2].map(k=>g.p.slice((i+k)*3,(i+k)*3+3));if(g.n[i*3+1]>.9&&v.every(a=>a[1]>.9&&a[1]<.96&&a[2]>-1.43&&a[2]<.985&&Math.abs(a[0])<.84))continue;for(const k of'pnc')for(let j=i*3;j<i*3+9;j++)q[k].push(g[k][j]);q.e.push(g.e[i],g.e[i],g.e[i])}
  let body=q.smooth();const P={},side=(v,q)=>[Math.sign(v[0])*IX,v[1],v[2]],down=k=>(v,q)=>[v[0],v[1]-(Math.abs(q.n[1])>.5?0:k),v[2]+(Math.abs(q.n[1])>.5?k:0)];
  const part=(name,cells,a,b,piv,col)=>{const[A,O]=carve(body,cells,a,b,col);body=O;return P[name]={ext:A,int:new Geo(),piv}};
  for(const[k,s,f]of[['fl',1,1],['fr',-1,1],['rl',1,0],['rr',-1,0]]){const d=DOOR[f?'f':'r'],p=part(k,d.cells(s),side,side,[s*.862,0,d.axis]);door(p.ext,p.int,s,f)}
  {const p=part('hood',[[pl(0,1,0,.6,0),pl(1,0,0,-.704),pl(-1,0,0,-.704),pl(0,0,1,1.02),pl(0,0,-1,-2.02)]],down(.03),down(.11),[0,.93,1.02]),src=add(new Geo(),p.ext);lining(p.ext,src,0,-.03,0);
    for(const s of[1,-1]){hose(p.ext,[[s*.6,.885,1.08],[s*.12,.865,1.95]],.014,'#8a8a8a',3,5);p.ext.box(s*.62,.8,1.98,.05,.02,.03,K)}p.ext.box(0,.8,1.985,.04,.035,.02,G2)}
  {const p=part('trunk',[[pl(0,0,-1,1.46),pl(0,1,0,.79),pl(1,0,0,-.7),pl(-1,0,0,-.7)]],down(.028),down(.11),[0,.95,-1.46]),src=add(new Geo(),p.ext);lining(p.ext,src,0,-.028,.028);p.ext.box(0,.775,-2.15,.05,.03,.03,G2);for(const s of[1,-1])hose(p.ext,[[s*.62,.915,-1.5],[s*.64,.9,-1.8]],.012,'#8a8a8a',2,5);p.ext.box(0,.89,-1.75,.5,.012,.24,'#201d1c')}
  {const p=part('sunroof',[[pl(0,1,0,1.3,0),pl(1,0,0,-.32),pl(-1,0,0,-.32),pl(0,0,1,-.26),pl(0,0,-1,-.16)]],(v,q)=>[v[0],v[1]-.018,v[2]],(v,q)=>[v[0],1.349,v[2]],[0,0,0],'#a79d89'),e=p.ext,t=new T.Color('#22303c'),k=new T.Color('#141517');for(let i=0;i<e.e.length;i++){const top=e.n[i*3+1]>.8;e.e[i]=top?15:0;(top?t:k).toArray(e.c,i*3)}}
  const eb=new Geo(),fan=new Geo(),bt=new Geo(),rk=new Geo(),rkS=new Geo();bay(eb,fan);boot(bt);roofRack(rk,rkS);const out={};for(const k in P)out[k]={ext:P[k].ext.build(),int:P[k].int.e.length?P[k].int.smooth().build():null,piv:P[k].piv};
  const hr=new Geo();headrest(hr,.36);return PM={wheels:m.wheels,parts:out,body:body.build(),cab:add(interior(),cab).smooth().build(),bay:eb.smooth().build(),fan:fan.build(),boot:bt.smooth().build(),rack:rk.smooth().build(),rackCap:rkS.build(),head:hr.build(),plate:plateGeo(),wheel:wheelGeo(0),hands:[wheelGeo(1),wheelGeo(-1)],kol:kolGeo()}}
// tavan portbagajı ve kayışlı bavul yükü: sunroof (z=-0.26..0.16, açılınca -0.68'e ve y=1.468'e kayar) üstünden 2.7 cm boşlukla geçer
function roofRack(g,capG){
  const y0=1.495,y1=1.562,z0=-.84,z1=-.3,rx=.5,RL='#191b1e';
  // dört oluk ayağı ve kelepçe (sunroof genişliğinin dışında, x=±0.55)
  for(const s of[1,-1])for(const z of[-.77,-.35]){
    g.box(s*.555,1.388,z,.026,.024,.065,RL);
    hose(g,[[s*.552,1.402,z],[s*.532,1.45,z],[s*.5,y0,z]],.011,CH,4,6);
    g.box(s*.515,y0-.006,z,.042,.016,.032,RL);
  }
  // alt çerçeve, üst korkuluk ve çıtalar (krom boru)
  const loop=(y,r)=>hose(g,[[-rx,y,z0],[rx,y,z0],[rx,y,z1],[-rx,y,z1]],r,CH,20,6,true);
  loop(y0,.01);loop(y1,.0085);
  for(const s of[1,-1])for(const z of[z0+.04,(z0+z1)/2,z1-.04])hose(g,[[s*rx,y0,z],[s*rx,y1,z]],.007,CH,2,5);
  for(const x of[-.38,-.22,-.06,.1,.26,.4])hose(g,[[x,y0,z0],[x,y0,z1]],.0065,'#3a3d42',2,5);
  for(const z of[-.77,-.57,-.35])hose(g,[[-rx,y0,z],[rx,y0,z]],.008,CH,2,5);
  // sol-orta bavul (memleket valizi)
  const sx=-.13,sz=-.57,sw=.56,sh=.168,sd=.42,yb=y0+.008;
  g.box(sx,yb,sz,sw,sh,sd,'#7c4d2b',0,.96,.95);
  for(const a of[-1,1])for(const b of[-1,1]){g.box(sx+a*(sw/2-.02),yb+sh-.032,sz+b*(sd/2-.02),.048,.034,.048,'#3a2214');g.box(sx+a*(sw/2-.02),yb,sz+b*(sd/2-.02),.048,.03,.048,'#3a2214')}
  g.box(sx,yb+sh*.52,sz,sw+.006,.012,sd+.006,'#3a2214');
  for(const a of[-.16,.16]){g.box(sx+a,yb+sh*.48,sz-sd/2-.005,.036,.026,.01,'#c8a44e');g.box(sx+a,yb+sh*.48,sz+sd/2+.005,.036,.026,.01,'#c8a44e')}
  hose(g,[[sx-.06,yb+sh*.52,sz-sd/2-.004],[sx-.05,yb+sh*.52,sz-sd/2-.034],[sx+.05,yb+sh*.52,sz-sd/2-.034],[sx+.06,yb+sh*.52,sz-sd/2-.004]],.008,'#2c1b10',6,5);
  // sağ yanda bez seyahat çantası (hurç/duffel)
  const dx=.3,dz=-.57,dw=.23,dh=.145,dd=.4;
  g.box(dx,yb,dz,dw,dh,dd,'#2f4f5c',0,.86,.92);
  g.box(dx,yb+dh-.012,dz,dw*.78,.014,dd*.94,'#223a44');
  for(const a of[-.08,.08])g.box(dx,yb+dh+.002,dz+a,dw*.82,.008,.024,'#cbb893');
  // yükü portbagaj raylarına bağlayan gergi kayışları ve tokalar
  for(const x of[-.27,.03,.3]){
    hose(g,[[x,y0+.005,z0+.01],[x,yb+(x>.15?dh:sh)+.006,z0+.07],[x,yb+(x>.15?dh:sh)+.008,z1-.07],[x,y0+.005,z1-.01]],.0085,'#1d1f23',10,5);
    g.box(x,yb+(x>.15?dh:sh)+.004,sz-.05,.028,.014,.034,'#c96a22');
  }
  hose(g,[[-rx+.01,y1-.01,sz],[sx-sw/2-.005,yb+sh+.006,sz],[dx+dw/2+.005,yb+dh+.006,sz],[rx-.01,y1-.01,sz]],.008,'#1d1f23',10,5);
  // bavul ve çantanın üstünde kar kabuğu tabanı (pile.js shell() aEx=5 yüzeylerinden kar kabuğu örer)
  capG.box(sx,yb,sz,sw*.94,sh,sd*.94,'#ffffff',5,.94,.93);capG.box(dx,yb,dz,dw*.86,dh,dd*.9,'#ffffff',5,.86,.9);
}
// açılma: eksen, açı ve yay sertliği
const SW={fl:['y',-1.18,55,10.5],fr:['y',1.18,55,10.5],rl:['y',-1.12,55,10.5],rr:['y',1.12,55,10.5],hood:['x',-.96,30,8],trunk:['x',1.25,38,8.5],sunroof:['z',.42,16,8]};
const NAME={hood:'Kaputu',trunk:'Bagajı',sunroof:'Tavan camını'},HAND=[.862,.68,-.23];
const WHO={oil:['oil'],coolant:['antifreeze','water'],washer:['washer','water']},SAY={oil:'Yağ ekle',coolant:'Soğutma suyu ekle',washer:'Cam suyu ekle'},DONE={oil:'Motor yağı tamam.',coolant:'Soğutma suyu tamam.',washer:'Cam suyu dolu.'};
export class Rig{
  constructor(g){this.g=g;const M=carModel(),root=this.root=new T.Group(),box=g.carG||(g.carG=new T.Group());box.rotation.order='YXZ';box.add(root);this.wheels=M.wheels;this.seat=V(.36,1.13,-.24);this.doorOut=V(1.5,0,.1);this.trunkFloor={...TR};this.parts={};this.dm=[];this.ownG=[];this.ownM=[];
    const sm=this.snowMat=shellMat(),em=this.extMat=mat({lamp:true,snow:.12}),im=this.intMat=mat({snow:0}),gm=this.gm=innerMat();this.ext=em.userData;this.ext.uPaint.value.set('#a3210d');this.ext.uOwn.value=g.remote?0:1;const cap=(geo,p)=>{const s=geo.userData.kar??=shell(geo)||0;if(s){const x=new T.Mesh(s,sm);x.receiveShadow=true;x.renderOrder=-1;p.add(x)}};
    const mk=(geo,m,p,cast,dent)=>{const x=new T.Mesh(dent?geo.clone():geo,m);x.castShadow=cast;x.receiveShadow=true;p.add(x);const w=m===em&&innerGlass(x.geometry,gm);if(w)p.add(w);if(dent)this.dm.push({g:x.geometry,b:['position','color','normal'].map(k=>x.geometry.attributes[k].array.slice())});return x};
    this.body=mk(M.body,em,root,true,1);cap(M.body,root);mk(M.cab,im,root,false);this.head=mk(M.head,im,root,false);
    // tavan portbagajı: kendi araba ve arkadaş arabalarında; hasar göçüğünden ayrı, kar kabuklu
    const rkm=mat({snow:.75});this.ownM.push(rkm);this.rack=mk(M.rack,rkm,root,true);cap(M.rackCap,root);
    for(const k in SW){const q=M.parts[k],h=new T.Group(),i=new T.Group();h.position.set(...q.piv);i.position.set(...q.piv).negate();h.add(i);root.add(h);this.parts[k]={v:0,to:0,vel:0,rest:true,grp:h,inn:i};mk(q.ext,em,i,k!=='sunroof',1).renderOrder=k==='hood'||k==='trunk'?-1:0;cap(q.ext,i);if(q.int)mk(q.int,im,i,false,1)}
    this.plateMat=g.q?.lite?new T.MeshLambertMaterial({vertexColors:true,emissive:'#ffffff',emissiveIntensity:.18}):new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.14,emissive:'#fff8e8',emissiveIntensity:.18});mk(M.plate,this.plateMat,root,false,1);this.setPlate(g.opt?.plate);
    // motor bölmesi ve bagaj içi yalnız kapak aralıkken çizilir
    const bay=this.bay=new T.Group();root.add(bay);mk(M.bay,em,bay,true);this.fan=mk(M.fan,im,bay,false);this.fan.position.set(0,.56,1.845);this.boot=mk(M.boot,em,root,false);
    const tank=(x,z,c)=>{const b=new T.BoxGeometry(1,1,1).translate(0,.5,0),fm=new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.12}),sm0=new T.MeshLambertMaterial({color:'#f4f1e4',transparent:true,opacity:.34,depthWrite:false}),f=new T.Mesh(b,fm);this.ownG.push(b);this.ownM.push(fm,sm0);f.position.set(x,.575,z);f.scale.set(.142,.1,.222);const s=new T.Mesh(b,sm0);s.position.set(x,.572,z);s.scale.set(.152,.22,.232);bay.add(f,s);return f};
    this.cool=tank(-.5,1.72,'#39b56a');this.wash=tank(.5,1.72,'#2f86e0');
    const rg=new T.CylinderGeometry(.007,.007,.82,6).translate(0,.41,0),rm=new T.MeshLambertMaterial({color:'#b9bec3'});this.ownG.push(rg);this.ownM.push(rm);this.rod=new T.Mesh(rg,rm);this.rod.position.set(-.64,.83,1.93);bay.add(this.rod);
    // direksiyon, gömme gösterge paneli, iç dikiz aynası (uzak arkadaş arabasında ayna/gösterge dokusu açılmaz)
    const w=this.wheel=new T.Group();w.position.set(.36,.805,.45);w.rotation.x=.36;root.add(w);const wmat=mat({ex:false,snow:0});this.ownM.push(wmat);const wm=new T.Mesh(M.wheel,wmat);w.add(wm);this.hands=new T.Group();this.sol=new T.Mesh(M.hands[0],wmat);this.sag=new T.Mesh(M.hands[1],wmat);this.hands.add(this.sol,this.sag);w.add(this.hands);this.kol=new T.Mesh(M.kol,wmat);this.kol.position.set(0,.56,.36);root.add(this.kol);
    if(!g.remote){
      this.screenTex=new T.CanvasTexture(g.hud?.dash||document.getElementById('gauge'));this.screenTex.colorSpace=T.SRGBColorSpace;const sg=new T.PlaneGeometry(.368,.124),smat=this.screenMat=new T.MeshBasicMaterial({map:this.screenTex});this.ownG.push(sg);this.ownM.push(smat);const s=this.screen=new T.Mesh(sg,smat);s.position.set(.36,1.005,.686);s.rotation.set(-.14,Math.PI,0,'YXZ');root.add(s);
      const mw=g.q?.lite?384:512,mh=g.q?.lite?110:146;this.mirror=new T.WebGLRenderTarget(mw,mh,{type:T.HalfFloatType});const fg=new T.BoxGeometry(.292,.092,.018),fmat=new T.MeshLambertMaterial({color:'#1d1a19'}),mg=new T.PlaneGeometry(.274,.078),mmat=new T.MeshBasicMaterial({map:this.mirror.texture,side:T.DoubleSide});this.ownG.push(fg,mg);this.ownM.push(fmat,mmat);const fr=new T.Mesh(fg,fmat);fr.position.set(0,1.272,.285);const mm=this.mirrorMesh=new T.Mesh(mg,mmat);mm.position.set(0,1.272,.274);mm.rotation.y=Math.PI;mm.scale.x=-1;root.add(fr,mm);
      // kabin kamerasında gerçek yan aynalar: kapı grubuna bağlanır, düşük ayarda ek geçiş açılmaz
      this.sideMirrors=null;this.sideMirrorMeshes=[];
      if(!g.q?.lite){const sw=g.q?.view>6?320:256,sh=Math.round(sw*SM.ry/SM.rx),smg=sideMirrorGeo();this.ownG.push(smg);this.sideMirrors=[1,-1].map(sd=>{const rt=new T.WebGLRenderTarget(sw,sh,{type:T.HalfFloatType}),mt=new T.MeshBasicMaterial({map:rt.texture}),ms=new T.Mesh(smg,mt);this.ownM.push(mt);ms.position.set(sd*SM.x,SM.y,SM.z);ms.rotation.y=sd*SM.a;ms.visible=false;this.parts[sd>0?'fl':'fr'].inn.add(ms);this.sideMirrorMeshes.push(ms);return rt})}
    }else{this.screen={visible:false};this.mirrorMesh={visible:false};this.sideMirrors=null;this.sideMirrorMeshes=[]}
    // silecekler: mil ön camın alt kenarında, y ekseni cam boyunca yukarı
    const wpm=mat({snow:0});this.ownM.push(wpm);this.wipers=[.52,-.08].map(x=>{const p=new T.Group(),a=new T.Group(),k=new Geo();k.box(0,-.012,.012,.03,.03,.02,'#17181a');k.box(0,0,.022,.014,.36,.008,'#1d1f22');k.box(0,.11,.004,.011,.46,.012,'#0c0d0e');k.box(0,.11,.016,.006,.46,.006,'#33373b');const bg=k.build();this.ownG.push(bg);const m=new T.Mesh(bg,wpm);m.castShadow=false;a.add(m);p.add(a);p.position.set(x,.935,.985);p.rotation.x=-.976;root.add(p);return a});
    this.ww={t:0,on:false,n:0};
    this.pile=g.remote?{shed(){},update(){}}:new Pile(g);this.setCockpit(false);g.remote?this.kapak(0):this.update(0)}
  // yağmurda ya da karda kendiliğinden çalışır, hız ve yağışla sıklaşır; n: elle istenen geçiş sayısı
  wipe(n=2){this.ww.n=Math.max(this.ww.n,n)}
  sweep(dt){const w=this.ww,g=this.g,s=g.sky?.w||{},c=g.car,q=U.uWipe.value,want=Math.max(s.rain||0,(s.snow||0)*.7)>.12&&!c?.road?.tun&&/drive|yolcu/.test(g.walk?.mode||'drive')&&c?.hp>0,D=1.05,P=Math.max(D+.02,lerp(4.2,D,clamp((s.rain||0)*.8+(s.snow||0)*.35+(c?.v||0)*.008)));
    if(!w.on&&(want||w.n)){w.on=true;w.t=0;w.per=99;this.swish()}
    if(w.on){const t0=w.t;w.t+=dt;if(t0<D/2&&w.t>=D/2)this.swish();if(t0<D&&w.t>=D){if(w.n)w.n--;if(g.care&&s.rain>.2)g.care.dirt*=.8}const per=Math.max(D,w.n?0:P);if(w.t>=per){if(want||w.n){w.t=Math.min(D*.5,Math.max(0,w.t-per));w.per=per;this.swish()}else if(w.t>=Math.max(4,D+2.6))w.on=false}}
    const n=w.on&&w.t<D?.5-.5*Math.cos(w.t/D*6.2832):0;this.wipers.forEach(a=>a.rotation.z=1.5108-1.54*n);q.set(w.t,w.per||99,D,w.on?1:0)}
  swish(){this.g.audio?.play?.('wiper',this.cockpit?.42:.14)}
  setPlate(text){const m=this.plateMat;m.map?.dispose();m.map=m.emissiveMap=plateTex(text||'LWH 07');m.needsUpdate=true}
  isOpen(n){return this.parts[n].to>.5}
  toggle(n){this.set(n,this.isOpen(n)?0:1)}
  set(n,o){const p=this.parts[n];if(!p||p.to===o)return;p.to=o;p.rest=false;if((n==='hood'||n==='trunk')&&o)this._lidWarn=false;if(n==='trunk'&&o)this.g.walk?.reclaimChair?.();if(n==='sunroof')this.play('sunroof');else if(o)this.play(this.snd(n)+'_open')}
  snd(n){return n==='hood'||n==='trunk'?n:'door'}
  play(n){this.g.audio?.play?.(n,.7)}
  side(w){return this.g.carG.worldToLocal(this.g.cam.position.clone()).x*Math.sign(w.x)>.6} // tekere gövdenin içinden bakılmasın
  lamps(v,rev){this.ext.uLamp.value.copy(v);this.ext.uRev.value=rev?1:0}
  setCockpit(b){this.cockpit=b;this.elCek(b?0:1);this.head.visible=!b;this.mirrorMesh.visible=b;for(const m of this.sideMirrorMeshes)m.visible=b}
  // kapı, kaput, bagaj ve tavan camının hareketi
  kapak(dt){const P=this.parts;
    for(const k in P){const p=P[k],[ax,a,kk,cc]=SW[k];if(dt)for(let n=Math.ceil(dt/.012),h=Math.min(dt,.1)/n;n--;){p.vel+=((p.to-p.v)*kk-p.vel*cc)*h;p.v+=p.vel*h;if(p.v<=.004&&!p.to){if(!p.rest&&k!=='sunroof')this.play(this.snd(k)+'_close');p.rest=true;p.v=p.vel=0}}
      if(ax==='z'){const t=clamp(p.v/.12);p.grp.position.set(0,t*.03,-a*clamp((p.v-.1)/.9))}else p.grp.rotation[ax]=a*p.v}
    this.bay.visible=P.hood.v>0;this.boot.visible=P.trunk.v>0;
    // destek çubuğu: kapalıyken panelde yatar, açılınca esnemeden (sabit boyda) kaput yuvasına dayanır
    if(this.bay.visible){const v=clamp(P.hood.v,0,1.02),th=-SW.hood[1]*v,D=.78,tip=V(-.6,.93+D*Math.sin(th)-.05*Math.cos(th),1.02+D*Math.cos(th)+.05*Math.sin(th)).sub(this.rod.position),k=clamp((v-.55)/.4);this.rod.scale.y=1;this.rod.quaternion.setFromUnitVectors(V(0,1,0),V(1,.02,0).normalize().lerp(tip.normalize(),k).normalize())}}
  // açık parçalar tek sayıda, bit bit (oda.js)
  get acik(){return Object.values(this.parts).reduce((a,p,i)=>a|(p.to>.5?1<<i:0),0)}
  ac(q){Object.keys(this.parts).forEach((k,i)=>this.set(k,q>>i&1))}
  // inip binerken eller direksiyona doğru kalkar, bir karede belirip kaybolmaz (u: 0 oturuyor, 1 dışarıda)
  elCek(u){const k=clamp(u/.16);this.hands.visible=k<1;this.hands.position.set(0,-.3*k,-.16*k)}
  // sağ el vites değişince kola, sinyalde sol el kumanda koluna uzanır; keskin direksiyonda ikisi de yerinde kalır
  eller(c,dt){const z=clamp(this.wheel.children[0].rotation.z,-.5,.5),mv=c&&(c.rev?-1:c.gear),sg=c&&(c.sig||0);
    if(mv!==this._mv){if(this._mv!==undefined&&Math.abs(z)<.45)this.vt=.75;this._mv=mv}if(sg!==this._sg){if(this._sg!==undefined)this.st=.4;this._sg=sg}
    this.vt=Math.max(0,(this.vt||0)-dt);this.st=Math.max(0,(this.st||0)-dt);const a=this.va=damp(this.va||0,this.vt>0?1:0,11,dt),b=this.sa=damp(this.sa||0,this.st>0?1:0,14,dt);
    this.sol.rotation.set(0,0,z*(1-b));this.sol.position.set(.03*b,-.035*b,.03*b);this.sag.rotation.set(-.3*a,-.5*a,z*(1-a));const G=V(-.175,.07,0),H=G.clone().applyAxisAngle(V(0,0,1),z).lerp(V(-.36,-.09,-.085),a);this.sag.position.copy(H.sub(G.applyEuler(this.sag.rotation)));
    const g=mv>0?mv-1:5;this.kol.rotation.x=damp(this.kol.rotation.x,g%2?-.16:.16,9,dt);this.kol.rotation.z=damp(this.kol.rotation.z,(1-(g>>1))*.12,9,dt)}
  update(dt){const g=this.g,c=g.car,P=this.parts;this.sweep(dt);this.pile.update(dt,this.ww.on&&this.ww.t<1.05);
    // direksiyon ve eller aynı karede güncellenir (1 kare gecikme ve sınır aşımı olmaz)
    if(c&&dt>0)this.wheel.children[0].rotation.z=damp(this.wheel.children[0].rotation.z,-(c.steer||0)*7,16,dt);
    this.eller(c,dt);
    U.uDirt.value=g.care?.dirt||0;this.plateMat.emissiveIntensity=lerp(.04,.24,U.uNight.value);
    // yarım kalan kriko arabaya binince iner; kaput/bagaj açık hareket edince uyarır, 15 km/s üstünde çarparak kapanır
    if(this.jack&&g.walk?.mode&&g.walk.mode!=='out'){this.jack=null;this.root.position.y=0;this.root.rotation.z=0}
    if(!g.remote&&c&&dt>0&&!g.oda?.pasif&&g.state!=='menu'){
      const ho=this.isOpen('hood'),to=this.isOpen('trunk'),kmh=Math.abs(c.v||0)*3.6;
      if(!ho&&!to)this._lidWarn=false;
      else if(kmh>15){if(ho){this.set('hood',0);P.hood.vel=Math.min(P.hood.vel,-5)}if(to){this.set('trunk',0);P.trunk.vel=Math.min(P.trunk.vel,-5)}this._lidWarn=false;g.toast?.(ho&&to?'Kaput ve bagaj hızlanınca kapandı.':ho?'Kaput rüzgârla kapandı.':'Bagaj kapağı hızlanınca kapandı.',2.5)}
      else if(kmh>2.5&&!this._lidWarn){this._lidWarn=true;g.toast?.(ho&&to?'Kaput ve bagaj açık!':ho?'Kaput açık!':'Bagaj kapağı açık!',2.5)}
    }
    this.kapak(dt);
    const on=c&&c.rpm>400&&c.hp>0&&c.fuel>0&&(g.walk?.mode||'drive')==='drive';this.fs=damp(this.fs||0,on?14:0,2,dt);if(!this.bay.visible)return;
    this.fan.rotation.z+=this.fs*dt; // motor durunca pervane yavaşlayarak durur
    const F=g.care||{},lv=(m,v)=>{m.scale.y=.012+.185*clamp(v??.8)};lv(this.cool,F.coolant);lv(this.wash,F.washer)}
  // --- hasar: çarpma noktasındaki sac içeri göçer (kapaklar dahil) ---
  dent(lx,ly,lz,dx,dz,k){this.pile.shed(.35+k*.5);const c=this.g.car,R=.45+k*.75;for(const m of this.dm){const s=m.g.boundingSphere;if(Math.hypot(s.center.x-lx,(s.center.y-ly)*.8,s.center.z-lz)<s.radius+R)crumple(m.g,m.b[0],lx,ly,lz,dx,dz,k)}(c.dents=c.dents||[]).push([lx,ly,lz,dx,dz,k].map(v=>+v.toFixed(2)));if(c.dents.length>14)c.dents.shift()}
  restore(l){for(const d of Array.isArray(l)?[...l]:[])if(Array.isArray(d)&&d.length>=6&&d.every(Number.isFinite))this.dent(...d)}
  fix(){for(const m of this.dm)['position','color','normal'].forEach((k,i)=>{const a=m.g.attributes[k];a.array.set(m.b[i]);a.needsUpdate=true});if(this.g.car)this.g.car.dents=[]}
  dispose(){for(const m of this.dm)m.g.dispose();for(const g of this.ownG)g.dispose();for(const m of this.ownM)m.dispose();this.mirror?.dispose();for(const r of this.sideMirrors||[])r.dispose();this.plateMat.map?.dispose();this.plateMat.dispose();this.screenTex?.dispose();this.extMat.dispose();this.snowMat.dispose();this.intMat.dispose();this.gm?.dispose();this.root.removeFromParent()}
  save(){return Object.keys(this.parts).filter(k=>this.isOpen(k))}
  load(d){for(const k of d||[])if(this.parts[k])Object.assign(this.parts[k],{v:1,to:1,rest:false});this.update(0)}
  spots(){const g=this.g,P=this.parts,has=l=>l.includes(g.walk?.held?.id)&&g.walk.held.id;
    if(!this.sp){const l=this.sp=[],mk=(id,p,at,o)=>{l.push(Object.assign(o,{id,pos:V(0,0,0),p,at:V(...at),r:o.r||.3,max:2.4}))},open=(n,name)=>({label:()=>name+(this.isOpen(n)?' kapat':' aç'),act:()=>this.toggle(n)});
      for(const[k,s,z,nm]of[['fl',1,HAND[2],'Sol ön kapıyı'],['fr',-1,HAND[2],'Sağ ön kapıyı'],['rl',1,-.93,'Sol arka kapıyı'],['rr',-1,-.93,'Sağ arka kapıyı']])mk('door_'+k,P[k],[s*HAND[0],HAND[1],z],open(k,nm));
      mk('hood',P.hood,[0,.85,2.05],{...open('hood',NAME.hood),r:.45});mk('trunk',P.trunk,[0,.82,-2.18],{...open('trunk',NAME.trunk),r:.42});
      const on=()=>P.hood.v>.6,fluid=(k,at)=>{const o={on,r:.14,label:()=>has(WHO[k])?SAY[k]:{oil:'Motor yağı',coolant:'Soğutma suyu',washer:'Cam suyu'}[k],act:()=>g.card?.(g.care?.cardFor(k))};
        Object.defineProperty(o,'hold',{enumerable:true,configurable:true,get:()=>has(WHO[k])?dt=>this.pour(k,dt):undefined});const q=mk(k,null,at,{});Object.defineProperties(l[l.length-1],Object.getOwnPropertyDescriptors(o))};
      mk('engine',null,[.04,.72,1.42],{on,r:.24,label:'Motor',act:()=>g.card?.(g.care?.cardFor('engine'))});fluid('oil',[0,.77,1.655]);fluid('coolant',[-.5,.76,1.69]);fluid('washer',[.5,.76,1.69]);mk('battery',null,[.45,.65,1.14],{on,r:.15,label:'Akü',act:()=>g.card?.(g.care?.cardFor('battery'))})}
    // depo kapağı sol arka çamurlukta; yalnız elde bidon varken
    if(!this.depo){this.depo=1;this.sp.push({id:'depo',pos:V(0,0,0),p:null,at:V(.9,.8,-1.5),r:.4,max:2.4,on:()=>has(['bidon']),label:'Depoya benzin koy (basılı tut)',hold:dt=>{const c=g.car;if(c.fuel>c.tank-2){g.toast?.('Depo zaten dolu.',2);return 0}if((this.dt=(this.dt||0)+dt/3.5)>=1){this.dt=0;g.walk.take();c.fuel=Math.min(c.tank,c.fuel+10);this.play('pour');g.toast?.('Depoya 10 litre benzin koydun.',3)}return this.dt}})}
    g.carG.updateWorldMatrix(true,false);
    for(const s of this.sp){s.pos.copy(s.at);if(s.p)s.p.inn.updateWorldMatrix(true,false);(s.p?s.p.inn:g.carG).localToWorld(s.pos)}
    const out=this.sp.slice();
    this.wheels.forEach((w,i)=>{const pos=g.carG.localToWorld(V(Math.sign(w.x)*.9,.33,w.z));
      if(has(['sparetyre'])){const j=(this.jack||={})[i]||(this.jack[i]={}),s=Math.sign(w.x),lift=k=>{this.root.position.y=k*.09;this.root.rotation.z=s*k*.055};
        out.push(tyreStep(g,'own'+i,pos,j,lift,()=>{g.walk.take();g.care?.newTyre(i);this.play('place');g.quests?.on?.('act','tyre');g.toast?.('Yeni lastik takıldı.',2.5);lift(0);if(this.jack)delete this.jack[i]},{r:.36,max:2.5,on:()=>!g.stops?.hose&&this.side(w)&&!!has(['sparetyre'])}))}
      else out.push({id:'tyre'+i,pos,r:.32,max:2.4,on:()=>!g.stops?.hose&&this.side(w),label:'Lastiğe bak',act:()=>g.card?.(g.care?.cardFor('tyre'+i))})});
    return out}
  // eldeki kaptan doldurma; dolunca kap biter
  pour(k,dt){const g=this.g,c=g.care;if(!c||!g.walk?.held)return;if((this.pt=(this.pt||0)-dt)<0){this.pt=1.6;g.audio?.play?.('pour',.65,1.4)}if(c.fill(k,dt)){this.pt=0;g.walk.take();g.quests?.on?.('act',k);g.toast?.(DONE[k],2.5)}}
}
