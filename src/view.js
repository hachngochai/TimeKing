'use strict';
const $=id=>document.getElementById(id);
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const esc=escapeHTML;
const button=(action,label,cls='btn',extra='')=>`<button class="${cls}" data-act="${action}" ${extra}>${label}</button>`;
const numberFormat=n=>n.toLocaleString('vi-VN');
const describe=m=>`${dayName(m.day)} · ${clock(m.start)}–${clock(m.end)} · ${m.room||'Chưa rõ phòng'}`;
const escTitle=(m,c)=>esc([c.title,m.code,'Lớp '+m.id,m.kind,describe(m),'Tuần '+(m.raw||'chưa rõ'),m.teacher,m.group].filter(Boolean).join('\n'));
const media=matchMedia('(max-width:710px)');
let view=media.matches?'list':'grid',manualView=false;
let database,selected,filename,sample,pins,prefs,result,planIndex=0,week=0;
let toastId,dialogId=0;
let fix=null;
const chosenPlan=()=>fix?fix.steps[fix.at].plan:result.plans[planIndex]||[];
const sessions=()=>chosenPlan().flatMap(o=>o.meetings).filter(m=>!week||!m.weeks.length||m.weeks.includes(week));
const byCode=code=>database.courses.get(code);
const savedKey='timeking:plans:v1';
function getSaved(){
  try{return JSON.parse(localStorage.getItem(savedKey)||'[]');}catch{return [];}
}
function persist(items){
  try{localStorage.setItem(savedKey,JSON.stringify(items));return true;}
  catch{alert('Không lưu được vào trình duyệt. Hãy xuất CSV hoặc xóa bớt lịch cũ.');return false;}
}
function toast(text) {
  $('toast').textContent=text;$('toast').classList.add('show');
  clearTimeout(toastId);toastId=setTimeout(()=>$('toast').classList.remove('show'),4000);
}
function closeModal(){
  dialogId++;$('modal').close();$('modalBody').replaceChildren();$('modalFoot').replaceChildren();
}
function modal(title,body,foot=''){
  dialogId++;$('modalTitle').textContent=title;
  $('modalBody').innerHTML=body;$('modalFoot').innerHTML=foot;
  if(!$('modal').open)$('modal').showModal();
  $('modalBody').scrollTop=0;
  $('modalBody').querySelector('[autofocus]')?.focus();
  return dialogId;
}
function home(){
  $('editor').hidden=false;$('library').hidden=true;
  $('savedTab').classList.remove('active');$('editorTab').classList.add('active');
}
function setSource(db,name,isDemo=false){
  database=db;filename=name;sample=isDemo;database.session=Date.now();
  prefs=defaultPrefs();pins={};week=0;
  selected=isDemo?[...db.courses.keys()].slice(0,6):[];
  home();compute();
}
function demo(){setSource(catalog([demoRows]),'Lịch mẫu',true);}
function compute(keepPlan,requestedWeek=0){
  if(fix)leaveFix();
  result=planClasses(database.courses,selected,pins,prefs);
  planIndex=0;
  if(keepPlan){
    const idx=result.plans.findIndex(plan=>plan.every(o=>keepPlan[o.code]===o.label));
    if(idx>=0)planIndex=idx;
    else {
      const prior=planClasses(database.courses,selected,keepPlan,prefs);
      if(prior.plans.length)result.plans.unshift(prior.plans[0]);
    }
  }
  week=requestedWeek; render();
}
function render(){
  const credits=selected.map(code=>byCode(code).credits);
  const total=credits.reduce((sum,n)=>sum+n,0);
  $('savedN').textContent=getSaved().length||'';
  $('stats').innerHTML=[['book',selected.length+' học phần'],['layers',(total||'–')+' tín chỉ'+(total&&credits.includes(0)?' *':'')],['calendar',new Set(chosenPlan().flatMap(o=>o.meetings.map(m=>m.day))).size+' ngày học']].map(([i,v])=>`<span>${icon(i,17)}${v}</span>`).join('');
  $('stats').title='Tổng toàn kỳ. Dấu * cho biết có học phần không tính tín chỉ hoặc thiếu dữ liệu.';
  $('sample').textContent=filename;
  $('sample').title=sample?'Đang xem lịch minh họa. Nhấn để xem dữ liệu.':filename;
  $('sheetDrop').classList.toggle('loaded',!sample);
  $('sheetDrop').innerHTML=`<span class="tile">${icon('sheet')}</span><span><strong>${sample?'Tải thời khóa biểu':esc(filename)}</strong><small>${sample?'Excel (.xlsx) hoặc CSV':database.courses.size+' học phần · Đổi tệp'}</small></span>${icon(sample?'upload':'check')}`;
  $('sourceNote').innerHTML=sample?'':button('source',`${database.validRows} buổi học · ${database.issues.length||database.unknownWeeks||database.skippedSheets?'Xem lưu ý':'Chi tiết tệp'}`,'textbtn');
  $('nSub').textContent=selected.length;
  $('subjects').innerHTML=selected.map((code,i)=>{
    const course=byCode(code);
    return `<div class="subject" data-course="${code}">
      <button class="submain" data-act="course" data-id="${code}" title="${esc(course.title)} · Đổi hoặc ghim lớp">
        ${courseIcon(code,i)}<span class="ellipsis"><strong>${esc(course.title)}</strong><small>${pins[code]?icon('lock',13):''}${code} &nbsp;·&nbsp; ${pins[code]?esc(pins[code]):course.credits?course.credits+' TC':course.options.length+' nhóm lớp'}</small></span>
      </button>${button('remove',icon('x',16),'iconbtn',`data-id="${code}" title="Bỏ ${code}" aria-label="Bỏ ${code}"`)}</div>`;
  }).join('')||`<div class="empty"><p>Thêm ảnh mã học phần hoặc chọn môn trong danh sách lớp.</p>${button('add',icon('plus')+'Chọn học phần','textbtn')}</div>`;
  $('config').classList.toggle('on',JSON.stringify(prefs)!==JSON.stringify(defaultPrefs()));
  $('run').disabled=!selected.length;
  const n=result.plans.length;
  $('save').disabled=$('export').disabled=$('fixToggle').disabled=!n;
  updateFixBar();
  $('prev').disabled=$('next').disabled=n<2;
  $('planNo').disabled=!n;
  $('planNo').innerHTML=`Phương án ${n?planIndex+1:0} <span>/ ${n}</span>`;
  $('planNo').title='Xem các phương án';
  $('status').innerHTML=n?icon('check',15)+'Không trùng lịch':'';
  $('week').disabled=!n;
  const weeks=[...new Set(chosenPlan().flatMap(o=>o.meetings.flatMap(m=>m.weeks)))].sort((a,b)=>a-b);
  const choices=weeks.length?Array.from({length:weeks.at(-1)-weeks[0]+1},(_,i)=>weeks[0]+i):[];
  if(!choices.includes(week))week=0;
  $('week').innerHTML='<option value="0">Tất cả tuần</option>'+choices.map(w=>`<option value="${w}">Tuần ${w}</option>`).join('');
  $('week').value=week;
  renderCalendar();
}
function emptyBlock(title,detail,action,label){
  return `<div class="empty">${icon('calendar',42)}<h2>${esc(title)}</h2><p>${esc(detail)}</p>${button(action,label,'btn primary')}</div>`;
}
function layOutDay(ms){
  // Các buổi cùng giờ, khác tuần hiển thị cạnh nhau khi xem tổng quan.
  let maxEnd=0,lanes=[],cluster=[];
  return ms.map(m=>{
    if(m.start>=maxEnd){lanes=[];cluster=[];}
    let lane=lanes.findIndex(end=>end<=m.start);
    if(lane<0)lane=lanes.length;
    lanes[lane]=m.end; maxEnd=Math.max(maxEnd,m.end);
    const item={m,lane};cluster.push(item);cluster.forEach(x=>x.width=lanes.length);
    return item;
  });
}
function renderCalendar(){
  for(const mode of ['grid','list']){
    $(mode).classList.toggle('active',mode===view);$(mode).setAttribute('aria-pressed',mode===view);
  }
  const events=sessions().sort((a,b)=>a.day-b.day||a.start-b.start);
  const cal=$('calendar');
  if(!events.length){
    cal.innerHTML=!selected.length?emptyBlock('Sẵn sàng xếp lịch','Đã có '+database.courses.size+' học phần. Tải ảnh mã học phần hoặc nhấn Thêm để chọn môn.','pic','Thêm ảnh mã học phần'):
      !chosenPlan().length?emptyBlock(result.limited?'Chưa tìm được lịch':'Không xếp được lịch',result.why,'config','Tùy chọn xếp lịch'):
      emptyBlock('Tuần '+week+' không có buổi học','Các lớp của bạn học vào những tuần khác.','all','Xem tất cả tuần');
    return;
  }
  const days=Array.from({length:(fix?fix.sunday:events.some(m=>m.day===8))?7:6},(_,i)=>i+2);
  if(view==='list'){
    cal.innerHTML='<div class="agenda">'+days.map(d=>{
      const ms=events.filter(m=>m.day===d);
      return !ms.length?'':`<h3>${dayName(d)}</h3>`+ms.map(m=>`<button class="entry" title="${escTitle(m,byCode(m.code))}" data-act="course" data-id="${m.code}" style="${tones(selected.indexOf(m.code))}">
        <time>${clock(m.start)}–${clock(m.end)}</time><span class="dot"></span><span><strong>${esc(byCode(m.code).title)}</strong><small>${m.code} · Lớp ${esc(m.id)} ${esc(m.kind)} · Tuần ${esc(m.raw||'chưa rõ')}</small></span><span class="room">${esc(m.room||'—')}</span>
      </button>`).join('');
    }).join('')+'</div>';return;
  }
  const start=fix?fix.start:Math.min(405,...events.map(m=>m.start));
  const end=fix?fix.end:Math.max(1050,...events.map(m=>m.end));
  const ticks=[405,450,505,560,615,660,705,750,795,850,905,960,1005,1050];
  for(let m=405-50;m>start;m-=50)ticks.unshift(m);
  for(let m=1050+50;m<end;m+=50)ticks.push(m);
  if(start<405){if(ticks[0]-start<25) ticks.shift(); ticks.unshift(start);}
  if(end>1050){if(end-ticks.at(-1)<25)ticks.pop();ticks.push(end);}
  const span=end-start, percent=t=>((t-start)/span*100)+'%';
  const minHeight=`calc(var(--row) * ${(span/50).toFixed(2)})`;
  const rules=ticks.slice(1,-1).map(t=>`<div class="rule" style="top:${percent(t)}"></div>`).join('');
  cal.innerHTML=`<div class="gridwrap" style="--days:${days.length};--min:${days.length*114+55}px">
    <div class="dayhead">${icon('clock',17)}</div>${days.map(d=>`<div class="dayhead ${d===days.at(-1)?'end':''}">${dayName(d)}</div>`).join('')}
    <div class="hours" style="min-height:${minHeight}">${ticks.map(t=>`<span style="top:${percent(t)}">${clock(t)}</span>`).join('')}</div>
    ${days.map(day=>{
      const ms=events.filter(m=>m.day===day);
      const layout=layOutDay(ms);
      return `<div class="daycol" data-day="${day}" style="min-height:${minHeight}">${rules}<div class="midday" style="top:${percent(705)};height:${45/span*100}%">${day===4?icon('coffee',15)+'Nghỉ trưa':''}</div>`+
        layout.map(({m,lane,width})=>{
          const c=byCode(m.code),len=m.end-m.start;
          const name=escTitle(m,c);
          return `<button data-id="${m.code}" data-act="${fix?'pickFix':'course'}" title="${name}" aria-label="${fix?'Đổi lớp · ':''}${name}" class="event ${len<80?'tiny':len<123?'short':''} ${width>1?'narrow':''}"
           style="${tones(selected.indexOf(m.code))};top:calc(${percent(m.start)} + 4px);height:calc(${len/span*100}% - 7px);left:calc(${lane*100/width}% + 4px);width:calc(${100/width}% - 8px)">
           <span class="code">${m.code}${fix?icon('grip',16):''}</span><strong>${esc(c.title)}</strong>
           <span class="loc">${icon('pin',13)}${esc(m.room||'Chưa rõ phòng')}</span>
           <span class="etime">${clock(m.start)} – ${clock(m.end)}</span>
          </button>`;
        }).join('')+'</div>';
    }).join('')}</div>`;
}
