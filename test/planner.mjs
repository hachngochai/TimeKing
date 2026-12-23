import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const core=['data','planner','scan'].map(f=>readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8')).join('\n');
const {catalog,parseDay,minute,csvRows,csvOutput,planClasses,defaultPrefs,collide,weeksOf,demoRows,codesIn}=new Function(core+'\nreturn {catalog,parseDay,minute,csvRows,csvOutput,planClasses,defaultPrefs,collide,weeksOf,demoRows,codesIn}')();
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
console.log(passed+' tests passed. Demo has '+demo.count+' schedules.');
