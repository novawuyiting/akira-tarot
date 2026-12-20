// Test the device draft and publish confirmation lifecycle without cloud credentials.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {pictures,validate} from '../studio.js';
const source=fs.readFileSync('admin/app.js','utf8').replace(/^import .*;$/gm,'').split('boot().catch')[0];
const seedData=JSON.parse(fs.readFileSync('content/studio.json'));
const mock=()=>({
  children:[],style:{},classList:{contains:()=>false},setAttribute(){},addEventListener(){},add(){},showModal(){},close(){},
  replaceChildren(){this.children=[]},append(el){this.children.push(el)}
});
const elements={},store=new Map();
const box=vm.createContext({
  pictures,validate,seedData,Option:class{},preview:()=>{},clearTimeout,setTimeout,
  document:{querySelector:q=>elements[q]??=mock(),querySelectorAll:()=>[],createElement:mock},
  window:{addEventListener(){}},
  localStorage:{setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k),removeItem:k=>store.delete(k)}
});
const run=s=>vm.runInContext(s,box);
run(source);
run("seed=seedData; session({uid:'test1'}); draft.services[2].usd=148; save()");
assert.equal(store.size,1);
run("session(null);session({uid:'test2'})");
assert.equal(run("draft.services[2].usd"),138);
run("session({uid:'test1'});tab='services';refresh();$('#publish').onclick()");
assert.equal(run("draft.services[2].usd"),148);
assert.match(elements['#detail'].textContent,/138.*148/);
assert.equal(run('version'),0);
run("api={publish:async (u,v,body)=>({live:{version:v+1,body}})}");
await run('publish()');
assert.equal(run('version'),1);
assert.equal(store.size,0);
run("tab='about';lang='en';refresh();draft.about.heroCopy.en='Test only';save();session(null);session({uid:'test1'}, {live:{version:2,body:JSON.stringify(seed)}})");
assert.equal(run('draft.about.heroCopy.en'),seedData.about.heroCopy.en);
assert.match(elements['#modalTitle'].textContent,/官网已更新/);
assert.equal(store.size,1);
console.log('PASS: draft isolation, price summary, confirmation, mock publish and version conflict');
