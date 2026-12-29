'use strict';

// Only the visible class grid is imported. Ignore surrounding navigation and
// account text. One row can contain several lines in each timetable column.
function readDktcGrid(text){
  if(text.length>3000000)throw Error('Bảng quá lớn. Hãy sao chép từng nhóm học phần.');
  const source=text.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ');
  const starts=[...source.matchAll(/^ *\t?(\d+)\t(\d{4,12})\t/gm)];
  const records=new Map();
  for(const [i,start] of starts.entries()){
    const cells=source.slice(start.index,starts[i+1]?.index)
      .trimStart().split('\t',14).map(clean);
    const [,id,note,course,type,link,credits,days,times,weeks,rooms,status,result,capacity]=cells;
    const match=course?.match(/^([a-z]{1,8}\d[a-z\d]{1,12})\s*[-–—]\s*(.+)$/i);
    if(!match||cells.length<14||!type)throw Error('Thiếu cột ở lớp '+id+'. Sao chép đủ hàng từ số thứ tự đến sĩ số.');
    const code=normCode(match[1]),title=clean(match[2]);
    const counts=capacity.match(/^(\d+)\s*\/\s*(\d+)/);
    const success=['thanhcong','dadangky'].includes(key(result));
    const closed=/dongdangky|dadong|chuamo|hethan|ngungdangky|dahuy/.test(key(status));
    const full=!!(counts&&+counts[1]>=+counts[2])||key(result)==='hetcho';
    const kind=clean(type.replace(/\s*\((?:Off|On)line\)$/i,''));
    const record={code,title,id,kind,note,link,credits:parseFloat(credits)||0,status,result,success,closed,full,
      seats:counts?counts[1]+'/'+counts[2]:'',meetings:[]};
    if(days||times||weeks||rooms){
      const [dayLines,timeLines,weekLines,roomLines]=[days,times,weeks,rooms].map(s=>s.split('\n').map(clean));
      const n=dayLines.length;
      if(!days||!times||timeLines.length!==n||[weekLines,roomLines].some(lines=>lines.length!==n&&lines.length!==1))
        throw Error('Các cột lịch học của lớp '+id+' không khớp số buổi. Kiểm tra lại bảng đã sao chép.');
      for(let j=0;j<n;j++){
        const day=dayLines[j],time=timeLines[j],part=fold(day).match(/\((s|c|t|sang|chieu|toi)\)/)?.[1];
        const fields={day,time,part:part==='t'?'toi':part};
        const when=parseTime(k=>fields[k]||'');
        if(!when||(!part&&/^tiet\s*[1-6]\b/.test(fold(time))))
          throw Error('Chưa xác định được giờ hoặc buổi sáng/chiều của lớp '+id+'.');
        record.meetings.push({...when,raw:weekLines[j]??weekLines[0],room:roomLines[j]??roomLines[0]});
      }
    }
    const k=code+'-'+id;
    if(records.has(k)&&JSON.stringify(record)!==JSON.stringify(records.get(k)))
      throw Error('Lớp '+id+' có hai dòng khác nhau. Hãy dùng một bản mới nhất.');
    records.set(k,record);
  }
  if(!records.size)throw Error('Chưa thấy hàng dữ liệu ĐKTC. Sao chép bảng lớp ở Bước 1, gồm cả cột số thứ tự, mã lớp và sĩ số.');
  return [...records.values()];
}
const dktcUnavailable=r=>!r.success&&(r.closed||r.full);
function dktcCatalog(records){
  const header=['Mã HP','Tên học phần','Mã lớp','Loại lớp','Thứ','Thời gian','Tuần','Phòng','TC','Mã lớp kèm','Ghi chú'];
  const rows=[],groups=new Map();
  for(const r of records){
    if(!groups.has(r.code))groups.set(r.code,new Map());
    groups.get(r.code).set(r.id,r);
    for(const m of r.meetings)rows.push([r.code,r.title,r.id,r.kind,m.day,clock(m.start)+'-'+clock(m.end),m.raw,m.room,r.credits,r.link,r.note]);
  }
  const db=rows.length?catalog([[header,...rows]]):{courses:new Map(),validRows:0,issues:[],skippedSheets:0,unknownWeeks:0};
  const locked={};
  for(const [code,items] of groups){
    const list=[...items.values()];
    const course=db.courses.get(code)||{code,title:list[0].title,credits:list[0].credits,options:[]};
    // Do not make up an hour for an internship or project. Such a class
    // may be explicitly pinned, but cannot collide with timed meetings.
    for(const r of list)if(!r.meetings.length&&!r.link){
      course.options.push({code,ids:[r.id],label:r.id,meetings:[],untimed:r});
    }
    course.options=course.options.filter(o=>o.ids.every(id=>!dktcUnavailable(items.get(id))));
    const registered=list.filter(r=>r.success);
    if(registered.length){
      const option=course.options.find(o=>registered.length===o.ids.length&&registered.every(r=>o.ids.includes(r.id)));
      if(option){option.registered=true;locked[code]=option.label;}
      else db.issues.push(code+' · Kiểm tra nhóm lớp đã đăng ký và mã lớp kèm.');
    }
    if(course.options.length)db.courses.set(code,course);
    else db.courses.delete(code);
  }
  db.dktc={records,locked};
  return db;
}
function summarizeDktc(records){
  return {
    count:records.length,courses:new Set(records.map(r=>r.code)).size,
    success:records.filter(r=>r.success).length,closed:records.filter(r=>r.closed).length,
    full:records.filter(r=>r.full).length,untimed:records.filter(r=>!r.meetings.length).length
  };
}
const lastGridKey='timeking:dktc:v1';
function dktcPaste(){
  modal('Nhập bảng lớp ĐKTC',`<p class="copy">Trên <a href="https://e.hust.edu.vn/dktc/" target="_blank" rel="noopener noreferrer">ĐKTC HUST</a>, mở <b>Bước 1 · Chọn lớp</b>. Bôi đen các bảng cần dùng, từ cột số thứ tự đến sĩ số, rồi sao chép và dán bên dưới.</p>
    <label class="formlabel" for="dktcText">Bảng lớp đã sao chép</label>
    <textarea id="dktcText" autofocus spellcheck="false" autocomplete="off" maxlength="3000000" placeholder="Dán bảng bằng Ctrl + V"></textarea>
    <small>Chỉ dán bảng lớp. Không nhập mật khẩu, OTP hoặc mã QR. ${account?'Khi nhập, bảng lớp sẽ được đồng bộ vào tài khoản TimeKing.':'TimeKing xử lý dữ liệu trong trình duyệt.'}</small>
    <div id="dktcSummary" role="status"></div>
    <label class="dktcRemember" ${account?'hidden':''}><input type="checkbox" id="dktcKeep" checked> Giữ bản nhập khi tải lại thẻ này</label>`,
    button('close','Hủy')+'<button class="btn primary" id="loadDktc" disabled>Duyệt và nhập</button>');
  let db;
  const area=$('dktcText'),apply=$('loadDktc');
  area.oninput=()=>{
    apply.disabled=true;
    const summary=$('dktcSummary');
    if(!area.value.trim()){summary.replaceChildren();return;}
    try{
      db=dktcCatalog(readDktcGrid(area.value));
      const s=summarizeDktc(db.dktc.records);
      summary.innerHTML=`<div class="notice"><b>${s.courses} học phần · ${s.count} lớp · ${db.validRows} buổi</b><br>${s.success} đã đăng ký · ${s.closed} đã đóng · ${s.full} hết chỗ · ${s.untimed} chưa có giờ<br>Thay lịch đang soạn và ghim các lớp đã đăng ký thành công. Lịch đã lưu được giữ nguyên.</div>`;
      apply.disabled=false;
    }catch(error){summary.textContent=error.message;}
  };
  apply.onclick=()=>{
    const save=$('dktcKeep').checked;
    db.registrationSource=Date.now();
    if(!account)try{
      if(save){
        sessionStorage.setItem(lastGridKey,JSON.stringify({records:db.dktc.records,id:db.registrationSource}));
      }else sessionStorage.removeItem(lastGridKey);
    }catch{toast('Không thể lưu bản nhập khi tải lại thẻ này.');}
    closeModal();openDktc(db);
  };
}
function openDktc(db){
  const s=summarizeDktc(db.dktc.records);
  setSource(db,'ĐKTC · '+s.count+' lớp');
  pins={...db.dktc.locked};selected=Object.keys(pins);
  resetStudio('hybrid');compute();
  toast(`Đã nhập ${s.count} lớp. Ghim ${selected.length} học phần đã đăng ký. Liên kết “Bảng ĐKTC” hiển thị tất cả lớp.`);
}
function startPlanner(){
  try{
    const saved=JSON.parse(sessionStorage.getItem(lastGridKey));
    const records=Array.isArray(saved)?saved:saved?.records;
    if(records?.length){
      const db=dktcCatalog(records);
      db.registrationSource=saved.id;
      openDktc(db);return;
    }
  }catch{}
  demo();
}
function dktcBrowse(){
  const data=database.dktc.records,s=summarizeDktc(data);
  modal('Bảng ĐKTC · '+s.count+' lớp',`<div id="dktcView">
    <p class="copy">${s.courses} học phần · ${s.success} đã đăng ký · ${s.closed} đã đóng · ${s.full} hết chỗ · ${s.untimed} chưa có giờ</p>
    <div class="dktcFilters"><input id="dktcSearch" type="search" placeholder="Mã lớp, học phần, ghi chú…" aria-label="Tìm trong bảng ĐKTC">
      <select id="dktcFilter" class="field" aria-label="Lọc lớp ĐKTC"><option value="all">Tất cả lớp</option><option value="success">Đã đăng ký</option><option value="open">Còn chỗ</option><option value="closed">Đã đóng</option><option value="full">Hết chỗ</option><option value="untimed">Chưa có giờ</option></select></div>
    <small id="dktcFound" role="status"></small><div id="dktcRows"></div>
    <small>Trạng thái và sĩ số tại lúc sao chép. Lớp đóng hoặc hết chỗ chỉ để tra cứu. Kiểm tra điều kiện trên ĐKTC trước khi chọn.</small>
    </div>`,button('dktcPaste','Nhập bảng mới')+button('close','Đóng','btn primary'));
  const show=()=>{
    const q=key($('dktcSearch').value),filter=$('dktcFilter').value;
    const filtered=data.filter(r=>(!q||key([r.id,r.code,r.title,r.note,r.kind].join(' ')).includes(q))&&
      (filter==='all'||(filter==='open'?!r.success&&!dktcUnavailable(r):filter==='untimed'?!r.meetings.length:r[filter])));
    $('dktcFound').textContent=filtered.length+' / '+data.length+' lớp';
    const box=$('dktcRows');
    box.innerHTML=filtered.map(r=>{
      const status=r.success?'Đã đăng ký':r.closed?'Đã đóng':r.full?'Hết chỗ':r.status;
      const options=byCode(r.code)?.options.filter(o=>o.ids.includes(r.id))||[];
      const cls=r.success?'registered':dktcUnavailable(r)?'unavailable':'';
      return `<article class="dktcRow">
        <div><strong>${esc(r.code)} · ${esc(r.title)}</strong><small>${esc(r.kind)} · ${esc(r.note)}${r.link?' · Kèm '+esc(r.link):''}</small>
        ${r.meetings.map(m=>`<small>${esc(describe(m))} · Tuần ${esc(m.raw||'chưa rõ')}</small>`).join('')||'<small>Chưa có giờ học</small>'}</div>
        <div><b class="${cls}">${esc(status)}</b><small>${esc(r.seats)}</small></div>
        <div>${button('dktcCopy',esc(r.id)+icon('copy',15),'regCode',`data-id="${esc(r.id)}" title="Sao chép mã lớp"`)}
        ${!options.length||r.success?'':button('dktcFind','Xem trong lịch','textbtn',`data-id="${esc(r.id)}"`)}</div>
      </article>`;
    }).join('')||'<p class="notice">Không có lớp phù hợp.</p>';
    box.scrollTop=0;
  };
  $('dktcSearch').oninput=show;$('dktcFilter').onchange=show;show();
}
const dktcActions={
  dktcPaste,dktcBrowse,
  dktcFind:id=>{closeModal();home();setWide(false);searchField.value=id;searchField.oninput();searchField.focus();},
  dktcCopy:async id=>{
    try{await navigator.clipboard.writeText(id);$('dktcFound').textContent='Đã sao chép mã lớp '+id;}
    catch{$('dktcFound').textContent='Mã lớp '+id+' · Nhấn Ctrl + C để sao chép';$('dktcSearch').value=id;$('dktcSearch').select();}
  }
};
