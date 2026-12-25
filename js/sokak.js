// Memleketin sokak ağı. Road ile aynı arayüzü konuşur (pts, at, pose, project): s bütün sokaklarda tek sayıdır, her sokak kendi aralığını kullanır.
// Eksenler: +z kuzey, +x BATI (sürüşte +x soldur). d>0 sokağın a->b yönüne göre sağı.
import {rng,clamp,lerp,smooth,noise} from './util.js';
import {DS,W,SHOULDER} from './road.js';
// düğümler: ring göbek, light trafik ışığı, end çıkmaz
export const NODES={C:[0,0,'ring'],W1:[220,0,'light'],W2:[430,0],E1:[-220,0,'light'],E2:[-430,0],N1:[0,200],N2:[0,400],S1:[0,-200,'light'],S2:[0,-400],
  A1:[110,0],A2:[110,200],B1:[-110,0],B2:[-110,200],NW:[220,200],NE:[-220,200],SW:[220,-200],SE:[-220,-200],SAN:[-590,-90],SAN2:[-760,-190,'end'],
  K0:[-190,1960],K1:[-250,2130],K2:[-400,2230,'end'],K3:[-110,2280,'end'],CIK:[60,-1250,'end'],EV:[220,500,'end']};
// [a,b,ad,tür,ara noktalar] tür: cadde 2+2 şerit, sokak 1+1, koy kırsal asfalt, toprak
export const EDGES=[
  ['W1','A1','İstasyon Caddesi','cadde'],['A1','C','İstasyon Caddesi','cadde'],['C','B1','İstasyon Caddesi','cadde'],['B1','E1','İstasyon Caddesi','cadde'],
  ['N1','C','Cumhuriyet Caddesi','cadde'],['C','S1','Cumhuriyet Caddesi','cadde'],['N2','N1','Cumhuriyet Caddesi','sokak'],['S1','S2','Cumhuriyet Caddesi','sokak'],
  ['W1','W2','Park Sokağı','sokak'],['W2','SW','Çınar Sokağı','sokak',[[445,-70],[400,-160],[310,-200]]],['E1','E2','Sanayi Yolu','sokak'],
  ['A1','A2','Terzi Sokağı','sokak'],['B1','B2','Fırın Sokağı','sokak'],['N1','A2','Okul Sokağı','sokak'],['A2','NW','Okul Sokağı','sokak'],['N1','B2','Bağlar Sokağı','sokak'],['B2','NE','Bağlar Sokağı','sokak'],
  ['W1','NW','Dere Sokağı','sokak'],['W1','SW','Dere Sokağı','sokak'],['NE','E1','Değirmen Sokağı','sokak'],['SE','E1','Değirmen Sokağı','sokak'],
  ['S1','SW','Çarşı Sokağı','sokak'],['S1','SE','Çarşı Sokağı','sokak'],['NE','N2','Tepe Sokağı','sokak',[[-215,290],[-150,375],[-70,400]]],['SE','E2','Fidanlık Sokağı','sokak',[[-300,-200],[-400,-150],[-432,-70]]],
  ['E2','SAN','Sanayi Yolu','sokak',[[-510,-25]]],['SAN','SAN2','Sanayi Yolu','sokak'],['S2','CIK','Şehir Yolu','koy',[[0,-660],[20,-800],[70,-960],[70,-1100]]],
  ['N2','K0','Köy Yolu','koy',[[0,540],[-60,690],[-190,800],[-230,930],[-130,1070],[10,1190],[40,1330],[-50,1470],[-190,1580],[-250,1720],[-210,1850]]],
  ['K0','K1','Köy İçi','toprak'],['K1','K2','Köy İçi','toprak',[[-320,2160]]],['K1','K3','Köy İçi','toprak',[[-190,2220]]],['NW','EV','Ev Sokağı','sokak']];
const TUR={cadde:{R:2,L:2,u:1,v:50},sokak:{R:1,L:1,u:.8,v:40},koy:{R:1,L:1,u:0,v:70},toprak:{R:1,L:1,u:.32,v:30}};
// işyerleri: sokağın sağında, u konum oranı
const STOPS=[['S1','SE','market','Bereket Market',.5],['S1','SW','bakery','Has Fırın',.5],['W1','SW','cafe','Çınaraltı Çay Bahçesi',.5],['SE','E1','pharmacy','Şifa Eczanesi',.5],['NE','E1','florist','Bahçeden Meyve Çiçek',.5],['W1','W2','rest','Belediye Parkı',.55],['E2','SAN','mechanic','Usta Oto Lastik',.55]];
// günlerin özel yerleri: çevresi boş ve düz bırakılır. h: +z yönünün dönüşü (yola bakan taraf)
export const SITES={dede:{x:-372,z:2262,h:Math.PI*.82,r:24,ad:'Dedemin evi'},arsa:{x:-640,z:-190,h:0,r:52,ad:'Boş arsa'},pazar:{x:300,z:-245,h:0,r:26,ad:'Pazar yeri'},cesme:{x:-222,z:2150,h:Math.PI/2,r:7,ad:'Köy çeşmesi'}};
const cat=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
const box=(x,z,x0,x1,z0,z1,m)=>smooth(x0-m,x0,x)*(1-smooth(x1,x1+m,x))*smooth(z0-m,z0,z)*(1-smooth(z1,z1+m,z));
// doğal zemin: kasaba ve köy düz, arası tepelik, uzakta dağlar
export function H(x,z){const t=box(x,z,-800,480,-640,540,260),v=box(x,z,-460,-60,1950,2330,240),f=(1-t)*(1-v),far=Math.max(0,Math.abs(x+120)-700)+Math.max(0,-1350-z,z-2500);
  return 40+18*v+f*(noise(x/380,z/380)*15+8+smooth(500,1900,z)*9)+smooth(0,1500,far)*(150+noise(x/420,z/420)*110)}
export class Net{
  constructor(seed=7,town=''){this.net=true;this.seed=seed;this.town=town;this.r=rng(seed);Object.assign(this,{pts:[],edges:[],stations:[],stops:[],towns:[],events:[],lights:[],rings:[],juncs:[],medians:[],surfs:[],hills:[],bridges:[],tunnels:[],signs:[]});
    this.nodes=Object.fromEntries(Object.entries(NODES).map(([id,[x,z,k]])=>[id,{id,x,z,k:k||'x',y:H(x,z),e:[],t:0,net:this}]));this.cells=new Map();
    for(const[a,b,ad,tur,via=[]]of EDGES)this.edge(this.nodes[a],this.nodes[b],ad,tur,via);
    for(const n of Object.values(this.nodes))n.t=n.k==='end'?0:n.k==='ring'?25:n.e.length<3?0:Math.max(...n.e.map(e=>e.hw))+7;
    const pad=(e,m,L,w,ram)=>{for(let i=e.i0;i<=e.i1;i++){const p=this.pts[i];p.pad=Math.max(p.pad,w*(1-smooth(L/2,L/2+ram,Math.abs(p.s-m))))}};
    for(const[a,b,type,name,u]of STOPS){const e=this.find(a,b),m=Math.round((e.i0+(e.i1-e.i0)*u))*DS;this.stops.push({type,name,s0:m-28,s1:m+28,pad:19.4});pad(e,m,60,19.4,18)}
    {const e=this.find('S2','CIK'),s=(e.i0+26)*DS;this.stations.push({s0:s,s1:s+128,name:'Benzinlik'});pad(e,s+64,136,20,30)}
    // tümsek: okul, ev ve fırın sokakları ile köy girişi
    for(const[a,b,u]of[['A2','NW',.5],['N1','B2',.5],['NW','EV',.4],['W1','NW',.55],['NE','E1',.55]]){const e=this.find(a,b);let i=Math.round(e.i0+(e.i1-e.i0)*u);while(this.pts[i].pad>0&&i<e.i1-12)i++;e.hump=i*DS}
    {const e=this.find('NW','EV');this.end=e.i1*DS;this.homeS=this.home=this.end-32;this.homePad={s0:this.homeS-12,s1:this.homeS+12};pad(e,this.homeS,24,13,12)}
  }
  edge(a,b,ad,tur,via){const k=TUR[tur],P=[[a.x,a.z],...via,[b.x,b.z]],G=(i)=>P[i]||(i<0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:[2*P.at(-1)[0]-P.at(-2)[0],2*P.at(-1)[1]-P.at(-2)[1]]),fine=[];
    for(let i=0;i<P.length-1;i++)for(let q=0;q<60;q++){const t=q/60;fine.push([0,1].map(c=>P.length<3?lerp(P[i][c],P[i+1][c],t):cat(G(i-1)[c],G(i)[c],G(i+1)[c],G(i+2)[c],t)))}fine.push(P.at(-1));
    let L=0;const cum=fine.map((p,i)=>L+=i?Math.hypot(p[0]-fine[i-1][0],p[1]-fine[i-1][1]):0),n=Math.max(4,Math.round(L/DS)),i0=this.pts.length,e={id:this.edges.length,a,b,ad,tur,v:k.v,i0,i1:i0+n,hw:k.R*W+SHOULDER,len:n*DS};
    for(let i=0,j=0;i<=n;i++){const t=L*i/n;while(j<cum.length-2&&cum[j+1]<t)j++;const u=clamp((t-cum[j])/(cum[j+1]-cum[j]||1)),x=lerp(fine[j][0],fine[j+1][0],u),z=lerp(fine[j][1],fine[j+1][1],u);
      this.pts.push({s:(i0+i)*DS,x,z,y:H(x,z),h:0,k:0,g:0,e,R:k.R,L:k.L,sh:0,med:0,j:null,dirt:tur==='toprak'?1:0,cob:0,hr:e.hw,hl:e.hw,pad:0,tun:false,urban:k.u,side:0,q:{a:'forest',b:'forest',t:0},coast:0,mt:0,farm:0,br:0,low:0,cl:0,cr:0,lim:k.v})}
    let hp=null;for(let i=i0;i<=i0+n;i++){const p=this.pts[i],c=this.pts[Math.max(i0,i-1)],d=this.pts[Math.min(i0+n,i+1)];p.h=Math.atan2(d.x-c.x,d.z-c.z);if(hp!==null)while(Math.abs(p.h-hp)>Math.PI)p.h+=p.h<hp?2*Math.PI:-2*Math.PI;hp=p.h;p.g=(d.y-c.y)/((Math.min(i0+n,i+1)-Math.max(i0,i-1))*DS);
      const key=Math.floor(p.x/24)+','+Math.floor(p.z/24);if(!this.cells.has(key))this.cells.set(key,[]);this.cells.get(key).push(i)}
    for(let i=i0+1;i<i0+n;i++)this.pts[i].k=(this.pts[i+1].h-this.pts[i-1].h)/(2*DS);
    if(tur==='koy')for(let i=i0;i<=i0+n;i++){const p=this.pts[i];p.urban=Math.max(0,.6*(1-Math.min(i-i0,1e3)*DS/160))}
    this.edges.push(e);a.e.push(e);if(a!==b)b.e.push(e)}
  find(a,b){return this.edges.find(e=>e.a.id===a&&e.b.id===b||e.a.id===b&&e.b.id===a)}
  // --- Road arayüzü ---
  ensure(){}near(l,s,len,m){return l.some(t=>s<t.s1+m&&s+len>t.s0-m)}shift(){return 0}medAt(){return 0}theme(){return 1}rough(){return{holes:[]}}hillAt(){}laneBusy(){return false}light(){return'g'}scenic(){return false}
  limitAt(s){return this.pts[clamp(Math.round(s/DS),0,this.pts.length-1)].lim}
  at(s,o={}){const P=this.pts,f=clamp(s/DS,0,P.length-1);let i=Math.min(Math.floor(f),P.length-2),t=f-i;if(P[i].e!==P[i+1].e){if(t<.5)t=0;else{i++;t=0}}const a=P[i],b=P[i+1]||a;for(const k of['x','y','z','h','k','R','L','hr','hl','pad','dirt','cob'])o[k]=t?lerp(a[k],b[k],t):a[k];o.g=a.g;o.tun=false;o.urban=a.urban;o.p=a;return o}
  pose(s,d,o={}){this.at(s,o);o.x-=Math.cos(o.h)*d;o.z+=Math.sin(o.h)*d;return o}
  // en yakın sokak noktası (öncekine küçük bir öncelikle)
  project(x,z,hint=0){const P=this.pts,cx=Math.floor(x/24),cz=Math.floor(z/24),he=P[clamp(Math.round(hint/DS),0,P.length-1)]?.e;let bi=-1,bd=1e18;const chk=i=>{const p=P[i],q=(x-p.x)**2+(z-p.z)**2-(p.e===he?3:0);if(q<bd){bd=q;bi=i}};
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const i of this.cells.get(cx+a+','+(cz+b))||[])chk(i);if(bi<0)for(let i=0;i<P.length;i+=2)chk(i);
    let best=null;for(const i of[bi-1,bi]){const a=P[i],b=P[i+1];if(!a||!b||a.e!==b.e||a.e!==P[bi].e)continue;const ex=b.x-a.x,ez=b.z-a.z,t=clamp(((x-a.x)*ex+(z-a.z)*ez)/(ex*ex+ez*ez||1)),q=Math.hypot(x-a.x-ex*t,z-a.z-ez*t);if(!best||q<best.q){const h=lerp(a.h,b.h,t);let d=(x-a.x-ex*t)*-Math.cos(h)+(z-a.z-ez*t)*Math.sin(h);if(q>Math.abs(d)+.5)d=q*(d<0?-1:1);best={q,s:(i+t)*DS,d}}}
    const n=this.nodeAt(x,z);if(n){const e=P[bi].e;best.d=clamp(best.d,-e.hw+.05,e.hw-.05)}return best}
  // kavşak alanı içindeyse düğüm
  nodeAt(x,z){const e=this.pts[0]&&this._n||(this._n=Object.values(this.nodes).filter(n=>n.t));for(const n of e)if(Math.abs(x-n.x)<n.t+1&&Math.abs(z-n.z)<n.t+1&&Math.hypot(x-n.x,z-n.z)<n.t-(n.k==='ring'?1:3.2))return n;return null}
  // zemin: yol, kaldırım, sonra doğal yüzey. raw: alçak bordür sayılmaz
  gy(x,z,pr,raw){const n=this.nodeAt(x,z);if(n){if(n.k==='ring'&&!raw){const D=Math.hypot(x-n.x,z-n.z);return n.y+.16*(1-smooth(8.1,8.5,D))+.35*(1-smooth(0,8,D))}return n.y}
    const p=this.at(pr.s,this._a||(this._a={})),e=pr.d>0?p.hr+p.pad:p.hl,o=Math.abs(pr.d)-e;let y;if(o<=0){const u=Math.abs(pr.s-(p.p.e.hump??-99));y=p.y+(u<1.3&&!raw?.085*(1+Math.cos(u/1.3*Math.PI))/2:0)}else{const pv=p.urban>.5,g=lerp(p.y,H(x,z),smooth(1,9,o)),hp=this.homePad;if(hp&&pr.d>0&&pr.s>hp.s0-6&&pr.s<hp.s1+6)raw=1;y=pv&&o<3?p.y+(raw?0:.14*smooth(0,.25,o)):pv&&o<3.6?lerp(p.y+(raw?0:.14),g-.02,(o-3)/.6):g-.05*smooth(0,1,o)}
    return this.deck?this.deck(x,z,y):y}
  // --- rota: hedefe en kısa yol. Dönen: {len, pts:[{x,z}], turns:[{at,dir,text}]} ---
  route(from,to){const A=this.project(from.x,from.z,from.s||0),B=this.project(to.x,to.z,0),P=this.pts,ea=P[Math.round(A.s/DS)].e,eb=P[Math.round(B.s/DS)].e,D=new Map(),prev=new Map(),Q=[],sa=A.s-ea.i0*DS,sb=B.s-eb.i0*DS,f=[Math.sin(from.h||0),Math.cos(from.h||0)];
    const back=h=>Math.cos((from.h||0)-h)<-.3?55:0,ha=this.at(A.s,{}).h; // ters yöne başlamak biraz pahalı: gereksiz U dönüşü önermesin
    const put=(n,d,p)=>{if(d<(D.get(n)??1e9)){D.set(n,d);prev.set(n,p);Q.push(n)}};put(ea.b,ea.len-sa+back(ha),null);put(ea.a,sa+back(ha+Math.PI),null);
    while(Q.length){let k=0;for(let i=1;i<Q.length;i++)if(D.get(Q[i])<D.get(Q[k]))k=i;const n=Q.splice(k,1)[0];for(const e of n.e)put(e.a===n?e.b:e.a,D.get(n)+e.len,{n,e})}
    const via=(D.get(eb.a)+sb<=D.get(eb.b)+eb.len-sb)?eb.a:eb.b,segs=[];const seg=(e,s0,s1)=>segs.push({e,s0,s1});
    if(ea===eb&&Math.abs(sa-sb)+back(ha+(sb>sa?0:Math.PI))<=Math.min(D.get(eb.a)+sb,D.get(eb.b)+eb.len-sb))seg(ea,sa,sb);
    else{seg(eb,via===eb.a?0:eb.len,sb);let n=via;for(let p=prev.get(n);p;n=p.n,p=prev.get(n))seg(p.e,p.e.a===p.n?0:p.e.len,p.e.a===p.n?p.e.len:0);seg(ea,sa,n===ea.b?ea.len:0);segs.reverse()}
    const pts=[],turns=[];let len=0;segs.forEach((q,i)=>{const d=q.s1>=q.s0?1:-1,h=s=>this.at(q.e.i0*DS+clamp(s,0,q.e.len-.01),{}).h+(d>0?0:Math.PI);if(i){const p=segs[i-1],pd=p.s1>=p.s0?1:-1,n=pd>0?p.e.b:p.e.a,h0=this.at(p.e.i0*DS+clamp(p.s1-pd*10,0,p.e.len-.01),{}).h+(pd>0?0:Math.PI),a=Math.atan2(Math.sin(h(q.s0+d*10)-h0),Math.cos(h(q.s0+d*10)-h0)),ring=n.k==='ring',y=Math.abs(a)<.6?'düz devam et':a>0?'sola dön':'sağa dön';
          if(ring||n.e.length>2)if(ring||Math.abs(a)>=.6)turns.push({at:len,dir:Math.abs(a)<.6?0:Math.sign(a),text:ring?'göbekten '+(Math.abs(a)<.6?'düz geç':y):y,n})}
      const L=Math.abs(q.s1-q.s0),m=Math.max(1,Math.ceil(L/DS));for(let j=i?1:0;j<=m;j++){const o=this.at(q.e.i0*DS+Math.min(q.e.len-.01,lerp(q.s0,q.s1,j/m)),{});pts.push({x:o.x,z:o.z,u:len+L*j/m})}len+=L});
    return{len,pts,turns,rev:segs.length?Math.cos((from.h||0)-(ha+(segs[0].s1>=segs[0].s0?0:Math.PI)))<-.3:false,end:B}}
}
