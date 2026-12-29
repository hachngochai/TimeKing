'use strict';
// This snapshot is independent of tentative choices, pins and manual checkmarks.
const enrollmentKey='timeking:confirmed:v1';
let confirmed=null;
function confirmedRows(records){
  return records.filter(r=>r.success).map(({id,code,title,kind,link,credits,meetings})=>
    ({id,code,title,kind,link,credits,meetings,success:true,note:'',result:'Thành công',status:'',seats:'',closed:false,full:false}));
}
function enrollmentDiff(previous,records,replace=false){
  const id=r=>r.code+'-'+r.id;
  const before=new Map(previous.map(r=>[id(r),r]));
  const incoming=confirmedRows(records);
  const keys=new Set(incoming.map(id));
  const added=incoming.filter(r=>!before.has(id(r)));
  const changed=incoming.filter(r=>before.has(id(r))&&JSON.stringify(before.get(id(r)))!==JSON.stringify(r));
  const absent=previous.filter(r=>!keys.has(id(r)));
  const rows=replace?incoming:[...incoming,...absent];
  const courses=new Map(rows.map(r=>[r.code,r.credits]));
  return {added,changed,absent,rows,credits:[...courses.values()].reduce((s,c)=>s+c,0),count:courses.size};
}
function currentEnrollment(){
  return confirmed||{rows:confirmedRows(database.dktc?.records||[]),term:'',at:0};
}
function enrollmentList(rows,w=0){
  const timed=rows.flatMap(r=>r.meetings.map(m=>({r,m})))
    .filter(({m})=>!w||!weeksOf(m.raw).length||weeksOf(m.raw).includes(w))
    .sort((a,b)=>a.m.day-b.m.day||a.m.start-b.m.start);
  const item=({r,m})=>`<div class="enrolled"><b>${m?clock(m.start)+'–'+clock(m.end):'Chưa xếp giờ'}</b>
    <div><strong>${esc(r.code)}${r.title===r.code?'':' · '+esc(r.title)}</strong>
    <small>Lớp ${esc(r.id)} · ${esc(r.kind)}${m?' · '+esc(m.room||'Chưa rõ phòng')+' · Tuần '+esc(m.raw||'chưa rõ'):''}</small></div></div>`;
  const unscheduled=rows.filter(r=>!r.meetings.length);
  return timed.map((pair,i)=>(timed[i-1]?.m.day!==pair.m.day?'<h3>'+dayName(pair.m.day)+'</h3>':'')+item(pair)).join('')+
    (w&&!timed.length?'<p class="copy">Tuần này chưa có buổi học xác định.</p>':'')+
    (unscheduled.length?'<h3>Chưa có giờ học</h3>'+unscheduled.map(r=>item({r})).join(''):'');
}
function showEnrollment(receipt=''){
  const {rows,term,at,reviewedCount}=currentEnrollment();
  if(!receipt&&reviewedCount)receipt='Lần đối chiếu ảnh gần nhất · '+reviewedCount+' lớp';
  const {credits,count}=enrollmentDiff([],rows);
  const weeks=[...new Set(rows.flatMap(r=>r.meetings.flatMap(m=>weeksOf(m.raw))))].sort((a,b)=>a-b);
  const matching=sample?[]:chosenPlan().filter(o=>o.ids.length&&o.ids.every(id=>rows.some(r=>r.code===o.code&&r.id===id)));
  modal('Lịch đã đăng ký',rows.length?`<div id="enrollView">
    ${receipt?'<div class="photoReceipt" role="status">'+progressLabel('done')+esc(receipt)+'</div>':''}
    <div class="between"><strong>${count} học phần · ${credits} tín chỉ</strong><select id="enrollWeek" aria-label="Lọc tuần đã đăng ký" class="field"><option value="0">Cả học kỳ</option>
    ${weeks.map(n=>`<option value="${n}">Tuần ${n}</option>`).join('')}</select></div>
    <small>${term?'Kỳ '+esc(term)+' · ':''}${at?'Cập nhật '+new Date(at).toLocaleString('vi-VN'):'Theo bảng ĐKTC đang mở'} · Chỉ tính lớp thành công</small>
    ${rows.some(r=>!r.credits)?'<small>Có môn chưa rõ hoặc không tính tín chỉ.</small>':''}
    <div id="enrollAgenda">${enrollmentList(rows)}</div>
    ${matching.length?`<button class="textbtn" id="enrollMark">Đánh dấu đã đăng ký cho ${matching.length} học phần trùng mã lớp</button>`:''}
    </div>`:`<p class="copy">Lịch này chỉ hiển thị các lớp đã đăng ký thành công trên ĐKTC. Bạn có thể kiểm tra lịch theo tuần mà vẫn giữ phương án đang soạn.</p>`,
    button('close','Đóng')+(rows.length?'<button class="btn" id="enrollPlan">Soạn từ lịch này</button>':'')+
    button('photoEnrollment',icon('scan',17)+'Đối chiếu ảnh')+button('syncEnrollment','Cập nhật từ ĐKTC','btn primary'));
  if(!rows.length)return;
  $('enrollWeek').onchange=e=>$('enrollAgenda').innerHTML=enrollmentList(rows,+e.target.value);
  if(matching.length)$('enrollMark').onclick=()=>{
    closeModal();openRegistration();
    for(const o of matching)registration.marks[regKey(o)]='done';
    refreshRegistration();toast('Đã cập nhật các nhóm khớp đủ mã lớp.');
  };
  $('enrollPlan').onclick=()=>{
    const db=dktcCatalog(rows);
    if(Object.keys(db.dktc.locked).length!==count){
      toast('Chưa xác định đủ nhóm lớp kèm. Hãy nhập bảng đầy đủ.');return;
    }
    modal('Soạn từ lịch đã đăng ký?',`<p class="copy">Thay bản đang soạn bằng ${count} học phần đã đăng ký. Nguồn mới chỉ có các lớp này. Lịch đã lưu vẫn được giữ nguyên.</p>`,
      button('enrollment','Quay lại')+'<button class="btn primary" id="startEnrolled">Thay bản đang soạn</button>');
    $('startEnrolled').onclick=()=>{
      db.registrationSource=Date.now();
      if(!account)try{sessionStorage.setItem(lastGridKey,JSON.stringify({records:rows,id:db.registrationSource}));}catch{}
      closeModal();openDktc(db);
    };
  };
}
function syncEnrollment(text='',semester=''){
  const previous=currentEnrollment();
  modal('Cập nhật từ ĐKTC',`<p class="copy">Mở <a href="https://e.hust.edu.vn/dktc/" target="_blank" rel="noopener noreferrer">ĐKTC HUST</a> → Bước 1. Sao chép các bảng từ số thứ tự đến sĩ số rồi dán bên dưới. Chỉ các dòng thành công được đưa vào lịch riêng.</p>
    <label class="formlabel" for="enrollTerm">Học kỳ (nếu có)</label><input id="enrollTerm" type="text" inputmode="numeric" maxlength="5" placeholder="Mã học kỳ 5 chữ số">
    <label class="formlabel" for="enrollText">Bảng lớp ĐKTC</label>
    <textarea id="enrollText" spellcheck="false" maxlength="3000000" autofocus placeholder="Ctrl + V để dán bảng lớp"></textarea>
    <small>Không dán mã OTP, mật khẩu hoặc thông tin tài khoản. ${account?'Khi xác nhận, lịch sẽ đồng bộ vào bảng riêng của bạn.':'Lịch được giữ trong thẻ này.'}</small>
    <div id="enrollPreview" aria-live="polite"></div>
    <label class="dktcRemember" id="replaceLabel" hidden><input type="checkbox" id="replaceEnroll">Tôi đã sao chép đủ bảng, bỏ những lớp không còn trong kết quả mới</label>`,
    button('enrollment','Quay lại')+'<button class="btn primary" id="applyEnroll" disabled>Cập nhật lịch riêng</button>');
  const input=$('enrollText'),term=$('enrollTerm'),apply=$('applyEnroll'),summary=$('enrollPreview'),replace=$('replaceEnroll');
  let next;
  const update=()=>{
    apply.disabled=true;$('replaceLabel').hidden=true;summary.replaceChildren();
    if(!input.value.trim())return;
    try{
      if(term.value&&!/^\d{5}$/.test(term.value))throw Error('Hãy dùng mã kỳ gồm 5 chữ số.');
      const records=readDktcGrid(input.value);
      const different=previous.term&&term.value&&previous.term!==term.value;
      const diff=enrollmentDiff(previous.rows,records,replace.checked);
      const {added,changed,absent,rows,count,credits}=diff;
      if(!records.some(r=>r.success)&&!previous.rows.length)throw Error('Chưa thấy lớp nào có trạng thái thành công.');
      $('replaceLabel').hidden=!absent.length&&!different;
      const list=items=>items.map(r=>esc(r.code+' · '+r.id)).join(', ');
      summary.innerHTML=`<div class="notice"><b>${count} học phần · ${credits} tín chỉ</b>
        <br>${records.filter(r=>r.success).length}/${records.length} lớp thành công · Thêm ${added.length} · Thay đổi ${changed.length}
        ${added.length?'<br>Thêm '+list(added):''}${changed.length?'<br>Đổi thông tin '+list(changed):''}
        ${absent.length?'<br>'+(replace.checked?'Sẽ bỏ ':'Giữ lớp cũ chưa thấy trong lần này ')+list(absent):''}
        ${different?'<br>Khác học kỳ. Chỉ thay lịch khi đã kiểm tra đầy đủ.':''}</div>`+enrollmentList(rows);
      if(different&&!replace.checked)return;
      next={rows,term:term.value||previous.term};apply.disabled=false;
    }catch(e){summary.textContent=e.message;}
  };
  term.value=semester||previous.term;input.value=text;
  input.oninput=term.oninput=()=>{replace.checked=false;update();};
  replace.onchange=update;
  apply.onclick=()=>{
    confirmed={...next,at:Date.now()};
    if(account)queueSync();
    else try{sessionStorage.setItem(enrollmentKey,JSON.stringify(confirmed));}catch{toast('Không thể giữ lịch khi tải lại trang.');}
    showEnrollment();
  };
  update();
}
try{
  const cached=JSON.parse(sessionStorage.getItem(enrollmentKey));
  if(Array.isArray(cached?.rows))confirmed=cached;
}catch{}
// An optional, user-initiated browser action can prefill the preview. It
// cannot commit a change or read anything from the TimeKing workspace.
window.addEventListener('message',event=>{
  const data=event.data;
  if(event.source!==window||event.origin!==location.origin||location.origin!=='https://hachngochai.github.io'||
    data?.type!=='timeking:preview-enrollment'||typeof data.text!=='string'||data.text.length>3000000||
    typeof data.term!=='string'||!/^(\d{5})?$/.test(data.term))return;
  if($('modal').open||processing||fix||accountBusy){toast('Đóng hộp thoại hoặc kết thúc chỉnh sửa rồi gửi lại bảng lớp.');return;}
  syncEnrollment(data.text,data.term);
});
