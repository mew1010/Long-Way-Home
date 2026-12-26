// Ses: kayıtlar snd/ içinde (kaynak ve karışım: tools/sounds.py). Oranlar ve eğriler Neon'un önerisi.
import {clamp,lerp,smooth} from './util.js';
const RPM=[900,1500,2300,3400,4800],any=(k,n)=>k+'_'+(1+Math.floor(Math.random()*n));
// siren düzeyi ve süzgeci. on: aracın bizi geçtiği yol (m; sirenin arkası bize dönünce çabuk söner), perde: 0..1 araya tepe girdi
export function siren(D,on,perde,ins){D*=lerp(1,2,smooth(0,25,on||0));const x=clamp(D/(ins?130:170));return{g:(ins?.35:.6)*(1-x)**2/(1+D/45)*(1-.8*(perde||0)),f:(ins?1800:7000)*(ins?.28:.17)**x*(1-.5*(perde||0))}}
export class Audio{
  constructor(){this.vol=.7;this.music=.4;this.radio=true;this.c=null;this.b={};this.l={};this.len={};this.want={};this.load=0;this.last=0;this.muted=false;this.m=matchMedia('(pointer:coarse)').matches?.68:1;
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
    let n=s;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n=s.connect(f)}n.connect(g).connect(this.world);
    if(len>0){const x=.06,d=dur||Math.min(len,1.8);s.loop=true;s.loopStart=x;s.loopEnd=x+len;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);s.start(t,x+(dur?Math.random()*len*.5:0));g.gain.setTargetAtTime(0,t+d,.1);s.stop(t+d+.65)}
    else{g.gain.value=v;s.start(t);if(dur){s.loop=true;g.gain.setTargetAtTime(0,t+dur,.12);s.stop(t+dur+.7)}}}
  update(car,o){if(!this.c)return;const c=this.c,t=c.currentTime,dt=o.dt||.016,on=car.hp>0&&car.fuel>0,ins=o.inside&&!o.out,v=car.v,q=t*6.283,D=Math.max(0,(o.D||0)-1.5),far=o.out?.9*1.5/(1.5+.85*D)*clamp((58.5-D)/15):1;
    // rölanti canlılığı: yavaş gezinti + mikro titreme; devir arttıkça kaybolur
    const idle=1-clamp((car.rpm-900)/1600),wob=1+idle*(.014*Math.sin(q*.7)+.004*Math.sin(q*4.1+1)),amp=1+idle*.055*Math.sin(q*1.7),rpm=Math.max(500,car.rpm*wob),thr=o.out?.3:car.shift>0?.12:car.thr;
    this.load+=(thr-this.load)*(1-Math.exp(-18*dt));const ld=clamp(this.load),i=clamp(RPM.findIndex(r=>r>rpm)-1,0,3),j=rpm>=RPM[4]?3:i,x=clamp(Math.log(rpm/RPM[j])/Math.log(RPM[j+1]/RPM[j]));
    RPM.forEach((r,k)=>{const w=k===j?Math.cos(x*Math.PI/2):k===j+1?Math.sin(x*Math.PI/2):0,R=clamp(rpm/r,.6,1.45);this.lv('on_'+r,w*Math.sqrt(ld),R,0,.03);this.lv('off_'+r,w*Math.sqrt(1-ld)*.62,R,0,.03)});
    this.to(this.eg.gain,on?lerp(.42,.62,ld)*lerp(.75,1.1,clamp(rpm/5500))*amp*(car.shift>0?.6:1)*(ins?.85:1)*far:0,.045);this.to(this.lp.frequency,lerp(lerp(1000,1900,clamp(rpm/5000)),lerp(2500,4200,clamp(rpm/5000)),ld)*(ins?.64:1));if(o.out)this.to(this.lp.frequency,350+5150*Math.exp(-.08*D));
    const m=this.m,sp=clamp(v/50)**1.6,S=clamp(car.slip);
    this.lv('wind',sp*.3*m*(ins?.7:1),.8+sp*.5,350+v*32);const dirt=Math.max(car.off?1:0,o.dirt||0),cob=o.cob||0,snow=o.snow||0;this.lv('roll',(1-dirt)*(1-cob*.6)*clamp(v/30)*.34*(1+o.wet*.4),.75+clamp(v/40)*.5,400+v*45);this.lv('gravel',dirt*clamp(v/12)**.8*.62,.78+clamp(v/25)*.42,700+v*75);this.lv('cobble',cob*clamp(v/9)**.8*.5,.45+clamp(v/16)*.85,900+v*70);
    // karda ve toprak yolda kuru asfalt ciyaklaması çalmaz
    this.lv('skid',car.off?0:S*S*.34*(1-o.wet*.6)*(1-dirt)*(1-snow*.85),.9+S*.15,0,.04);this.lv('scrape',o.scrape*.5,.85+o.scrape*.4,0,.05);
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
  // dv: darbe hızı m/s, D: dinleyene uzaklık (uzak kaza boğuk ve kısık duyulur)
  crash(dv,D=0){if(!this.c||dv<.7||this.c.currentTime-this.last<.12)return;this.last=this.c.currentTime;const a=D<8?1:clamp(1-D/220)**2*.8,lp=D<15?0:lerp(5000,700,clamp(D/160));
    if(dv<2)this.play(any('crash_light',2),.28*a,0,0,lp);else if(dv<7)this.play(any('crash_light',2),lerp(.6,.95,(dv-2)/5)*a,0,0,lp);else if(dv<15)this.play(any('crash_mid',3),lerp(1,1.25,(dv-7)/8)*a,0,0,lp);else this.play(any('crash_heavy',3),1.35*a,0,0,lp);if(dv>11&&dv<15)setTimeout(()=>this.play('glass',.5*a,0,0,lp),60)}
  horn(D,heavy){this.play(heavy?'horn_truck':'horn',.5*clamp(1-D/180)**1.5,.25+Math.random()*.7,1,D>40?2500:0)}
  chime(up=1){if(!this.c)return;const t=this.c.currentTime;[523,659,784].forEach((f,i)=>this.tone(up?f:f*(1-i*.12),t+i*.11,.5,.1))}
  band(){ // araba radyosu: yavaş, sakin akor döngüsü
    const c=this.c;if(this.muted||!this.radio||this.music<=0){this.next=Math.max(this.next,c.currentTime+.1);return}while(this.next<c.currentTime+.6){if(this.next<c.currentTime)this.next=c.currentTime+.05;
      const B=60/76,t=this.next,ch=[[45,60,64,67,71],[41,57,60,64,67],[48,55,59,64,67],[43,59,62,65,69],[45,60,64,67,72],[50,57,60,65,69],[43,59,62,65,71],[48,55,60,64,71]][this.bar%8],F=m=>440*2**((m-69)/12),S=(this.bar*7919)%97;
      ch.slice(1).forEach((m,i)=>{this.tone(F(m),t+i*.025,B*3.6,.05,'triangle',this.mf);this.tone(F(m)*2,t+i*.025,B*1.6,.012,'sine',this.mf)});this.tone(F(ch[0]-12+12),t,B*1.6,.15,'sine',this.mf);this.tone(F(ch[0]),t+B*2.5,B*1.2,.11,'sine',this.mf);
      for(let k=0;k<4;k++){if(k%2===0){this.tone(k?52:55,t+B*k,.22,.2,'sine',this.mf)}else this.burst(1600,.13,.05,'bandpass',this.mf,t+B*k);for(const h of[0,.55])this.burst(7000,.04,.014,'highpass',this.mf,t+B*(k+h))}
      if(this.bar%16>3)[1,2.55,3].forEach((b,i)=>{if((S+i*5)%3)this.tone(F(ch[1+(S+i)%4]+12),t+B*b,B*1.4,.035,'triangle',this.mf)});this.next+=B*4;this.bar++}}
}
