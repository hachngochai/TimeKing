'use strict';
const demoRows=[
  ['Mã HP','Tên học phần','Mã lớp','Loại lớp','Thứ','Thời gian','Tuần học','Phòng','TC','Mã lớp kèm'],
  ['MI1111','Giải tích I','156201','LT',2,'0645-0910','1-8,10-17','D3-201',4],
  ['MI1111','Giải tích I','156202','BT',5,'1230-1400','1-8,10-17','D3-203',4,'156201'],
  ['MI1111','Giải tích I','156203','LT+BT',7,'0645-0910','1-8,10-17','D5-302',4],
  ['MI1111','Giải tích I','156203','LT+BT',5,'1505-1730','1-8,10-17','D5-302',4],
  ['IT1110','Tin học đại cương','156310','LT',3,'0920-1145','1-8,10-17','B1-302',3],
  ['IT1110','Tin học đại cương','156310','TH',6,'0645-0815','2,4,6,8,10,12,14,16','D9-401',3],
  ['IT1110','Tin học đại cương','156311','LT+BT',7,'0920-1145','1-8,10-17','D9-205',3],
  ['PH1111','Vật lý đại cương I','156412','LT',4,'0645-0910','1-8,10-17','D5-101',3],
  ['PH1111','Vật lý đại cương I','156412','BT',2,'1410-1550','1-8,10-17','D5-102',3],
  ['PH1111','Vật lý đại cương I','156413','LT+BT',7,'1230-1455','1-8,10-17','D5-204',3],
  ['CH1010','Hóa học đại cương','156528','LT',5,'0825-1100','1-8,10-17','C2-204',3],
  ['CH1010','Hóa học đại cương','156528','TN',4,'1505-1730','3,5,7,11,13,15,17','C1-105',3],
  ['CH1010','Hóa học đại cương','156529','LT+BT',2,'0645-0910','1-8,10-17','C2-206',3],
  ['FL1101','Tiếng Anh I','156632','BT',3,'1230-1455','1-8,10-17','D4-305',2],
  ['FL1101','Tiếng Anh I','156633','BT',7,'1505-1730','1-8,10-17','D4-301',2],
  ['SSH1111','Triết học Mác – Lênin','156745','LT',6,'1315-1550','1-8,10-17','D3-401',3],
  ['SSH1111','Triết học Mác – Lênin','156746','LT',4,'0645-0910','1-8,10-17','D3-409',3],
  ['MI1141','Đại số','156801','LT+BT',3,'0645-0910','1-8,10-17','D3-301',4],
  ['MI1141','Đại số','156802','LT+BT',6,'0920-1145','1-8,10-17','D3-205',4],
  ['PE1014','Giáo dục thể chất','156901','TH',5,'1505-1645','1-8,10-17','Sân vận động',0],
  ['PE1014','Giáo dục thể chất','156902','TH',7,'0645-0815','1-8,10-17','Nhà thi đấu',0],
  ['EM1010','Quản trị học','156976','LT',4,'0920-1145','1-8,10-17','D3-202',2],
  ['CH3010','Hóa lý I','156978','LT',4,'1230-1455','1-8,10-17','C2-205',3],
  ['CH3010','Hóa lý I','156979','LT',5,'0920-1145','1-8,10-17','C2-205',3]
];
// Dữ liệu chương trình trong ví dụ chỉ dùng để minh họa cách lọc.
demoRows[0].push('Chương trình');
for(const row of demoRows.slice(1)){
  row[10]=['156203','156311','156413','156529','156633','156746','156802'].includes(row[2])?'Elitech':
    ['156902','156976','156979'].includes(row[2])?'SIE':'CT Chuẩn';
}
const defaultPrefs=()=>({off:[],start:0,end:1440,rank:'standard',program:'',pace:5});
function inProgram(option,program){
  if(!program)return true;
  // A linked class can share its parent’s programme when its own cell is blank.
  const known=option.meetings.filter(m=>m.program);
  return known.length>0 && known.every(m=>m.program===program);
}
function courseMatches(course,q,program){
  const whole=!q||key(course.code).includes(q)||key(course.title).includes(q);
  return course.options.filter(o=>inProgram(o,program) &&
    (whole||o.ids.some(id=>key(id).includes(q))||o.meetings.some(m=>key(m.teacher).includes(q))));
}
function optionState(option,plan,pins,prefs){
  if(!inProgram(option,prefs.program))return {blocked:true,label:'Khác chương trình'};
  const time=option.meetings.find(m=>!allowedTime(m,prefs));
  if(time)return {blocked:true,label:dayName(time.day)+' · '+clock(time.start)+' ngoài khung giờ'};
  const conflicts=plan.filter(o=>o.code!==option.code&&collide(o,option));
  const fixed=conflicts.filter(o=>pins[o.code]);
  if(fixed.length)return {blocked:true,label:'Trùng lớp đã ghim '+fixed.map(o=>o.code).join(', ')};
  if(conflicts.length)return {shift:true,label:'Cần đổi '+conflicts.map(o=>o.code).join(', ')};
  if(pins[option.code]===option.label)return {locked:true,label:'Đã ghim'};
  return {label:plan.some(o=>o.code===option.code&&o.label===option.label)?'Đang xếp':'Có thể chọn'};
}
function pinnedPlan(courses,selected,pins){
  return selected.map(code=>courses.get(code)?.options.find(o=>o.label===pins[code])).filter(Boolean);
}
// Try to keep every unaffected class. If that fails, try again with only the explicit locks.
function replacementPlan(courses,selected,plan,pins,prefs,option){
  const codes=selected.includes(option.code)?selected:[...selected,option.code];
  const locks={...pins,[option.code]:option.label};
  const retained=Object.fromEntries(plan.filter(o=>o.code!==option.code&&!collide(o,option)).map(o=>[o.code,o.label]));
  const close=planClasses(courses,codes,{...retained,...locks},prefs);
  if(close.count||!Object.keys(retained).length)return close;
  return planClasses(courses,codes,locks,prefs);
}
function allowedTime(m,prefs) {
  return !prefs.off.includes(m.day) && m.start>=prefs.start && m.end<=prefs.end;
}
// Một vị trí có thể đại diện cho nhiều nhóm lớp. Kiểm tra cả các buổi kèm.
function moveSlots(course,plan,prefs) {
  const current=plan.find(o=>o.code===course.code);
  if(!current)return [];
  const slots=new Map();
  for(const option of course.options) {
    if(option.label===current.label||!inProgram(option,prefs.program))continue;
    const blocked=option.meetings.find(m=>!allowedTime(m,prefs));
    const conflict=plan.find(o=>o.code!==course.code && collide(o,option));
    let reason='';
    if(blocked)reason=dayName(blocked.day)+' · '+clock(blocked.start)+' ngoài thời gian đã chọn';
    else if(conflict)reason='Trùng với '+conflict.code;
    const changed=option.meetings.filter(m=>!current.meetings.some(old=>old.id===m.id &&
      old.day===m.day && old.start===m.start && old.end===m.end && old.raw===m.raw));
    for(const m of changed.length?changed:option.meetings){
      const key=[m.day,m.start,m.end].join('/');
      if(!slots.has(key))slots.set(key,{day:m.day,start:m.start,end:m.end,choices:[],reasons:[]});
      const slot=slots.get(key);
      if(reason){
        if(!slot.reasons.includes(reason))slot.reasons.push(reason);
      }else if(!slot.choices.includes(option))slot.choices.push(option);
    }
  }
  return [...slots.values()].sort((a,b)=>a.day-b.day||a.start-b.start||a.end-b.end);
}
function rankPlan(plan,mode,pace=5,term=[]) {
  if(mode==='walk'){
    const w=walking(plan,pace,0,false,term);
    // Incomplete routes must not appear faster just because times are missing.
    return w.missing*1e9+w.minutes*10000+w.late;
  }
  if(mode==='standard')return 0;
  const items=plan.flatMap(x=>x.meetings).sort((a,b)=>a.day-b.day||a.start-b.start);
  const days=new Set(items.map(m=>m.day)).size;
  let gaps=0,early=0,late=0;
  items.forEach((m,i)=>{
    const prev=items[i-1];
    if(prev && m.day===prev.day) gaps+=Math.max(0,m.start-prev.end-15);
    early+=Math.max(0,510-m.start);
    late+=Math.max(0,m.end-930);
  });
  if(mode==='days') return days*10000+gaps;
  if(mode==='early') return late*100+days*10+gaps;
  if(mode==='late') return early*100+days*10+gaps;
  if(mode==='gaps') return gaps*100+days;
  return 0;
}
function planClasses(courses,selected,pins={},prefs=defaultPrefs(),maxVisits=80000) {
  const plans=[], list=[];
  if(!selected.length) return {plans,count:0,why:'Chưa chọn học phần'};
  if(selected.length>45) return {plans,count:0,why:'Hãy chọn tối đa 45 học phần mỗi lần.'};
  for(const code of selected) {
    const c=courses.get(code);
    if(!c?.options.length) return {plans,count:0,why:code+' chưa có nhóm lớp hợp lệ. Kiểm tra giờ học và mã lớp kèm trong tệp.'};
    if(prefs.program&&!c.options.some(o=>inProgram(o,prefs.program)))
      return {plans,count:0,why:code+' không có nhóm lớp cho '+prefs.program+'. Chọn tất cả chương trình hoặc bỏ học phần này.'};
    const choices=c.options.filter(o=>inProgram(o,prefs.program)&&(!pins[code] || pins[code]===o.label) &&
      o.meetings.every(m=>allowedTime(m,prefs)));
    if(!choices.length) return {plans,count:0,why:code+' không còn lớp phù hợp. Thử bỏ ghim hoặc nới điều kiện thời gian.'};
    list.push({code,choices});
  }
  list.sort((a,b)=>a.choices.length-b.choices.length);
  const stack=[],term=prefs.rank==='walk'?teachingWeeks(courses,selected):[];
  let count=0,visits=0,limited=false;
  function dfs(index) {
    if(index===list.length) {
      count++;
      const score=rankPlan(stack,prefs.rank,prefs.pace,term);
      if(plans.length<60 || score < plans[plans.length-1].score) {
        plans.push({plan:[...stack].sort((a,b)=>selected.indexOf(a.code)-selected.indexOf(b.code)),score});
        if(prefs.rank!=='standard') plans.sort((a,b)=>a.score-b.score);
        if(plans.length>60) plans.pop();
      }
      return;
    }
    for(const item of list[index].choices) {
      if(++visits>maxVisits){limited=true;return;}
      if(stack.some(o=>collide(o,item))) continue;
      stack.push(item);
      dfs(index+1);
      stack.pop();
      if(limited) return;
    }
  }
  dfs(0);
  let why='';
  if(!count) {
    why=limited?'Đã đạt giới hạn tìm kiếm. Hãy ghim một số lớp hoặc bớt học phần.':'Không có tổ hợp đủ môn. Hãy bỏ ghim, đổi điều kiện hoặc bớt học phần.';
    if(!limited) outer: for(let i=0;i<list.length;i++) {
      for(let j=i+1;j<list.length;j++) {
        const a=list[i],b=list[j];
        if(a.choices.length*b.choices.length<=5000 && a.choices.every(x=>b.choices.every(y=>collide(x,y)))) {
          why=a.code+' và '+b.code+' trùng giờ trong các tuần học chung. Thử đổi lớp hoặc bỏ một môn.';break outer;
        }
      }
    }
  }
  return {plans:plans.map(p=>p.plan),count,limited,why};
}

function codesIn(text,courses) {
  const found=new Map();
  const upper=text.toUpperCase().replace(/[|!]/g,'I');
  const ambiguous=s=>s.replace(/[OQ]/g,'0').replace(/[LI]/g,'1').replace(/S/g,'5').replace(/B/g,'8').replace(/Z/g,'2').replace(/G/g,'6');
  const index=new Map();
  for(const code of courses.keys()) {
    const k=ambiguous(code);
    if(!index.has(k)) index.set(k,[]);
    index.get(k).push(code);
  }
  const accept=(raw)=>{
    const token=normCode(raw);
    if(found.has(token)) return;
    if(courses.has(token)) found.set(token,{raw:token,code:token,status:'exact'});
    else {
      const matches=index.get(ambiguous(token))||[];
      if(matches.length || /^[A-Z]{1,6}\d{3,6}[A-Z]{0,3}$/.test(token))
        found.set(token,{raw:token,code:matches.length===1?matches[0]:token,status:matches.length===1?'guess':'missing'});
    }
  };
  for(const line of upper.split(/\r?\n/)) {
    for(const token of line.match(/[A-Z0-9]{4,16}/g)||[]) if(/[0-9]/.test(token)) accept(token);
    for(const m of line.matchAll(/\b([A-Z]{1,5})[ _.-]+([0-9OILSBZ]{3,6}[A-Z]{0,2})\b/g)) accept(m[1]+m[2]);
    const joined=normCode(line);
    if(courses.has(joined)) accept(joined);
  }
  return [...found.values()];
}
function csvOutput(rows) {
  return '\uFEFF'+rows.map(row=>row.map(value=>{
    const s=clean(value);
    return '"'+(/^[=+@-]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"';
  }).join(',')).join('\r\n');
}
