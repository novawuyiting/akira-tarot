import {pages,active,validate,render} from './studio.js';
import {config} from './studio-config.js';
const page=Object.keys(pages).find(k=>location.pathname.endsWith('/'+pages[k]))||'home';
const grid=document.querySelector('.service-grid');
const lang=()=>document.documentElement.lang.startsWith('zh')?'zh':'en';
async function load(){
  const r=await fetch(config.databaseURL+'/site/live.json',{cache:'no-store',signal:AbortSignal.timeout?.(9000)});
  if(!r.ok) throw Error('Could not load the published edition');
  const live=await r.json();
  if(!live)return;
  const seed=await (await fetch('content/studio.json')).json();
  const d=validate(JSON.parse(live.body),seed);
  if(page==='home'){
    const list=active(d);
    const preferred=list.find(s=>s.id==='reading30')||list[0];
    const order=[preferred,...list.filter(s=>s!==preferred)];
    sessionOrder.splice(0,sessionOrder.findIndex(k=>k==='ritual'),...order.map(s=>s.id));
    for(const s of list){
      serviceValues.zh[s.id]=s.minutes+'分钟 占卜咨询';
      serviceValues.en[s.id]=s.minutes+'-minute tarot consultation';
    }
    const key=requestedReading || sessionSelect.dataset.selectedKey;
    populateSessions(sessionOrder.includes(key)?key:preferred.id);
  }
  const paint=()=>render(document,page,lang(),d);
  paint();
  document.addEventListener('click',e=>{if(e.target.closest('.language-option'))paint()});
  grid?.addEventListener('click',e=>{
    const link=e.target.closest('[data-service-key]');
    if(!link)return;
    const key=link.dataset.serviceKey;
    if(page==='home')setSessionByKey(key);
    if(typeof trackEvent==='function')trackEvent('click_book_reading',{service_key:key});
  });
}
// Old bundled quotes must not be offered if the live price cannot be verified.
if(config.databaseURL) {
  const form=document.querySelector('#sessionSelect');
  const strip=document.querySelector('[data-i18n="quickTime"]')?.parentElement;
  const pending=value=>{
    if(grid)grid.style.visibility=value?'hidden':'';
    if(strip)strip.style.visibility=value?'hidden':'';
    if(form)form.disabled=value;
  };
  pending(true);
  load().then(()=>pending(false)).catch(()=>{
    if(!grid)return;
    const msg=document.createElement('p');
    msg.setAttribute('role','status');
    const fallback=()=>{
      msg.textContent=lang()==='zh'?'暂时无法获取最新价格，请通过微信或邮件确认。':'Prices are temporarily unavailable. Please confirm via WeChat or email.';
      if(form)form.replaceChildren(new Option(lang()==='zh'?'联系确认':'Contact Yoyo'));
    };
    grid.replaceChildren(msg);
    grid.style.visibility='';
    document.addEventListener('click',e=>{if(e.target.closest('.language-option'))fallback()});
    fallback();
  });
}
