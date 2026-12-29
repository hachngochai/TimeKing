'use strict';
function courseDetails(code){
  const c=byCode(code);
  const current=chosenPlan().find(o=>o.code===code)?.label;
  modal(code+' · '+c.title,`<p class="copy">${c.credits?c.credits+' tín chỉ · ':''}${c.options.length} nhóm lớp. Chọn một nhóm để ghim lớp và xếp lại các môn khác.</p>
    ${c.options.map((o,i)=>{
      if(!inProgram(o,prefs.program))return '';
      const conflict=chosenPlan().find(other=>other.code!==code&&collide(other,o));
      const excluded=o.meetings.some(m=>prefs.off.includes(m.day)||m.start<prefs.start||m.end>prefs.end);
      return `<button class="picker ${current===o.label?'selected':''}" data-act="pin" data-id="${code}" data-index="${i}">
        <span><strong>Lớp ${esc(o.label)} ${current===o.label?'· Đang xếp':''}</strong>
        ${o.meetings.map(m=>`<small>${esc(m.kind)} ${o.ids.length>1?esc(m.id):''} ${esc(describe(m))}<br>Tuần ${esc(m.raw||'chưa rõ')}${m.teacher?' · '+esc(m.teacher):''}${m.group?' · '+esc(m.group):''}${m.program?' · '+esc(m.program):''}</small>`).join('')}
        ${excluded?'<small class="warn">Ngoài thời gian bạn chọn</small>':conflict?`<small class="warn">Trùng ${conflict.code} trong phương án hiện tại</small>`:''}</span>
        ${icon(pins[code]===o.label?'lock':current===o.label?'check':'right')}</button>`;
    }).join('')}`,button('remove','Bỏ học phần','btn warn',`data-id="${code}"`)+(pins[code]?button('unlock','Bỏ ghim','btn',`data-id="${code}"`):'')+button('close','Đóng','btn primary'));
}
function config(){
  const choices=[['standard','Theo thứ tự lớp trong tệp'],['walk','Ít thời gian đi bộ giữa các tòa'],['days','Ít ngày đến trường'],['gaps','Ít thời gian trống giữa các buổi'],['late','Hạn chế học sáng sớm'],['early','Hạn chế học chiều muộn']];
  modal('Tùy chọn xếp lịch',`<p class="copy">Kiểm tra trùng giờ theo từng tuần học. Các lớp đã ghim được giữ nguyên.</p>
    <label class="formlabel" for="rank">Thứ tự ưu tiên</label><select class="field" id="rank">${choices.map(([s,t])=>`<option value="${s}" ${s===prefs.rank?'selected':''}>${t}</option>`).join('')}</select>
    <strong class="formlabel">Ngày muốn nghỉ</strong>
    <div class="daychecks">${[2,3,4,5,6,7,8].map(d=>`<label><input type="checkbox" value="${d}" ${prefs.off.includes(d)?'checked':''}>${d===8?'CN':'T'+d}</label>`).join('')}</div>
    <div class="row"><label style="flex:1"><span class="formlabel">Học từ</span><input id="fromTime" type="time" value="${prefs.start?clock(prefs.start):''}"></label>
    <label style="flex:1"><span class="formlabel">Kết thúc trước hoặc lúc</span><input id="toTime" type="time" value="${prefs.end<1440?clock(prefs.end):''}"></label></div>
    <small style="margin-top:10px">Để trống nếu không giới hạn giờ. Nhấn vào từng học phần để ghim nhóm lớp.</small><small class="warn" id="configError"></small>`,
    button('clearConfig','Đặt lại')+button('applyConfig','Áp dụng và xếp','btn primary'));
}
function showPlans(){
  const summary=result.limited?'Đã giới hạn tìm kiếm. Có thể còn tổ hợp tốt hơn.':'Đã kiểm tra tất cả tổ hợp theo điều kiện hiện tại.';
  modal('Các phương án',`<p class="copy">Hiển thị ${result.plans.length} trong ${numberFormat(result.count)} lịch tìm được. ${summary}</p>`+
    result.plans.map((p,i)=>`<button class="picker ${i===planIndex?'selected':''}" data-act="jump" data-index="${i}"><span><strong>Phương án ${i+1} · ${new Set(p.flatMap(o=>o.meetings.map(m=>m.day))).size} ngày học</strong>
      <small>${walkPlanSummary(p)}</small>
      <small>${p.map(o=>o.code+' ('+esc(o.label)+')').join(' · ')}</small></span>${icon(i===planIndex?'check':'right')}</button>`).join(''));
}
function savePlan(){
  const title='Thời khóa biểu '+(getSaved().length+1);
  modal('Lưu lịch',`<label for="planName" class="formlabel">Tên thời khóa biểu</label>
    <input id="planName" autofocus maxlength="80" type="text" value="${title}">
    <div class="notice">Lưu ${selected.length} học phần và các lựa chọn lớp tương ứng ${account?'trong bảng riêng':'trên trình duyệt này'}. Ảnh và tệp gốc không được lưu. ${sample?'Đây là dữ liệu minh họa.':''}</div>`,
    button('close','Hủy')+button('confirmSave','Lưu lịch','btn primary'));
  $('planName').select();
  $('planName').onkeydown=e=>{if(e.key==='Enter')confirmSave();};
}
function confirmSave(){
  const title=clean($('planName').value);
  if(!title){$('planName').focus();return;}
  const saved=getSaved();
  saved.unshift({id:Date.now(),title,sample,filename,session:database.session,registrationSource:registrationSource(),pins,prefs,mode,filled,selection:selected.map(byCode),
    active:Object.fromEntries(chosenPlan().map(o=>[o.code,o.label]))});
  if(persist(saved)){closeModal();$('savedN').textContent=saved.length;toast('Đã lưu “'+title+'” '+(account?'vào bảng riêng.':'trên thiết bị này.'));}
}
function savedPage(){
  if(fix)finishFix();
  const saved=getSaved();
  showPage('library');$('savedN').textContent=saved.length||'';
  $('library').innerHTML=`<div class="headline"><h1>Lịch đã lưu</h1>${button('home',icon('calendar')+'Soạn lịch','btn primary')}</div>`+
    (!saved.length?emptyBlock('Chưa có lịch đã lưu','Chọn phương án phù hợp rồi nhấn Lưu lịch.','home','Soạn lịch'):
    '<div class="savedgrid">'+saved.map((s,i)=>`<article class="panel savedcard"><div class="between"><h2>${esc(s.title)}</h2>${button('delete',icon('trash'),'iconbtn',`data-index="${i}" aria-label="Xóa lịch"`)}</div>
      <small>${new Date(s.id).toLocaleDateString('vi-VN')} · ${esc(s.filename)}</small>
      <p>${s.selection.map(c=>esc(c.code)).join(' · ')}</p>
      ${button('restore','Mở lịch','btn',`data-index="${i}"`)}</article>`).join('')+'</div>');
}
function restore(index){
  const s=getSaved()[index];if(!s)return savedPage();
  sample=s.sample;filename=s.filename;pins=s.pins;prefs={...defaultPrefs(),...s.prefs};selected=s.selection.map(c=>c.code);
  if(sample) database=catalog([demoRows]);
  else if(!s.session||database.session!==s.session) {
    database={courses:new Map(s.selection.map(c=>[c.code,c])),registrationSource:s.registrationSource||s.session||s.id,validRows:s.selection.flatMap(c=>c.options.flatMap(o=>o.meetings)).length,issues:[],skippedSheets:0,unknownWeeks:0};
    toast('Đã mở các môn đã lưu. Tải lại tệp gốc để chọn thêm môn khác.');
  }
  resetStudio(s.mode||'auto');filled=!!s.filled;home();compute(s.active);
}
function download(name,data,type){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function exportDialog(){
  modal('Xuất thời khóa biểu',`<p class="copy">${chosenPlan().length}/${selected.length} môn đã xếp${fix?' · Đổi lớp':''} · ${week?'Tuần '+week:'Toàn học kỳ'}${sample?' · Dữ liệu mẫu':''}</p>
    <button class="picker" data-act="csv">${icon('sheet',22)}<span><strong>Tải bảng CSV</strong><small>Giờ, phòng, mã lớp và tuần của các buổi đang xem</small></span></button>
    <button class="picker" data-act="print">${icon('print',22)}<span><strong>In hoặc lưu PDF</strong><small>In theo chế độ xem hiện tại</small></span></button>
    <button class="picker" data-act="copy">${icon('copy',22)}<span><strong>Sao chép mã lớp</strong><small>Toàn bộ mã lớp của phương án, kể cả lớp kèm</small></span></button>
    <div class="notice">Đối chiếu lại với cổng đăng ký HUST. TimeKing không đăng ký lớp thay bạn.</div>`);
}
function exportCSV(){
  const rows=[['Mã HP','Tên học phần','Mã lớp','Loại lớp','Thứ','Thời gian','Tuần học','Phòng','Giảng viên','Nhóm','TC','Mã lớp kèm','Chương trình']];
  for(const m of sessions()){
    const o=chosenPlan().find(o=>o.code===m.code);
    const base=o.meetings.find(part=>/^(lt|lythuyet)$/.test(key(part.kind)))||o.meetings[0];
    rows.push([m.code,byCode(m.code).title,m.id,m.kind,dayName(m.day),clock(m.start)+'-'+clock(m.end),m.raw,m.room,m.teacher,m.group,byCode(m.code).credits||'',m.id===base.id?'':base.id,m.program||'']);
  }
  download('TimeKing-'+(sample?'mau-':'')+(week?'tuan-'+week:'hoc-ky')+'.csv',csvOutput(rows),'text/csv;charset=utf-8');
  closeModal();
}
async function copyClasses(){
  const value=[...new Set(chosenPlan().flatMap(o=>o.ids))].join('\n');
  try{await navigator.clipboard.writeText(value);closeModal();toast('Đã sao chép mã lớp.');}
  catch{modal('Sao chép mã lớp','<textarea id="copyArea" readonly></textarea>');$('copyArea').value=value;$('copyArea').select();}
}
function help(){
  modal('Hướng dẫn sử dụng',`<h3>1. Mở thời khóa biểu HUST</h3>
    <p class="copy">Tải tệp Excel .xlsx hoặc CSV của học kỳ. Có thể kéo thả tệp cùng ảnh vào trang. Bảng cần mã học phần, mã lớp, thứ và giờ học. ${button('template','Tải tệp mẫu','textbtn')}</p>
    <h3>2. Thêm mã học phần</h3>
    <p class="copy">Chọn ảnh chụp danh sách môn hoặc dán bằng Ctrl + V. Để nhận dạng tốt nhất, cắt sát cột mã, giữ ảnh thẳng và rõ. Kiểm tra từng mã trước khi xếp. Dùng “Thêm” để tìm mã thủ công.</p>
    <h3>3. Chọn cách xếp lịch</h3>
    <p class="copy">Tự động tìm lịch đủ môn. Thủ công chỉ hiện các lớp đã ghim. Kết hợp cho phép ghim trước rồi xếp các môn còn lại. Chuyển chế độ giữ nguyên các lớp ghim.</p>
    <p class="copy">Tìm mã lớp, tên môn hoặc giảng viên. Mở học phần để xem từng nhóm, rê chuột hoặc nhấn biểu tượng mắt để xem trước cả kỳ. Ghim hoặc kéo nhóm vào bảng để xếp đúng giờ trong tệp. Khi lọc theo chương trình, các nhóm không có thông tin sẽ bị ẩn.</p>
    <p class="copy">Nhấn Bản đồ để xem các chặng đi bộ, đặt mốc thời gian D3 đến D9, hoặc chọn Ít đi bộ để xếp lại cả kỳ. Các giá trị là ước tính, ưu tiên lịch ít chặng chưa rõ trước rồi đến tổng thời gian.</p>
    <p class="copy">Chọn một môn để ghim lớp. Dùng nút tùy chọn bên cạnh “Xếp lịch tự động” để chọn ngày nghỉ và giới hạn giờ. Xem tuần cụ thể khi các lớp học luân phiên.</p>
    <p class="copy">Bật <b>Đổi lớp</b> để kéo môn đến ô xanh hoặc chạm lần lượt vào môn và giờ mới. Ô đỏ báo trùng lịch hoặc ngoài khung giờ bạn chọn. Khi đổi lớp, cả nhóm buổi học và lớp kèm sẽ thay đổi cùng nhau cho toàn kỳ. Môn đã đổi được ghim, các môn khác giữ nguyên. Dùng Ctrl + Z để hoàn tác, Ctrl + Y để làm lại rồi chọn Xong.</p>
    <h3>4. So sánh và lưu</h3>
    <p class="copy">Nhấn số phương án để xem danh sách. Lưu lịch vào trình duyệt, xuất CSV, in PDF hoặc sao chép mã lớp.</p>
    <h3>5. Đăng ký nhanh</h3>
    <p class="copy">Chọn Đối chiếu ảnh để đọc mã học phần và mã lớp trên cùng một hàng. So với ảnh gốc, sửa các mã, tích từng lớp thành công rồi xác nhận lưu. Các lớp cũ và bản đang soạn được giữ nguyên.</p>
    <p class="copy">Mở QLĐT, nhấn mã lớp trong TimeKing để sao chép và tìm lớp bên QLĐT. Đánh dấu các môn đã chọn để gom thành một lượt. Mỗi lần xác nhận, hãy nhập OTP 6 số trực tiếp trên QLĐT. Đối chiếu kết quả rồi đánh dấu những môn thành công. Nếu hết chỗ, chọn mã bị đầy để xem lớp thay thế phù hợp với lịch cả kỳ.</p>
    <div class="notice">Lịch mẫu là dữ liệu giả lập. Hãy đối chiếu mã lớp, loại lớp, tuần, nhóm và điều kiện đăng ký trên hệ thống của trường. Không gửi mật khẩu vào TimeKing. Quét kỹ cần tải Tesseract.js từ mạng, quá trình đọc ảnh diễn ra trên thiết bị.</div>`,button('demo','Xem lịch mẫu')+button('close','Đã hiểu','btn primary'));
}
function renderTheme(dark){
  document.documentElement.classList.toggle('dark',dark);$('theme').innerHTML=icon(dark?'sun':'moon',20);
}
function run(){
  if(mode==='manual')return nextCourse();
  if(mode==='hybrid')filled=true;
  compute();
  if(result.count)toast(`Tìm được ${result.limited?'ít nhất ':''}${numberFormat(result.count)} phương án${result.count>60?', hiển thị 60 lịch đầu':''}.`);
  if(media.matches)$('calendar').parentElement.scrollIntoView({behavior:'smooth',block:'start'});
}
let pairNext=false;
const actions={
  ...registerActions,...dktcActions,...accountActions,enrollment:()=>showEnrollment(),syncEnrollment:()=>syncEnrollment(),photoEnrollment,
  ...studioActions,routes:showRoutes,walk:()=>prioritizeWalk(),
  fix:()=>fix?finishFix():enterFix(),
  pickFix:code=>pickFix(code,true),chooseSlot:(_,index)=>chooseSlot(index),
  chooseGroup:(slot,i)=>{const option=fix.slots[+slot].choices[i];closeModal();commitMove(option);},
  undo:()=>stepFix(-1),redo:()=>stepFix(1),
  home,help,saved:savedPage,close:closeModal,source:()=>database.dktc?dktcBrowse():sourceInfo(),add:addCourses,save:savePlan,confirmSave,config,run,plans:showPlans,
  export:exportDialog,csv:exportCSV,print:()=>{closeModal();window.print();},copy:copyClasses,
  theme:()=>{const dark=!document.documentElement.classList.contains('dark');renderTheme(dark);if(account)queueSync();else try{localStorage.setItem('tkTheme',dark?'dark':'light');}catch{}},
  sheet:()=>{pairNext=false;$('sheetFile').click();},sheetAndPics:()=>{pairNext=true;$('sheetFile').click();},
  pic:()=>$('imageFile').click(),tryPics:()=>scanImages(pendingImages),acceptFile,
  template:()=>download('TimeKing-mau.csv',csvOutput(demoRows),'text/csv;charset=utf-8'),
  manual:()=>reviewCodes(''),applyCodes:()=>applyCodes([...pendingCodes]),
  grid:()=>{manualView=true;view='grid';renderCalendar();},list:()=>{manualView=true;view='list';renderCalendar();},
  prev:()=>{planIndex=(planIndex+result.plans.length-1)%result.plans.length;render();},
  next:()=>{planIndex=(planIndex+1)%result.plans.length;render();},
  jump:(_,i)=>{planIndex=i;closeModal();render();},
  course:courseDetails,all:()=>{week=0;render();},
  remove:code=>{closeModal();selected=selected.filter(c=>c!==code);delete pins[code];compute();},
  pin:(code,i)=>{closeModal();placeOption(code,i);},
  unlock:code=>{delete pins[code];closeModal();compute();},
  clearConfig:()=>{prefs=defaultPrefs();closeModal();compute();},
  applyConfig:()=>{
    const start=minute($('fromTime').value)||0,end=$('toTime').value?minute($('toTime').value):1440;
    if(start>=end){$('configError').textContent='Giờ kết thúc phải sau giờ bắt đầu.';return;}
    const next={...prefs,off:[...document.querySelectorAll('.daychecks input:checked')].map(i=>+i.value),start,end,rank:$('rank').value};
    const blocked=pinnedPlan(database.courses,selected,pins).find(o=>o.meetings.some(m=>!allowedTime(m,next)));
    if(blocked){$('configError').textContent='Điều kiện loại lớp đã ghim '+blocked.code+'. Bỏ ghim hoặc đổi khung giờ.';return;}
    prefs=next;closeModal();compute();
  },
  restore:(_,i)=>restore(i),
  delete:(_,i)=>{const item=getSaved()[i];if(item)modal('Xóa lịch đã lưu?',`<p class="copy">${esc(item.title)} sẽ bị xóa khỏi ${account?'bảng riêng trên mọi thiết bị':'trình duyệt này'}.</p>`,button('close','Hủy')+button('confirmDelete','Xóa lịch','btn warn',`data-id="${item.id}"`));},
  confirmDelete:id=>{if(persist(getSaved().filter(item=>String(item.id)!==id))){closeModal();savedPage();}},
  reset:()=>modal('Đặt lại lịch?',`<p class="copy">Bỏ tất cả học phần đang chọn, lớp đã ghim và tùy chọn thời gian. Giữ nguyên nguồn dữ liệu và lịch đã lưu.</p>`,button('close','Hủy')+button('demo','Dùng lịch mẫu')+button('empty','Đặt lại','btn primary')),
  empty:()=>{closeModal();selected=[];pins={};prefs=defaultPrefs();resetStudio();home();compute();},
  demo:()=>{closeModal();demo();}
};
$('register').addEventListener('click',openPortalWindow);
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');
  if(!b||b.disabled)return;
  if(preview&&!['preview','place','cancelPreview'].includes(b.dataset.act)){
    const ghost=b.classList.contains('ghostEvent');
    const option=preview.option;cancelPreview();
    if(ghost)return placeOption(option.code,byCode(option.code).options.indexOf(option));
  }
  actions[b.dataset.act]?.(b.dataset.id,+b.dataset.index);
});
$('week').onchange=e=>{cancelPreview();week=+e.target.value;renderWalkBar();renderCalendar();queueSync();};
$('modal').addEventListener('cancel',e=>{e.preventDefault();closeModal();});
$('modal').addEventListener('click',e=>{
  if(e.target!==$('modal'))return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
for(const id of ['sheetFile','imageFile'])$(id).onchange=e=>{
  const files=[...e.target.files];e.target.value='';
  if(id==='sheetFile'&&pairNext)files.push(...pendingImages);
  pairNext=false;pendingImages=[];if(files.length)processFiles(files);
};
document.addEventListener('paste',e=>{
  const files=Array.from(e.clipboardData.files).filter(f=>f.type.startsWith('image/'));
  if($('photoImport')){
    if(files.length){e.preventDefault();$('photoFile').acceptFiles(files);}
    return;
  }
  if(!$('register').hidden)return;
  if(files.length){e.preventDefault();processFiles(files);}
});
document.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();
  if(!$('register').hidden||$('photoImport'))return;
  const isPic=e.dataTransfer.items[0]?.type.startsWith('image/');
  $(isPic?'picDrop':'sheetDrop').classList.add('over');
});
function endDrag(){for(const el of document.querySelectorAll('.over'))el.classList.remove('over');}
document.addEventListener('dragleave',endDrag);
document.addEventListener('drop',e=>{
  e.preventDefault();endDrag();
  if(!e.dataTransfer.files.length)return;
  if($('photoImport'))$('photoFile').acceptFiles([...e.dataTransfer.files]);
  else if($('register').hidden)processFiles(e.dataTransfer.files);
});
$('subjects').addEventListener('pointerover',e=>{
  const code=e.target.closest('.subject')?.dataset.course;
  document.querySelectorAll('.event').forEach(el=>el.classList.toggle('lit',el.dataset.id===code));
});
$('subjects').addEventListener('pointerleave',()=>document.querySelectorAll('.event.lit').forEach(el=>el.classList.remove('lit')));
media.addEventListener('change',()=>{if(!manualView&&!fix){view=media.matches?'list':'grid';renderCalendar();}renderStudio();});
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon,['down','plus'].includes(el.dataset.icon)?16:18));
try{renderTheme(localStorage.getItem('tkTheme')==='dark');}catch{renderTheme(false);}
startPlanner();
resumeAccount();
