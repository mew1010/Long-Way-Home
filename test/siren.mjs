// siren: uzakta duyulmaz, geçince çabuk söner, tepe arkasında kısılır
import assert from 'node:assert';import {siren} from '../js/audio.js';
const g=(D,on=-D,p=0,i=true)=>siren(D,on,p,i).g;
assert(g(150)===0&&g(170,-170,0,false)===0);assert(g(10)>.2&&g(60)>.03&&g(60)<.1);assert(g(80,80)===0&&g(30,30)<g(30)*.6);assert(g(60,-60,1)<g(60)*.25);assert(siren(10,-10,0,true).f>siren(100,-100,0,true).f);
console.log('siren tamam');
