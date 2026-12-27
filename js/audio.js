// Ses: kayıtlar snd/ içinde (kaynak ve karışım: tools/sounds.py). Oranlar ve eğriler Neon'un önerisi.
import {clamp,lerp,smooth} from './util.js';
const RPM=[900,1500,2300,3400,4800],CRASH={graze:['crash_graze_1','crash_graze_2'],light:['crash_light_1','crash_light_2','crash_light_3'],mid:['crash_mid_1','crash_mid_2','crash_mid_3'],heavy:['crash_heavy_1','crash_heavy_2','crash_heavy_3'],glass:['glass','glass_2'],debris:['debris_1','debris_2','debris_3'],rail:['crash_rail_1','crash_rail_2'],wall:['crash_wall_1','crash_wall_2'],tree:['crash_tree_1','crash_tree_2'],sign:['crash_sign_1','crash_sign_2'],cone:['crash_cone_1','crash_cone_2']};
// çarpışma katmanları ve süzgeçleri: hıza göre sürekli karışım, malzemeye göre tını, kabin içinde boğuk ve tok
export function crashMix(dv,D=0,mat='metal',ins=false){
  if(!(dv>=.5))return null;
  const m=mat in CRASH||mat==='metal'||mat==='light'?mat:'metal';
  const a=(1/(1+Math.max(0,D-3)/28))*clamp(1-Math.max(0,D-18)/210);
  if(a<.01)return null;
  const p=smooth(.5,17,dv),cab=!!ins&&D<6,extMul=ins&&D>=6?.72:1;
  const distLp=D<=10?0:lerp(14000,650,clamp((D-10)/160));
  const lp=cab?lerp(1300,2250,p):ins?(distLp?Math.min(distLp,1900):1900):distLp;
  const shelf=cab?lerp(3.4,5.2,p):0,lp2=ins?(distLp?Math.min(distLp,1850):1850):distLp;
  const rate=lerp(1.04,.93,p),layers=[];
  if(m==='cone'||m==='sign'||m==='light'){
    const pv=lerp(.38,.80,smooth(.5,9,dv)**.75)*a*extMul;
    if(m==='cone'){
      layers.push({k:'cone',g:pv*.90,d:0,lp,shelf,r:rate});
      const wl=pv*.24*smooth(1.2,6,dv);if(wl>.015)layers.push({k:'light',g:wl,d:0,lp,shelf,r:rate*1.06});
    }else{
      layers.push({k:'sign',g:pv*.86,d:0,lp,shelf,r:rate});
      const wl=pv*.32*smooth(1,5.5,dv);if(wl>.015)layers.push({k:'light',g:wl,d:0,lp,shelf,r:rate*1.04});
      const wg=pv*.20*smooth(.8,4,dv);if(wg>.015)layers.push({k:'graze',g:wg,d:0,lp,shelf:0,r:rate});
      const wd=pv*.28*smooth(3.5,10,dv)*(cab?.68:1);if(wd>.015)layers.push({k:'debris',g:wd,d:.16,lp:lp2,shelf:0,r:rate});
    }
    return{mat:m,prop:true,vol:pv,lp,shelf,layers};
  }
  const vol=lerp(.18,.86,smooth(.5,16.5,dv)**.62)*a*extMul;
  const wGraze=lerp(.85,1,smooth(.5,1.5,dv))*(1-.78*smooth(3,9.5,dv))*(m==='wall'?.48:m==='tree'?.42:.75);
  const wLight=lerp(.32,1,smooth(.5,2.2,dv))*(1-.68*smooth(5.5,13.5,dv))*(m==='metal'?.95:.66);
  const wMid=smooth(2.4,8.2,dv)*(1-.42*smooth(14,22,dv))*(m==='metal'?1.05:m==='rail'?.72:m==='wall'?.54:.50);
  const wHeavy=smooth(7,17.5,dv)*(m==='metal'?1.08:m==='wall'?.78:m==='rail'?.80:.74);
  const wMat=m==='rail'||m==='wall'||m==='tree'?lerp(.35,1,smooth(.5,5.2,dv))*(m==='rail'?1.06:m==='wall'?1.24:1.28):0;
  const norm=vol/Math.hypot(wGraze,wLight,wMid,wHeavy,wMat,1e-6);
  const add=(k,w,d=0,flp=lp,fsh=shelf,rMul=1)=>{const g=w*norm;if(g>.014)layers.push({k,g,d,lp:flp,shelf:fsh,r:rate*rMul})};
  add('graze',wGraze,0,lp,0,1.03);
  add('light',wLight,0,lp,shelf,1.02);
  add('mid',wMid,0,m==='wall'&&!cab?(lp?Math.min(lp,3400):3400):lp,shelf,1);
  add('heavy',wHeavy,0,lp,shelf,.98);
  if(wMat>0)add(m,wMat,0,lp,m==='wall'||m==='tree'?shelf*1.1:shelf,1);
  const gGlass=smooth(7.2,15,dv)*.64*vol*(cab?.70:1);
  if(gGlass>.014)layers.push({k:'glass',g:gGlass,d:.045,lp:lp2,shelf:0,r:1});
  const gDeb=smooth(4,12.5,dv)*.54*vol*(cab?.66:1);
  if(gDeb>.014)layers.push({k:'debris',g:gDeb,d:.18,lp:lp2,shelf:0,r:1});
  return{mat:m,prop:false,vol,lp,shelf,layers};
}
// siren düzeyi ve süzgeci. on: aracın bizi geçtiği yol (m; sirenin arkası bize dönünce çabuk söner), perde: 0..1 araya tepe girdi
export function siren(D,on,perde,ins){D*=lerp(1,2,smooth(0,25,on||0));const x=clamp(D/(ins?130:170));return{g:(ins?.35:.6)*(1-x)**2/(1+D/45)*(1-.8*(perde||0)),f:(ins?1800:7000)*(ins?.28:.17)**x*(1-.5*(perde||0))}}
export class Audio{
  constructor(){this.vol=.7;this.music=.4;this.radio=true;this.c=null;this.b={};this.l={};this.len={};this.want={};this.load=0;this.last=-1;this.lastDv=0;this.lastProp=-1;this.ins=false;this.prev={};this.muted=false;this.m=matchMedia('(pointer:coarse)').matches?.68:1;
    this.files=fetch('snd/list.json').then(r=>r.json()).then(L=>Promise.all(Object.keys(L).map(k=>fetch(`snd/${k}.mp3`).then(r=>r.arrayBuffer()).then(b=>[k,L[k],b]).catch(()=>null)))).then(l=>l.filter(Boolean)).catch(()=>[])}
  start(){if(this.c){this.c.resume();return}try{const C=window.AudioContext||window.webkitAudioContext,c=this.c=new C(),G=(v,to)=>{const g=c.createGain();g.gain.value=v;if(to)g.connect(to);return g},F=(t,f,q,g=0)=>{const b=c.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.gain.value=g;return b};
    this.out=G(this.vol);const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;// ikinci sıkıştırıcı tepe sınırlayıcı: kaza+korna+motor üst üste binince kırpılmasın
    const lim=c.createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;this.out.connect(cp).connect(lim).connect(G(.84)).connect(c.destination);this.world=G(1,this.out);
    const nb=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    // tünel yankısı: üretilmiş darbe yanıtı
    const ir=c.createBuffer(2,c.sampleRate*1.6,c.sampleRate);for(let h=0;h<2;h++){const a=ir.getChannelData(h);let y=0;for(let i=0;i<a.length;i++){const t=i/c.sampleRate;y+=((Math.random()*2-1)-y)*.35;a[i]=y*Math.exp(-t*4.2)*(t<.03?t/.03:1)}}const rv=c.createConvolver();rv.buffer=ir;this.wetG=G(.05);this.world.connect(rv).connect(this.wetG).connect(this.out);
    // motor yolu; telefonda temel ton duyulmadığı için üst harmonikler paralel kolda çoğaltılır
    this.eb=G(1);this.lp=F('lowpass',900,.5);this.eg=G(0,this.world);const hp=F('highpass',38,.6),pk=F('peaking',280,1.1,this.m<1?4:0);this.eb.connect(this.lp).connect(hp).connect(pk).connect(this.eg);
    if(pk.gain.value){const ws=c.createWaveShaper(),cv=new Float32Array(513);for(let i=0;i<513;i++){const x=i/256-1;cv[i]=x+.25*x*x}ws.curve=cv;const a=F('highpass',120,.7),b=F('bandpass',620,.7);this.eb.connect(a).connect(ws).connect(b).connect(G(.22,this.eg))}
    this.mg=G(this.music,this.out);this.mf=F('lowpass',2400,.7);const dl=c.createDelay(1),fb=G(.3);dl.delayTime.value=.42;this.mf.connect(this.mg);this.mf.connect(dl);dl.connect(fb).connect(dl);fb.connect(this.mg);this.next=c.currentTime+.2;this.bar=0;
    this.files.then(l=>l.forEach(([k,len,ab])=>{this.len[k]=len;c.decodeAudioData(ab,b=>{this.b[k]=b;if(len)this.loop(k,len,/^(on|off)_/.test(k)?this.eb:this.world)},()=>{})}))}catch(e){this.c=null}}
  loop(k,len,to){const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),x=.06;s.buffer=this.b[k];s.loop=true;s.loopStart=x;s.loopEnd=x+len;f.type='lowpass';f.frequency.value=16000;g.gain.value=0;s.connect(f).connect(g).connect(to);s.start(0,x+Math.random()*len);this.l[k]={r:s.playbackRate,g:g.gain,f:f.frequency};if(this.want[k])this.on(k,this.want[k])}
  set(v,m){this.vol=v;this.music=m;if(this.c){this.out.gain.value=v;this.mg.gain.value=this.muted?0:m}}
  to(p,v,k=.06){p.setTargetAtTime(v,this.c.currentTime,k)}
  lv(k,g,r=1,f=0,t=.08){const l=this.l[k];if(!l)return;this.to(l.g,g,t);this.to(l.r,r,.05);if(f)this.to(l.f,f)}
  // tezgâh döngüleri: on('compressor') açar, on('compressor',0) kapatır (air_hiss, pour da böyle)
  on(k,v=1){this.want[k]=+v;if(this.c)this.lv(k,+v,1,0,v?.05:.09)}
  mute(b){this.muted=!!b;if(this.c){this.to(this.world.gain,b?0:1,.15);this.to(this.mg.gain,b?0:this.music,.15)}}
  play(k,v=1,dur=0,rate=0,lp=0){const b=this.b[k];if(!this.c||!b||v<.01)return;const c=this.c,s=c.createBufferSource(),g=c.createGain(),t=c.currentTime,len=this.len[k]||0;s.buffer=b;s.playbackRate.value=rate||.92+Math.random()*.16;
    if(!lp&&k==='kerb'&&this.ins)lp=1650;
    let n=s;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n=s.connect(f)}n.connect(g).connect(this.world);
    if(len>0){const x=.06,d=dur||Math.min(len,1.8);s.loop=true;s.loopStart=x;s.loopEnd=x+len;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);s.start(t,x+(dur?Math.random()*len*.5:0));g.gain.setTargetAtTime(0,t+d,.1);s.stop(t+d+.65)}
    else{g.gain.value=v;s.start(t);if(dur){s.loop=true;g.gain.setTargetAtTime(0,t+dur,.12);s.stop(t+dur+.7)}}}
  pick(k){const l=CRASH[k];if(!l||l.length<2)return l?l[0]:k;let i=Math.floor(Math.random()*l.length);if(i===this.prev[k])i=(i+1+Math.floor(Math.random()*(l.length-1)))%l.length;return l[this.prev[k]=i]}
  hit(k,v,{rate=1,lp=0,shelf=0,delay=0}={}){const b=this.b[k];if(!this.c||!b||v<.01)return;const c=this.c,s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+Math.max(0,delay);s.buffer=b;s.playbackRate.value=clamp(rate,.65,1.5);
    let n=s;if(shelf>0){const sh=c.createBiquadFilter();sh.type='lowshelf';sh.frequency.value=150;sh.gain.value=shelf;n=n.connect(sh)}
    if(lp>0){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.65;n=n.connect(f)}
    g.gain.value=clamp(v,0,.95);n.connect(g).connect(this.world);s.start(t)}
  update(car,o){if(!this.c)return;const c=this.c,t=c.currentTime,dt=o.dt||.016,on=car.hp>0&&car.fuel>0,ins=this.ins=!!(o.inside&&!o.out),v=car.v,q=t*6.283,D=Math.max(0,(o.D||0)-1.5),far=o.out?.9*1.5/(1.5+.85*D)*clamp((58.5-D)/15):1;
    // rölanti canlılığı: yavaş gezinti + mikro titreme; devir arttıkça kaybolur
    const idle=1-clamp((car.rpm-900)/1600),wob=1+idle*(.014*Math.sin(q*.7)+.004*Math.sin(q*4.1+1)),amp=1+idle*.055*Math.sin(q*1.7),rpm=Math.max(500,car.rpm*wob),thr=o.out?.3:car.shift>0?.12:car.thr;
    this.load+=(thr-this.load)*(1-Math.exp(-18*dt));const ld=clamp(this.load),i=clamp(RPM.findIndex(r=>r>rpm)-1,0,3),j=rpm>=RPM[4]?3:i,x=clamp(Math.log(rpm/RPM[j])/Math.log(RPM[j+1]/RPM[j]));
    RPM.forEach((r,k)=>{const w=k===j?Math.cos(x*Math.PI/2):k===j+1?Math.sin(x*Math.PI/2):0,R=clamp(rpm/r,.6,1.45);this.lv('on_'+r,w*Math.sqrt(ld),R,0,.03);this.lv('off_'+r,w*Math.sqrt(1-ld)*.62,R,0,.03)});
    this.to(this.eg.gain,on?lerp(.42,.62,ld)*lerp(.75,1.1,clamp(rpm/5500))*amp*(car.shift>0?.6:1)*(ins?.85:1)*far:0,.045);this.to(this.lp.frequency,lerp(lerp(1000,1900,clamp(rpm/5000)),lerp(2500,4200,clamp(rpm/5000)),ld)*(ins?.64:1));if(o.out)this.to(this.lp.frequency,350+5150*Math.exp(-.08*D));
    const m=this.m,sp=clamp(v/50)**1.6,S=clamp(car.slip);
    this.lv('wind',sp*.3*m*(ins?.7:1),.8+sp*.5,350+v*32);const dirt=Math.max(car.off?1:0,o.dirt||0),cob=o.cob||0,snow=o.snow||0;this.lv('roll',(1-dirt)*(1-cob*.6)*clamp(v/30)*.34*(1+o.wet*.4),.75+clamp(v/40)*.5,400+v*45);this.lv('gravel',dirt*clamp(v/12)**.8*.62,.78+clamp(v/25)*.42,700+v*75);this.lv('cobble',cob*clamp(v/9)**.8*.5,.45+clamp(v/16)*.85,900+v*70);
    // karda ve toprak yolda kuru asfalt ciyaklaması çalmaz
    this.lv('skid',car.off?0:S*S*.34*(1-o.wet*.6)*(1-dirt)*(1-snow*.85),.9+S*.15,0,.04);this.lv('scrape',o.scrape*(ins?.36:.48),.85+o.scrape*.4,ins?1350+o.scrape*850:5500+o.scrape*6500,.05);
    // derz: köprü tabliyesinde 8 m'de bir, yıpranmış asfaltta seyrek; ön ve arka aks ayrı vurur
    if(o.derz&&v>3&&(this.dz=(this.dz||0)+v*dt)>o.derz){this.dz=0;const g=clamp(v/28)*.2*m*(o.out?.4:1);for(const w of[0,2.55/v])this.hit('tock',g,{rate:.65,lp:ins?260:520,delay:w})}
    // TIR yandan geçerken rüzgârı vurur
    if((o.rel||0)>.42&&!this.tw&&v>9){this.tw=true;this.burst(ins?190:420,.75,.34*m*o.rel)}else if((o.rel||0)<.1)this.tw=false;
    // bozuk yolda kabin gıcırdar
    if(ins&&v>3&&(dirt>.3||cob>.3)&&Math.random()<dt*1.6)this.hit('belt',.05+Math.random()*.05,{rate:.65+Math.random()*.5,lp:1500});
    const A=(o.tun?.05:1)*(ins?.5:1)*m;this.lv('rain',o.rain*(o.tun?.02:.3)*(ins?1:.7),1,ins?2600:9000,.4);
    // kuşlar arada bir öter: 8-14 sn ses, 40-100 sn sessizlik; araba hızlandıkça duyulmaz
    if(t>(this.birdT??t+5)||this.birdT===undefined){this.bird=this.birdT!==undefined&&!this.bird;this.birdT=t+(this.bird?8+Math.random()*6:this.birdT===undefined?15+Math.random()*20:40+Math.random()*60)}
    this.lv('birds',this.bird?o.birds*(o.out?.3:.2*(1-smooth(3,14,v)))*A:0,1,0,1.4);
    // siren: D uzaklık (m), rel yaklaşma hızı (m/s, uzaklaşırken eksi)
    for(const k of['amb','fire','pol']){const s=o.siren?.k===k?o.siren:null;const q=s&&siren(s.D,s.on,s.perde,ins);this.lv('siren_'+k,q?q.g:0,s?1+clamp((s.rel||0)/340,-.12,.12):1,q?q.f:0,.25)}
    this.lv('night',o.crickets*.13*A,1,0,.8);this.lv('sea',o.sea*.34*A,1,0,.8);this.lv('town',o.town*.3*A,1,0,.8);
    this.lv('passby',o.near*.5,.9+o.near*.2);this.lv('diesel',o.truck*.6,.9+o.truck*.25);this.lv('horn',o.horn?.5:0,1,0,.012);this.lv('pump',o.pump?.3:0);
    this.to(this.wetG.gain,o.tun?.42:.05,.3);if(car.shift>0&&!this.sh)this.play('tock',.1,0,.45,170);this.sh=car.shift>0;this.band()}
  tone(f,t,d,v,type='sine',dst=this.world){if(!this.c)return;const c=this.c,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(dst);o.start(t);o.stop(t+d+.05)}
  burst(f,d,v,type='lowpass',dst=this.world,t=0){if(!this.c)return;const c=this.c,s=c.createBufferSource();t=t||c.currentTime;s.buffer=this.nb;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;const g=c.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(b).connect(g).connect(dst);s.start(t,Math.random());s.stop(t+d)}
  tick(hi){this.play(hi?'tick':'tock',.35,0,1)}
  // dv: darbe hızı m/s, D: dinleyene uzaklık, mat: metal|rail|wall|tree|sign|cone|light
  crash(dv,D=0,mat='metal'){if(!this.c||dv<.5)return;const plan=crashMix(dv,D,mat,this.ins);if(!plan)return;
    const t=this.c.currentTime;
    if(plan.prop){if(t-this.lastProp<.055)return;this.lastProp=t}
    else{const dt=t-this.last;if(dt<.11&&!(dt>=.045&&dv>this.lastDv*1.6))return;this.last=t;this.lastDv=dv}
    const rJit=.94+Math.random()*.12,gJit=.93+Math.random()*.14;
    for(const l of plan.layers){const d=l.d>0?l.d*(.82+Math.random()*.36):0;
      this.hit(this.pick(l.k),l.g*gJit,{rate:l.r*rJit*(.97+Math.random()*.06),lp:l.lp,shelf:l.shelf,delay:d})}}
  horn(D,heavy){this.play(heavy?'horn_truck':'horn',.5*clamp(1-D/180)**1.5,.25+Math.random()*.7,1,D>40?2500:0)}
  chime(up=1){if(!this.c)return;const t=this.c.currentTime;[523,659,784].forEach((f,i)=>this.tone(up?f:f*(1-i*.12),t+i*.11,.5,.1))}
  band(){ // araba radyosu: yavaş, sakin akor döngüsü
    const c=this.c;if(this.muted||!this.radio||this.music<=0){this.next=Math.max(this.next,c.currentTime+.1);return}while(this.next<c.currentTime+.6){if(this.next<c.currentTime)this.next=c.currentTime+.05;
      const B=60/76,t=this.next,ch=[[45,60,64,67,71],[41,57,60,64,67],[48,55,59,64,67],[43,59,62,65,69],[45,60,64,67,72],[50,57,60,65,69],[43,59,62,65,71],[48,55,60,64,71]][this.bar%8],F=m=>440*2**((m-69)/12),S=(this.bar*7919)%97;
      ch.slice(1).forEach((m,i)=>{this.tone(F(m),t+i*.025,B*3.6,.05,'triangle',this.mf);this.tone(F(m)*2,t+i*.025,B*1.6,.012,'sine',this.mf)});this.tone(F(ch[0]-12+12),t,B*1.6,.15,'sine',this.mf);this.tone(F(ch[0]),t+B*2.5,B*1.2,.11,'sine',this.mf);
      for(let k=0;k<4;k++){if(k%2===0){this.tone(k?52:55,t+B*k,.22,.2,'sine',this.mf)}else this.burst(1600,.13,.05,'bandpass',this.mf,t+B*k);for(const h of[0,.55])this.burst(7000,.04,.014,'highpass',this.mf,t+B*(k+h))}
      if(this.bar%16>3)[1,2.55,3].forEach((b,i)=>{if((S+i*5)%3)this.tone(F(ch[1+(S+i)%4]+12),t+B*b,B*1.4,.035,'triangle',this.mf)});this.next+=B*4;this.bar++}}
}
