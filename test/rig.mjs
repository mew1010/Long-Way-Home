// kabuk kesimi: parçalar yerinde ve dolu, gövdede kapı/kaput/bagaj yerinde yüzey kalmamış
import assert from 'node:assert';import {carModel} from '../js/rig.js';
const m=carModel(),box=g=>{g.computeBoundingBox();return g.boundingBox};
for(const k of['fl','fr','rl','rr','hood','trunk','sunroof'])assert(m.parts[k].ext.attributes.position.count>60,k);
assert(box(m.parts.fl.ext).min.x>.55&&box(m.parts.rr.ext).max.x<-.55);const h=box(m.parts.hood.ext);assert(h.min.z>1.01&&h.max.z<2.05&&Math.abs(h.max.x-.704)<.01);
const p=m.body.attributes.position,e=m.body.attributes.aEx,hole={fl:c=>c[0]>.8&&c[1]>.45&&c[1]<.85&&c[2]>-.2&&c[2]<.7,hood:c=>Math.abs(c[0])<.6&&c[1]>.8&&c[2]>1.15&&c[2]<1.95,trunk:c=>Math.abs(c[0])<.6&&c[1]>.86&&c[2]<-1.55&&c[2]>-2.1};
for(let i=0;i<p.count;i+=3){const c=[0,1,2].map(k=>(p.array[i*3+k]+p.array[i*3+3+k]+p.array[i*3+6+k])/3);for(const k in hole)assert(!(e.array[i]===5&&hole[k](c)),k+' '+c)}
for(const k in m.parts)for(const g of[m.parts[k].ext,m.parts[k].int])if(g)for(const v of g.attributes.position.array)assert(isFinite(v));
console.log('rig tamam');
