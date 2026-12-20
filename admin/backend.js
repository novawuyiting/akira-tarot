import {config} from '../studio-config.js';
const cdn='https://www.gstatic.com/firebasejs/11.10.0/';
export async function connect(onUser,onError) {
  const [{initializeApp},auth,db]=await Promise.all(['app','auth','database'].map(k=>import(cdn+'firebase-'+k+'.js')));
  const app=initializeApp(config), session=auth.getAuth(app), database=db.getDatabase(app);
  await auth.setPersistence(session,auth.browserSessionPersistence);
  const root=db.ref(database,'site');
  const read=async()=> (await db.get(root)).val()||{};
  const logout=()=>auth.signOut(session);
  const provider=new auth.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  const login=()=>auth.signInWithPopup(session,provider);
  auth.onAuthStateChanged(session,async user=>{
    if(!user)return onUser(null);
    try{
      const records=await read();
      if(session.currentUser===user)onUser(user,records);
    }catch(e){
      await logout();
      onError(/permission/i.test(e.message)?'该 Google 账号没有编辑权限，请使用已授权的邮箱。':'读取失败，请检查网络后重新登录。');
    }
  });
  async function publish(user,version,body){
    if(session.currentUser?.uid!==user.uid)throw Error('请重新登录');
    const result=await db.runTransaction(root,site=>{
      const before=site?.live;
      // An uncached transaction may start with null. Firebase retries against the server.
      if(site!==null && (before?.version||0)!==version) return;
      return {live:{version:version+1,body,at:db.serverTimestamp()},previous:before||null};
    },{applyLocally:false});
    if(!result.committed)throw Error('官网版本已更新。请保留草稿，刷新后与新版比较再发布。');
    return result.snapshot.val();
  }
  return {login,logout,publish};
}
