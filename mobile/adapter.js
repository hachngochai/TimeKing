async function prepareGoogle(){
  const api=window.TKNative;
  if(!api)throw Error('board-local');
  let user=await api.profile();
  if(!user.uid)user=null;
  return {
    user:()=>user,
    signIn:async()=>user=await api.login(),
    signOut:async()=>{await api.logout();user=null;},
    watch(fn){
      let active=true;
      const verify=()=>{if(!document.hidden)api.profile().then(p=>{if(active)fn(p);}).catch(()=>{});};
      document.addEventListener('visibilitychange',verify);
      return ()=>{active=false;document.removeEventListener('visibilitychange',verify);};
    },
    driver:({uid})=>({
      load:since=>api.board({uid,since:since||0}),
      save:(body,revision)=>api.board({uid,update:{body,revision}})
    })
  };
}
function linesFromWords(words){
  const lines=[];
  for(const w of words.slice().sort((a,b)=>a.y-b.y)){
    const line=lines.at(-1);
    if(line&&Math.abs(w.y-line.y)<=Math.min(w.height,line.height)*.55)line.items.push(w);
    else lines.push({...w,items:[w]});
  }
  return lines.map(l=>l.items.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' ')).join('\n');
}
async function fullScan(canvases,progress,cancelled){
  const pages=[];
  for(const canvas of canvases){
    if(cancelled())return '';
    let timer;
    try{
      const {words}=await Promise.race([
        window.TKNative.recognize({jpeg:canvas.toDataURL('image/jpeg',.94).split(',')[1]}),
        new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('timeout')),30000);})
      ]);
      if(cancelled())return '';
      pages.push(linesFromWords(words));progress(pages.length+'/'+canvases.length);
    }catch{throw Error('Hãy thử ảnh nhỏ hơn, rõ nét hơn hoặc nhập mã thủ công.');}
    finally{clearTimeout(timer);}
  }
  return pages.join('\n');
}
