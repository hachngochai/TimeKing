'use strict';
const boardEndpoint='https://timeking-api.kiostore.workers.dev/v1';
function encodeBoard(value){
  const json=JSON.stringify(value);
  if(new TextEncoder().encode(json).length>950000)throw Error('board-size');
  return json;
}
function readBoard(doc){
  if(doc?.revision===0&&doc.body===null)return null;
  if(!Number.isSafeInteger(doc?.revision)||doc.revision<1)throw Error('board-format');
  const value=JSON.parse(doc.body);
  if(value?.schema!==1||!Array.isArray(value.saved)||!value.progress||!value.workspace||
    typeof value.name!=='string'||typeof value.title!=='string')throw Error('board-format');
  return value;
}
function cloudDriver(auth,user){
  const check=()=>{if(!user.uid||auth.currentUser?.uid!==user.uid)throw Error('board-session');};
  async function query(update,since){
    check();
    const token=await user.getIdToken();
    check();
    const response=await fetch(boardEndpoint+'/board'+(since?'?since='+since:''),{
      method:update?'PUT':'GET',redirect:'error',cache:'no-store',credentials:'omit',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:update?JSON.stringify(update):undefined,signal:AbortSignal.timeout(18000)
    });
    const result=await response.json();
    check();
    if(!response.ok)throw Error(result.error||'board-unavailable');
    return result;
  }
  return {load:since=>query(undefined,since),save:(body,revision)=>query({body,revision})};
}
let firebaseReady;
async function prepareGoogle(){
  if(firebaseReady)return firebaseReady;
  firebaseReady=(async()=>{
    if(location.origin!=='https://hachngochai.github.io')throw Error('board-local');
    let config;
    try{
      const response=await fetch(boardEndpoint+'/config',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw Error();
      config=await response.json();
    }catch{throw Error('board-config');}
    const {apiKey,authDomain,projectId,appId}=config;
    if(!apiKey||!appId||!projectId||authDomain!==projectId+'.firebaseapp.com')throw Error('board-config');
    const cdn='https://www.gstatic.com/firebasejs/12.6.0/';
    const [app,login]=await Promise.all(['firebase-app','firebase-auth'].map(m=>import(cdn+m+'.js')));
    const instance=app.getApps().find(a=>a.name==='timeking')||
      app.initializeApp({apiKey,authDomain,projectId,appId},'timeking');
    const auth=login.getAuth(instance);
    await login.setPersistence(auth,login.browserSessionPersistence);
    await auth.authStateReady();
    return {
      user:()=>auth.currentUser,
      async signIn(){
        const provider=new login.GoogleAuthProvider();
        provider.setCustomParameters({prompt:'select_account'});
        const result=await login.signInWithPopup(auth,provider);
        return result.user;
      },
      signOut:()=>login.signOut(auth),
      watch:cb=>login.onAuthStateChanged(auth,cb),
      driver:user=>cloudDriver(auth,user)
    };
  })();
  try{return await firebaseReady;}catch(e){firebaseReady=null;throw e;}
}
