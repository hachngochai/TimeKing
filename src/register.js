'use strict';

// State belongs to one imported timetable in this tab. Only explicit user actions
// add a group to the current batch or mark its result as successful.
const registrationSource=()=>sample?'demo':database.registrationSource||database.session;
const regKey=o=>JSON.stringify([o.code,o.ids]);
const freshRegistration=()=>({marks:{},full:{},stars:[],opens:''});
function regStatus(o,state){
  const mark=state.marks[regKey(o)];
  if(mark==='done')return mark;
  return o.ids.some(id=>state.full[o.code]?.includes(id))?'full':mark||'todo';
}
function registrationCodes(option){
  const parts=option.ids.map(id=>{
    const kinds=option.untimed?[option.untimed.kind]:[...new Set(option.meetings.filter(m=>m.id===id).map(m=>m.kind).filter(Boolean))];
    const types=kinds.map(key);
    const priority=types.some(t=>['tn','thinghiem'].includes(t))?0:
      types.some(t=>['bt','baitap','ltbt'].includes(t))?1:2;
    return {id,kind:kinds.join(' / '),priority};
  });
  return parts.sort((a,b)=>a.priority-b.priority);
}
function registrationRows(plan,state){
  return plan.map(option=>({option,status:regStatus(option,state),star:state.stars.includes(option.code)}))
    .sort((a,b)=>Number(b.star)-Number(a.star));
}
function stageRemaining(plan,state){
  for(const o of plan)if(regStatus(o,state)==='todo')state.marks[regKey(o)]='ready';
}
function registrationBackups(course,plan,preferences,excluded){
  const others=plan.filter(o=>o.code!==course.code);
  return course.options.filter(o=>!o.ids.some(id=>excluded.includes(id))&&
    inProgram(o,preferences.program)&&o.meetings.every(m=>allowedTime(m,preferences))&&
    !others.some(other=>collide(o,other)));
}
function registrationCountdown(when,now=Date.now()){
  if(!when)return '';
  const seconds=Math.ceil((Date.parse(when+':00+07:00')-now)/1000);
  if(!Number.isFinite(seconds))return '';
  if(seconds<=0)return 'Đã đến giờ hẹn';
  const days=Math.floor(seconds/86400);
  return (days?days+' ngày ':'')+[Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map(pad).join(':');
}

let registration,registrationId,registrationTimer,regFilter='all';
const regStoreKey=()=> 'timeking:register:v1:'+registrationId;
function openRegistration(){
  if(fix)finishFix();
  cancelPreview();
  if(registrationId!==registrationSource()||!registration){
    registrationId=registrationSource();
    registration=freshRegistration();
    for(const course of database.courses.values())for(const o of course.options){
      if(o.registered)registration.marks[regKey(o)]='done';
    }
    try{
      const saved=account?account.progress[registrationId]:JSON.parse(sessionStorage.getItem(regStoreKey()));
      if(saved?.marks&&saved.full&&Array.isArray(saved.stars)&&typeof saved.opens==='string')registration=saved;
    }catch{}
  }
  regFilter='all';
  showPage('register');
  renderRegistration();
}
function refreshRegistration(){
  if(account){account.progress[registrationId]=registration;queueSync();}
  else try{sessionStorage.setItem(regStoreKey(),JSON.stringify(registration));}catch{}
  renderRegistration();
}
function stopCountdown(){clearInterval(registrationTimer);}
function countdownDialog(){
  modal('Giờ mở đăng ký',`<p class="copy">Đặt mốc đếm ngược theo giờ Việt Nam (UTC+7) cho đợt của bạn. Hãy kiểm tra giờ mở trên thông báo của trường.</p>
    <label class="formlabel" for="regDate">Ngày và giờ mở</label>
    <input class="field" id="regDate" type="datetime-local" required value="${esc(registration.opens)}">
    <small class="warn" id="regDateError" role="alert"></small>`,
    (registration.opens?button('regClearDate','Bỏ hẹn giờ'):'')+button('regSaveDate','Đặt giờ','btn primary'));
}
function setCountdown(value){
  if(value!==''&&(!registrationCountdown(value)||Date.parse(value+':00+07:00')<=Date.now())){
    $('regDateError').textContent='Chọn một thời điểm trong tương lai.';return;
  }
  registration.opens=value;
  closeModal();refreshRegistration();
}
const portalURL='https://qldt.hust.edu.vn/students';
const portalLink=()=>`<a href="${portalURL}" class="btn primary regPortal" target="_blank" rel="noopener noreferrer">Mở QLĐT ${icon('external',17)}</a>`;
// A browser that blocks popups still has the ordinary, isolated link.
function openPortalWindow(e){
  if(!e.target.closest('.regPortal')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||innerWidth<960)return;
  const width=Math.max(800,Math.round(screen.availWidth*.61));
  const other=window.open('about:blank','_blank',`popup,width=${width},height=${screen.availHeight},left=${screen.availWidth-width},top=0`);
  if(other){
    other.opener=null;
    other.location.replace(portalURL);
    e.preventDefault();
  }
}
function registrationRow({option:o,status,star}){
  const code=o.code,done=status==='done',ready=status==='ready',full=status==='full';
  const codeButtons=registrationCodes(o).map(({id,kind})=>
    button('regCopy',`${kind?'<span>'+esc(kind)+'</span>':''}<b>${esc(id)}</b>${icon('copy',15)}`,'regCode',
      `data-id="${esc(id)}" title="Sao chép mã lớp ${esc(id)}" aria-label="Sao chép mã lớp ${esc(id)}"`)).join('');
  const title=done?'Sửa kết quả':ready?'Bỏ khỏi lượt này':full?'Bỏ báo hết chỗ':'Đánh dấu đã chọn trên QLĐT';
  const mark=done?'Đã đăng ký':ready?'Đã chọn':full?'Hết chỗ':'Đánh dấu';
  return `<article class="regItem ${status}" data-course="${code}">
    <div class="regCourse">
      ${button('regStar',icon('star',19),'iconbtn regStar',`data-id="${code}" aria-pressed="${star}" aria-label="Ưu tiên ${code}" title="Đưa môn ưu tiên lên đầu"`)}
      ${courseIcon(code,selected.indexOf(code))}
      <div><strong>${esc(byCode(code).title)}</strong><small>${code}${pins[code]?' · Đã ghim':''}${o.untimed?' · Chưa có giờ':''}</small></div>
    </div>
    <div class="regCodes">${codeButtons}</div>
    <div class="regControls">
      ${button('regMark',icon(full?'undo':ready||done?'check':'square',16)+mark,'btn regMark',
        `data-id="${code}" aria-label="${title} · ${code}" title="${title}" aria-pressed="${ready||done}"`)}
      ${done?'':button('regFull',full?'Xem lớp khác':'Hết chỗ?','textbtn regFull',`data-id="${code}"`)}
    </div>
  </article>`;
}
function renderRegistration(){
  stopCountdown();
  const root=$('register'),plan=chosenPlan(),rows=registrationRows(plan,registration);
  const focused=root.contains(document.activeElement)?document.activeElement.dataset:null;
  const done=rows.filter(r=>r.status==='done').length,ready=rows.filter(r=>r.status==='ready');
  const missing=selected.filter(code=>!plan.some(o=>o.code===code));
  const pending=rows.length-done-ready.length;
  const remaining=rows.filter(r=>r.status==='todo').length;
  if(!rows.length){
    root.innerHTML=profileStrip()+emptyBlock('Chưa có lớp để đăng ký','Hãy chọn một phương án trong Soạn lịch hoặc mở lịch đã lưu.','home','Soạn lịch')+
      (database.dktc?button('dktcBrowse','Bảng ĐKTC · '+database.dktc.records.length+' lớp'):'');
    return;
  }
  const tabs=[['all','Tất cả',rows.length],['todo','Cần chọn',pending],['ready','Đã chọn',ready.length],['done','Đã đăng ký',done]];
  const visible=rows.filter(r=>regFilter==='all'||r.status===regFilter||(regFilter==='todo'&&r.status==='full'));
  const timer=registrationCountdown(registration.opens);
  root.innerHTML=`<section class="headline">
    <div>
      <div class="row"><h1>Đăng ký nhanh</h1><span class="badge" title="${esc(filename)}">${esc(filename)}</span></div>
      <div class="stats"><span>${icon('layers',16)}${rows.length} học phần</span><span>${icon('calendar',16)}Toàn học kỳ</span></div>
    </div>
    <div class="row regLinks">
      ${button('regDate',icon('clock',17)+`<span id="regClock">${timer||'Đặt giờ mở'}</span>`,'btn',`title="Giờ Việt Nam · ${esc(registration.opens.replace('T',' '))}"`)}
      ${portalLink()}
    </div>
  </section>
  ${sample||missing.length?`<div class="regNote">${sample?'Mã lớp mẫu chỉ để thử. Hãy tải tệp học kỳ trước khi đăng ký. ':''}${missing.length?'Chưa xếp '+missing.join(', ')+'. ':''}${button('home','Về soạn lịch','textbtn')}</div>`:''}
  ${database.dktc?`<div class="regNote">${button('dktcBrowse','Bảng ĐKTC · '+database.dktc.records.length+' lớp','textbtn')} Trạng thái khi nhập bảng. Kiểm tra lại trên cổng trường trước khi gửi.</div>`:''}
  ${profileStrip()}
  <div class="regGrid">
    <section class="panel regList">
      <div class="regTabs" role="group" aria-label="Lọc tiến độ">
        ${tabs.map(([id,label,n])=>button('regFilter',label+' <b>'+n+'</b>','',`data-id="${id}" aria-pressed="${regFilter===id}"`)).join('')}
      </div>
      <div class="regHeads"><span>Học phần</span><span>Nhấn mã để sao chép</span><span>Trạng thái</span></div>
      ${visible.map(registrationRow).join('')||`<div class="empty"><p>Không có môn ở trạng thái này.</p>${button('regFilter','Xem tất cả','textbtn','data-id="all"')}</div>`}
      <small class="regTip">${icon('star',15)} Đánh dấu sao để đưa môn ưu tiên lên đầu. Nhấn mã lớp để sao chép.</small>
      ${plan.some(o=>o.ids.length>1)?'<small class="regLinked">Nếu cần lớp TN, hãy chọn TN trước. Khi LT và BT có mã riêng, chỉ chọn mã BT theo hướng dẫn của trường.</small>':''}
    </section>
    <section class="panel regSide">
      <div class="between"><h2>Tiến độ đăng ký</h2><strong>${done}/${rows.length}</strong></div>
      <progress value="${done}" max="${rows.length}" aria-label="Số học phần đã đăng ký"></progress>
      <div class="between regBatch"><h3>Lượt này</h3><span class="number">${ready.length} môn</span></div>
      ${ready.length?`<div class="regBatchList">${ready.map(({option:o})=>`<div class="between"><b>${o.code}</b><span>${esc(o.label)}</span></div>`).join('')}</div>`:
        `<p class="regPrompt">${done===rows.length?'Bạn đã đánh dấu thành công tất cả các môn trong danh sách.':remaining?'Chọn lớp trên QLĐT rồi đánh dấu từng môn hoặc cả nhóm tại đây.':'Các môn còn lại đã hết chỗ. Nhấn “Xem lớp khác” để tìm lớp dự phòng.'}</p>`}
      ${remaining>1&&(regFilter==='all'||regFilter==='todo')?button('regStageAll',icon('layers',16)+'Đánh dấu '+remaining+' môn'+(ready.length?' còn lại':''),'btn regStageAll'):''}
      <div class="regOtp">${icon('shield',20)}<div><strong>Mỗi lần xác nhận cần OTP 6 số</strong><p>Kiểm tra cả nhóm rồi nhập mã từ Authenticator trực tiếp trên QLĐT.</p></div></div>
      ${button('regReview',icon('check',17)+'Đối chiếu kết quả','btn primary',ready.length?'':'disabled')}
      <small>Tiến độ tự đánh dấu${account?' trong bảng riêng':' trong thẻ này'}. Dùng Lịch đã đăng ký để kiểm tra kết quả từ ĐKTC.</small>
      ${button('regReset','Đặt lại tiến độ','textbtn')}
    </section>
  </div>`;
  if(focused?.act){
    const target=[...root.querySelectorAll('button')].find(b=>b.dataset.act===focused.act&&b.dataset.id===focused.id);
    target?.focus({preventScroll:true});
  }
  if(timer){
    const tick=()=>{
      $('regClock').textContent=registrationCountdown(registration.opens);
      if(Date.parse(registration.opens+':00+07:00')<=Date.now())stopCountdown();
    };
    registrationTimer=setInterval(tick,1000);tick();
  }
}
async function copyRegistrationCode(id){
  try{
    await navigator.clipboard.writeText(id);
    toast('Đã sao chép mã lớp '+id);
  }catch{
    modal('Sao chép mã lớp','<p class="copy">Sao chép mã đã chọn rồi dán vào ô tìm lớp trên QLĐT.</p><input id="regCopyText" type="text" aria-label="Mã lớp" readonly>');
    $('regCopyText').value=id;$('regCopyText').select();
  }
}
function markRegistration(code){
  const o=chosenPlan().find(o=>o.code===code);
  const status=regStatus(o,registration);
  if(status==='done'){
    modal('Sửa tiến độ '+code,`<p class="copy">Bỏ đánh dấu thành công cho lớp ${esc(o.label)} trong TimeKing? Thao tác này không hủy lớp trên QLĐT.</p>`,
      button('close','Giữ nguyên')+button('regUndo','Bỏ đánh dấu','btn primary',`data-id="${code}"`));
    return;
  }
  if(status==='full')registration.full[code]=registration.full[code].filter(id=>!o.ids.includes(id));
  else if(status==='ready')delete registration.marks[regKey(o)];
  else registration.marks[regKey(o)]='ready';
  refreshRegistration();
}
function reviewRegistration(){
  const batch=registrationRows(chosenPlan(),registration).filter(r=>r.status==='ready');
  if(!batch.length)return;
  modal('Đối chiếu kết quả',`<p class="copy">Sau khi nhập OTP 6 số trên QLĐT, chỉ tích các môn có kết quả thành công. Môn chưa tích vẫn ở lượt này.</p>
    <div class="between regReviewTitle"><strong>${batch.length} môn đã chọn</strong>${button('regCheckAll','Chọn tất cả','textbtn')}</div>
    <div id="regResults">${batch.map(({option:o},i)=>`<label class="picker">
      <input type="checkbox" value="${i}"><span>${o.code} · ${esc(byCode(o.code).title)}<small>${esc(o.label)}</small></span>
    </label>`).join('')}</div>`,button('close','Quay lại')+'<button class="btn primary" id="regApply" disabled>Lưu kết quả</button>');
  const checked=()=>$('regResults').querySelectorAll('input:checked');
  $('regResults').onchange=()=>{$('regApply').disabled=!checked().length;};
  $('regApply').onclick=()=>{
    const completed=checked();
    for(const item of completed)registration.marks[regKey(batch[+item.value].option)]='done';
    closeModal();refreshRegistration();toast('Đã ghi nhận '+completed.length+' môn thành công trong TimeKing.');
  };
}
function chooseBackup(code){
  const current=chosenPlan().find(o=>o.code===code);
  const already=registration.full[code]||[];
  const parts=registrationCodes(current);
  const full=regStatus(current,registration)==='full';
  modal('Lớp dự phòng · '+code,`<p class="copy">Chọn mã đã hết chỗ. TimeKing lọc theo lịch cả kỳ, khung giờ và chương trình. Kiểm tra chỗ trống trên QLĐT.</p>
    <label class="formlabel" for="regUnavailable">Mã lớp hết chỗ</label>
    <select class="field" id="regUnavailable" ${full||parts.length===1?'disabled':''}>${parts.map(({id,kind})=>`<option value="${esc(id)}" ${already.includes(id)?'selected':''}>${esc(id)} · ${esc(kind||code)}</option>`).join('')}</select>
    <div id="regAlternatives"></div>`,
    button('close','Đóng')+(full?'':'<button id="regFlag" class="btn">Ghi hết chỗ</button>'));
  const excluded=()=>[...new Set(already.concat($('regUnavailable').value))];
  function flag(){
    registration.full[code]=excluded();
    delete registration.marks[regKey(current)];
  }
  if(!full)$('regFlag').onclick=()=>{flag();closeModal();refreshRegistration();};
  function show(){
    const choices=registrationBackups(byCode(code),chosenPlan(),prefs,excluded());
    const list=$('regAlternatives');
    list.innerHTML=choices.length?`<div class="notice">Đổi và ghim một nhóm dưới đây sẽ cập nhật lịch trong TimeKing, giữ nguyên các môn khác. Bạn cần chọn lại lớp trên QLĐT.</div>`+
      choices.map((o,i)=>`<button class="picker" data-backup="${i}"><span><strong>${esc(o.label)}</strong>${o.untimed?describeChoice(o):o.meetings.map(m=>`<small>${esc(m.kind)} · ${esc(describe(m))} · Tuần ${esc(m.raw||'chưa rõ')}</small>`).join('')}</span><b>Đổi &amp; ghim</b></button>`).join(''):
      '<div class="notice">Chưa có nhóm khác phù hợp. Bạn có thể quay lại Soạn lịch để thay đổi điều kiện hoặc xếp lại các môn.</div>';
    list.onclick=e=>{
      const selectedButton=e.target.closest('button[data-backup]');
      if(!selectedButton)return;
      const next=choices[+selectedButton.dataset.backup];
      const keep={...labelsOf(chosenPlan()),[code]:next.label};
      flag();pins[code]=next.label;
      closeModal();compute(keep,week);
      regFilter='all';refreshRegistration();toast('Đã đổi '+code+' sang '+next.label+'. Hãy kiểm tra lại trên QLĐT.');
    };
  }
  $('regUnavailable').onchange=show;show();
}
const registerActions={
  register:openRegistration,regCopy:copyRegistrationCode,regMark:markRegistration,regFull:chooseBackup,regReview:reviewRegistration,
  regStageAll:()=>{stageRemaining(chosenPlan(),registration);regFilter='all';refreshRegistration();},
  regDate:countdownDialog,regClearDate:()=>setCountdown(''),
  regSaveDate:()=>{if($('regDate').reportValidity())setCountdown($('regDate').value);},
  regFilter:id=>{regFilter=id;renderRegistration();},
  regStar:code=>{
    const stars=registration.stars;
    registration.stars=stars.includes(code)?stars.filter(c=>c!==code):stars.concat(code);
    refreshRegistration();
  },
  regUndo:code=>{
    delete registration.marks[regKey(chosenPlan().find(o=>o.code===code))];
    closeModal();refreshRegistration();
  },
  regCheckAll:()=>{
    for(const input of $('regResults').querySelectorAll('input'))input.checked=true;
    $('regResults').onchange();
  },
  regReset:()=>modal('Đặt lại tiến độ?',`<p class="copy">Xóa các dấu đã chọn, thành công và hết chỗ của nguồn lịch này trong TimeKing. Các lớp trên QLĐT và lịch đang soạn vẫn giữ nguyên.</p>`,
    button('close','Hủy')+button('regConfirmReset','Đặt lại','btn primary')),
  regConfirmReset:()=>{
    registration.marks={};registration.full={};regFilter='all';
    closeModal();refreshRegistration();
  }
};
