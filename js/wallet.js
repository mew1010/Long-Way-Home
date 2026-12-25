// Cepteki para. Fiyatlar TL; ceza yüzünden eksiye düşebilir, dibe vurunca babası para yollar (oyun kilitlenmesin)
export const PRICE={wc:10,milk:48,bread:15,simit:20,eggs:95,cheese:210,tea:165,coffee:240,sugar:42,watermelon:130,oranges:60,groceries:640,medicine:110,newspaper:20,cake:480,toy:260,flowers:220,catfood:145,blanket:390,dogfood:190,batteries:85,lightbulb:55,toolbox:890,sparetyre:1850,firewood:120,honey:350,water:30,oil:620,antifreeze:280,washer:90,bidon:640,halat:320};
export const LITRE=43.86,REPAIR=1800,FINE=2000,START=5000,tl=n=>(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('tr-TR')+' TL';
export class Wallet{
  constructor(g){this.g=g;this.tl=START;this.debt=0;this.next=0;this.t=0}
  pay(n){this.tl-=n}
  // yetmiyorsa söyler
  can(n){if(this.tl-this.debt>=n)return true;this.g.toast?.('Paran yetmiyor, cebinde '+tl(this.tl)+' var',2.5);return false}
  update(dt){this.t+=dt;if(this.tl<250&&this.t>this.next){this.next=this.t+900;const Q=this.g.quests;this.tl+=1500;Q?.say('Babam','Yol parası attım hesabına, 1.500. Yolda kalma 👍',4,{replies:['Sağ ol baba 🙏','Gerek yoktu ya','Eve gelince veririm'],b:['Lafı olmaz','Vardır bir gerek','Verirsin verirsin 😄']})}}
  save(){return{tl:this.tl,debt:this.debt,next:this.next,t:this.t}}
  load(d){if(d)Object.assign(this,d)}
}
