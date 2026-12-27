'use strict';
let pendingImport=null,processing=false,pendingImages=[],pendingCodes=new Set(),scanSession=0;
async function processFiles(files){
  const list=Array.from(files);
  const sheets=list.filter(f=>/\.(xlsx|csv|tsv|xlsm|xls)$/i.test(f.name));
  const images=list.filter(f=>/^image\/(png|webp|jpeg)$/i.test(f.type)||/\.(jpe?g|png|webp)$/i.test(f.name));
  if(processing)return toast('Đang xử lý tệp trước đó.');
  if(sheets.length>1)return toast('Hãy mở từng thời khóa biểu để tránh trộn các học kỳ.');
  if(!images.length&&!sheets.length)return toast('Chọn tệp XLSX, CSV, PNG, JPG hoặc WebP.');
  if(images.length>6)return toast('Mỗi lần có thể quét tối đa 6 ảnh.');
  if(sheets.length){
    processing=true;
    const task=modal('Đọc thời khóa biểu','<p class="copy">Đang kiểm tra tệp và ghép các lớp kèm…</p>');
    try{
      const db=await loadTable(sheets[0]);
      if(task!==dialogId)return;
      pendingImport={db,name:sheets[0].name,images};
      if(!sample&&selected.length) {
        modal('Đổi thời khóa biểu?',`<p class="copy">Tệp ${esc(pendingImport.name)} có ${db.courses.size} học phần. Mở tệp này sẽ thay lịch đang soạn. Các lịch đã lưu vẫn được giữ.</p>`,button('close','Hủy')+button('acceptFile','Mở tệp','btn primary'));
      }else acceptFile();
    }catch(e){if(task===dialogId)modal('Chưa đọc được tệp',`<p class="copy">${esc(e.message)}</p>`,button('template','Tải mẫu')+button('sheet','Chọn lại','btn primary'));}
    finally{processing=false;}
  }else if(images.length){
    if(sample){
      pendingImages=images;
      modal('Chọn thời khóa biểu để đối chiếu',`<p class="copy">Đã nhận ${images.length} ảnh. Hãy mở file thời khóa biểu của học kỳ để dò mã. Bạn cũng có thể thử với ${database.courses.size} học phần mẫu.</p>`,
        button('tryPics','Dùng dữ liệu mẫu')+button('sheetAndPics','Chọn thời khóa biểu','btn primary'));
    }else scanImages(images);
  }
}
function acceptFile(){
  const {db,name,images}=pendingImport; pendingImport=null;
  closeModal();setSource(db,name);
  if(images.length)scanImages(images);
  else toast(`Đã đọc ${db.courses.size} học phần. Bây giờ bạn có thể dán ảnh bằng Ctrl + V.`);
}
function sourceInfo(){
  modal(sample?'Dữ liệu minh họa':'Chi tiết thời khóa biểu',`<p><b>${esc(filename)}</b></p>
    <p class="copy">${sample?'Lịch mẫu chỉ dùng để thử các chức năng. Mã lớp, tuần và phòng minh họa không dùng để đăng ký.': 'Dữ liệu đọc trực tiếp từ tệp bạn chọn.'}</p>
    <div class="notice">${database.courses.size} học phần · ${database.validRows} dòng buổi học · ${database.issues.length} lưu ý<br>${database.skippedSheets} trang không khớp định dạng. ${database.unknownWeeks} dòng thiếu tuần hoặc tuần không rõ được tính như học mọi tuần khi kiểm tra trùng.</div>
    ${database.issues.length?`<h3>Các mục cần xem lại</h3><p class="copy">${database.issues.slice(0,40).map(esc).join('<br>')}</p>${database.issues.length>40?'<small>Hiển thị 40 mục đầu.</small>':''}`:''}
    <p class="copy">Kiểm tra lớp kèm, nhóm sinh viên và điều kiện đăng ký với thông báo của trường trước khi chốt.</p>`,button('close','Đóng')+button('sheet','Chọn tệp mới','btn primary'));
}
function addCourses(){
  pendingCodes=new Set(selected);
  modal('Chọn học phần',`<input autofocus id="query" type="search" autocomplete="off" placeholder="Tìm theo mã học phần, tên môn hoặc mã lớp" aria-label="Tìm học phần">
    <div id="matches"></div><small id="matchNote"></small><div class="notice">${sample?'Đang dùng dữ liệu mẫu. ':''}Có thể dán nhiều mã cách nhau bằng dấu phẩy hoặc khoảng trắng. ${button('manual','Nhập danh sách mã','textbtn')}</div>`,
    button('close','Hủy')+button('applyCodes','Áp dụng','btn primary','id="applyCodes"'));
  const show=()=>{
    const query=key($('query').value);
    const all=[...database.courses.values()].filter(c=>courseMatches(c,query,prefs.program).length||(!query&&pendingCodes.has(c.code)));
    $('matches').innerHTML=all.slice(0,70).map(c=>`<label class="picker">
      <input type="checkbox" value="${c.code}" ${pendingCodes.has(c.code)?'checked':''} ${!c.options.length?'disabled':''}>
      <span><strong>${c.code} · ${esc(c.title)}</strong><small>${c.credits?c.credits+' TC · ':''}${courseMatches(c,'',prefs.program).length} nhóm lớp</small></span></label>`).join('')||'<p class="notice">Không tìm thấy học phần trong tệp.</p>';
    $('matchNote').textContent=all.length>70?`Đang hiển thị 70/${all.length} kết quả. Gõ thêm để thu hẹp.`:'';
    $('applyCodes').textContent=`Áp dụng (${pendingCodes.size})`;
  };
  $('query').oninput=()=>{
    const val=$('query').value;
    if(/[,;]/.test(val)||codesIn(val,database.courses).length>1)reviewCodes(val);
    else show();
  };
  $('matches').onchange=e=>{
    if(e.target.checked)pendingCodes.add(e.target.value);
    else pendingCodes.delete(e.target.value);
    $('applyCodes').textContent=`Áp dụng (${pendingCodes.size})`;
  };
  show();
}
function applyCodes(codes){
  const valid=[...new Set(codes)].filter(c=>byCode(c)?.options.length);
  if(valid.length>45){$('modalTitle').textContent='Chọn tối đa 45 học phần';return;}
  selected=valid;searchField.value='';openCode='';menuOpen=!compact.matches;
  for(const c of Object.keys(pins))if(!selected.includes(c))delete pins[c];
  closeModal();compute();home();
  if(selected.length)toast(drafting()?'Đã chọn '+selected.length+' môn. Mở học phần để ghim lớp.':result.count?`Đã xếp ${selected.length} học phần · ${result.plans.length} phương án hiển thị`:result.why);
}
async function scanImages(files){
  const task=modal('Đọc mã học phần','<p class="copy">Đang tách ký tự trên ảnh…</p>');
  try{
    const canvases=[],texts=[];
    for(const file of files){
      const canvas=await prepareImage(file);
      if(task!==dialogId)return;
      canvases.push(canvas);
      texts.push(quickScan(canvas));
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(task===dialogId)reviewCodes(texts.join('\n'),canvases);
  }catch(e){if(task===dialogId)modal('Chưa đọc được ảnh','<p class="copy">Hãy chọn ảnh PNG, JPG hoặc WebP rõ nét, dưới 16 MB. '+esc(e.message)+'</p>',button('manual','Gõ mã')+button('pic','Chọn ảnh khác','btn primary'));}
}
function reviewCodes(text='',canvases=[]){
  const scanning=canvases.length>0;
  const matchesProgram=code=>byCode(code)?.options.some(o=>inProgram(o,prefs.program));
  const task=modal(scanning?'Kiểm tra mã từ ảnh':'Nhập mã học phần',`
    <div id="pics" class="previewPics"></div>
    <p class="copy">${scanning?'So sánh với ảnh, sửa mã đọc sai và bổ sung mã còn thiếu. ':'Nhập mã, mỗi mã một dòng hoặc cách nhau bằng dấu phẩy. '}Chỉ mã khớp và có lịch mới được chọn.</p>
    ${scanning?'<div id="scanMessage" role="status"></div>':''}
    <label class="formlabel" for="rawCodes">Danh sách mã học phần</label><textarea id="rawCodes" placeholder="MI1111, IT1110, PH1111" spellcheck="false"></textarea>
    <div id="review"></div><div class="notice" id="reviewNote"></div>
    <label class="row" style="font-size:.9rem"><input id="replaceCodes" type="checkbox" ${sample?'checked':''}>Thay danh sách đang chọn</label>`,
    (scanning?button('deep','Quét kỹ hơn','btn','id="deep"'):button('close','Hủy'))+button('applyReview','Xếp lịch','btn primary','id="applyReview"'));
  $('pics').append(...canvases);
  let accepted=[],items=[];
  const raw=$('rawCodes');
  function refresh(){
    const values=Array.from($('review').querySelectorAll('input'),input=>normCode(input.value));
    accepted=[...new Set(values.filter(matchesProgram))];
    const missing=values.filter(code=>!matchesProgram(code)).length;
    $('reviewNote').textContent=accepted.length+' mã hợp lệ'+(missing?' · '+missing+' mã chưa khớp hoặc thiếu lịch, sẽ bỏ qua.':'')+(!values.length?' · Hãy điền thêm mã hoặc kiểm tra lại ảnh.':'');
    $('applyReview').textContent='Xếp lịch ('+accepted.length+')';$('applyReview').disabled=!accepted.length;
  }
  function rowLabel(code,status){
    const c=byCode(code);
    return matchesProgram(code)?`<small class="good">${status==='guess'?'Hãy xác nhận lại':'Khớp'} · ${esc(c.title)}</small>`:`<small class="warn">${c?'Thiếu lịch phù hợp với chương trình':'Không tìm thấy'}</small>`;
  }
  function parse(){
    items=codesIn(raw.value,database.courses);
    $('review').innerHTML=items.map(m=>`<div><span><b>${esc(m.raw)}</b>${rowLabel(m.status==='guess'?m.raw:m.code,m.status)}${m.status==='guess'?button('correct','Dùng '+m.code,'textbtn',`data-id="${m.code}"`):''}</span><input class="fix" aria-label="Sửa mã ${esc(m.raw)}" type="text" value="${esc(m.raw)}">${button('dropCode',icon('x',16),'iconbtn','aria-label="Bỏ mã"')}</div>`).join('');
    refresh();
  }
  $('review').oninput=e=>{
    const code=normCode(e.target.value);
    e.target.previousElementSibling.innerHTML=rowLabel(code);
    refresh();
  };
  $('review').onclick=e=>{
    const b=e.target.closest('button');
    if(b?.dataset.act==='correct'){
      const input=b.closest('div').querySelector('input');input.value=b.dataset.id;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(b?.dataset.act==='dropCode'){b.parentElement.remove();refresh();}
  };
  $('applyReview').onclick=()=>applyCodes(($('replaceCodes').checked?[]:selected).concat(accepted));
  raw.value=scanning?codesIn(text,database.courses).map(m=>m.raw).join(', '):text;
  raw.oninput=parse;parse();
  if(!scanning){raw.focus();return;}
  $('scanMessage').textContent='Đã quét nhanh trên thiết bị. Quét kỹ cần Internet để tải bộ nhận dạng.';
  $('deep').onclick=async()=>{
    const session=++scanSession;
    const cancelled=()=>dialogId!==task||session!==scanSession;
    const status=value=>{if(!cancelled())$('scanMessage').textContent=value;};
    $('deep').disabled=true;status('Đang tải bộ nhận dạng…');
    try{
      const recognized=await fullScan(canvases,v=>status('Đang đọc ảnh · '+v),cancelled);
      if(cancelled())return;
      const prev=Array.from($('review').querySelectorAll('input'),i=>i.value);
      raw.value=[...new Set([...prev,...codesIn(recognized,database.courses).map(m=>m.raw)])].join(', ');
      parse();status('Quét xong. Kiểm tra lại các mã trước khi xếp.');
    }catch(e){status('Quét kỹ chưa hoàn tất. '+e.message);}
    finally{if(!cancelled())$('deep').disabled=false;}
  };
  if(!accepted.length)$('deep').click();
}
