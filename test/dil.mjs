// node test/dil.mjs — kaynaklardaki her Türkçe metnin İngilizcesi var mı, yer tutucular aynı mı
import assert from 'node:assert';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';
// Node'un içindeki ayrıştırıcı bu bayrakla açılır, ek paket gerekmez
if(!process.execArgv.includes('--expose-internals')){process.stdout.write(execFileSync(process.execPath,['--expose-internals',import.meta.filename]));process.exit()}
const {parse}=createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn');
const {cevirmen,adlar}=await import('../js/dil.js'),S=(await import('../js/en.js')).default,t=cevirmen(S),R=new URL('../',import.meta.url);
// ekrana çıkmayanlar: konsol uyarıları, eski kayıtların il listesi, Türkçe klavye, dil düğmesi
const GEC=/^(\p{Ll}{2,4}$|PostFX|RenderTarget|PMREM|Yüz dokusu|Dokular yük|Adana |Artvin |Adıyaman |Ağrı |qwerty|asdf|zxcv|Türkçe$|“|\{0\}”)/u;
const L=new Set(),TR=/[çğıöşüÇĞİÖŞÜ]|(^|\s)(ve|bir|al|var|yok|tamam|baba|anne|dede|de|da|mi|ne|bu|iyi|daha|sen|ben)(\s|$|[.,?!])/,kod=/=>|vec[234]|gl_|\bfloat\b|<svg|[aeıioöuü]\(\?|\[a/;
const ekle=s=>{s=s.trim();if(/\p{L}{2}/u.test(s)&&TR.test(s)&&!kod.test(s)&&!GEC.test(s))L.add(s)},yaprak=n=>n.type==='BinaryExpression'&&n.operator==='+'?[...yaprak(n.left),...yaprak(n.right)]:[n],yazi=n=>n.type==='Literal'&&typeof n.value==='string'||n.type==='TemplateLiteral';
function gez(n){if(!n||typeof n.type!=='string'||n.type==='ImportDeclaration')return;if(n.type==='Property'&&!n.computed)return gez(n.value);
  if(yazi(n)||n.type==='BinaryExpression'&&n.operator==='+'&&yaprak(n).some(yazi)){let k=0,s='';for(const p of yaprak(n)){if(p.type==='Literal'&&typeof p.value==='string')s+=p.value;else if(p.type==='TemplateLiteral')p.quasis.forEach((q,i)=>{s+=q.value.cooked;if(i<p.expressions.length){s+=`{${k++}}`;gez(p.expressions[i])}});else{s+=`{${k++}}`;gez(p)}}return ekle(s)}
  for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(gez);else if(v&&typeof v==='object'&&!(v instanceof RegExp))gez(v)}}
for(const f of fs.readdirSync(new URL('js',R)))if(f!=='en.js')gez(parse(fs.readFileSync(new URL('js/'+f,R),'utf8'),{ecmaVersion:'latest',sourceType:'module'}));
const H=fs.readFileSync(new URL('index.html',R),'utf8').replace(/<(script|style)[^]*?<\/\1>/g,'');for(const m of H.matchAll(/>([^<]+)<|(?:aria-label|title|placeholder|content)="([^"]+)"/g))ekle((m[1]||m[2]).replace(/&amp;/g,'&'));
const eksik=[...L].filter(s=>S[s]===undefined&&t(s)===s);assert(!eksik.length,'çevirisi yok:\n'+eksik.join('\n'));
const yer=s=>(s.match(/\{\w+\}/g)||[]).sort().join();for(const k in S){assert(S[k],'boş: '+k);assert.equal(yer(k),yer(S[k]),k)}
// çevrilmiş yazı yeniden çevrilince değişmesin ("Sis" -> "Fog" gibi)
for(const k in S)if(!k.includes('{'))assert.equal(t(S[k]),S[k],k);
// kalıplar, ad, sayı ve büyük harf
assert.equal(t('Motor yağını al'),'Take the motor oil');assert.equal(t('Günaydın Deniz. Battaniyeyle bidonu bagaja atıver, gidelim.'),'Morning, Deniz. Toss the blanket and the jerrycan in the trunk and we\'ll go.');
assert.equal(t('Eve vardın'),"You're home");assert.equal(t("Koliyi Stonebridge'deki markete bırak (1,200 ¤)"),'Drop the parcel at the market in Stonebridge (1,200 ¤)');
adlar.add('Su');assert.equal(t('Su katıldı'),'Su joined');assert.equal(t('Hello there'),'Hello there');
console.log('tamam',L.size,'metin',Object.keys(S).length,'karşılık');process.exit();
