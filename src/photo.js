'use strict';
// Keep numeric class IDs separate from course codes, and only pair words on the same line.
function readRegistrationWord(group,letters){
  const chars=group.map(g=>{
    const best=[{cost:Infinity},{cost:Infinity}];
    for(const [c,samples] of Object.entries(letters)){
      const i=Number(/\d/.test(c));
      for(const sample of samples){
        const cost=shapeGap(g,sample);
        if(cost<best[i].cost)best[i]={c,cost};
      }
    }
    return best;
  });
  const digit=([a,d])=>d.cost<=a.cost+.018;
  const number=chars.every(digit);
  const prefix=number?0:chars.findIndex((pair,i)=>i>=2&&digit(pair));
  if(prefix<0||prefix>6)return;
  const result=chars.map((pair,i)=>pair[Number(i>=prefix&&(number||i<chars.length-1||digit(pair)))]);
  if(result.some(x=>x.cost>.29)||result.reduce((s,x)=>s+x.cost,0)/result.length>.195)return;
  return result.map(x=>x.c).join('');
}

function photoCandidates(text,courses){
  const rows=[];
  for(const line of text.split(/\r?\n/)){
    // Extended OCR sometimes captures result labels. Never treat their absence as proof.
    if(/chua chon|chua dang ky|that bai|da huy|khong thanh cong|het cho|\b(mssv|otp|email|password)\b|@/.test(fold(line)))continue;
    const tokens=line.toUpperCase().replace(/\b([A-Z]{2,5})[ _.-]+(\d{3,5}[A-Z]?)\b/g,
      (s,a,b)=>courses.has(a+b)||b.length===4?a+b:s).match(/[A-Z0-9]+/g)||[];
    const codes=tokens.filter(s=>courses.has(s)||/^[A-Z]{2,6}\d{3,6}[A-Z]{0,2}$/.test(s));
    if(!codes.length)continue;
    const ids=[...new Set(tokens.filter(s=>/^\d{4,12}$/.test(s)))];
    for(const code of new Set(codes)){
      const id=ids.length===1&&codes.length===1?ids[0]:'';
      rows.push({code,id});
    }
  }
  return rows;
}

// Index just the fields that can enter an enrollment. Never copy notes, raw OCR,
// teacher names, image data or file names. Demo classes are not a source of metadata.
const photoKey=r=>r.code+'-'+r.id;
function photoIndex(previous,db){
  const exact=new Map(previous.map(r=>[photoKey(r),r]));
  const catalog=new Map(),owners=new Map(),courses=new Map();
  function add(r){
    const {id,code,title,credits,kind,link}=r;
    const meetings=r.meetings.map(({day,start,end,raw,room})=>({day,start,end,raw,room}));
    const entry={code,id,title,credits,kind,link,meetings};
    catalog.set(photoKey(r),entry);
    if(!courses.has(code))courses.set(code,new Map());
    courses.get(code).set(id,entry);
    if(!owners.has(id))owners.set(id,new Set());
    owners.get(id).add(code);
  }
  if(db?.dktc)db.dktc.records.forEach(add);
  else if(db)for(const c of db.courses.values())for(const option of c.options)for(const id of option.ids){
    if(catalog.has(photoKey({code:c.code,id})))continue;
    const meetings=option.meetings.filter(m=>m.id===id),kind=meetings[0]?.kind||'';
    const lecture=option.meetings.find(m=>['lt','lythuyet'].includes(key(m.kind)))?.id;
    add({code:c.code,id,title:c.title,credits:c.credits,meetings,kind,link:lecture&&lecture!==id?lecture:''});
  }
  previous.forEach(add);
  return {previous,exact,catalog,owners,courses};
}

function photoDiff(index,drafts){
  const {previous,exact,catalog,owners,courses}=index;
  const seen=new Set(),found=new Set();
  const items=drafts.map(d=>{
    const code=normCode(d.code),id=clean(d.id),k=photoKey({code,id});
    const old=exact.get(k),source=catalog.get(k);
    const related=previous.filter(r=>r.code===code);
    const course=related[0]||courses.get(code)?.values().next().value;
    const title=clean(d.title)||course?.title||code;
    const credits=clean(d.credits).replace(',','.');
    let error='';
    if(!/^[A-Z]{1,8}\d[A-Z\d]{1,12}$/.test(code))error='Kiểm tra mã học phần.';
    else if(!/^\d{4,12}$/.test(id))error='Cần mã lớp từ 4 đến 12 chữ số.';
    else if(owners.has(id)&&!owners.get(id).has(code))error='Mã lớp này thuộc '+[...owners.get(id)].join(', ')+'. Kiểm tra lại.';
    else if(seen.has(id))error='Trùng mã lớp trong bản xem trước. Hãy sửa hoặc bỏ dòng này.';
    else if(!source&&credits&&(!/^\d{1,2}(\.\d)?$/.test(credits)||+credits>30))error='Kiểm tra số tín chỉ (0–30).';
    if(!error){seen.add(id);found.add(k);}
    const record=old||confirmedRows([{...source,code,id,success:true,
      title:source?.title||title,credits:source?.credits??(credits?+credits:course?.credits||0),
      kind:source?.kind||'Chưa rõ loại lớp',link:source?.link||'',meetings:source?.meetings||[]}])[0];
    return {error,old,source,record,related,checked:!!d.checked&&!error};
  });
  const chosen=items.filter(x=>x.checked);
  const added=chosen.filter(x=>!x.old).map(x=>x.record);
  // Image import has no removal path. Exact matches keep their original metadata in full.
  return {items,chosen,added,rows:previous.concat(added),absent:previous.filter(r=>!found.has(photoKey(r)))};
}

function photoApprovedGroups(plan,diff){
  const present=new Set(diff.rows.map(photoKey));
  const approved=new Set(diff.chosen.map(x=>photoKey(x.record)));
  return plan.filter(o=>{
    const keys=o.ids.map(id=>photoKey({code:o.code,id}));
    return keys.some(k=>approved.has(k))&&keys.every(k=>present.has(k));
  });
}
