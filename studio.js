// The public renderer and the isolated admin preview share the same data contract.
export const pages = {home:'index.html',career:'career-tarot-reading.html',love:'love-tarot-reading.html',yesno:'yes-or-no-tarot-reading.html',about:'about.html'};
export const pictures = {banner:'assets/banner-cat-tarot.jpg',portrait:'assets/yoyo-profile.jpg'};
export function validate(d,seed) {
  const fail=m=>{throw Error(m)};
  const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n;
  for (const block of ['home','about']) {
    for (const k of Object.keys(seed[block])) for (const lang of ['zh','en']) {
      if (!text(d[block]?.[k]?.[lang],600)) fail((block==='home'?'首页':'关于')+'有未填写或过长的'+(lang==='zh'?'中文':'英文')+'内容');
    }
  }
  for (const name of Object.keys(pictures)) {
    const data=d.images?.[name];
    if (data!=='' && (typeof data!=='string'||data.length>355000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(data))) fail('请重新选择图片');
  }
  if (!Array.isArray(d.services)||d.services.length>12||!d.services.some(s=>s.live)) fail('请至少保留一个上架的服务，最多可设置 12 项');
  const ids=new Set(), lengths=new Set();
  for(const s of d.services){
    if(!/^reading[a-z0-9]{1,24}$/.test(s.id)||ids.has(s.id)||typeof s.live!=='boolean') fail('服务编号有误');
    ids.add(s.id);
    if(!Number.isInteger(s.minutes)||s.minutes<1||s.minutes>1440) fail('时长应为 1 到 1440 的整数');
    if(s.live && lengths.has(s.minutes)) fail('已上架的咨询时长不能重复');
    if(s.live) lengths.add(s.minutes);
    for(const p of [s.usd,s.cny]) if(!Number.isFinite(p)||p<=0||p>999999||Number(p.toFixed(2))!==p) fail('价格应大于 0，最多两位小数，上限 999999');
    for(const page of ['home','love','career','yesno']) for(const lang of ['zh','en']){
      const copy=s.copy?.[page]?.[lang];
      if(typeof copy!=='string'||(!copy.trim()&&page==='home')||copy.length>450||copy.split('\n').length>5) fail(s.minutes+' 分钟服务需要中英文简介，每种最多 5 行');
    }
  }
  return d;
}
export const active=d=>d.services.filter(s=>s.live).sort((a,b)=>a.minutes-b.minutes);
export function render(doc,page,lang,d,base=''){
  const zh=lang==='zh', one=sel=>doc.querySelector(sel);
  function set(k,v){doc.querySelectorAll('[data-i18n]').forEach(n=>{if(n.dataset.i18n===k)n.textContent=v})}
  if(page==='home'||page==='about'){
    for (const [key,v] of Object.entries(d[page])) if(/^[a-zA-Z]+$/.test(key)&&typeof v?.[lang]==='string')set(key,v[lang]);
    for(const [name,sel] of Object.entries({banner:'.hero-photo-card img',portrait:'.profile-panel img, .feature-explore-card img'})){
      const img=one(sel);
      if(img)img.src=d.images[name]||base+pictures[name];
    }
  }
  if(page==='about')return;
  const list=active(d);
  set('quickTime',list.map(s=>s.minutes).join(' / ')+(zh?'分钟':' min'));
  if(page==='yesno'&&(!list.some(s=>s.minutes===30)||!list.some(s=>s.minutes===60))){
    set('approachThree',zh?'如果涉及复杂关系、长期职业规划或多方选择，可以根据问题深度选择咨询时长。':'For complex relationships, career plans or multiple choices, choose a session that fits the depth of your question.');
  }
  const grid=one('.service-grid');
  const node=(tag,txt,cls)=>{
    const el=doc.createElement(tag);if(txt)el.textContent=txt;if(cls)el.className=cls;return el;
  };
  const titles={
    home:d.home.serviceType[lang],career:zh?'事业塔罗咨询':'Career tarot consultation',
    love:zh?'感情塔罗咨询':'Love tarot consultation',yesno:zh?'是或否塔罗咨询':'Yes or no tarot'
  };
  grid.replaceChildren(...list.map(s=>{
    const card=node('article',null,'service-card'+(s.id==='reading30'?' featured':''));
    const info=node('ul');
    const lines=s.copy[page][lang].trim()||s.copy.home[lang];
    for(const line of lines.split('\n')) if(line.trim())info.append(node('li',line.trim()));
    const book=node('a',zh?'预约':'Book','button card-button');
    book.href=page==='home'?'#booking':'index.html?session='+s.id+'#booking';
    book.dataset.serviceKey=s.id;
    card.append(node('p',titles[page]),node('h3',s.minutes+(zh?'分钟':' minutes')),node('span','¥'+s.cny+' / $'+s.usd),info,book);
    return card;
  }));
}
