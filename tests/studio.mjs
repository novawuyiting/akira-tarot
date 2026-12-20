import assert from "node:assert/strict";
import fs from 'node:fs';
import {active,validate,render,pages} from '../studio.js';
const seed=JSON.parse(fs.readFileSync('content/studio.json','utf8'));
const data=structuredClone(seed);
const check=()=>validate(data,seed);
function element(tag){
 return {tag,children:[],dataset:{},append(...kids){this.children.push(...kids)},replaceChildren(...kids){this.children=kids}};
}
function run(d,lang,page){
 const nodes={};
 const doc={createElement:element,querySelector(k){return nodes[k]??=element(k)},querySelectorAll(k){return ['heroCopy','approachThree','quickTime'].map(m=>nodes[m]??={dataset:{i18n:m}})}};
 render(doc,page,lang,d);
 return nodes;
}
assert.deepEqual(active(check()).map(s=>s.usd),[45,68,138]);
for(const page of Object.keys(pages))for(const lang of ['zh','en']){
 const before=run(seed,lang,page);
 if(page==='about'){assert.equal(before.heroCopy.textContent,seed.about.heroCopy[lang]);continue}
 assert.equal(before['.service-grid'].children[2].children[2].textContent,'¥888 / $138');
 data.services[2].usd=153;
 const after=run(check(),lang,page);
 assert.equal(after['.service-grid'].children[2].children[2].textContent,'¥888 / $153');
 data.services[2].minutes=75;data.services[1].live=false;
 const off=run(check(),lang,page);
 assert.equal(off['.service-grid'].children.length,2);
 assert.equal(off['.service-grid'].children[1].children[1].textContent,lang==='zh'?'75分钟':'75 minutes');
 assert.equal(off.quickTime.textContent,lang==='zh'?'20 / 75分钟':'20 / 75 min');
 assert.equal(off['.service-grid'].children[1].children[3].children[0].textContent,seed.services[2].copy[page][lang].split('\n')[0]);
 data.services=structuredClone(seed.services);
}
for(const price of [NaN,-1,1.004,0,1e6]){data.services[0].cny=price;assert.throws(check)}
data.services=structuredClone(seed.services);data.services[0].minutes=30;assert.throws(check);
data.services.forEach(s=>s.live=false);assert.throws(check);
data.services=structuredClone(seed.services);data.images.portrait='javascript:abc';assert.throws(check);
data.images.portrait='';data.about.heroCopy.en='';assert.throws(check);
console.log('PASS: 5 pages x 2 languages, price, duration, hidden plans, per-topic copy, invalid values and images');
