import {pictures,validate} from '../studio.js';
import {config} from '../studio-config.js';
import {connect} from './backend.js';
import {preview} from './preview.js';
const $=s=>document.querySelector(s);
const clone=o=>JSON.parse(JSON.stringify(o));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const titles={home:'首页',services:'服务与价格',about:'关于我'};
const topics={home:'首页',career:'事业塔罗',love:'感情塔罗',yesno:'是或否塔罗'};
const sections={
  home:[
    ['首页主图与宣传语',null,{heroEyebrow:'主标题上方的小字',heroCopy:'宣传语',heroBook:'预约按钮',heroDraw:'抽牌按钮',heroFreeReading:'免费抽牌按钮'}],
    ['首页推荐','.explore-section',{exploreEyebrow:'栏目名称',exploreTitle:'推荐标题',exploreAboutTitle:'卡片标题',exploreAboutCopy:'卡片介绍',exploreAboutCta:'详情按钮'}],
    ['咨询入口','#readings',{servicesTitle:'咨询区标题',freeReadingPromoTitle:'免费体验推荐语',serviceType:'咨询卡片小标题'}]
  ],
  about:[
    ['照片与介绍',null,{heroEyebrow:'小标题',heroTitle:'姓名与品牌',heroCopy:'个人简介',profileCaption:'照片说明'}],
    ['个人故事','.about-story',{storyTitle:'故事标题',storyCopy:'个人经历'}],
    ['我的特点','.highlight-grid',{highlightsTitle:'栏目标题',highlightOneTitle:'特点一',highlightOneCopy:'第一项说明',highlightTwoTitle:'特点二',highlightTwoCopy:'第二项说明',highlightThreeTitle:'特点三',highlightThreeCopy:'第三项说明'}],
    ['资历与背景','.bio-essay',{backgroundTitle:'背景标题',bioOne:'教育与资历',bioTwo:'经历与经验',bioThree:'个人感言'}],
    ['预约引导','.page-cta',{ctaTitle:'引导语'}]
  ]
};
let seed,user,api,base,draft,version,previous,tab='home',lang='zh',topic='home',anchor=null,timer,busy=false;
function el(tag,txt,cls,parent){
  const n=document.createElement(tag);
  if(txt!==null)n.textContent=txt;
  if(cls)n.className=cls;
  if(parent)parent.append(n);
  return n;
}
function button(label,fn,parent,cls){
  const n=el('button',label,cls,parent);n.onclick=fn;return n;
}
const note=s=>$('#notice').textContent=s;
function dialog(title,detail,actions){
  $('#modalTitle').textContent=title;$('#detail').textContent=detail;
  const row=$('#actions');row.replaceChildren();
  for(const [label,fn,style] of actions)button(label,()=>{$('#modal').close();fn()},row,style);
  $('#modal').showModal();
}
function showPreview(){
  preview({page:tab==='services'?topic:tab,lang,tab,data:draft,anchor});
}
function storageKey(){return 'akira.studio.v1.'+user.uid}
function save(){
  clearTimeout(timer);timer=null;
  if(!user)return;
  const dirty=!same(draft,base);
  try{
    if(dirty)localStorage.setItem(storageKey(),JSON.stringify({version,draft}));
    else localStorage.removeItem(storageKey());
    $('#saved').textContent=dirty?'草稿已存到本机 · 未发布':user.demo?'试用模式 · 仅本机可见':'已同步 · 第 '+version+' 版';
  }catch{$('#saved').textContent='未能保存，请检查浏览器存储空间'}
  $('#publish').disabled=!dirty||busy;
}
function changed(){
  note('');clearTimeout(timer);$('#saved').textContent='正在保存到本机…';
  timer=setTimeout(save,300);
  $('#publish').disabled=busy;showPreview();
}
function input(parent,label,obj,k,type='text',lines=0,max=600){
  const box=el('label',null,null,parent);
  el('span',label,null,box);
  const n=el(lines?'textarea':'input',null,null,box);
  if(lines)n.rows=lines;
  else n.type=type;
  if(type==='number'){n.inputMode=k==='minutes'?'numeric':'decimal';n.step=k==='minutes'?'1':'0.01';n.min=k==='minutes'?1:0.01;n.max=k==='minutes'?1440:999999}
  else n.maxLength=max;
  n.value=obj[k]??'';
  n.oninput=()=>{obj[k]=type==='number'?(n.value===''?null:Number(n.value)):n.value;changed()};
  return n;
}
async function picture(file){
  if(!file||file.size>20000000||!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type))throw Error('请选择 20 MB 以内的照片');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');
    for(const max of [1440,1200,960,760]){
      const scale=Math.min(1,max/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const jpg=canvas.toDataURL('image/jpeg',.84);
      if(jpg.startsWith('data:image/jpeg;')&&jpg.length<=355000)return jpg;
    }
    throw Error('图片太大，请换一张');
  }finally{URL.revokeObjectURL(url)}
}
function media(parent,k){
  const block=el('div',null,'media',parent);
  const img=el('img',null,null,block);img.alt=k==='banner'?'主图':'个人照片';
  img.src=draft.images[k]||'../'+pictures[k];
  const right=el('div',null,null,block);
  const picker=el('input',null,null,right);picker.type='file';picker.accept='image/*';picker.hidden=true;
  const choose=button('更换图片',()=>picker.click(),right);
  const reset=button('恢复原图',()=>{draft.images[k]='';refresh();changed()},right);
  reset.hidden=!draft.images[k];
  el('p',k==='banner'?'建议竖图 4∶5，上传后会自动压缩。':'这张照片也会显示在首页推荐中。','muted',right);
  picker.onchange=async()=>{
    if(!picker.files.length)return;
    choose.disabled=true;choose.textContent='处理中…';
    const owner=draft;
    try{
      const result=await picture(picker.files[0]);
      if(draft===owner&&user){draft.images[k]=result;refresh();changed()}
    }catch{dialog('图片未更换','请使用 20 MB 以内、浏览器可读取的 JPG、PNG 或 WebP 图片。',[])}
    finally{choose.disabled=false;choose.textContent='更换图片';picker.value=''}
  };
}
function content(){
  for(const [i,[title,selector,fields]] of sections[tab].entries()){
    const box=el('div',null,'panel',$('#fields'));
    el('h2',title,null,box);
    if(!i)media(box,tab==='home'?'banner':'portrait');
    for(const [key,label] of Object.entries(fields)){
      const long=/Copy|^bio|PromoTitle/.test(key);
      const n=input(box,label,draft[tab][key],lang,'text',long?(lang==='en'?4:3):0);
      n.onfocus=()=>{anchor=selector;showPreview()};
    }
  }
}
function services(){
  const root=$('#fields'), intro=el('div',null,'panel',root);
  el('h2','咨询档位',null,intro);
  el('p','价格、时长和上架状态同步到全部四个页面。不同页面可分别填写介绍。','muted',intro);
  const select=el('select',null,null,intro);select.setAttribute('aria-label','编辑介绍的页面');
  for(const [k,v] of Object.entries(topics))select.add(new Option(v+' · 服务说明',k));
  select.value=topic;select.onchange=()=>{topic=select.value;refresh()};
  draft.services.forEach((s,i)=>{
    const card=el('div',null,s.live?'panel':'panel off',root);
    const title=el('div',null,'row',card);
    const name=el('h2',s.minutes+' 分钟',null,title);
    const toggle=el('label',null,'switch',title);
    const check=el('input',null,null,toggle);check.setAttribute('aria-label',s.minutes+' 分钟上架');check.type='checkbox';check.checked=s.live;
    el('span',s.live?'已上架':'已下架',null,toggle);
    check.onchange=()=>{s.live=check.checked;refresh();changed()};
    const row=el('div',null,'row',card);
    const duration=input(row,'时长 / 分钟',s,'minutes','number');
    duration.addEventListener('input',()=>{name.textContent=(s.minutes||'—')+' 分钟'});
    input(row,'美元 $',s,'usd','number');input(row,'人民币 ¥',s,'cny','number');
    const n=input(card,topics[topic]+'介绍 · '+(lang==='zh'?'中文':'English'),s.copy[topic],lang,'text',4,450);
    n.placeholder=topic==='home'?'每行写一条服务内容':s.copy.home[lang];
    el('p','每行一条，最多 5 行。'+(topic==='home'?'':'留空时沿用首页介绍。'),'muted',card);
    if(!base.services.some(b=>b.id===s.id))button('取消新增',()=>{draft.services.splice(i,1);refresh();changed()},card);
    else if(!s.live)button('移除该档位',()=>dialog('从草稿中移除？','发布之前，官网仍保留原有内容。',[['取消',()=>{}],['移除',()=>{draft.services.splice(i,1);refresh();changed()},'primary']]),card);
  });
  if(draft.services.length<12)button('＋ 新增咨询档位',()=>{
    const copy=Object.fromEntries(Object.keys(topics).map(k=>[k,{zh:'',en:''}]));
    draft.services.push({id:'reading'+Date.now().toString(36),minutes:45,cny:0,usd:0,live:false,copy});
    topic='home';refresh();changed();root.querySelector('.panel:last-of-type')?.scrollIntoView({block:'center'});
  },root);
}
function refresh(){
  $('#heading').textContent=titles[tab];
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',tab===b.dataset.tab);
  for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',lang===b.dataset.lang);
  $('#fields').replaceChildren();
  if(tab==='services')services();else content();
  showPreview();
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;anchor=null;refresh();window.scrollTo(0,0)};
for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>{lang=b.dataset.lang;refresh()};
function diff(){
  const out=[];
  for(const name of ['home','about']){
    for(const [, ,fields] of sections[name])for(const [k,label] of Object.entries(fields)){
      const changedLang=['zh','en'].filter(l=>base[name][k][l]!==draft[name][k][l]);
      if(changedLang.length)out.push(titles[name]+' · '+label+'（'+changedLang.map(l=>l==='zh'?'中':'英').join(' / ')+'）');
    }
  }
  for(const k of ['banner','portrait'])if(base.images[k]!==draft.images[k])out.push('更换'+(k==='banner'?'首页主图':'个人照片'));
  const summary=s=>s.minutes+' 分钟 · $'+s.usd+' / ¥'+s.cny+(s.live?'':' · 已下架');
  for(const s of draft.services){
    const old=base.services.find(o=>o.id===s.id);
    if(!old)out.push('新增 '+summary(s));
    else{
      if(summary(old)!==summary(s))out.push(summary(old)+' → '+summary(s));
      for(const [key,title] of Object.entries(topics))if(!same(old.copy[key],s.copy[key]))out.push(s.minutes+' 分钟 · '+title+'介绍');
    }
  }
  for(const old of base.services)if(!draft.services.some(s=>s.id===old.id))out.push('移除 '+summary(old));
  return out.join('\n');
}
async function publish(){
  const sent=JSON.stringify(draft);
  if(sent.length>=840000)return dialog('内容太大','请压缩图片或精简介绍再发布。',[]);
  busy=true;save();
  const issuedBy=user;
  $('#publish').textContent='发布中…';
  document.querySelector('main').inert=true;$('#exit').disabled=true;
  try{
    const result=await api.publish(user,version,sent);
    if(issuedBy!==user)return;
    useRecords(result);draft=clone(base);refresh();
    dialog('已发布至官网','第 '+version+' 版已保存。重新打开官网即可查看。',[['完成',()=>{},'primary']]);
  }catch(e){
    dialog('未确认发布',e.message.startsWith('官网版本')?e.message:'草稿已保留。请检查网络和登录状态，再刷新核对当前版本。',[]);
  }finally{
    busy=false;document.querySelector('main').inert=false;$('#exit').disabled=false;$('#publish').textContent='发布';save();
  }
}
$('#publish').onclick=()=>{
  try{validate(draft,seed)}catch(e){return dialog('请先检查内容',e.message,[])}
  if(user.demo)return dialog('预览改动',diff()+'\n\n当前是试用模式，修改只保存在本机。',[]);
  dialog('确认发布到官网？',diff()+'\n\n中英文会一起发布，所有访客都能看到上架内容。',[['继续编辑',()=>{}],['确认发布',publish,'primary']]);
};
$('#save').onclick=()=>{save();dialog('草稿状态',$('#saved').textContent+'。请在此设备的同一浏览器继续编辑。',[])};
$('#more').onclick=()=>{
  const actions=[['放弃本机草稿',()=>dialog('确定放弃草稿？','这会用当前发布版替换本机修改。',[['取消',()=>{}],['放弃草稿',()=>{draft=clone(base);refresh();changed()},'primary']])]];
  if(version>0)actions.push(['恢复上一版',()=>dialog('将上一版载入草稿？','会替换当前草稿，确认发布后才会更新官网。',[['取消',()=>{}],['载入草稿',()=>{draft=clone(previous);refresh();changed()},'primary']])]);
  dialog('版本与草稿','当前为第 '+version+' 版。'+(user.demo?'试用内容不会同步到官网。':'草稿仅保存在本机，已发布的内容会在所有设备同步。'),actions);
};
function useRecords(records){
  version=records.live?.version||0;
  base=records.live?validate(JSON.parse(records.live.body),seed):seed;
  previous=records.previous?validate(JSON.parse(records.previous.body),seed):seed;
}
function session(account,records={}){
  clearTimeout(timer);
  user=account;
  $('main').hidden=!user;$('#exit').hidden=!user;$('#gate').hidden=!!user;
  if(!user){
    message('仅限已授权账号。请使用 Safari 或 Chrome 打开，登录时选择获授权的 Gmail。');
    $('#detail').textContent='';
    if($('#preview').classList.contains('full'))$('#expand').click();
    $('#fields').replaceChildren();$('#modal').close();$('#who').textContent='';draft=null;
    return;
  }
  useRecords(records);draft=clone(base);
  $('#who').textContent=user.demo?'试用模式':user.email;
  note('');
  let stored;
  try{stored=JSON.parse(localStorage.getItem(storageKey()))}catch{}
  if(stored?.draft&&stored.version===version)draft=stored.draft;
  tab='home';lang='zh';topic='home';anchor=null;
  refresh();
  if(stored?.draft&&stored.version!==version&&!same(stored.draft,base)){
    $('#saved').textContent='有来自旧版本的草稿';$('#publish').disabled=true;
    dialog('官网已更新','本机草稿来自第 '+stored.version+' 版，官网已经是第 '+version+' 版。载入后请逐项核对再发布。',[['使用官网新版',save],['载入旧草稿',()=>{draft=stored.draft;refresh();changed()},'primary']]);
  }else save();
}
$('#exit').onclick=async()=>{save();if(user.demo)session(null);else await api.logout()};
window.addEventListener('pagehide',()=>{if(timer)save()});
const message=s=>$('#gateNote').textContent=s;
async function boot(){
  seed=await (await fetch('../content/studio.json')).json();validate(seed,seed);
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  if(local){
    $('#demo').hidden=false;
    $('#demo').onclick=()=>session({uid:'device-test',demo:true});
  }
  if(!config.apiKey){message('登录服务尚未启用。');return}
  api=await connect(session,message);
  const login=$('#login');
  login.disabled=false;message('仅限已授权账号。请使用 Safari 或 Chrome 打开，登录时选择获授权的 Gmail。');
  login.onclick=async()=>{
    login.disabled=true;message('请在弹窗中选择 Google 账号。');
    try{await api.login();message('正在核对发布权限…')}
    catch(e){message(e.code==='auth/popup-blocked'?'请允许登录弹窗，或用 Safari、Chrome 打开后台。':'未完成登录，请重新选择账号。')}
    finally{login.disabled=false}
  };
}
boot().catch(()=>message('连接未完成，请检查网络后刷新。'));
