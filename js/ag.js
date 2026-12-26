// Oyuncular arası bağlantı (PeerJS / WebRTC). Yıldız düzeni: herkes yalnız odayı kurana bağlanır, o da iletir.
// Başka bir bağlantı yöntemine geçilirse yalnız bu dosya değişir: kur, katil, yolla, kes; gelen, geldi, gitti, koptu.
const ON='lwh-',ABC='ABCDEFGHJKLMNPRSTUVYZ23456789'; // karışan harfler yok: I O Q W X 0 1
export const kodYap=()=>[...crypto.getRandomValues(new Uint32Array(5))].map(n=>ABC[n%ABC.length]).join('');
export const kodOk=s=>{const t=String(s??'').toUpperCase().replace(/İ/g,'I').replace(/[^A-Z0-9]/g,'');return t.length===5&&[...t].every(c=>ABC.includes(c))?t:null};
let lib;const yukle=()=>lib||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/peerjs.min.js';s.onload=()=>ok(window.Peer);s.onerror=()=>{lib=null;no(Error('ag'))};document.head.append(s)});
export class Ag{
  constructor(){this.hat=new Map();this.gelen=this.geldi=this.gitti=this.koptu=()=>{}}
  async ac(id){const P=await yukle();if(this.kesik)throw Error('kesik');return new Promise((ok,no)=>{this.vazgec=()=>no(Error('kesik'));const p=this.p=new P(id,window.PEER_OPT||{}),t=setTimeout(()=>no(Error('zaman')),15000);let rd=3000;
    const baglan=()=>{if(this.rt||p.destroyed||!p.disconnected)return;this.rt=setTimeout(()=>{this.rt=0;if(!p.destroyed&&p.disconnected)try{p.reconnect()}catch{}},rd);rd=Math.min(20000,rd*1.6)};
    p.on('open',()=>{clearTimeout(t);clearTimeout(this.rt);this.rt=0;rd=3000;ok(p)});
    p.on('error',e=>{clearTimeout(t);this.hata?.(e.type);if(p.disconnected&&!p.destroyed)baglan();no(Error(e.type))});
    // tanıştırma sunucusuyla bağ koparsa süren oyun etkilenmez; yeni gelenler için yeniden bağlanılır
    p.on('disconnected',baglan)})}
  tak(c,k){c.on('data',m=>this.gelen(k,m));let b=false;const bit=()=>{if(b)return;b=true;this.hat.delete(k);this.gitti(k)};c.on('close',bit);c.on('error',e=>{if(e.type!=='message-too-big')bit()})}
  async kur(kod){const p=await this.ac(ON+kod);let n=0;p.on('connection',c=>c.on('open',()=>{if(this.hat.size>=8)return c.close();const k=++n;this.hat.set(k,c);this.tak(c,k);this.geldi(k)}))}
  async katil(kod){const p=await this.ac(undefined);await new Promise((ok,no)=>{let done=false;const bit=f=>x=>{if(done)return;done=true;clearTimeout(t);this.hata=null;f(x)};this.vazgec=bit(()=>no(Error('kesik')));const t=setTimeout(bit(()=>no(Error('zaman'))),15000);this.hata=bit(e=>no(Error(e)));const c=p.connect(ON+kod,{serialization:'json',reliable:true});c.on('error',bit(e=>no(Error(e?.type||'ag'))));c.on('close',bit(()=>no(Error('kapandi'))));c.on('open',bit(()=>{this.hat.set(0,c);this.tak(c,0);ok()}))})}
  // haric: bu hatta gönderme
  yolla(m,k=null,haric=null){for(const[i,c]of this.hat)if((k===null||i===k)&&i!==haric&&c.open)try{c.send(m)}catch{}}
  at(k){const c=this.hat.get(k);setTimeout(()=>c?.close(),400)}
  kes(){this.kesik=true;clearTimeout(this.rt);this.vazgec?.();this.p?.destroy();this.hat.clear()}
}
