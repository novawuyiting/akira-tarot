import {pages,render} from '../studio.js';
const frame=document.querySelector('iframe'), box=document.querySelector('#viewbox');
const panel=document.querySelector('#preview'), expand=document.querySelector('#expand');
const cache=new Map();
const labels=fetch('labels.json').then(r=>r.json());
let width=390,serial=0,last='',current;
const base=new URL('../',location.href).href;
function size(){
  if(!box.clientWidth)return;
  const scale=Math.min(box.clientWidth/width,1);
  Object.assign(frame.style,{width:width+'px',height:Math.ceil(box.clientHeight/scale)+'px',transform:'scale('+scale+')',left:(box.clientWidth-width*scale)/2+'px'});
}
new ResizeObserver(size).observe(box);
function align(){
  if(!current||!frame.contentDocument?.body)return;
  const anchor=current.tab==='services'?'.service-grid':current.anchor;
  if(!anchor){frame.contentWindow.scrollTo(0,0);return}
  const el=frame.contentDocument.querySelector(anchor);
  if(el)frame.contentWindow.scrollTo({top:el.getBoundingClientRect().top+frame.contentWindow.scrollY-82,behavior:'instant'});
}
function resize(w){
  width=w;
  for(const b of document.querySelectorAll('[data-width]'))b.setAttribute('aria-pressed',b.dataset.width==w);
  size();requestAnimationFrame(align);
}
for(const b of document.querySelectorAll('[data-width]'))b.onclick=()=>resize(+b.dataset.width);
resize(390);
function toggle(){
  const full=panel.classList.toggle('full');
  document.body.style.overflow=full?'hidden':'';
  expand.textContent=full?'关闭':'放大';
  size();requestAnimationFrame(align);
}
expand.onclick=toggle;
document.querySelector('#mobilePreview').onclick=toggle;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('full'))toggle()});
async function template(page,lang){
  const key=page+lang;
  if(cache.has(key))return cache.get(key);
  const raw=await (await fetch('../'+pages[page])).text();
  // Strip all active content before mounting an inert same-origin preview.
  const doc=new DOMParser().parseFromString(raw.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''),'text/html');
  doc.querySelectorAll('link[rel=preload],iframe,audio,video').forEach(n=>n.remove());
  const baseTag=doc.createElement('base');baseTag.href=base;doc.head.prepend(baseTag);
  const style=doc.createElement('style');style.textContent='html{scroll-behavior:auto!important}body{overflow-wrap:anywhere}a,button,input,select,textarea{pointer-events:none!important}';doc.head.append(style);
  doc.documentElement.lang=lang==='en'?'en':'zh-CN';
  const dictionary=await labels;
  for(const n of doc.querySelectorAll('[data-i18n]')){
    const t=dictionary[page][n.dataset.i18n]?.[lang];if(t)n.textContent=t;
  }
  doc.querySelectorAll('a').forEach(n=>n.removeAttribute('href'));
  for(const n of doc.querySelectorAll('[data-lang]'))n.classList.toggle('active',n.dataset.lang===lang);
  const html='<!doctype html>'+doc.documentElement.outerHTML;
  cache.set(key,html);return html;
}
export async function preview(state){
  const id=++serial;
  const {page,lang,data,tab,anchor}=state;
  const changed=last!==page+lang||current?.tab!==tab||current?.anchor!==anchor;
  current=state;
  const caption=document.querySelector('#caption');
  caption.textContent='预览仅展示排版，按钮不可点击';
  function paint(){
    if(id!==serial)return;
    render(frame.contentDocument,page,lang,data,base);
    if(changed)requestAnimationFrame(align);
  }
  try{
    if(last===page+lang&&frame.contentDocument?.querySelector('main'))return paint();
    last='';
    const html=await template(page,lang);
    if(id!==serial)return;
    frame.onload=()=>{last=page+lang;size();paint();align()};
    frame.srcdoc=html;
  }catch{caption.textContent='预览暂不可用，请刷新重试'}
}
