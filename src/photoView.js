'use strict';

const progressText=state=>state==='done'?'Đã duyệt':state==='todo'?'Chưa thao tác':'Đang thực hiện';
function progressLabel(state){
  const label=progressText(state);
  return `<span class="reviewState ${state==='done'?'approved':state==='todo'?'idle':'pending'}">${label}</span>`;
}

async function savePhotoReview(diff,term,groups){
  if(!diff.chosen.length)throw Error('Hãy chọn ít nhất một lớp hợp lệ.');
  const next={rows:diff.rows,term,at:Date.now(),reviewedCount:diff.chosen.length};
  let marks,warning='';
  if(groups.length){
    loadRegistration();
    marks=structuredClone(registration);
    for(const o of groups)marks.marks[regKey(o)]='done';
  }
  if(account){
    if(cloud.error==='board-conflict')throw Error(boardMessage({code:cloud.error}));
    const progress=marks?{...account.progress,[registrationId]:marks}:account.progress;
    try{encodeBoard({...snapshotBoard(),progress,confirmed:next});}
    catch(e){throw Error(boardMessage(e));}
    account.progress=progress;
  }else{
    try{sessionStorage.setItem(enrollmentKey,JSON.stringify(next));}
    catch{throw Error('Không lưu được lịch trong thẻ này. Kiểm tra dung lượng và quyền lưu của trình duyệt.');}
    if(marks)try{sessionStorage.setItem(regStoreKey(),JSON.stringify(marks));}
    catch{warning='Tiến độ đánh dấu chỉ giữ đến khi tải lại.';}
  }
  confirmed=next;
  if(marks){
    registration=marks;
    if(!$('register').hidden)renderRegistration();
  }
  if(!account)return 'Đã lưu trong thẻ này. '+warning;
  const state=cloud;
  queueSync();
  await saveBoard(state);
  if(state!==cloud)return '';
  if(state.dirty||state.error)return 'Chưa đồng bộ lên máy chủ. '+boardMessage({code:state.error});
  return 'Đã đồng bộ vào bảng riêng.';
}

function photoEnrollment(){
  const previous=currentEnrollment(),index=photoIndex(previous.rows,sample?null:database);
  const plan=sample?[]:chosenPlan();
  const task=modal('Đối chiếu ảnh đăng ký',`<div id="photoImport">
    <div class="photoHead">
      <div role="status" aria-live="polite" id="photoStatus"></div>
      <label>Học kỳ <input id="photoTerm" type="text" inputmode="numeric" maxlength="5" placeholder="5 chữ số" value="${esc(previous.term)}" ${previous.term?'readonly':''}></label>
    </div>
    <p class="copy">Chỉ chụp lớp thành công cùng kỳ. Giữ mã học phần và mã lớp trên một hàng, cắt bỏ thông tin cá nhân.</p>
    <div class="photoLayout">
      <section class="photoSource">
        <input id="photoFile" type="file" accept="image/png,image/jpeg,image/webp" hidden multiple>
        <button id="photoPick" class="photoPick">${icon('scan',26)}<b>Chọn ảnh màn hình</b><small>Hoặc kéo thả, dán ảnh · PNG, JPG, WebP<br>Tối đa 3 ảnh, 16 MB mỗi ảnh</small></button>
        <div id="photoImages"></div>
        <button class="textbtn" id="photoDeep" hidden>${icon('search',16)}Quét kỹ hơn (cần mạng)</button>
        <small>Ảnh ở lại trên máy. ${account?'Chỉ đồng bộ lớp đã duyệt.':'Lịch khách lưu trong thẻ này.'}</small>
        <p id="photoError" role="alert"></p>
      </section>
      <section class="photoResults" aria-label="Xem trước kết quả">
        <div class="between"><h3>Xem trước</h3><button class="textbtn" id="photoAdd">${icon('plus',16)}Thêm dòng</button></div>
        <p class="copy">So với ảnh và tích từng lớp cần lưu.</p>
        <div id="photoRows"></div>
        <div id="photoAbsent"></div>
        <small id="photoUnseen"></small>
      </section>
    </div>
  </div>`,`<div id="photoSummary" role="status"></div>`+button('close','Hủy')+'<button class="btn primary" disabled id="photoSave">Xác nhận và lưu</button>');
  const picker=$('photoFile'),list=$('photoRows'),term=$('photoTerm'),save=$('photoSave'),deep=$('photoDeep');
  const live=()=>dialogId===task;
  const images=[];
  let busy=false,started=false;
  const status=message=>{
    if(live())$('photoStatus').innerHTML=progressLabel(started?'ready':'todo')+'<span>'+esc(message)+'</span>';
  };
  const error=message=>{$('photoError').textContent=message;};
  const fields=row=>({
    code:row.querySelector('.pCode').value,id:row.querySelector('.pId').value,
    title:row.querySelector('.pTitle').value,credits:row.querySelector('.pCredits').value,
    checked:row.querySelector('input[type=checkbox]').checked
  });
  function refresh(){
    const rows=[...list.children],diff=photoDiff(index,rows.map(fields));
    let existing=0,invalid=0;
    diff.items.forEach(({old,source,record:r,related,error:issue},i)=>{
      const row=rows[i],box=row.querySelector('input[type=checkbox]');
      const badge=row.querySelector('.photoMatch');
      const same=related.map(v=>v.id).join(', ');
      if(issue){box.checked=false;invalid++;}
      else if(old)existing++;
      box.disabled=!!issue||busy;
      const partial=issue&&/^[A-Z]{1,8}\d[A-Z\d]{1,12}$/.test(r.code)&&!r.id;
      badge.textContent=partial?(same?'Đã có môn':'Chưa có môn')+' · Thiếu mã lớp':
        issue?'Cần kiểm tra':old?'Đã có':same?'Đã có môn · Khác lớp':'Chưa có';
      badge.classList.toggle('attention',!!issue||!!same&&!old);
      row.querySelector('.photoExtra').hidden=!!source;
      const details=row.querySelector('.photoDetail');
      const schedule=r.meetings.map(m=>describe(m)+(m.raw?' · Tuần '+m.raw:'')).join(' / ');
      const info=[r.title!==r.code?r.title:'Chưa rõ tên',r.credits?r.credits+' TC':'Chưa rõ tín chỉ',
        schedule||'Chưa có giờ học'].join(' · ');
      const option=plan.find(o=>o.code===r.code);
      const warning=!option?'':option.ids.includes(r.id)?'Khớp bản soạn. ':'Khác lớp đang soạn '+option.label+'. ';
      const hint=partial&&(same||option?.label);
      details.textContent=issue?issue+(hint?(same?' Đã lưu lớp ':' Đang soạn lớp ')+hint+'.':''):
        (old?'Giữ nguyên. ':same?'Giữ cả lớp cũ '+same+'. ':'')+warning+info;
      details.classList.toggle('warn',!!issue);
      box.setAttribute('aria-label','Chọn lớp '+r.code+' '+r.id+' để duyệt');
    });
    const groups=photoApprovedGroups(plan,diff);
    const absent=$('photoAbsent');
    absent.textContent=started&&diff.absent.length?'Giữ nguyên lớp cũ chưa thấy trong ảnh · '+diff.absent.map(r=>r.code+' / '+r.id).join(', '):'';
    const unseen=plan.filter(o=>!previous.rows.some(r=>r.code===o.code)&&!diff.items.some(x=>!x.error&&x.record.code===o.code));
    $('photoUnseen').textContent=started&&unseen.length?'Đang soạn, chưa thấy trong ảnh · '+unseen.map(o=>o.code).join(', '):'';
    const termOK=(!term.value||/^\d{5}$/.test(term.value))&&(!previous.term||term.value===previous.term);
    const summary=$('photoSummary');
    const counts=`${existing} đã có · ${rows.length-existing-invalid} lớp mới`+(invalid?' · '+invalid+' cần sửa':'');
    summary.textContent=!termOK?'Kiểm tra lại mã kỳ gồm 5 chữ số.':rows.length?counts:'Giữ nguyên bản soạn và các lớp đã lưu.';
    if(diff.chosen.length&&termOK){
      const line=document.createElement('small');
      line.textContent=`Chọn ${diff.chosen.length} · Thêm ${diff.added.length} · ${groups.length?'Duyệt '+groups.length+' nhóm khớp · ':''}Không xóa lớp`;
      summary.append(line);
    }
    save.disabled=busy||!termOK||!diff.chosen.length;
    return {diff,groups};
  }
  function add(d={}){
    const row=document.createElement('article');
    row.className='photoRow';
    row.innerHTML=`<div class="between"><strong class="photoMatch"></strong>
      <button class="textbtn" title="Bỏ dòng khỏi bản xem trước">Bỏ dòng</button></div>
      <div class="photoFields">
        <label>Mã học phần<input class="pCode" type="text" maxlength="21" autocomplete="off" spellcheck="false"></label>
        <label>Mã lớp<input class="pId" type="text" maxlength="12" inputmode="numeric" autocomplete="off"></label>
      </div>
      <details class="photoExtra"><summary>Bổ sung tên môn và tín chỉ</summary><div class="photoFields">
        <label>Tên môn (nếu biết)<input class="pTitle" type="text" maxlength="140" autocomplete="off"></label>
        <label>Tín chỉ<input class="pCredits" type="text" maxlength="4" inputmode="decimal" autocomplete="off"></label>
      </div></details>
      <small class="photoDetail"></small>
      <label class="photoCheck"><input type="checkbox">Chọn để duyệt</label>`;
    row.querySelector('.pCode').value=d.code||'';
    row.querySelector('.pId').value=d.id||'';
    row.querySelector('button').onclick=()=>{row.remove();refresh();};
    row.oninput=e=>{
      if(e.target.type!=='checkbox')row.querySelector('input[type=checkbox]').checked=false;
      if(e.target.matches('.pCode')){
        row.querySelector('.pTitle').value='';row.querySelector('.pCredits').value='';
      }
      refresh();
    };
    list.append(row);
    return row;
  }
  function lock(on){
    busy=on;list.inert=on;
    for(const el of [picker,deep,$('photoPick'),$('photoAdd'),term])el.disabled=on;
    refresh();
  }
  function appendResults(text){
    const seen=new Set([...list.children].map(row=>photoKey(fields(row))));
    const results=photoCandidates(text,index.courses);
    let count=0;
    for(const r of results){
      if(seen.has(photoKey(r)))continue;
      if(list.childElementCount>=60)throw Error('Chỉ xem trước 60 dòng mỗi lần. Hãy kiểm tra phần còn thiếu trong lượt sau.');
      add(r);seen.add(photoKey(r));count++;
    }
    if(!results.length)return 'Không đọc được mã học phần. Hãy cắt sát hai cột mã, dùng ảnh rõ hơn, quét kỹ hoặc thêm dòng.';
    const duplicate=results.length-count;
    return duplicate?'Đã bỏ qua '+duplicate+' dòng trùng trong bản xem trước.':'';
  }
  function showImage(canvas){
    images.push(canvas);
    const zoom=document.createElement('button');
    zoom.className='photoZoom';zoom.setAttribute('aria-label','Phóng to hoặc thu nhỏ ảnh');
    zoom.setAttribute('aria-pressed','false');
    zoom.append(canvas);
    zoom.onclick=()=>zoom.setAttribute('aria-pressed',zoom.getAttribute('aria-pressed')!=='true');
    const frame=document.createElement('div'),holder=document.createElement('div');
    const remove=document.createElement('button');
    remove.className='textbtn photoRemove';remove.textContent='Bỏ ảnh, giữ các dòng';
    remove.onclick=()=>{
      if(busy)return;
      images.splice(images.indexOf(canvas),1);frame.remove();
      if(!images.length){
        deep.hidden=true;
        $('photoPick').classList.remove('compact');
        $('photoPick').querySelector('b').textContent='Chọn ảnh màn hình';
      }
      error('');status('Đã bỏ ảnh. Các dòng vẫn được giữ.');
    };
    holder.className='photoThumb';holder.append(zoom);frame.append(holder,remove);$('photoImages').append(frame);
    deep.hidden=false;deep.title='Cần mạng để tải bộ nhận diện. Ảnh vẫn được xử lý tại máy.';
    $('photoPick').classList.add('compact');
    $('photoPick').querySelector('b').textContent='Thêm ảnh';
  }
  async function scan(files){
    if(busy||!files.length)return;
    started=true;lock(true);error('');
    const issues=[];
    try{
      for(const [i,file] of files.entries()){
        if(images.length>=3){issues.push('Đã đủ 3 ảnh. Bỏ bớt ảnh để đọc tiếp, các dòng vẫn được giữ.');break;}
        if(!/^image\/(png|jpeg|webp)$/i.test(file.type)||!file.size||file.size>16*1024*1024){
          issues.push('Ảnh '+(i+1)+' phải là PNG, JPG hoặc WebP, không rỗng và tối đa 16 MB.');continue;
        }
        status('Đang đọc ảnh '+(i+1)+' / '+files.length+'…');
        let canvas;
        try{canvas=await prepareImage(file);}
        catch{issues.push('Không mở được ảnh '+(i+1)+'. Thử chụp lại hoặc xuất sang PNG.');}
        if(!live())return;
        if(!canvas)continue;
        showImage(canvas);
        await new Promise(resolve=>setTimeout(resolve,0));
        if(!live())return;
        const message=appendResults(quickScan(canvas,true));
        if(message)issues.push('Ảnh '+(i+1)+' · '+message);
      }
    }catch(e){issues.push(e.message||'Không quét được ảnh. Hãy thử nhập thủ công.');}
    finally{if(live()){
      error(issues.join(' '));lock(false);
      status(list.childElementCount?'Hãy kiểm tra từng dòng.':'Chưa có kết quả.');
    }}
  }
  picker.acceptFiles=scan;
  picker.onchange=()=>{const files=[...picker.files];picker.value='';scan(files);};
  $('photoPick').onclick=()=>picker.click();
  $('photoAdd').onclick=()=>{
    if(list.childElementCount>=60)return error('Tối đa 60 dòng mỗi lượt.');
    started=true;status('Kiểm tra mã trước khi duyệt.');
    const row=add();refresh();row.querySelector('.pCode').focus();
  };
  term.oninput=()=>{
    for(const box of list.querySelectorAll('input[type=checkbox]'))box.checked=false;
    refresh();
  };
  deep.onclick=async()=>{
    lock(true);error('');status('Đang tải bộ nhận diện…');
    try{
      const text=await fullScan(images,p=>status('Đang quét kỹ · '+p),()=>!live(),'6');
      if(live())error(appendResults(text));
    }catch{if(live())error('Quét kỹ thất bại. Kiểm tra kết nối, thử lại hoặc thêm dòng. Bản xem trước vẫn được giữ.');}
    finally{if(live()){lock(false);status('Kiểm tra mã trước khi duyệt.');}}
  };
  save.onclick=async()=>{
    const {diff,groups}=refresh();
    if(save.disabled)return;
    lock(true);error('');status('Đang lưu các lớp đã chọn…');
    try{
      const message=await savePhotoReview(diff,term.value,groups);
      if(live()&&message)showEnrollment(`${diff.chosen.length} lớp · Thêm ${diff.added.length} · Giữ ${previous.rows.length} lớp cũ. ${message}`);
    }catch(e){if(live()){lock(false);status('Chưa lưu được.');error(e.message);}}
  };
  refresh();status('');
}
