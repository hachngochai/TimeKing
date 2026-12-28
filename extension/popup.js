'use strict';
// Executed only by a toolbar gesture on the active, verified ĐKTC page.
function visibleEnrollment(){
  if(location.origin!=='https://e.hust.edu.vn'||!/^\/dktc(?:\/|$)/.test(location.pathname))return null;
  const term=document.querySelector('h1')?.innerText.match(/\b\d{5}\b/)?.[0]||'';
  const rows=new Set();
  for(const table of document.querySelectorAll('table')){
    const headers=Array.from(table.querySelectorAll('th'),c=>c.innerText.trim()).join(' ');
    if(!headers.includes('Mã lớp')||!headers.includes('Trạng thái ĐK'))continue;
    for(const tr of table.rows){
      if(!tr.getClientRects().length)continue;
      const cells=Array.from(tr.cells,c=>c.innerText.trim().replace(/\t/g,' '));
      if(!/^\d+$/.test(cells[1])||!/^\d{4,12}$/.test(cells[2])||
        !/^(thành công|đã đăng ký)$/i.test(cells[13]))continue;
      // Do not forward navigation, account text, remarks or seat counts.
      const fields=[cells[2],'',...cells.slice(4,12),'ĐK chính thức','Thành công','—'];
      rows.add(fields.join('\t'));
    }
  }
  return {term,count:rows.size,text:[...rows].map((line,i)=>(i+1)+'\t'+line).join('\n')};
}
async function setup(){
  const status=document.getElementById('status'),preview=document.getElementById('preview');
  const [source]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!/^https:\/\/e\.hust\.edu\.vn\/dktc(?:[/?#]|$)/.test(source?.url||'')){
    status.textContent='Hãy mở Bước 1 trên e.hust.edu.vn/dktc/ rồi bấm lại tiện ích.';return;
  }
  const [{result}]=await chrome.scripting.executeScript({target:{tabId:source.id},func:visibleEnrollment});
  if(!result?.count){status.textContent='Chưa thấy lớp thành công. Mở đủ bảng lớp và bỏ bộ lọc trước khi thử lại.';return;}
  status.textContent=(result.term?'Kỳ '+result.term+' · ':'')+result.count+' lớp thành công đang hiển thị. Kiểm tra bộ lọc nếu thấy thiếu lớp.';
  preview.disabled=false;
  preview.onclick=async()=>{
    preview.disabled=true;
    try{
      // Query tab IDs only. Other sites never receive schedule data.
      const tabs=await chrome.tabs.query({currentWindow:true});
      const clients=(await Promise.all(tabs.map(async tab=>{
        try{if((await chrome.tabs.sendMessage(tab.id,{type:'locate'},{frameId:0}))?.ready)return tab.id;}catch{}
      }))).filter(id=>id!=null);
      if(clients.length!==1)throw Error();
      const reply=await chrome.tabs.sendMessage(clients[0],{
        type:'timeking:preview-enrollment',text:result.text,term:result.term
      },{frameId:0});
      if(!reply?.sent)throw Error();
      await chrome.tabs.update(clients[0],{active:true});
    }catch{
      status.textContent='Mở đúng một thẻ hachngochai.github.io/TimeKing/ trong cửa sổ này. Tải lại thẻ sau khi thêm tiện ích.';
      preview.disabled=false;
    }
  };
}
setup().catch(()=>{document.getElementById('status').textContent='Không đọc được bảng. Dùng Cập nhật từ ĐKTC và dán bảng trong TimeKing.';});
