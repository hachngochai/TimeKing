'use strict';
const resumeKey='timeking:member:v1';
let account=null,accountBusy=false,cloud=null,restoring=false;
function profileStrip(){
  return `<div class="profileStrip registerTools">
    ${account?button('account',esc(account.title),'textbtn boardName')+'<small id="regCloud">'+esc($('cloudState').textContent)+'</small>':''}
    ${button('enrollment',icon('calendar',16)+'Lịch đã đăng ký','textbtn')}
    ${button('syncEnrollment','Dán ĐKTC','textbtn')}
    ${button('photoEnrollment',icon('scan',17)+'Đối chiếu ảnh','btn')}</div>`;
}
function setCloudState(message){
  for(const id of ['cloudState','regCloud','profileStatus'])if($(id))$(id).textContent=message;
  $('account').title=message;
  $('accountLabel').textContent=account?(cloud.error?'Chưa đồng bộ':account.name):'Đăng nhập';
}
function boardMessage(error){
  return ({
    'board-config':'Đăng nhập Google đang chờ kết nối Firebase và Cloudflare. Bạn vẫn có thể dùng chế độ khách.',
    'board-local':'Mở TimeKing trên GitHub Pages để đăng nhập Google.',
    'board-conflict':'Có bản mới trên thiết bị khác. Tải xuống bản đang sửa trước khi mở bản mới.',
    'board-session':'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.',
    'board-size':'Bảng vượt 950 KB. Hãy giảm số lớp hoặc lịch đã lưu rồi thử lại.',
    'board-format':'Chưa đọc được định dạng bảng này.',
    'auth/popup-closed-by-user':'Bạn đã đóng cửa sổ Google.',
    'auth/popup-blocked':'Hãy cho phép mở cửa sổ đăng nhập Google rồi thử lại.',
    'auth/unauthorized-domain':'Tên miền TimeKing chưa được phép đăng nhập trong Firebase.'
  })[error.code||error.message]||'Chưa thể đồng bộ. Kiểm tra kết nối rồi thử lại.';
}
function snapshotWorkspace(){
  return {filename,sample,session:database.session,source:registrationSource(),selected,pins,prefs,
    mode,filled,week,active:labelsOf(chosenPlan()),dark:document.documentElement.classList.contains('dark'),
    records:database.dktc?.records,selection:sample||database.dktc?undefined:selected.map(byCode)};
}
function snapshotBoard(){
  return {schema:1,name:account.name,title:account.title,workspace:snapshotWorkspace(),
    saved:account.saved,progress:account.progress,confirmed};
}
function loadWorkspace(w){
  const db=w.sample?catalog([demoRows]):w.records?dktcCatalog(w.records):{
    courses:new Map(w.selection.map(c=>[c.code,c])),validRows:w.selection.flatMap(c=>c.options.flatMap(o=>o.meetings)).length,
    issues:[],skippedSheets:0,unknownWeeks:0
  };
  if(!Array.isArray(w.selected)||w.selected.some(code=>!db.courses.has(code)||!/^[A-Z]{1,8}\d[A-Z\d]{1,12}$/.test(code)))throw Error('board-format');
  database=db;sample=!!w.sample;filename=w.filename;database.session=w.session;database.registrationSource=w.source;
  pins=w.pins;selected=w.selected;prefs={...defaultPrefs(),...w.prefs};
  renderTheme(!!w.dark);resetStudio(w.mode);filled=w.filled;compute(w.active,w.week);
}
function adoptBoard(value,doc,openRegister){
  restoring=true;
  try{
    stopCountdown();clearTimeout(hoverTimer);buildingCache.clear();scanSession++;
    pendingImages=[];pendingCodes=new Set();pendingImport=null;pairNext=false;draggingOption=null;
    registration=null;registrationId=null;
    for(const id of ['register','library','toast'])$(id).replaceChildren();
    account=value;confirmed=value.confirmed||null;
    loadWorkspace(value.workspace);
    if(openRegister)openRegistration();else home();
    cloud.revision=doc.revision;cloud.last=encodeBoard(snapshotBoard());
    cloud.error='';cloud.dirty=false;
    setCloudState('Đã đồng bộ · '+new Date(doc.updatedAt).toLocaleString('vi-VN'));
  }finally{restoring=false;}
}
function queueSync(){
  const state=cloud;
  if(!state||!account||restoring||fix)return;
  clearTimeout(state.timer);
  state.dirty=true;
  if(!state.error)setCloudState('Đang chờ lưu…');
  state.timer=setTimeout(()=>saveBoard(state),700);
}
function saveBoard(state){
  if(state!==cloud||!state||!state.dirty||state.error==='board-conflict'||fix)return;
  if(state.saving)return state.saving;
  clearTimeout(state.timer);
  state.saving=(async()=>{
    while(state===cloud&&state.dirty&&!fix){
      const body=encodeBoard(snapshotBoard());
      state.dirty=false;
      if(body!==state.last){
        setCloudState('Đang đồng bộ…');
        const saved=await state.driver.save(body,state.revision);
        if(state!==cloud)return;
        state.revision=saved.revision;state.last=body;
      }
      state.error='';setCloudState('Đã đồng bộ · '+new Date().toLocaleTimeString('vi-VN'));
    }
  })().catch(e=>{
    if(state!==cloud)return;
    state.dirty=true;state.error=e.message||'offline';setCloudState(boardMessage(e));toast(boardMessage(e));
  }).finally(()=>{state.saving=null;});
  return state.saving;
}
async function checkBoard(force=false){
  const state=cloud;
  if(!state||accountBusy||state.checking||state.saving||fix||processing||preview||draggingOption)return;
  if(!force&&($('modal').open||state.dirty||document.hidden||Date.now()-state.checked<10000))return;
  state.checking=true;state.checked=Date.now();
  try{
    const doc=await state.driver.load(state.revision);
    if(state!==cloud||state.dirty||state.saving||fix||processing||preview||draggingOption||accountBusy||$('modal').open)return;
    if(doc.revision>state.revision){
      adoptBoard(readBoard(doc),doc,!$('register').hidden);
      toast('Đã cập nhật từ thiết bị khác.');
    }else if(doc.revision===state.revision){
      state.error='';setCloudState('Đã đồng bộ · '+new Date().toLocaleTimeString('vi-VN'));
    }
  }catch(e){
    if(state===cloud){state.error=e.message;setCloudState(boardMessage(e));}
  }finally{state.checking=false;}
}
function setBusy(value){
  accountBusy=value;
  for(const tag of ['header','main'])document.querySelector(tag).inert=value;
}
async function connectAccount(auth,resume,copyGuest=false){
  if(accountBusy||account||processing||fix)return;
  const openRegister=!$('register').hidden;
  setBusy(true);
  try{
    const user=resume?auth.user():await auth.signIn();
    if(!user)throw Error('board-session');
    const driver=auth.driver(user);
    let doc=await driver.load(),value=readBoard(doc);
    const existing=!!value;
    if(!existing){
      const progress={};
      if(copyGuest){
        const id=registrationSource();
        if(registration&&registrationId===id)progress[id]=registration;
        else try{const old=JSON.parse(sessionStorage.getItem('timeking:register:v1:'+id));if(old)progress[id]=old;}catch{}
      }
      const workspace=copyGuest?snapshotWorkspace():{sample:true,filename:'Lịch mẫu',selected:[],source:'demo',
        session:Date.now(),prefs:defaultPrefs(),pins:{},mode:'auto',week:0,active:{},filled:false,dark:false};
      value={schema:1,name:(user.displayName||'Của tôi').slice(0,40),title:'Bảng của tôi',workspace,
        progress,saved:[],confirmed:copyGuest?confirmed:null};
      doc=await driver.save(encodeBoard(value),0);
    }
    if(auth.user()?.uid!==user.uid)throw Error('board-session');
    cloud={auth,driver,revision:0,checked:Date.now()};
    closeModal();adoptBoard(value,doc,openRegister);
    try{sessionStorage.setItem(resumeKey,'1');}catch{}
    cloud.unsubscribe=auth.watch(next=>{if(next?.uid!==user.uid)leaveAccount();});
    if(existing&&copyGuest)toast('Đã mở bảng có sẵn. Bản khách vẫn ở thiết bị này.');
  }catch(e){
    if(cloud){cloud=null;account=null;location.reload();return;}
    if(resume&&e.message==='board-session')try{sessionStorage.removeItem(resumeKey);}catch{}
    const message=boardMessage(e);
    if($('loginMessage'))$('loginMessage').textContent=message;
    else toast(message);
  }finally{setBusy(false);}
}
function leaveAccount(){
  clearTimeout(cloud?.timer);cloud?.unsubscribe?.();
  cloud=null;account=null;
  try{sessionStorage.removeItem(resumeKey);}catch{}
  document.body.replaceChildren();location.reload();
}
async function signOutAccount(discard=false){
  if(!cloud||accountBusy)return;
  setBusy(true);
  try{
    if(!discard)await saveBoard(cloud);
    if(!discard&&(cloud.dirty||cloud.saving)){
      modal('Còn thay đổi chưa lưu',`<p class="copy">Đăng xuất ngay sẽ bỏ phần chưa đồng bộ trên máy này. Bạn có thể tải bản sao trước khi thoát.</p>`,
        button('close','Ở lại')+button('boardBackup','Tải bản sao')+button('discardLogout','Bỏ thay đổi và thoát','btn warn'));
      return;
    }
    const state=cloud;
    await state.auth.signOut();
    if(state===cloud)leaveAccount();
  }catch{toast('Chưa đăng xuất được. Vui lòng thử lại.');}
  finally{if(cloud)setBusy(false);}
}
async function accountDialog(){
  if(processing||accountBusy)return;
  if(fix)finishFix();
  if(account){
    modal('Bảng cá nhân',`<small>${esc(cloud.auth.user()?.email||'Google')}</small>
      <label class="formlabel" for="accountName">Tên hiển thị</label>
      <input type="text" id="accountName" maxlength="40" value="${esc(account.name)}">
      <label class="formlabel" for="boardTitle">Tên bảng đăng ký</label>
      <input type="text" id="boardTitle" maxlength="70" value="${esc(account.title)}">
      <p class="notice" id="profileStatus" role="status">${esc($('cloudState').textContent)}</p>
      <div class="profileStrip">${button('boardBackup','Tải bản sao','textbtn')}
      ${button('checkBoard',cloud.error==='board-conflict'?'Mở bản mới':'Đồng bộ ngay','textbtn')}</div>`,
      button('logout','Đăng xuất')+button('saveProfile','Lưu thay đổi','btn primary'));
    return;
  }
  const id=modal('Bảng cá nhân',`<p class="copy">Đăng nhập Google để đồng bộ lịch, lớp đã nhập, tùy chọn và tiến độ đăng ký giữa các thiết bị. Firebase xác thực tài khoản, Cloudflare lưu bảng riêng. Phiên này chỉ dùng cho TimeKing.</p>
    <label class="dktcRemember"><input type="checkbox" id="copyGuest">Sao chép lịch đang mở, lịch đã đăng ký và tiến độ vào tài khoản nếu chưa có bảng</label>
    <small>Bản khách vẫn ở máy này. Tệp gốc, ảnh, thư viện khách và thông tin đăng nhập HUST không được gửi.</small>
    <div class="notice" id="loginMessage" role="status">Đang kiểm tra kết nối…</div>`,
    button('close','Tiếp tục dùng khách')+'<button id="googleLogin" class="btn primary" disabled>Đăng nhập Google</button>');
  try{
    const auth=await prepareGoogle();
    if(id!==dialogId)return;
    $('loginMessage').textContent='Chọn tài khoản trong cửa sổ Google.';
    const login=$('googleLogin');login.disabled=false;
    login.onclick=async()=>{
      login.disabled=true;
      try{await connectAccount(auth,false,$('copyGuest').checked);}finally{login.disabled=false;}
    };
  }catch(e){if(id===dialogId)$('loginMessage').textContent=boardMessage(e);}
}
async function resumeAccount(){
  try{if(!sessionStorage.getItem(resumeKey))return;}catch{return;}
  setBusy(true);
  try{
    const auth=await prepareGoogle();setBusy(false);
    await connectAccount(auth,true);
  }catch(e){toast(boardMessage(e));}finally{if(document.body.childElementCount)setBusy(false);}
}
const accountActions={
  account:accountDialog,logout:()=>signOutAccount(),discardLogout:()=>signOutAccount(true),
  saveProfile:()=>{
    account.name=clean($('accountName').value).slice(0,40)||'Của tôi';
    account.title=clean($('boardTitle').value).slice(0,70)||'Bảng của tôi';
    closeModal();queueSync();if(!$('register').hidden)renderRegistration();
  },
  boardBackup:()=>download('TimeKing-ca-nhan.json',JSON.stringify(snapshotBoard()),'application/json'),
  checkBoard:async()=>{
    if(cloud.error==='board-conflict'){
      modal('Mở bản mới?',`<p class="copy">Bản trên máy này sẽ được thay bằng bản trên máy chủ. Hãy tải bản sao nếu cần giữ thay đổi.</p>`,
        button('close','Hủy')+button('boardBackup','Tải bản sao')+button('discardBoard','Mở bản mới','btn primary'));
      return;
    }
    closeModal();await saveBoard(cloud);if(cloud&&!cloud.dirty)await checkBoard(true);
  },
  discardBoard:()=>{cloud.dirty=false;location.reload();}
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(cloud?.dirty)saveBoard(cloud);}
  else checkBoard();
});
window.addEventListener('focus',()=>checkBoard());
window.addEventListener('online',()=>cloud?.dirty?saveBoard(cloud):checkBoard());
window.addEventListener('beforeunload',e=>{if(cloud?.dirty||cloud?.saving){e.preventDefault();e.returnValue='';}});
setInterval(()=>checkBoard(),60000);
