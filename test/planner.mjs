import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const core=['data','campus','planner','scan','register','dktc'].map(f=>readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8')).join('\n');
const {readDktcGrid,dktcCatalog,summarizeDktc}
  =new Function(core+'\nreturn {readDktcGrid,dktcCatalog,summarizeDktc}')();
const {regStatus,regKey,freshRegistration,registrationCodes,registrationRows,registrationBackups,registrationCountdown,stageRemaining}
  =new Function(core+'\nreturn {regStatus,regKey,freshRegistration,registrationCodes,registrationRows,registrationBackups,registrationCountdown,stageRemaining}')();
const {catalog,parseDay,minute,csvRows,csvOutput,planClasses,defaultPrefs,collide,weeksOf,demoRows,codesIn,moveSlots,
  building,walking,walkMinutes,gateways,campusRoute,passages,campusNodes,campusBlocks,optionState,courseMatches,replacementPlan,pinnedPlan}
  =new Function(core+'\nreturn {catalog,parseDay,minute,csvRows,csvOutput,planClasses,defaultPrefs,collide,weeksOf,demoRows,codesIn,moveSlots,building,walking,walkMinutes,gateways,campusRoute,passages,campusNodes,campusBlocks,optionState,courseMatches,replacementPlan,pinnedPlan}')();
let passed=0;
function test(label,fn){fn();console.log('PASS',label);passed++;}
const table=catalog([demoRows]);
const selected=[...table.courses.keys()].slice(0,6);
const demo=planClasses(table.courses,selected);
test('All demo plan pairs',()=>{
  assert.equal(table.courses.size,10);
  assert.equal(demo.plans.length,36);
  for(const p of demo.plans) {
    assert.equal(p.length,6);
    for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)assert(!collide(p[i],p[j]));
  }
  assert.equal(demo.plans[0][0].label,'156201 + 156202');
  assert.equal(demo.plans[0].flatMap(o=>o.meetings).length,10);
});
test('CSV, accents, quoted commas, newline and semicolon',()=>{
  const parsed=catalog([csvRows('Thời khóa biểu HUST\r\n'+csvOutput(demoRows))]);
  assert.deepEqual(parsed.courses.get('CH1010'),table.courses.get('CH1010'));
  assert.equal(csvRows('A;B;C\n1;"2,3";4')[1][1],'2,3');
  assert.equal(csvRows('A,B\n"a\nb","""x"""')[1][0],'a\nb');
  assert(csvOutput([['=sum(1,2)']]).includes("'="));
});
test('Days and HUST time notation',()=>{
  assert.equal(parseDay('T5'),5);
  assert.equal(parseDay('Thứ bảy'),7);
  assert.equal(parseDay('CN'),8);
  assert.equal(minute('6h45'),405);
  assert.equal(minute('0.5'),720);
  assert(Number.isNaN(minute('28:30')));
  const c=catalog([[['Mã lớp','Mã HP','Thời gian'],['121','CH1010','Thứ 4,12h30 - 15h0']]]);
  assert.equal(c.courses.get('CH1010').options[0].meetings[0].end,900);
});
test('HUST periods when clock times are absent',()=>{
  const db=catalog([[['Mã HP','Mã lớp','Thứ','Tiết bđ','Tiết kt','Buổi'],['MI1111','11','T3',2,3,'Sáng'],['IT1110','12','T4',2,3,'Chiều']]]);
  const hours=Array.from(db.courses.values(),c=>c.options[0].meetings[0]).map(m=>[m.start,m.end]);
  assert.deepEqual(hours,[[450,550],[795,895]]);
});
test('Alternating weeks, intervals and breaks',()=>{
  assert.deepEqual(weeksOf('1-4, 6-8'),[1,2,3,4,6,7,8]);
  assert.deepEqual(weeksOf('tuần lẻ 1–7'),[1,3,5,7]);
  const a=week=>({meetings:[{day:2,start:405,end:555,weeks:weeksOf(week)}]});
  assert(!collide(a('1,3'),a('2,4')));
  assert(collide(a('1-4'),a('4-6')));
  assert(collide(a(''),a('1,2')));
  const b=a('1'); b.meetings[0].start=555;b.meetings[0].end=600;
  assert(!collide(b,a('1')));
});
test('OCR exact, repair suggestions, missing and duplicate codes',()=>{
  const scan=codesIn('MI1111, MI1111 IT 1110\nCHI010\nPH1111\nCH9932\nSSH1111',table.courses);
  assert.deepEqual(scan.map(x=>x.status),['exact','exact','guess','exact','missing','exact']);
  assert.equal(scan[2].code,'CH1010');
});
test('Linked and missing sections',()=>{
  const db=catalog([[demoRows[0],demoRows[1],demoRows[2],['MI1111','GT I','888','BT',2,'0645-0910','1-6','A',4,'156201'],['MI1111','GT I','333','BT',4,'0645-0910','1-6','A',4,'999']]]);
  assert.equal(db.courses.get('MI1111').options.length,1);
  assert.equal(db.issues.length,2);
});
test('Filter, pinned classes, impossible combinations and bounds',()=>{
  assert.equal(planClasses(table.courses,selected,{MI1111:'156201 + 156202',CH1010:'156529'}).plans.length,0);
  const sol=planClasses(table.courses,selected,{}, {...defaultPrefs(),off:[7]});
  assert(sol.count>0);assert(sol.plans.every(plan=>plan.every(o=>o.meetings.every(m=>m.day!==7))));
  assert(planClasses(table.courses,selected,{},defaultPrefs(),1).limited);
  assert.throws(()=>catalog([[['foo','bar']]]));
});
test('Move only one course and validate its full group',()=>{
  const plan=demo.plans[0];
  const mi=table.courses.get('MI1111');
  const slots=moveSlots(mi,plan,defaultPrefs());
  assert.deepEqual(slots.map(t=>t.day),[5,7]);
  assert(slots.every(t=>t.choices[0].label==='156203'));
  const limited=moveSlots(mi,plan,{...defaultPrefs(),off:[7]});
  assert(limited.every(t=>!t.choices.length && t.reasons[0].includes('Thứ 7')));
  const blocked=moveSlots(table.courses.get('CH1010'),plan,defaultPrefs());
  assert.equal(blocked[0].choices.length,0);
  assert(blocked[0].reasons[0].includes('MI1111'));
  assert.equal(plan[0].label,'156201 + 156202');
});
test('Same slot candidates, alternating weeks and linked conflicts',()=>{
  const db=catalog([[demoRows[0],
    ['MI1111','A','1','LT',2,'0645-0910','1-5'],
    ['MI1111','A','2','LT',3,'0645-0910','1-5'],
    ['MI1111','A','3','LT',3,'0645-0910','1-5'],
    ['MI1111','A','4','LT',3,'0645-0910','1-5'],
    ['MI1111','A','5','BT',4,'0645-0910','1-5','B',2,'4'],
    ['IT1110','B','6','LT',3,'0645-0910','6-10'],
    ['IT1110','B','6','BT',4,'0645-0910','1-5']
  ]]);
  const current=planClasses(db.courses,['MI1111','IT1110']).plans[0];
  const [lecture,exercise]=moveSlots(db.courses.get('MI1111'),current,defaultPrefs());
  assert.deepEqual(lecture.choices.map(o=>o.label),['2','3']);
  assert.equal(exercise.choices.length,0);
  assert.match(exercise.reasons[0],/IT1110/);
});

test('Programme filters and lookup keep lecture and exercise in one class',()=>{
  const std={...defaultPrefs(),program:'CT Chuẩn'};
  const p=planClasses(table.courses,selected,{},std);
  assert.equal(p.count,1);
  assert.equal(courseMatches(table.courses.get('MI1111'),'156202','CT Chuẩn')[0].meetings.length,2);
  assert.equal(courseMatches(table.courses.get('MI1111'),'156202','Elitech').length,0);
  assert.equal(moveSlots(table.courses.get('MI1111'),p.plans[0],std).length,0);
  assert.equal(planClasses(table.courses,selected,{}, {...std,program:'SIE'}).count,0);
  const db=catalog([[['Mã HP','Mã lớp','Thứ','Thời gian','Nhóm','CTĐT','Giảng viên','Mã lớp kèm'],
    ['MI1111','111',2,'0645-0910','K70','CT CHUẨN','Nguyễn An'],
    ['MI1111','112',3,'0645-0910','K70','','','111'],
    ['IT1110','222',4,'0645-0910','K70','Elitech','B'],
    ['PH1111','333',5,'0645-0910','K70','','C']]]);
  const a=courseMatches(db.courses.get('MI1111'),'nguyenan','CT Chuẩn')[0];
  assert.deepEqual(a.ids,['111','112']);assert.equal(a.meetings[0].group,'K70');
  assert.equal(courseMatches(db.courses.get('PH1111'),'','CT Chuẩn').length,0);
});
test('Changing a class respects pins and can relocate a conflicting group',()=>{
  const plan=demo.plans[31],o=table.courses.get('PH1111').options[0];
  const pins={SSH1111:'156746'};
  assert(optionState(o,plan,{},defaultPrefs()).shift);
  assert(optionState(o,plan,pins,defaultPrefs()).blocked);
  assert.equal(pinnedPlan(table.courses,selected,pins).length,1);
  assert(!replacementPlan(table.courses,selected,plan,pins,defaultPrefs(),o).count);
  const result=replacementPlan(table.courses,selected,plan,{},defaultPrefs(),o);
  assert.deepEqual(result.plans[0].filter((item,i)=>item.label!==plan[i].label).map(x=>x.code),['PH1111','SSH1111']);
});
test('Campus aliases, distinct buildings and calibration',()=>{
  for(const [input,code] of [['Phòng D3-501','D3'],['D3-5-301','D3-5'],['C10.105','C10'],['Nhà B7bis','B7bis'],['Sân vận động','SVĐ'],['Thư viện TQB','TV'],['TC-102','TC'],['D30-201',''],['Chưa xếp phòng','']])assert.equal(building(input),code,input);
  assert.equal(walkMinutes('D3','D9',7),7);
  assert.equal(walkMinutes('D3','D3'),0);
  assert.equal(walkMinutes('','D3'),null);
  for(const from of gateways.keys())for(const to of gateways.keys()){
    const route=campusRoute(from,to);
    assert(route&&Number.isFinite(route.length));
    if(from!==to)assert(route.length>0);
    assert(Math.abs(route.length-campusRoute(to,from).length)<1e-6);
  }
});
test('Paths stay outside campus blocks and Hồ Tiền',()=>{
  for(const line of passages)for(let i=1;i<line.length;i++){
    const [x,y]=campusNodes[line[i-1]],[u,v]=campusNodes[line[i]];
    for(const [label,cx,cy,w,h] of [...campusBlocks,['Hồ Tiền',566,1011,106,198]]){
      for(let j=0;j<=100;j++){
        const t=j/100;
        assert(Math.abs(x+(u-x)*t-cx)>=w/2||Math.abs(y+(v-y)*t-cy)>=h/2,line[i-1]+' / '+line[i]+' revisits '+label);
      }
    }
  }
});
test('Only adjacent classes in the same day and week count',()=>{
  const at=(room,start,weeks,day=2)=>({room,start,end:start+40,weeks,day});
  const p=[{meetings:[at('D3-101',405,[1,2]),at('D5-201',450,[1]),at('D9-301',495,[1,2]),at('C1-102',550,[1,2],3)]}];
  const w=walking(p,5);
  assert.equal(w.legs,3);
  assert.deepEqual(w.routes.map(r=>r.weeks),[[1],[1],[2]]);
  assert.equal(w.minutes,walking(p,5,1).minutes+walking(p,5,2).minutes);
  assert.equal(walking(p,5,2).minutes,5);
  assert.equal(walking(p,5,3).minutes,0);
  const unknown=walking([{meetings:[at('D3',405,[]),at('D9',446,[]),at('?',500,[])]}]);
  assert.equal(unknown.missing,1);assert(unknown.assumed&&unknown.weekly);
  assert.equal(unknown.late,1);
});
test('Walk ranking minimizes total travel on the demo and retains locks',()=>{
  const prefs={...defaultPrefs(),rank:'walk'},p=planClasses(table.courses,selected,{},prefs);
  assert.equal(p.count,demo.count);
  const times=p.plans.map(x=>walking(x).minutes);
  assert.deepEqual(times,times.slice().sort((a,b)=>a-b));
  assert.equal(times[0],Math.min(...demo.plans.map(x=>walking(x).minutes)));
  assert(times[0]<walking(demo.plans[0]).minutes);
  const fixed=planClasses(table.courses,selected,{MI1111:'156201 + 156202'},prefs);
  assert(fixed.plans.length&&fixed.plans.every(p=>p[0].label==='156201 + 156202'));
  console.log('Demo walk minutes',walking(demo.plans[0]).minutes,'=>',times[0]);
});
test('Missing weeks and known weeks are ranked over a common term',()=>{
  const db=catalog([[demoRows[0],['MI1111','A','1','LT',3,'0645-0910','','D3'],
    ['IT1110','B','2','LT',3,'0920-1145','','D9'],['IT1110','B','3','LT',3,'0920-1145','1-8','D5']]]);
  const r=planClasses(db.courses,['MI1111','IT1110'],{}, {...defaultPrefs(),rank:'walk'});
  assert.equal(r.plans[0][1].label,'3');
});
test('Missing locations do not become free travel',()=>{
  const db=catalog([[demoRows[0],['MI1111','A','1','LT',3,'0645-0910','1-4','D3'],
    ['IT1110','B','2','LT',3,'0920-1145','1-4','?'],['IT1110','B','3','LT',3,'0920-1145','1-4','D9']]]);
  const r=planClasses(db.courses,['MI1111','IT1110'],{}, {...defaultPrefs(),rank:'walk'});
  assert.equal(r.plans[0][1].label,'3');
});
test('Registration status belongs to the exact group, including every linked ID',()=>{
  const state=freshRegistration(),plan=demo.plans[0],[math,it]=plan;
  state.marks[regKey(math)]='ready';
  state.marks[regKey(it)]='done';
  state.stars.push(it.code);
  const rows=registrationRows(plan,state);
  assert.deepEqual(rows.slice(0,2).map(r=>r.status),['done','ready']);
  assert.equal(plan[0],math);
  assert.equal(regStatus({...math,ids:['156201','156204']},state),'todo');
  assert.equal(regStatus(math,freshRegistration()),'todo');
  state.full[math.code]=['156201'];
  assert.equal(regStatus(math,state),'full');
  assert.equal(regStatus({...math,ids:['156201','156204']},state),'full');
  assert.equal(regStatus(table.courses.get(math.code).options[1],state),'todo');
});
test('Bulk staging excludes full classes and never marks a result as successful',()=>{
  const plan=demo.plans[0],state=freshRegistration();
  state.full.MI1111=['156202'];
  state.marks[regKey(plan[1])]='done';
  stageRemaining(plan,state);
  stageRemaining(plan,state);
  assert.deepEqual(registrationRows(plan,state).map(r=>r.status),['full','done','ready','ready','ready','ready']);
});
test('Registration orders TN and BT before separate LT and lists a shared ID once',()=>{
  const option={ids:['1','2','3'],meetings:[{id:'1',kind:'LT'},{id:'2',kind:'BT'},{id:'3',kind:'TN'}]};
  assert.deepEqual(registrationCodes(option).map(p=>p.id),['3','2','1']);
  assert.deepEqual(option.ids,['1','2','3']);
  assert.deepEqual(registrationCodes(demo.plans[0][1]).map(p=>p.id),['156310']);
});
test('Backups exclude every full linked ID, clashes, days off and other programmes',()=>{
  const plan=demo.plans[0],math=table.courses.get('MI1111'),prefs=defaultPrefs();
  assert.deepEqual(registrationBackups(math,plan,prefs,['156202']).map(o=>o.label),['156203']);
  for(const constraint of [{off:[7]},{end:1000},{program:'CT Chuẩn'}]){
    assert.deepEqual(registrationBackups(math,plan,{...prefs,...constraint},['156201']),[]);
  }
  assert.deepEqual(registrationBackups(math,plan,prefs,['156202','156203']),[]);
  assert.deepEqual(registrationBackups(table.courses.get('CH1010'),plan,prefs,['156528']),[]);
});
test('Backups consider the entire linked group and allow non-overlapping weeks',()=>{
  const db=catalog([[demoRows[0],
    ['MI1111','A','10','LT',2,'0645-0910','1-8'],
    ['MI1111','A','11','BT',3,'0920-1145','1-8','','','10'],
    ['MI1111','A','12','BT',4,'0920-1145','1-8','','','10'],
    ['MI1111','A','13','BT',4,'0920-1145','9-16','','','10'],
    ['IT1110','B','20','LT',4,'0920-1145','1-8']]]);
  const course=db.courses.get('MI1111'),plan=[course.options[0],db.courses.get('IT1110').options[0]];
  assert.deepEqual(registrationBackups(course,plan,defaultPrefs(),['11']).map(o=>o.label),['10 + 13']);
  assert.deepEqual(registrationBackups(course,plan,defaultPrefs(),['10']),[]);
});
test('The optional registration reminder counts down to Vietnam time independently of local time',()=>{
  const now=Date.parse('2026-12-28T00:00:00Z');
  assert.equal(registrationCountdown('2026-12-29T08:12',now),'1 ngày 01:12:00');
  assert.equal(registrationCountdown('2026-12-28T07:00',now),'Đã đến giờ hẹn');
  assert.equal(registrationCountdown('',now),'');
});
const portalRows=[
  ['1','100001','A','AA1010 - Test','LT+BT (Offline)','','3','\nT3 (S)\nT5 (C)\n','\nTiết 1-2\nTiết 3-6\n','1-5\n6-9','B1\nD3','ĐK chính thức','Thành công','30/30'],
  ['2','100002','B','AA1010 - Test','LT+BT (Offline)','','3','T3 (S)','Tiết 4-6','2-7','C7','ĐK chính thức','Chưa chọn','30/30'],
  ['3','100003','C','AA1010 - Test','LT+BT (Offline)','','3','T5 (C)','Tiết 1-3','2-7','D2','Đã đóng đăng ký','Chưa chọn','0/30'],
  ['1','100004','D','BB2020 - Project','TT (Offline)','','2','','','','','ĐK chính thức','Thành công','5/20']
].map(row=>'\t'+row.join('\t'));
test('Import visible portal rows without retaining adjacent account or navigation text',()=>{
  const records=readDktcGrid('Menu\n#\tMã lớp\n'+portalRows.join('\n\n')+'\nUnrelated text');
  assert.equal(JSON.stringify(records).includes('Unrelated text'),false);
  assert.deepEqual(summarizeDktc(records),{count:4,courses:2,success:2,closed:1,full:2,untimed:1});
  const db=dktcCatalog(records);
  assert.equal(db.validRows,4);
  assert.deepEqual(db.dktc.locked,{AA1010:'100001',BB2020:'100004'});
  assert.equal(db.courses.get('AA1010').options.length,1);
  const plan=planClasses(db.courses,['AA1010','BB2020'],db.dktc.locked).plans[0];
  assert.deepEqual(plan[0].meetings.map(m=>[m.day,m.start,m.end,m.room]),[[3,405,495,'B1'],[5,850,1050,'D3']]);
  assert.deepEqual(plan[1].meetings,[]);
  assert.equal(plan[1].untimed.kind,'TT');
  assert(plan.every(o=>o.registered));
});
test('A portal table with only untimed projects does not generate calendar slots',()=>{
  const db=dktcCatalog(readDktcGrid(portalRows[3]));
  assert.equal(db.validRows,0);
  assert.equal(db.courses.size,1);
});
test('Reject mismatched meeting lines, missing shifts and conflicting duplicate IDs',()=>{
  assert.throws(()=>readDktcGrid('no classes'));
  assert.throws(()=>readDktcGrid(portalRows[0].replace('Tiết 3-6','')));
  assert.throws(()=>readDktcGrid(portalRows[0].replace('T5 (C)','T5')));
  assert.throws(()=>readDktcGrid(portalRows[0]+'\n'+portalRows[0].replace('B1','B2')));
  assert.equal(readDktcGrid(portalRows[0]+'\n'+portalRows[0]).length,1);
});
console.log(passed+' tests passed. Demo has '+demo.count+' schedules.');
