'use strict';

// Keep edits separate from the auto-generated plans until the user finishes.
// Snapshots share immutable course objects. Only the plan and pins change.
let drag=null,scrollFrame=0,suppressClick=false;
const board=$('calendar');
function fixHint(message,sub) {
  $('fixHint').textContent=message;
  $('fixSub').textContent=sub;
}
function updateFixBar() {
  $('fixToggle').setAttribute('aria-pressed',String(!!fix));
  $('editor').classList.toggle('editing',!!fix);
  document.querySelector('#editor aside').inert=!!fix;
  $('planTools').hidden=!!fix;$('fixTools').hidden=!fix;
  $('quickMoves').hidden=true;$('quickMoves').replaceChildren();
  if(!fix)return;
  $('fixUndo').disabled=!fix.at;
  $('fixRedo').disabled=fix.at===fix.steps.length-1;
  fixHint('Kéo môn học đến ô xanh','Hoặc chọn môn rồi chạm vào giờ mới. Áp dụng cho cả kỳ.');
}
function enterFix(){
  const plan=chosenPlan();
  if(!plan.length)return;
  const state={steps:[{plan,pins:{...pins}}],at:0,week,view,slots:[],code:'',start:405,end:1050,sunday:false};
  // Keep the grid stable throughout a gesture, even for evening and Sunday options.
  for(const code of selected)for(const o of byCode(code).options)for(const m of o.meetings){
    state.sunday ||= m.day===8;
    state.start=Math.min(state.start,m.start);
    state.end=Math.max(state.end,m.end);
  }
  fix=state;week=0;view='grid';
  render();
  if(media.matches)$('fixTools').scrollIntoView({block:'start',behavior:'smooth'});
}
function leaveFix(){
  cancelGesture();
  view=fix.view;week=fix.week;fix=null;
}
function finishFix(){
  if(!fix)return;
  const keep=Object.fromEntries(chosenPlan().map(o=>[o.code,o.label]));
  const changed=fix.at>0;
  leaveFix();
  if(changed)compute(keep,week);
  else render();
}
function stepFix(offset) {
  if(!fix||!fix.steps[fix.at+offset])return;
  cancelGesture();
  fix.at+=offset;
  pins={...fix.steps[fix.at].pins};
  fix.slots=[];fix.code='';
  render();
  fixHint(offset<0?'Đã hoàn tác':'Đã làm lại','Kéo tiếp để đổi lớp hoặc chọn Xong.');
}
function commitMove(option){
  if(!fix || !fix.slots.some(slot=>slot.choices.includes(option)))return;
  const plan=chosenPlan().map(o=>o.code===option.code?option:o);
  const original=fix.steps[0];
  const newPins={...pins,[option.code]:option.label};
  if(original.plan.some(o=>o.code===option.code && o.label===option.label) && !original.pins[option.code])delete newPins[option.code];
  clearTargets();
  pins=newPins;
  fix.steps.length=fix.at+1;
  fix.steps.push({plan,pins});fix.at++;
  fix.slots=[];fix.code='';
  render();
  fixHint(option.code+' · Lớp '+option.label,`${option.meetings.length} buổi trong nhóm lớp. Các môn khác giữ nguyên.`);
  const card=board.querySelector(`.event[data-id="${option.code}"]`);
  card?.focus({preventScroll:true});
  board.querySelectorAll(`.event[data-id="${option.code}"]`).forEach(el=>el.classList.add('justMoved'));
}
function chooseSlot(index){
  if(!fix)return;
  const slot=fix.slots[index];
  if(!slot)return;
  if(!slot.choices.length){
    const reason=slot.reasons.join(' · ');
    clearTargets();
    fixHint(reason,'Lịch giữ nguyên. Chọn môn khác để đổi.');
    toast(reason);return;
  }
  if(slot.choices.length===1){commitMove(slot.choices[0]);return;}
  modal('Chọn nhóm lớp '+fix.code,`<p class="copy">${dayName(slot.day)} · ${clock(slot.start)}–${clock(slot.end)} có nhiều lựa chọn. Kiểm tra các buổi đi kèm.</p>`+
    slot.choices.map((o,i)=>`<button class="picker" data-act="chooseGroup" data-id="${index}" data-index="${i}"><span><strong>Lớp ${esc(o.label)}</strong>${o.meetings.map(m=>`<small>${esc(m.kind)} ${esc(describe(m))} · Tuần ${esc(m.raw||'chưa rõ')}${m.teacher?' · '+esc(m.teacher):''}${m.group?' · '+esc(m.group):''}</small>`).join('')}</span>${icon('right')}</button>`).join(''),
    button('close','Hủy'));
}
function clearTargets(){
  if(!fix)return;
  board.querySelectorAll('.fix-target').forEach(el=>el.remove());
  board.querySelectorAll('.moving').forEach(el=>el.classList.remove('moving'));
  board.classList.remove('picking');
  fix.slots=[];fix.code='';updateFixBar();
}
function pickFix(code,keyboard=false){
  if(!fix)return;
  const repeat=code===fix.code;
  clearTargets();
  if(repeat&&keyboard)return;
  const slots=moveSlots(byCode(code),chosenPlan(),prefs);
  if(!slots.length){
    fixHint(code+' chỉ có một nhóm lớp','Không có lớp thay thế trong tệp. Chọn môn khác để đổi.');
    return;
  }
  fix.code=code;fix.slots=slots;
  board.classList.add('picking');
  board.querySelectorAll(`.event[data-id="${code}"]`).forEach(el=>el.classList.add('moving'));
  const valid=slots.filter(s=>s.choices.length);
  const days=[...new Set(valid.map(s=>s.day===8?'CN':'T'+s.day))].join(', ');
  fixHint(code+' · '+(valid.length?valid.length+' khung giờ phù hợp':'Chưa có giờ phù hợp'),
    valid.length?'Ô xanh ở '+days+'. Ô đỏ trùng lịch hoặc ngoài giờ đã chọn.':'Đổi môn đang trùng hoặc chỉnh điều kiện thời gian.');
  const percent=n=>n/(fix.end-fix.start)*100;
  const columns=board.querySelectorAll('.daycol');
  for(const col of columns){
    const daySlots=slots.filter(s=>s.day===+col.dataset.day);
    if(!daySlots.length)continue;
    const fragment=document.createDocumentFragment();
    for(const {m:s,lane,width} of layOutDay(daySlots)){
      const index=slots.indexOf(s),blocked=!s.choices.length;
      const info=blocked?s.reasons.join(' · '):s.choices.length>1?s.choices.length+' nhóm lớp':'Lớp '+s.choices[0].label;
      const time=clock(s.start)+'–'+clock(s.end);
      const title=dayName(s.day)+' · '+time+' · '+info;
      const el=document.createElement('button');
      el.className='fix-target'+(blocked?' blocked':'')+(width>1?' split':'');
      el.dataset.act='chooseSlot';el.dataset.index=index;
      el.setAttribute('aria-label',title);el.title=title;
      el.style.cssText=`top:calc(${percent(s.start-fix.start)}% + 3px);height:calc(${percent(s.end-s.start)}% - 6px);left:calc(${lane*100/width}% + 3px);width:calc(${100/width}% - 6px)`;
      el.innerHTML=`${icon(blocked?'x':'move',16)}<strong>${time}</strong><span>${esc(info)}</span>`;
      fragment.appendChild(el);
    }
    col.appendChild(fragment);
  }
  if(valid.length){
    $('quickMoves').innerHTML=valid.map(s=>button('chooseSlot',`${s.day===8?'CN':'T'+s.day} · ${clock(s.start)}–${clock(s.end)} · ${s.choices.length===1?esc(s.choices[0].label):s.choices.length+' nhóm'}`,'btn',`data-index="${slots.indexOf(s)}"`)).join('');
    $('quickMoves').hidden=false;
  }
  if(keyboard)board.querySelector('.fix-target:not(.blocked)')?.focus();
}
function hitSlot(x,y){
  return document.elementFromPoint(x,y)?.closest('.fix-target')||null;
}
function followPointer(){
  if(!drag?.moved || !fix)return;
  const {x,y,ghost}=drag;
  const target=hitSlot(x,y);
  if(target!==drag.hit){
    drag.hit=target;
    const s=target?fix.slots[+target.dataset.index]:null;
    board.querySelectorAll('.fix-target').forEach(el=>{
      el.classList.toggle('overSlot',el===target);
      const other=fix.slots[+el.dataset.index];
      el.classList.toggle('paired',s?.choices.length===1 && el!==target && other.choices.includes(s.choices[0]));
    });
    ghost.classList.toggle('invalid',!!target && !s.choices.length);
    ghost.textContent=target?target.title:drag.code;
  }
  ghost.style.left=Math.max(6,Math.min(x+12,innerWidth-ghost.offsetWidth-8))+'px';
  ghost.style.top=(y>75?y-ghost.offsetHeight-14:y+20)+'px';
}
function scrollDrag(){
  if(!drag?.moved)return;
  const box=board.getBoundingClientRect();
  const edge=(p,lo,hi)=>p<lo+36?-12:p>hi-36?12:0;
  const dx=edge(drag.x,box.left,box.right),dy=edge(drag.y,0,innerHeight);
  if(dx)board.scrollLeft+=dx;
  if(dy)window.scrollBy(0,dy);
  if(dx||dy)followPointer();
  scrollFrame=requestAnimationFrame(scrollDrag);
}
function releaseDrag(){
  const active=drag;
  drag=null;cancelAnimationFrame(scrollFrame);
  document.body.classList.remove('dragging');
  if(!active)return;
  active.ghost?.remove();
  if(board.hasPointerCapture(active.id))board.releasePointerCapture(active.id);
  board.querySelectorAll('.overSlot,.paired').forEach(el=>el.classList.remove('overSlot','paired'));
}
function cancelGesture(){
  releaseDrag();clearTargets();
}
document.addEventListener('pointerdown',()=>{suppressClick=false;},true);
document.addEventListener('click',e=>{
  if(suppressClick && e.detail>0){e.preventDefault();e.stopImmediatePropagation();}
  suppressClick=false;
},true);
board.addEventListener('pointerdown',e=>{
  if(!fix||drag||!e.isPrimary||e.button!==0)return;
  const card=e.target.closest('.event');
  if(!card){
    if(!e.target.closest('.fix-target'))clearTargets();
    return;
  }
  e.preventDefault();
  const code=card.dataset.id;
  drag={id:e.pointerId,code,x0:e.clientX,y0:e.clientY,moved:false,repeat:code===fix.code};
  board.setPointerCapture(e.pointerId);
  suppressClick=true;
  if(!drag.repeat)pickFix(code);
});
board.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  drag.x=e.clientX;drag.y=e.clientY;
  if(!drag.moved){
    if(Math.hypot(drag.x-drag.x0,drag.y-drag.y0)<5)return;
    drag.moved=true;drag.hit=null;
    drag.ghost=document.createElement('div');
    drag.ghost.className='fixGhost';drag.ghost.textContent=drag.code;
    document.body.appendChild(drag.ghost);document.body.classList.add('dragging');
    scrollFrame=requestAnimationFrame(scrollDrag);
  }
  followPointer();
});
board.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const {moved,repeat}=drag;
  const target=moved&&hitSlot(e.clientX,e.clientY);
  releaseDrag();
  if(target)chooseSlot(+target.dataset.index);
  else if(moved){
    const message=fix.slots.length?'Hãy thả vào ô xanh có lớp trong tệp.':'Môn này không có lớp thay thế.';
    clearTargets();toast(message);
  }else if(repeat)clearTargets();
  else if(media.matches){
    const target=board.querySelector('.fix-target:not(.blocked)');
    if(target)board.scrollLeft=Math.max(0,target.getBoundingClientRect().left-board.getBoundingClientRect().left+board.scrollLeft-90);
  }
});
for(const kind of ['pointercancel','lostpointercapture'])board.addEventListener(kind,e=>{
  if(drag&&e.pointerId===drag.id)cancelGesture();
});
window.addEventListener('blur',()=>{if(drag)cancelGesture();});
document.addEventListener('keydown',e=>{
  if(!fix||$('modal').open||e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(e.key==='Escape'){cancelGesture();return;}
  if(e.ctrlKey||e.metaKey){
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){e.preventDefault();stepFix(k==='y'||e.shiftKey?1:-1);}
  }
});
