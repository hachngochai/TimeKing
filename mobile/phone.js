let screenName='',dayOffset=0,filterWeek=0,dayStamp='';
const tabs=[
  ['today','today','clock','Hôm nay'],['editor','home','calendar','Lịch'],
  ['scan','photoEnrollment','scan','Quét ảnh'],['register','register','bolt','Đăng ký'],
  ['personal','personal','cap','Cá nhân']
];
$('dock').innerHTML=tabs.map(([key,act,img,title])=>button(act,'<span>'+icon(img,22)+'</span>'+title,'dockKey','data-screen="'+key+'"')).join('');
function mobilePage(page){
  if(screenName!==page)window.scrollTo(0,0);
  screenName=page;
  for(const id of ['today','personal'])$(id).hidden=page!==id;
  document.querySelector('footer').hidden=page!=='editor'&&page!=='register';
  for(const key of $('dock').children){
    if(key.dataset.screen===(page==='library'?'personal':page))key.setAttribute('aria-current','page');
    else key.removeAttribute('aria-current');
  }
  if(page==='today')renderToday();
  if(page==='personal')renderPersonal();
}
function phoneMenu(items){
  return '<div class="phoneMenu">'+items.map(([act,img,text,detail])=>button(act,
    '<span>'+icon(img,20)+'</span><div>'+text+(detail?'<small>'+esc(detail)+'</small>':'')+'</div>'+icon('right',17),'phoneRow')).join('')+'</div>';
}
function renderPersonal(){
  $('personal').innerHTML=`<div class="between phoneTitle"><h1>Cá nhân</h1><small>Beta 1</small></div>
    <button class="identity" data-act="account">
      <span>${icon('cap',26)}</span><div><b>${esc(account?.name||'Đăng nhập Google')}</b>
      <small role="status" id="phoneSync">${esc($('cloudState').textContent)}</small></div>${icon('right')}</button>
    <h2>Lịch của tôi</h2>${phoneMenu([['enrollment','calendar','Lịch đã đăng ký',currentEnrollment().rows.length+' lớp'],
    ['saved','bookmark','Lịch đã lưu',getSaved().length+' phương án'],['syncEnrollment','copy','Dán kết quả ĐKTC']])}
    <h2>Ứng dụng</h2>${phoneMenu([['theme','moon','Đổi giao diện sáng / tối'],['help','help','Hướng dẫn sử dụng']])}`;
}
function agendaRows(){
  const rows=currentEnrollment().rows;
  if(rows.length)return {rows,source:'Lịch đã đăng ký',act:'enrollment'};
  const plan=chosenPlan();
  return {rows:plan.map(o=>({code:o.code,title:byCode(o.code).title,meetings:o.meetings,id:o.label})),
    source:!plan.length?'Chưa có lịch':sample?'Lịch mẫu':'Lịch đang soạn',act:'home'};
}
const vnTime=()=>new Date(Date.now()+7*3600000);
function renderToday(){
  const {rows,source,act}=agendaRows(),now=vnTime();
  dayStamp=now.toISOString().slice(0,10);
  const day=(now.getUTCDay()+6)%7,dayIndex=(day+dayOffset+7)%7;
  dayOffset=dayIndex-day;
  const days=Array.from({length:7},(_,i)=>new Date(+now+(i-day)*86400000));
  const pairs=rows.flatMap(r=>r.meetings.map(m=>({r,m,weeks:weeksOf(m.raw)})));
  const weeks=[...new Set(pairs.flatMap(p=>p.weeks))].sort((a,b)=>a-b);
  if(!weeks.includes(filterWeek))filterWeek=0;
  const visible=pairs.filter(p=>!filterWeek||!p.weeks.length||p.weeks.includes(filterWeek));
  const daily=visible.filter(p=>p.m.day===dayIndex+2).sort((a,b)=>a.m.start-b.m.start);
  const untimed=rows.filter(r=>!r.meetings.length).length;
  const selectedDate=days[dayIndex];
  const name=dayOffset?dayName(dayIndex+2):'Hôm nay';
  $('today').innerHTML=`<div class="between phoneTitle"><h1>${name}</h1>
    <span>${selectedDate.getUTCDate()} tháng ${selectedDate.getUTCMonth()+1}, ${selectedDate.getUTCFullYear()}</span></div>
    <div class="dayStrip">${days.map((d,i)=>button('chooseDay',
      '<span>'+(i===6?'CN':'T'+(i+2))+'</span><b>'+d.getUTCDate()+'</b><i></i>',
      'dateKey'+(visible.some(p=>p.m.day===i+2)?' hasSlots':''),'aria-pressed="'+(i===dayIndex)+'" data-index="'+i+'"')).join('')}</div>
    <div class="between dailyTools">${button(act,source+icon('right',15),'textbtn')}
      ${weeks.length?'<select aria-label="Tuần học hiển thị" id="phoneWeek"><option value="0">Mọi tuần</option>'+weeks.map(w=>'<option value="'+w+'" '+(w===filterWeek?'selected':'')+'>Tuần '+w+'</option>').join('')+'</select>':''}</div>
    ${weeks.length&&!filterWeek?'<small class="weekHint">Chọn tuần học để lọc các lớp luân phiên.</small>':''}
    <div class="dailyList">${daily.map(({m,r},i)=>`<article class="slot" style="${tones(i)}">
      <div><b>${clock(m.start)}</b><small>${clock(m.end)}</small></div>
      <section><strong>${esc(r.title||r.code)}</strong>
      <small>${esc(r.code)} · ${esc(m.kind||r.kind||'Lớp')} ${esc(m.id||r.id)}</small>
      <div>${icon('pin',15)}${esc(m.room||'Chưa rõ phòng')}<span>Tuần ${esc(m.raw||'chưa rõ')}</span></div></section></article>`).join('')||
      `<div class="freeDay">${icon('coffee',28)}<b>${!rows.length?'Thêm lịch học của bạn':'Chưa có buổi học theo bộ lọc'}</b>
      <small>${!rows.length?'Quét ảnh ĐKTC hoặc mở tệp thời khóa biểu.':'Chọn ngày khác để xem các buổi trong tuần.'}</small></div>`}</div>
    ${untimed?button('enrollment',untimed+' lớp chưa có giờ học '+icon('right',16),'textbtn missingTime'):''}
    <h2>Truy cập nhanh</h2>${phoneMenu([['enrollment','calendar','Lịch đã đăng ký'],['sheet','sheet','Nhập thời khóa biểu'],['routes','route','Bản đồ lịch đang soạn']])}`;
  if($('phoneWeek'))$('phoneWeek').onchange=e=>{filterWeek=+e.target.value;renderToday();};
}
function goMobile(page){
  if(fix)finishFix();
  if(page==='today')dayOffset=0;
  showPage(page);
}
Object.assign(actions,{
  today:()=>goMobile('today'),personal:()=>goMobile('personal'),
  chooseDay:(_,i)=>{dayOffset=i-(vnTime().getUTCDay()+6)%7;renderToday();}
});
$('modal').addEventListener('close',()=>{
  if(screenName==='today')renderToday();
  if(screenName==='personal')renderPersonal();
});
if(window.TKApp)window.TKApp.addListener('backButton',()=>{
  if(accountBusy)return;
  if($('modal').open)closeModal();
  else if(fix)finishFix();
  else if(screenName==='library')goMobile('personal');
  else if(screenName!=='today'||dayOffset)goMobile('today');
  else window.TKApp.minimizeApp();
});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&screenName==='today')renderToday();
});
document.addEventListener('click',e=>{
  const link=e.target.closest('a[target="_blank"]');
  if(!window.TKNative||!link)return;
  e.preventDefault();
  window.TKNative.portal({url:link.href}).catch(()=>toast('Không mở được trang của trường. Kiểm tra trình duyệt trên máy.'));
});
setInterval(()=>{
  if(!document.hidden&&screenName==='today'&&vnTime().toISOString().slice(0,10)!==dayStamp)goMobile('today');
},60000);
startPlanner();
showPage('today');
resumeAccount();
