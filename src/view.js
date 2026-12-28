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
let fix=null,mode='auto',filled=false,openCode='',preview=null;
let menuOpen=!media.matches,termWeeks=[];
const drafting=()=>mode==='manual'||(mode==='hybrid'&&!filled);
const chosenPlan=()=>fix?fix.steps[fix.at].plan:result.plans[planIndex]||[];
const sessions=()=>chosenPlan().flatMap(o=>o.meetings).filter(m=>!week||!m.weeks.length||m.weeks.includes(week));
const byCode=code=>database.courses.get(code);
const savedKey='timeking:plans:v1';
function getSaved(){
  if(account)return structuredClone(account.saved);
  try{return JSON.parse(localStorage.getItem(savedKey)||'[]');}catch{return [];}
}
function persist(items){
  if(account){account.saved=structuredClone(items);queueSync();return true;}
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
function showPage(page){
  if(page!=='register')stopCountdown();
  for(const [id,tab] of [['editor','editorTab'],['library','savedTab'],['register','registerTab']]){
    $(id).hidden=id!==page;
    $(tab).classList.toggle('active',id===page);
    if(id===page)$(tab).setAttribute('aria-current','page');
    else $(tab).removeAttribute('aria-current');
  }
  document.querySelector('footer [data-act="reset"]').hidden=page==='register';
}
function home(){showPage('editor');}
function setSource(db,name,isDemo=false){
  if(!account&&!db.dktc)try{sessionStorage.removeItem(lastGridKey);}catch{}
  buildingCache.clear();
  database=db;filename=name;sample=isDemo;database.session=Date.now();
  prefs=defaultPrefs();pins={};week=0;
  resetStudio(isDemo?'auto':mode);
  selected=isDemo?[...db.courses.keys()].slice(0,6):[];
  home();compute();
}
function demo(){setSource(catalog([demoRows]),'Lịch mẫu',true);}
function compute(keepPlan,requestedWeek=0){
  if(fix)leaveFix();
  termWeeks=teachingWeeks(database.courses,selected);
  preview=null;
  const fixed=pinnedPlan(database.courses,selected,pins);
  if(drafting()){
    result={plans:fixed.length?[fixed]:[],count:fixed.length?1:0,why:''};
  }else{
    result=planClasses(database.courses,selected,pins,prefs);
    if(!result.count&&fixed.length){
      result.plans=[fixed];result.partial=true;
    }
  }
  planIndex=0;
  if(keepPlan&&result.count&&!drafting()){
    const idx=result.plans.findIndex(plan=>plan.every(o=>keepPlan[o.code]===o.label));
    if(idx>=0)planIndex=idx;
    else {
      const prior=planClasses(database.courses,selected,{...keepPlan,...pins},prefs);
      if(prior.plans.length){result.plans.unshift(prior.plans[0]);result.plans.length=Math.min(result.plans.length,60);}
    }
  }
  week=requestedWeek; render();
}
function render(){
  preview=null;$('previewBar').hidden=true;
  const placed=chosenPlan().length;
  const partial=placed!==selected.length;
  const credits=chosenPlan().map(o=>byCode(o.code).credits);
  const total=credits.reduce((sum,n)=>sum+n,0);
  $('savedN').textContent=getSaved().length||'';
  $('stats').innerHTML=[['book',(partial?placed+'/'+selected.length:placed)+' học phần'],['layers',(total||'–')+' tín chỉ'+(total&&credits.includes(0)?' *':'')],['calendar',new Set(chosenPlan().flatMap(o=>o.meetings.map(m=>m.day))).size+' ngày học']].map(([i,v])=>`<span>${icon(i,17)}${v}</span>`).join('');
  $('stats').title='Tổng toàn kỳ. Dấu * cho biết có học phần không tính tín chỉ hoặc thiếu dữ liệu.';
  $('sample').textContent=filename;
  $('sample').title=sample?'Đang xem lịch minh họa. Nhấn để xem dữ liệu.':database.dktc?'Xem tất cả lớp đã nhập từ ĐKTC':filename;
  $('sheetDrop').classList.toggle('loaded',!sample);
  $('sheetDrop').innerHTML=`<span class="tile">${icon('sheet')}</span><span><strong>${sample?'Tải lịch':'Đổi tệp'}</strong><small>Excel, CSV</small></span>`;
  $('sheetDrop').title=sample?'Tải thời khóa biểu Excel hoặc CSV':filename;
  $('sourceNote').innerHTML=sample||database.dktc?'':button('source',`${database.validRows} buổi · ${database.issues.length||database.unknownWeeks||database.skippedSheets?'Xem lưu ý':'Chi tiết tệp'}`,'textbtn');
  const unscheduled=chosenPlan().filter(o=>o.untimed).map(o=>o.code);
  $('dktcBar').hidden=!database.dktc&&!unscheduled.length;
  $('dktcBar').innerHTML=(database.dktc?button('dktcBrowse',icon('list',17)+'Bảng ĐKTC · '+database.dktc.records.length+' lớp','textbtn'):'')+
    (unscheduled.length?'<small>Chưa có giờ học · '+esc(unscheduled.join(', '))+'</small>':'');
  renderStudio();
  $('config').classList.toggle('on',JSON.stringify(prefs)!==JSON.stringify(defaultPrefs()));
  $('run').disabled=!selected.length;
  const n=result.plans.length;
  $('save').disabled=!n&&(!drafting()||!selected.length);
  $('export').disabled=$('fixToggle').disabled=!placed;
  updateFixBar();
  $('prev').disabled=$('next').disabled=n<2;
  $('planNo').disabled=!n||drafting()||!!result.partial;
  $('planNo').innerHTML=`Phương án ${n?planIndex+1:0} <span>/ ${n}</span>`;
  $('planNo').title='Xem các phương án';
  if(drafting()||result.partial)$('planNo').textContent=`Đã xếp ${placed}/${selected.length} môn`;
  document.querySelector('.pager').classList.toggle('single',drafting()||!!result.partial);
  $('status').innerHTML=n&&!partial&&!unscheduled.length?icon('check',15)+'Không trùng lịch':'';
  $('planAlert').hidden=!(result.partial||result.limited);
  $('planAlert').textContent=result.partial?result.why:result.limited?'Đã chạm giới hạn tìm kiếm. Có thể còn lịch tốt hơn.':'';
  $('week').disabled=!n;
  const weeks=chosenPlan().some(o=>o.meetings.some(m=>!m.weeks.length))?termWeeks:
    [...new Set(chosenPlan().flatMap(o=>o.meetings.flatMap(m=>m.weeks)))].sort((a,b)=>a-b);
  const choices=weeks.length?Array.from({length:weeks.at(-1)-weeks[0]+1},(_,i)=>weeks[0]+i):[];
  if(!choices.includes(week))week=0;
  $('week').innerHTML='<option value="0">Tất cả tuần</option>'+choices.map(w=>`<option value="${w}">Tuần ${w}</option>`).join('');
  $('week').value=week;
  renderWalkBar();
  renderCalendar();
  if(!fix)queueSync();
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
  const showing=preview?.option;
  const activeView=showing?'grid':view;

  for(const mode of ['grid','list']){
    $(mode).classList.toggle('active',mode===activeView);$(mode).setAttribute('aria-pressed',mode===activeView);
  }
  const events=(showing?chosenPlan().filter(o=>o.code!==showing.code).flatMap(o=>o.meetings).concat(showing.meetings):sessions()).sort((a,b)=>a.day-b.day||a.start-b.start);
  const cal=$('calendar');
  cal.classList.toggle('previewing',!!showing);
  if(!events.length&&!(drafting()&&!week&&view==='grid')){
    cal.innerHTML=!selected.length?emptyBlock('Sẵn sàng xếp lịch','Đã có '+database.courses.size+' học phần. Tìm môn theo tên, mã học phần hoặc mã lớp.','add','Chọn học phần'):
      drafting()&&!week?emptyBlock('Chọn lớp đầu tiên','Mở một học phần rồi chọn nhóm lớp muốn xếp.','nextCourse','Chọn lớp'):
      !chosenPlan().length?emptyBlock(result.limited?'Chưa tìm được lịch':'Không xếp được lịch',result.why,'config','Tùy chọn xếp lịch'):
      !chosenPlan().some(o=>o.meetings.length)?emptyBlock('Chưa có giờ học','Các lớp chưa có giờ vẫn được giữ trong danh sách.','add','Thêm học phần'):
      emptyBlock('Tuần '+week+' không có buổi học','Các lớp của bạn học vào những tuần khác.','all','Xem tất cả tuần');
    return;
  }
  const days=Array.from({length:(fix?fix.sunday:events.some(m=>m.day===8))?7:6},(_,i)=>i+2);
  if(activeView==='list'){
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
    <div class="hours" style="min-height:${minHeight}">${ticks.map(t=>`<span style="top:${percent(t)}">${clock(t)}${periods.some(p=>p[0]===t)?'<i>Tiết '+(1+periods.findIndex(p=>p[0]===t))+'</i>':''}</span>`).join('')}</div>
    ${days.map(day=>{
      const ms=events.filter(m=>m.day===day);
      const layout=layOutDay(ms);
      return `<div class="daycol" data-day="${day}" style="min-height:${minHeight}">${rules}<div class="midday" style="top:${percent(705)};height:${45/span*100}%">${day===4?icon('coffee',15)+'Nghỉ trưa':''}</div>`+
        layout.map(({m,lane,width})=>{
          const c=byCode(m.code),len=m.end-m.start;
          const name=escTitle(m,c);
          const ghost=showing?.meetings.includes(m);
          const shade=ghost?' ghostEvent '+(preview.state.blocked?'clash':preview.state.shift?'shift':'safe'):'';
          return `<button data-id="${m.code}" data-act="${fix?'pickFix':'course'}" title="${name}" aria-label="${fix?'Đổi lớp · ':''}${name}" class="event${shade} ${len<80?'tiny':len<123?'short':''} ${width>1?'narrow':''}"
           style="${tones(selected.includes(m.code)?selected.indexOf(m.code):selected.length)};top:calc(${percent(m.start)} + 4px);height:calc(${len/span*100}% - 7px);left:calc(${lane*100/width}% + 4px);width:calc(${100/width}% - 8px)">
           <span class="code">${m.code}${m.kind?'<b>'+esc(m.kind)+'</b>':''}${fix?icon('grip',16):''}</span><strong>${esc(c.title)}</strong>
           <span class="classNo">${esc(m.id)}</span><span class="loc">${icon('pin',13)}${esc(m.room||'Chưa rõ phòng')}</span>
           <span class="etime">${clock(m.start)} – ${clock(m.end)}</span>
          </button>`;
        }).join('')+'</div>';
    }).join('')}</div>`;
}
