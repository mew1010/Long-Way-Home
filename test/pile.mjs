// node test/pile.mjs — arabada kar birikir, silecek camı açar, sarsıntı/hız döker, tünelde erir
import assert from 'node:assert';import {U} from '../js/geo.js';import {Pile} from '../js/pile.js';
const car={v:0,ax:0,ay:0,road:{}},sky={cover:0,w:{snow:1},info:{temp:-1}},p=new Pile({car,sky}),u=U.uPile.value,run=(s,w)=>{for(let t=0;t<s;t+=.05)p.update(.05,w)};
run(60);const a=u.x;assert(a>.4&&a<1&&u.y>.7);run(1,true);assert(u.y<.05,'silecek');run(60);const b=u.x;p.shed(.5);assert(u.x<b*.6,'sarsıntı');run(80);const c=u.x;car.v=30;run(40);assert(u.x<c,'rüzgâr');
car.v=0;car.road.tun=true;run(120);assert(u.x<.05,'tünel');console.log('tamam');
