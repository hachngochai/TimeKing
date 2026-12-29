import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=['data','dktc','enrollment','photo'].map(name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')).join('\n');
const {photoIndex,photoDiff,photoApprovedGroups,photoCandidates,confirmedRows}=new Function('window',code+
  '\nreturn {photoIndex,photoDiff,photoApprovedGroups,photoCandidates,confirmedRows}')({addEventListener(){}});

const success={code:'AA1010',id:'100001',kind:'LT',link:'',credits:3,title:'Example',success:true,
  meetings:[{day:2,start:405,end:495,room:'X',raw:'1-10'}]};
const other={...success,id:'100003',code:'BB2020',meetings:[]};
const lab={...success,id:'100002',kind:'TN',link:'100001',success:false,note:'secret example',
  meetings:[{day:4,start:405,end:495,room:'Y',raw:'2,4',teacher:'omit this'}]};
const previous=confirmedRows([success,other]);
const initial=JSON.stringify(previous);
const index=photoIndex(previous,{dktc:{records:[lab,{...success,meetings:[]}]}});
const parse=text=>photoCandidates(text,index.courses);
assert.deepEqual(parse(' 100001    AA1010  Example\nBB2020\t100003\n  CC3030'),[
  {code:'AA1010',id:'100001'},{code:'BB2020',id:'100003'},{code:'CC3030',id:''}]);
assert.deepEqual(parse('100002 AA1010 Chưa chọn\nBB2020 100003 Đã hủy\n100005\n'),[]);
assert.deepEqual(parse('OTP AB1234 100000\nMSSV AA1010 12345678'),[]);
assert.deepEqual(parse('100002 AA1010 100001'),[{code:'AA1010',id:''}]);
assert.deepEqual(parse('aa-1010    100002'),[{code:'AA1010',id:'100002'}]);
assert.deepEqual(photoDiff(index,[]).rows,previous);
const same=photoDiff(index,[{code:'aa1010',id:'100001',checked:true,title:'wrong',credits:'1'}]);
assert.equal(same.added.length,0);
assert.deepEqual(same.rows,previous);
assert.deepEqual(same.absent,[previous[1]]);
const drafts=[
  {code:'AA1010',id:'100002',checked:true},
  {code:'AA1010',id:'100002',checked:true},
  {code:'ZZ1000',id:'100001',checked:true},
  {code:'ZZ1000',id:'123?',checked:true},
  {code:'ZZ1000',id:'',checked:true},
  {code:'bad!',id:'100006',checked:true},
  {code:'DD4040',id:'100007',credits:'NaN',checked:true},
  {code:'EE5555',id:'100008',checked:false},
  {code:'FF6666',id:'000009',checked:true,title:'No schedule',credits:'1,5'}
];
const diff=photoDiff(index,drafts);
assert.equal(diff.items.filter(r=>r.error).length,6);
assert.equal(diff.chosen.length,2);
assert.equal(diff.items[0].related[0].id,'100001');
assert.equal(diff.rows.length,4);
assert.equal(diff.added[0].link,'100001');
assert.equal(diff.added[0].meetings[0].room,'Y');
assert.equal(diff.added[1].credits,1.5);
assert.equal(diff.added[1].id,'000009');
assert.deepEqual(diff.added[1].meetings,[]);
assert.doesNotMatch(JSON.stringify(diff.rows),/omit this|secret example|EE5555/);
assert.equal(JSON.stringify(previous),initial);
const linked={code:'AA1010',ids:['100001','100002']};
const plan=[linked,{code:'BB2020',ids:['100003']},{code:'FF6666',ids:['100009']}];
assert.deepEqual(photoApprovedGroups(plan,diff),[linked]);
assert.deepEqual(photoApprovedGroups(plan,same),[]);
assert.deepEqual(photoApprovedGroups(plan,photoDiff(photoIndex([],null),[drafts[0]])),[]);
assert.deepEqual(photoDiff(photoIndex(diff.rows,null),drafts).rows,diff.rows);
console.log('PASS image rows, uncertain pairs, unapproved and duplicate classes, append-only merge, linked classes and privacy');
