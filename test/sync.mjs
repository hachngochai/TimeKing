import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from '../worker.mjs';
import './photo.mjs';
const file=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const src=['data','campus','planner','dktc','enrollment','cloud'].map(n=>file('src/'+n+'.js')).join('\n');
const {readDktcGrid,enrollmentDiff,dktcCatalog,readBoard,encodeBoard,cloudDriver}=new Function('window',src+
  '\nreturn {readDktcGrid,enrollmentDiff,dktcCatalog,readBoard,encodeBoard,cloudDriver}')({addEventListener(){}});
const cells=[
  ['','1','111111','private note','AA1234 - Test course','LT+BT (Offline)','','3','T3 (C)\nT5 (C)','Tiết 1-2\nTiết 1-2','2, 4-6\n2, 4-6','C5\nC6','ĐK chính thức','Thành công','1/40'],
  ['','2','111112','','AA1234 - Test course','LT+BT (Offline)','','3','T4 (C)','Tiết 1-2','2, 4-6','C7','ĐK chính thức','Chưa chọn','0/40'],
  ['','3','111113','','BB1234 - Project','TT (Offline)','','2','','','','','ĐK chính thức','Thành công','2/20']
];
const visibleEnrollment=new Function('location','document',file('extension/popup.js').split('async function setup')[0]+'\nreturn visibleEnrollment')(
  {origin:'https://e.hust.edu.vn',pathname:'/dktc/'},{
    querySelector:()=>({innerText:'Đăng ký lớp kỳ 20251'}),
    querySelectorAll:()=>[{
      querySelectorAll:()=>[{innerText:'Mã lớp'},{innerText:'Trạng thái ĐK'}],
      rows:[...cells,cells[0],cells[2]].map((row,i)=>({cells:row.map(innerText=>({innerText})),getClientRects:()=>i===4?[]:[1]}))
    }]
  });
const result=visibleEnrollment();
assert.equal(result.count,2);
assert.equal(result.term,'20251');
assert.doesNotMatch(result.text,/private note|111112|1\/40/);
const records=readDktcGrid(cells.map(c=>c.join('\t')).join('\n'));
const extracted=readDktcGrid(result.text);
const initial=enrollmentDiff([],records);
assert.equal(initial.count,2);assert.equal(initial.credits,5);
assert.deepEqual(initial.rows,enrollmentDiff([],extracted).rows);
assert.equal(initial.rows[0].meetings.length,2);assert.equal(initial.rows[0].meetings[0].start,750);
assert.equal(initial.rows[1].meetings.length,0);
assert.equal(Object.keys(dktcCatalog(initial.rows).dktc.locked).length,2);
assert.equal(enrollmentDiff(initial.rows,records).changed.length,0);
assert.equal(enrollmentDiff(initial.rows,records.slice(1)).absent.length,1);
assert.equal(enrollmentDiff(initial.rows,records.slice(1)).rows.length,2);
assert.equal(enrollmentDiff(initial.rows,records.slice(1),true).rows.length,1);
assert.equal(enrollmentDiff(initial.rows,[{...records[0],title:'Updated'}]).changed.length,1);
assert.equal(enrollmentDiff([], [records[0],{...records[0],id:'000009'}]).credits,3);
console.log('PASS ĐKTC visible rows, preview, weekly meetings, deduplication, credits, partial refresh and explicit removal');
const db=new DatabaseSync(':memory:');
db.exec(file('schema.sql'));
const DB={prepare:sql=>{
  const statement=db.prepare(sql);
  return {all:()=>statement.all(),bind:(...params)=>({
    first:()=>statement.get(...params),run:()=>({meta:statement.run(...params)})
  })};
}};
const config={apiKey:'AIzaTest',projectId:'demo-unit',authDomain:'demo-unit.firebaseapp.com',appId:'1:123:web:test',private:'ignore'};
const env={DB,FIREBASE_CONFIG:JSON.stringify(config)};
const origin='https://hachngochai.github.io';
const api='https://timeking-api.kiostore.workers.dev/v1/';
const request=(path,options={},bindings=env)=>worker.fetch(new Request(api+path,options),bindings);
const parsed=async response=>response.json();
assert.equal((await request('board',{}, {DB})).status,503);
assert.equal((await request('board')).status,401);
assert.equal((await request('board',{headers:{origin:'https://invalid.example'}})).status,403);
assert.equal((await request('board',{method:'OPTIONS',headers:{origin}})).status,204);
assert.equal((await parsed(await request('config'))).private,undefined);
assert.deepEqual(await parsed(await request('health')),{storage:true,configured:true});
const now=Math.floor(Date.now()/1000);
const token=(sub,fields={})=>'test.'+Buffer.from(JSON.stringify({
  sub,aud:config.projectId,iss:'https://securetoken.google.com/'+config.projectId,
  iat:now,exp:now+3600,auth_time:now,email_verified:true,firebase:{sign_in_provider:'google.com'},...fields
})).toString('base64url')+'.mock';
const allowed=new Map(['alice','bob','disabled','revoked'].map(sub=>[token(sub),{
  localId:sub,emailVerified:true,disabled:sub==='disabled',validSince:sub==='revoked'?now+1:0
}]));
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
  if(url===api+'board'||url.startsWith(api+'board?since='))return request(url.slice(api.length),options);
  assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaTest');
  const user=allowed.get(JSON.parse(options.body).idToken);
  return user?Response.json({users:[user]}):Response.json({},{status:400});
};
try{
  for(const id of [token('alice',{aud:'other'}),token('alice',{exp:now-1}),token('unknown'),
    token('alice',{firebase:{sign_in_provider:'password'}}),token('disabled'),token('revoked')]){
    assert.equal((await request('board',{headers:{Authorization:'Bearer '+id}})).status,401);
  }
  const as=uid=>{
    const user={uid,getIdToken:()=>token(uid)};
    return cloudDriver({currentUser:user},user);
  };
  const ada=as('alice'),bob=as('bob');
  const payload=name=>({schema:1,name,title:'board',workspace:{sample:true},saved:[],progress:{}});
  assert.equal(readBoard(await ada.load()),null);
  assert.equal((await ada.save(encodeBoard(payload('A')),0)).revision,1);
  assert.equal(readBoard(await bob.load()),null);
  await assert.rejects(ada.save(encodeBoard(payload('X')),0),/board-conflict/);
  await bob.save(encodeBoard(payload('B')),0);
  const writes=await Promise.allSettled(['New','Stale'].map(x=>ada.save(encodeBoard(payload(x)),1)));
  assert.equal(writes.filter(w=>w.status==='fulfilled').length,1);
  assert.equal(writes.find(w=>w.status==='rejected').reason.message,'board-conflict');
  assert.equal((await ada.load()).revision,2);
  assert.equal((await ada.load(2)).body,null);
  assert.equal((await ada.load(1)).body,(await ada.load()).body);
  assert.equal(readBoard(await bob.load()).name,'B');
  const spoof=await request('board',{method:'PUT',headers:{Authorization:'Bearer '+token('alice'),'Content-Type':'application/json'},
    body:JSON.stringify({owner:'bob',revision:1,body:encodeBoard(payload('X'))})});
  assert.equal(spoof.status,400);
  await assert.rejects(bob.save('x'.repeat(950001),1),/board-size/);
  await assert.rejects(bob.save('{}',1),/board-format/);
  assert.throws(()=>encodeBoard(payload('à'.repeat(500000))),/board-size/);
  assert.equal(readBoard(await bob.load()).name,'B');
  console.log('PASS SQLite with mock Google verification, separate owners, revoked sessions, size limits and concurrent edits');
}finally{globalThis.fetch=originalFetch;db.close();}
