// Run in an isolated test page with synthetic data only.
async function testPhotoUI(){
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const el=s=>document.querySelector(s);
  const click=s=>el(s).click();
  const fill=(s,text)=>{
    const input=el(s);input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));
  };
  const makeFile=async(lines,dark=false)=>{
    const c=document.createElement('canvas');
    c.width=520;c.height=140;
    const ctx=c.getContext('2d');
    ctx.fillStyle=dark?'#171923':'white';ctx.fillRect(0,0,520,140);
    ctx.font='28px Arial';ctx.fillStyle=dark?'#fff':'#111';
    lines.forEach(([id,code],i)=>{
      ctx.fillText(id,28,43+i*55);ctx.fillText(code,212,43+i*55);
    });
    return new File([await new Promise(resolve=>c.toBlob(resolve))],'synthetic.png',{type:'image/png'});
  };
  const waitFor=async check=>{
    const end=performance.now()+5000;
    while(!check()){
      if(performance.now()>end)throw Error('Timeout during photo review');
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  };
  const upload=async file=>{
    const dt=new DataTransfer();dt.items.add(file);
    const input=el('#photoFile');input.files=dt.files;
    input.dispatchEvent(new Event('change'));
    await waitFor(()=>!input.disabled);
  };
  const grid=[
    ['1','100001','private note','AA1010 - Test','LT','','3','T3 (C)','Tiết 1-2','2-7','C7','ĐK chính thức','Thành công','15/30'],
    ['2','100003','','BB2020 - Project','TT','','2','','','','','ĐK chính thức','Thành công','5/20'],
    ['3','100005','','CC3030 - Lab','TN','','1','T4 (C)','Tiết 3-4','3-6','C4','ĐK chính thức','Chưa chọn','5/20']
  ].map(r=>r.join('\t')).join('\n');
  click('#dktcPaste');fill('#dktcText',grid);click('#loadDktc');
  click('#registerTab');click('.registerTools [data-act="photoEnrollment"]');
  const phase=()=>el('#photoStatus .reviewState').textContent;
  const first='.photoRow:first-child ',last='.photoRow:last-child ';
  check(phase()==='Chưa thao tác'&&el('#photoSave').disabled,'wrong initial status');
  const initial=JSON.stringify(currentEnrollment());
  await upload(new File(['fake'],'table.csv',{type:'text/csv'}));
  check(el('#photoError').textContent.includes('PNG')&&el('#photoSave').disabled,'file type validation');
  const image=await makeFile([['100001','AA1010'],['100005','CC3030']]);
  await upload(image);
  const read=[...document.querySelectorAll('.photoRow')].map(row=>[row.querySelector('.pId').value,row.querySelector('.pCode').value].join(' '));
  check(read.join(',')==='100001 AA1010,100005 CC3030','Unexpected local OCR '+read.join(','));
  check(phase()==='Đang thực hiện'&&!el('#modal .approved')&&el('#photoSave').disabled,'premature approval');
  check(el(first+'.photoMatch').textContent==='Đã có'&&el(last+'.photoMatch').textContent==='Chưa có','classification');
  check(el('#photoAbsent').textContent.includes('BB2020'),'absent not shown');
  check(el(last+'.photoDetail').textContent.includes('C4'),'missing metadata');
  click(last+'input[type=checkbox]');
  check(!el('#photoSave').disabled&&!el('#modal .approved'),'selection should stay pending');
  fill(last+'.pId','100001');
  check(el('#photoSave').disabled&&el(last+'input[type=checkbox]').disabled,'invalid overlapping ID');
  fill(last+'.pId','100005');
  check(el('#photoSave').disabled,'edits require a fresh review');
  click(last+'input[type=checkbox]');
  check(!el('#photoSave').disabled&&JSON.stringify(currentEnrollment())===initial,'preview wrote to board');
  check(el('#modalBody').scrollWidth<=el('#modalBody').clientWidth+1,'horizontal overflow');
  click('#modalFoot [data-act="close"]');
  check(!el('#photoImages')&&JSON.stringify(currentEnrollment())===initial,'cancel changed registration');
  click('.registerTools [data-act="photoEnrollment"]');
  await upload(await makeFile([['','AA1010']],true));
  check(el(first+'.photoMatch')?.textContent.includes('Thiếu mã lớp')&&el(first+'input[type=checkbox]').disabled,'partial screenshot');
  check(el('#photoSave').disabled&&JSON.stringify(currentEnrollment())===initial,'partial screenshot removed data');
  click('.photoRemove');
  check(!el('.photoZoom')&&el('.pCode').value==='AA1010','discarded draft on image removal');
  click('.photoRow button');
  await upload(new File(['not a PNG'],'invalid.png',{type:'image/png'}));
  check(el('#photoError').textContent.includes('Không mở')&&el('#photoSave').disabled,'corrupt file');
  await upload(await makeFile([]));
  check(el('#photoError').textContent.includes('Không đọc')&&el('#photoSave').disabled,'blank image');
  window.Tesseract={createWorker:async()=>{throw Error('offline');}};
  click('#photoDeep');await waitFor(()=>!el('#photoDeep').disabled);
  check(el('#photoError').textContent.includes('Quét kỹ thất bại')&&el('#photoSave').disabled,'offline error');
  delete window.Tesseract;
  await upload(image);await upload(image);
  check(document.querySelectorAll('.photoRow').length===2&&el('#photoError').textContent.includes('trùng'),'duplicate image');
  fill('#photoTerm','20251');
  fill(last+'.pId','');
  check(el(last+'input[type=checkbox]').disabled&&el('#photoSave').disabled,'incomplete class');
  fill(last+'.pId','100005');
  click(last+'input[type=checkbox]');
  click('#photoAdd');fill(last+'.pCode','DD4040');fill(last+'.pId','100006');
  click('#photoSave');await waitFor(()=>el('.photoReceipt'));
  check(el('.photoReceipt .approved')?.textContent==='Đã duyệt','approval status');
  const stored=JSON.parse(sessionStorage.getItem(enrollmentKey));
  check(stored.term==='20251'&&stored.rows.length===3&&stored.rows[2].meetings[0].room==='C4','wrong saved snapshot');
  check(stored.rows[0].meetings[0].room==='C7'&&stored.rows[1].code==='BB2020','old classes changed');
  check(!/private note|synthetic|base64|DD4040|image\/png/.test(JSON.stringify(stored)),'unapproved or private content');
  check(chosenPlan().length===2,'planner was overwritten');
  click('#modalFoot [data-act="close"]');
  click('.registerTools [data-act="enrollment"]');
  check(el('.photoReceipt')?.textContent.includes('1 lớp'),'approval count should exclude unchecked rows');
  return 'PASS synthetic PNG · '+read.join(' / ')+' · preview, edits, cancel, errors, duplicates, approval and safe merge';
}
