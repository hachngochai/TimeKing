import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const html=src('www/index.html');
const context={window:{},document:{},setTimeout,clearTimeout};
vm.runInNewContext(src('adapter.js'),context);
const calls=[];
context.window.TKNative={
  profile:async()=>({}),login:async()=>({uid:'test-user'}),logout:async()=>{},
  board:async data=>calls.push(data),
  recognize:async()=>({words:[{x:280,y:50,height:21,text:'AB1001'},{x:30,y:51,height:20,text:'100003'},
    {x:260,y:88,height:21,text:'CD1002'},{x:40,y:88,height:18,text:'100004'}]})
};
const auth=await context.prepareGoogle();
assert.equal(auth.user(),null);
const user=await auth.signIn();
const driver=auth.driver(user);
await driver.load(4);
await driver.save('example',4);
assert.deepEqual(JSON.parse(JSON.stringify(calls)),[{uid:'test-user',since:4},{uid:'test-user',update:{body:'example',revision:4}}]);
await auth.signOut();
assert.equal(auth.user(),null);
const canvas={toDataURL:()=>',dummy'};
assert.equal(await context.fullScan([canvas],()=>{},()=>false),'100003 AB1001\n100004 CD1002');
assert.equal(await context.fullScan([canvas],()=>{},()=>true),'');
context.window.TKNative.recognize=async()=>{throw Error('image');};
await assert.rejects(context.fullScan([canvas],()=>{},()=>false),/thủ công/);
for(const text of ['id="dock"','id="today"','id="personal"','localStorage.setItem(enrollmentKey','api.board','window.TKApp'])assert.ok(html.includes(text),text);
assert.doesNotMatch(html,/signInWithPopup|googleapis\.com|jsdelivr\.net|apiKey|sessionStorage\./);
console.log('PASS mobile adapter, revision, sign out, OCR line grouping, cancellation and errors');
