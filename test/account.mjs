import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Run the generated app's real state transitions without credentials or a network.
// The DOM stub only supplies rendering targets. Layout is covered in browser.mjs.
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const elements=new Map();
function element(id){
  if(!elements.has(id)){
    const classes=new Set();
    elements.set(id,{
      value:'',innerHTML:'',textContent:'',dataset:{},style:{},parentElement:{},childElementCount:1,
      classList:{add:v=>classes.add(v),remove:v=>classes.delete(v),contains:v=>classes.has(v),
        toggle:(v,on)=>on?classes.add(v):classes.delete(v)},
      querySelector:()=>null,querySelectorAll:()=>[],contains:()=>false,
      addEventListener(){},setAttribute(){},removeAttribute(){},replaceChildren(){this.innerHTML='';},
      showModal(){this.open=true;},close(){this.open=false;}
    });
  }
  return elements.get(id);
}
const document={getElementById:element,querySelector:element,querySelectorAll:()=>[],documentElement:element('html'),
  body:element('body'),addEventListener(){}};
const storage=()=>{
  const data=new Map();
  return {getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};
};
const shared=new Map();
function app(){
  const noop=()=>{};
  const session=storage(),local=storage();
  const api=new Function('document','window','matchMedia','sessionStorage','localStorage','setInterval','setTimeout','location',
    code+'\nreturn {connectAccount, getSaved,persist,openRegistration,refreshRegistration,actions,save:()=>saveBoard(cloud),'+
    'check:()=>checkBoard(true),cloud:()=>cloud,reg:()=>registration,board:()=>snapshotBoard(),demo,showEnrollment,closeModal,'+
    'importGrid:text=>openDktc(dktcCatalog(readDktcGrid(text))),state:()=>account};')(
      document,{addEventListener:noop},()=>({matches:false,addEventListener:noop}),session,local,noop,noop,{reload:noop});
  return {api,session,local};
}
function google(uid){
  const user={uid,displayName:'Student '+uid};
  return {user:()=>user,signIn:async()=>user,watch:()=>()=>{},driver:()=>({
    load:async()=>shared.get(uid)||{revision:0,body:null},
    save:async(body,expected)=>{
      if((shared.get(uid)?.revision||0)!==expected)throw Error('board-conflict');
      const doc={body,revision:expected+1,updatedAt:Date.now()};
      shared.set(uid,doc);return doc;
    }
  })};
}
const a=app();
assert.equal(a.api.state(),null);
a.api.persist([{title:'Guest'}]);
const row=['1','100001','A','AA1010 - Test','LT+BT (Offline)','','3','T3 (C)','Tiết 1-2','2-7','C7','ĐK chính thức','Thành công','15/30'].join('\t');
a.api.importGrid(row);
a.api.showEnrollment();
assert.match(element('modalBody').innerHTML,/AA1010/);
a.api.closeModal();
a.api.openRegistration();
await a.api.connectAccount(google('A'),false,true);
assert.equal(a.api.state().name,'Student A');
assert.deepEqual(a.api.board().workspace.selected,['AA1010']);
assert.deepEqual(a.api.getSaved(),[]);
a.api.reg().stars.push('AA1010');
a.api.refreshRegistration();
a.api.persist([{title:'Owner A'}]);
await a.api.save();
assert.equal(JSON.parse(a.local.getItem('timeking:plans:v1'))[0].title,'Guest');
assert.equal(a.session.getItem('timeking:register:v1:'+a.api.board().workspace.source),null);
const b=app();
b.api.importGrid(row);
await b.api.connectAccount(google('B'),false,false);
assert.equal(b.api.state().name,'Student B');
assert.deepEqual(b.api.board().workspace.selected,[]);
assert.equal(b.api.getSaved().length,0);
assert(!shared.get('B').body.includes('AA1010'));
const second=app();
await second.api.connectAccount(google('A'),true);
assert.equal(second.api.getSaved()[0].title,'Owner A');
second.api.openRegistration();
assert.deepEqual(second.api.reg().stars,['AA1010']);
second.api.persist([{title:'Other device'}]);await second.api.save();
await a.api.check();
assert.equal(a.api.getSaved()[0].title,'Other device');
second.api.persist([{title:'Newest'}]);await second.api.save();
a.api.persist([{title:'Stale'}]);await a.api.save();
assert.equal(a.api.cloud().error,'board-conflict');
assert.equal(a.api.getSaved()[0].title,'Stale');
assert.equal(JSON.parse(shared.get('A').body).saved[0].title,'Newest');
console.log('PASS compiled app, guest isolation, consent, registration progress, resume, remote refresh, conflict preservation');
