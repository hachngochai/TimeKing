'use strict';
const compact=matchMedia('(max-width:960px)');
const searchField=$('findClass');
let draggingOption=null,hoverTimer=0;
const labelsOf=plan=>Object.fromEntries(plan.map(o=>[o.code,o.label]));
function resetStudio(nextMode='auto'){
  mode=nextMode;filled=false;openCode='';searchField.value='';
  menuOpen=!compact.matches;setWide(false);
  const programs=new Set();
  for(const c of database.courses.values())for(const o of c.options)for(const m of o.meetings)if(m.program)programs.add(m.program);
  if(prefs.program)programs.add(prefs.program);
  $('program').innerHTML='<option value="">Tất cả</option>'+[...programs].sort((a,b)=>a.localeCompare(b,'vi')).map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');
  $('program').disabled=!programs.size;
  $('program').parentElement.title=programs.size?'Lọc cả danh sách và phương án xếp lịch':'Tệp chưa có thông tin chương trình';
}
function setWide(wide){
  $('editor').classList.toggle('wide',wide);
  $('wide').setAttribute('aria-pressed',wide);
  $('wide').title=wide?'Hiện bảng học phần':'Ẩn bảng học phần';
  $('wide').setAttribute('aria-label',$('wide').title);
}
function changeMode(next){
  if(next===mode||fix)return;
  mode=next;filled=false;
  openCode=next==='auto'?'':selected.find(c=>!pins[c])||'';
  menuOpen=!compact.matches||next!=='auto';
  searchField.value='';compute();
  if(openCode)revealCourse();
}
function changeProgram(){
  const program=$('program').value;
  const bad=pinnedPlan(database.courses,selected,pins).filter(o=>!inProgram(o,program));
  if(bad.length){
    $('program').value=prefs.program||'';
    return toast('Bỏ ghim '+bad.map(o=>o.code).join(', ')+' trước khi đổi chương trình.');
  }
  prefs.program=program;
  openCode='';compute();
  if(!selected.length)menuOpen=true;
  renderSubjects();
}
function renderStudio(){
  searchField.placeholder=media.matches?'Tên môn, mã lớp…':'Tên môn, mã HP, mã lớp, giảng viên';
  for(const b of $('modes').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===mode);
  $('program').value=prefs.program||'';
  const remaining=selected.filter(code=>!pins[code]).length;
  const manual=mode==='manual',hybrid=mode==='hybrid';
  $('modeHint').textContent=manual?'Chọn hoặc kéo nhóm lớp vào lịch. Chỉ các lớp đã ghim được giữ trên bảng.':
    hybrid?'Ghim lớp cần giữ, rồi để TimeKing xếp các môn còn lại.':'';
  $('modeHint').hidden=!$('modeHint').textContent;
  $('run').innerHTML=manual?icon(remaining?'plus':'check')+(remaining?'Chọn lớp tiếp theo':'Xem lịch'):
    icon('wand')+(hybrid&&remaining?'Xếp '+remaining+' môn còn lại':'Xếp lịch tự động');
  renderSubjects();
}
function describeChoice(o){
  if(o.untimed)return `<small>${esc(o.untimed.kind)} · Chưa có giờ học</small><small>${esc(o.untimed.note)}</small>`;
  return o.meetings.map(m=>`<small>${esc(m.kind)} ${o.ids.length>1?esc(m.id)+' · ':''}${m.day===8?'CN':'T'+m.day} · ${clock(m.start)}–${clock(m.end)} · ${esc(m.room||'Chưa có phòng')}</small>`).join('');
}
function choiceCard(c,o){
  const state=optionState(o,chosenPlan(),pins,prefs);
  const meta=[...new Set(o.meetings.flatMap(m=>[m.teacher,m.program,m.group]).filter(Boolean))].join(' · ');
  const cls=state.blocked?'clash':state.shift?'shift':state.locked?'locked':'safe';
  const index=c.options.indexOf(o),attrs=`data-id="${c.code}" data-index="${index}"`;
  return `<div class="optionCard ${cls}" ${attrs} data-movable="${!state.blocked&&!o.untimed}" title="${esc(o.meetings.map(m=>describe(m)+' · Tuần '+(m.raw||'chưa rõ')).join('\n'))}">
    <div class="between"><strong>${o.untimed?'':icon('grip',16)} ${esc(o.label)}</strong>${o.untimed?'':button('preview',icon('eye',17),'iconbtn',attrs+' aria-label="Xem trước lớp '+esc(o.label)+'"')}</div>
    ${describeChoice(o)}${meta?'<small>'+esc(meta)+'</small>':''}
    <div class="between outcome"><span>${esc(state.label)}</span>${!state.blocked?button(state.locked?'unlock':'place',state.locked?'Bỏ ghim':state.shift?'Thử đổi':'Ghim lớp','textbtn',attrs):''}</div>
  </div>`;
}
function renderSubjects(){
  const q=key(searchField.value),box=$('subjects');
  const all=q?[...database.courses.values()].filter(c=>courseMatches(c,q,prefs.program).length):selected.map(byCode);
  const expanded=menuOpen||!!q||!compact.matches;
  box.hidden=!expanded;
  $('subjectToggle').setAttribute('aria-expanded',expanded);
  $('subTitle').textContent=q?'Kết quả':'Học phần';
  $('nSub').textContent=all.length;
  const plan=chosenPlan();
  box.innerHTML=all.slice(0,60).map((c,i)=>{
    const code=c.code,inList=selected.includes(code),opts=courseMatches(c,q,prefs.program);
    const current=plan.find(o=>o.code===code);
    const open=openCode===code||(q&&all.length===1&&openCode!=='-');
    const active=inList?selected.indexOf(code):selected.length+i;
    const note=!opts.length?'Khác chương trình':current?current.label:opts.length+' nhóm lớp';
    return `<div class="courseRow ${open?'expanded':''}"><div class="subject" data-course="${code}">
      <button class="submain" data-act="expand" data-id="${code}" aria-expanded="${!!open}" title="${esc(c.title)} · Xem nhóm lớp">
        ${courseIcon(code,active)}<span class="ellipsis"><strong>${esc(c.title)}</strong><small class="${opts.length?'':'warn'}">${pins[code]?icon('lock',13):''}${code} · ${esc(note)}</small></span>${icon('down',15)}
      </button>${button(inList?'remove':'include',icon(inList?'x':'plus',17),'iconbtn',`data-id="${code}" aria-label="${inList?'Bỏ':'Thêm'} ${code}"`)}</div>
      ${open?'<div class="options">'+opts.map(o=>choiceCard(c,o)).join('')+(opts.length?'':'<small>Đổi bộ lọc để xem các lớp của môn này.</small>')+'</div>':''}</div>`;
  }).join('')||(q?'<p class="notice">Không có lớp khớp. Hãy kiểm tra chương trình hoặc mã lớp.</p>':'<small class="notice">Tìm môn ở trên hoặc nhấn Thêm để chọn nhiều học phần.</small>');
  if(all.length>60)box.insertAdjacentHTML('beforeend','<small>Hiện 60 kết quả đầu. Nhập thêm để thu hẹp.</small>');
}
function revealCourse(){
  const row=$('subjects').querySelector('.expanded');
  if(row)$('subjects').scrollTop=row.offsetTop-$('subjects').offsetTop;
}
function nextCourse(){
  const code=selected.find(c=>!pins[c]);
  if(!code&&selected.length){$('calendar').scrollIntoView({block:'nearest'});return;}
  searchField.value='';menuOpen=true;openCode=code||'';
  setWide(false);renderSubjects();revealCourse();
  if(!code)searchField.focus();
  else $('subjects').scrollIntoView({block:'nearest'});
}
function includeCourse(code){
  if(selected.includes(code))return;
  if(selected.length>=45)return toast('Tối đa 45 học phần.');
  selected.push(code);searchField.value='';openCode=code;menuOpen=true;
  compute();revealCourse();
}
function cancelPreview(){
  clearTimeout(hoverTimer);
  if(!preview)return;
  preview=null;$('previewBar').hidden=true;renderCalendar();
}
function previewOption(code,index,persistent=false){
  const option=byCode(code)?.options[index];
  if(!option||option.untimed||fix)return;
  const state=optionState(option,chosenPlan(),pins,prefs);
  preview={option,state,persistent};
  $('previewBar').hidden=false;
  $('previewBar').className=state.blocked?'clash':state.shift?'shift':'safe';
  $('previewBar').innerHTML=`<span>Xem trước cả kỳ · ${esc(option.label)} · ${esc(state.label)}</span>`+
    (state.blocked||state.locked?'':button('place',state.shift?'Thử đổi':'Ghim lớp','textbtn',`data-id="${code}" data-index="${index}"`))+button('cancelPreview',icon('x'),'iconbtn','aria-label="Đóng xem trước"');
  renderCalendar();
  if(persistent){
    $('previewBar').scrollIntoView({block:'nearest'});
    const ghost=board.querySelector('.ghostEvent');
    if(ghost)board.scrollLeft=Math.max(0,ghost.parentElement.offsetLeft-board.offsetLeft-70);
  }
}
function placeOption(code,index){
  cancelPreview();
  const o=byCode(code)?.options[index];
  if(!o||fix)return;
  const added=!selected.includes(code);
  if(added&&selected.length>=45)return toast('Tối đa 45 học phần.');
  const old=chosenPlan();
  const state=optionState(o,old,pins,prefs);
  if(state.blocked)return toast(state.label);
  function apply(plan){
    if(added)selected.push(code);
    pins[code]=o.label;
    searchField.value='';openCode='';menuOpen=!compact.matches;
    compute(plan?labelsOf(plan):null);
    toast('Đã ghim '+code+' · '+o.label);
  }
  if(drafting())return apply();
  const solution=replacementPlan(database.courses,selected,old,pins,prefs,o);
  const plan=solution.plans[0];
  if(!plan){
    return modal('Chưa thể xếp đủ môn',`<p class="copy">${esc(solution.why)} Lịch hiện tại được giữ nguyên.</p>`,button('close','Đóng'));
  }
  const changes=old.filter(x=>x.code!==code&&plan.find(y=>y.code===x.code)?.label!==x.label);
  if(!changes.length)return apply(plan);
  modal('Đổi nhóm lớp liên quan',`<p class="copy">Để ghim ${code} · ${esc(o.label)}, cần đổi thêm ${changes.length} môn. Các lớp đã ghim khác sẽ giữ nguyên.</p>`+
    changes.map(x=>`<div class="notice"><b>${x.code}</b> · ${esc(x.label)} → ${esc(plan.find(y=>y.code===x.code).label)}</div>`).join(''),
    button('close','Hủy')+'<button id="acceptChanges" class="btn primary">Áp dụng</button>');
  $('acceptChanges').onclick=()=>{closeModal();apply(plan);};
}
function showOptionFrom(el,persistent=false){previewOption(el.dataset.id,+el.dataset.index,persistent);}
searchField.oninput=()=>{
  cancelPreview();openCode='';menuOpen=true;
  if(/[,;\n]/.test(searchField.value)&&codesIn(searchField.value,database.courses).length>1){
    const list=searchField.value;searchField.value='';renderSubjects();reviewCodes(list);return;
  }
  renderSubjects();$('subjects').scrollTop=0;
};
searchField.onkeydown=e=>{
  if(e.key==='Escape'){searchField.value='';searchField.oninput();}
  if(e.key==='Enter'&&key(searchField.value)){
    const found=$('subjects').querySelectorAll('.subject');
    if(found.length===1&&!selected.includes(found[0].dataset.course))includeCourse(found[0].dataset.course);
  }
};
$('program').onchange=changeProgram;
compact.addEventListener('change',()=>{menuOpen=!compact.matches;setWide(false);renderSubjects();});
$('subjects').addEventListener('pointerover',e=>{
  const card=e.target.closest('.optionCard');
  if(!card||card.contains(e.relatedTarget)||e.pointerType!=='mouse'||preview?.persistent||draggingOption)return;
  clearTimeout(hoverTimer);
  hoverTimer=setTimeout(()=>{if(card.isConnected)showOptionFrom(card);},130);
});
$('subjects').addEventListener('pointerout',e=>{
  const card=e.target.closest('.optionCard');
  if(card&&!card.contains(e.relatedTarget)&&!draggingOption&&!preview?.persistent)cancelPreview();
});
// Use pointer capture for both mouse and pen. Touch drags start on the handle
// so the rest of a class card still scrolls naturally in a long list.
const listBox=$('subjects');
listBox.addEventListener('pointerdown',e=>{
  const card=e.target.closest('.optionCard[data-movable="true"]');
  if(!card||fix||draggingOption||!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  if(e.pointerType==='touch'&&!e.target.closest('strong'))return;
  clearTimeout(hoverTimer);
  draggingOption={id:e.pointerId,card,x:e.clientX,y:e.clientY};
  listBox.setPointerCapture(e.pointerId);
});
function onBoard(x,y){
  const b=board.getBoundingClientRect();
  return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;
}
function panPicker(){
  if(!draggingOption?.ghost)return;
  const y=draggingOption.y;
  if(y<52||y>innerHeight-52)window.scrollBy(0,y<52?-14:14);
  draggingOption.anim=requestAnimationFrame(panPicker);
}
listBox.addEventListener('pointermove',e=>{
  const d=draggingOption;
  if(!d||d.id!==e.pointerId)return;
  if(!d.ghost){
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;
    showOptionFrom(d.card);
    d.ghost=document.createElement('div');
    d.ghost.className='fixGhost';
    d.ghost.textContent=preview.option.code+' · '+preview.option.label;
    document.body.append(d.ghost);document.body.classList.add('dragging');
    d.anim=requestAnimationFrame(panPicker);
  }
  d.y=e.clientY;
  d.ghost.style.left=Math.min(innerWidth-d.ghost.offsetWidth-6,e.clientX+10)+'px';
  d.ghost.style.top=Math.max(5,e.clientY-46)+'px';
  board.classList.toggle('dropReady',onBoard(e.clientX,e.clientY));
});
function endOptionDrag(e){
  const d=draggingOption;
  if(!d||(e?.pointerId!==undefined&&e.pointerId!==d.id))return;
  draggingOption=null;
  if(listBox.hasPointerCapture(d.id))listBox.releasePointerCapture(d.id);
  if(!d.ghost)return;
  cancelAnimationFrame(d.anim);d.ghost.remove();
  document.body.classList.remove('dragging');board.classList.remove('dropReady');
  const drop=e?.type==='pointerup'&&onBoard(e.clientX,e.clientY);
  const {id,index}=d.card.dataset;
  cancelPreview();
  if(drop&&d.card.isConnected)placeOption(id,+index);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])listBox.addEventListener(type,endOptionDrag);
window.addEventListener('blur',()=>endOptionDrag());
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('modal').open){endOptionDrag();cancelPreview();}
});
const studioActions={
  mode:changeMode,include:includeCourse,place:placeOption,nextCourse,cancelPreview,
  preview:(code,index)=>previewOption(code,index,true),
  expand:code=>{
    cancelPreview();const wasOpen=$('subjects').querySelector(`.submain[data-id="${code}"]`).getAttribute('aria-expanded')==='true';
    openCode=wasOpen?'-':code;renderSubjects();if(!wasOpen)revealCourse();
  },
  wide:()=>setWide(!$('editor').classList.contains('wide')),
  toggleSubjects:()=>{
    if(searchField.value){searchField.value='';menuOpen=true;}
    else if(compact.matches)menuOpen=!menuOpen;
    else openCode='';
    cancelPreview();renderSubjects();
  }
};
