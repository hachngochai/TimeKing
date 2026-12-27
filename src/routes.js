'use strict';
function timeLabel(n){
  return n<60?n+' phút':Math.floor(n/60)+' giờ'+(n%60?' '+n%60+' phút':'');
}
function walkPlanSummary(plan){
  const w=walking(plan,prefs.pace,0,false,termWeeks);
  if(!w.legs)return 'Không chuyển lớp trong ngày';
  const time=w.missing===w.legs?'Chưa có số liệu':'Đi bộ ≈ '+timeLabel(w.minutes)+(w.weekly?' / tuần mẫu':' / kỳ');
  return time+(w.missing?' · '+w.missing+' chặng chưa rõ':'')+(w.late?' · '+w.late+' lượt có thể trễ':'');
}
function renderWalkBar(){
  $('walkBar').hidden=!!fix||!chosenPlan().length;
  if($('walkBar').hidden)return;
  const w=walking(chosenPlan(),prefs.pace,week,false,termWeeks);
  const scope=week?'tuần '+week:w.weekly?'tuần mẫu':'cả kỳ';
  const label=!w.legs?'Không có chặng chuyển lớp':w.legs===w.missing?'Chưa xác định được tòa':`Đi bộ ≈ ${timeLabel(w.minutes)} / ${scope}`;
  $('walkBar').innerHTML=button('routes',icon('route',18)+label,'walkSummary','title="Xem sơ đồ và thời gian di chuyển"')+
    (w.missing?`<small>${w.missing} chặng chưa rõ</small>`:'')+(w.late?`<small class="warn">${w.late} lượt có thể trễ</small>`:'')+
    button('routes','Bản đồ','textbtn')+button('walk',prefs.rank==='walk'?'Đang ưu tiên đi bộ ít':'Ít đi bộ','walkRank',`aria-pressed="${prefs.rank==='walk'}" title="Xếp cả kỳ theo thời gian đi bộ ước tính"`);
}
function campusDrawing(hop,zoom){
  const points=path=>path.map(p=>campusNodes[p].join(',')).join(' ');
  const route=hop&&campusRoute(hop.a,hop.b);
  const names=hop?[hop.a,hop.b]:[];
  let bounds='65 147 1965 1485';
  if(zoom&&route){
    const coords=route.path.map(p=>campusNodes[p]);
    for(const [label,x,y,w,h] of campusBlocks)if(names.includes(label))coords.push([x-w/2,y-h/2],[x+w/2,y+h/2]);
    const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),width=Math.max(...xs)-x,height=Math.max(...ys)-y;
    const size=Math.max(470,width+145,(height+145)*4/3);
    bounds=[x+(width-size)/2,y+(height-size*.75)/2,size,size*.75].join(' ');
  }
  return `<svg class="campus" role="img" viewBox="${bounds}" aria-label="Sơ đồ tương đối các tòa nhà Bách khoa${route?' từ '+hop.a+' đến '+hop.b:''}">
    <rect x="-1000" y="-1000" width="4000" height="4000" fill="#edf3f4"/>
    <path d="M108 246H2040M1134 383V937L925 1110M106 805H1415L1510 930V995L1675 1178H2040" stroke="#d5e0e6" stroke-width="57" fill="none"/>
    <rect x="425" y="405" width="128" height="226" rx="20" fill="#bddfbd"/>
    <rect x="513" y="912" width="106" height="198" rx="27" fill="#98d9ea"/>
    <g font-size="30" text-anchor="middle" fill="#526675" font-weight="600">
      <text x="900" y="255">Đại Cồ Việt</text><text transform="translate(1100 635) rotate(-90)">Trần Đại Nghĩa</text><text x="563" y="1014" font-size="24">Hồ Tiền</text>
      <text x="1867" y="1229">Lê Thanh Nghị</text>
    </g>
    <g fill="none" stroke="#bacbd3" stroke-width="12" stroke-linejoin="round">${passages.map(line=>`<polyline points="${points(line)}"/>`).join('')}</g>
    ${campusBlocks.map(([label,x,y,w,h])=>{
      const active=names.includes(label);
      const color=active?(label===hop.a?'#5545d8':'#027a64'):label==='SVĐ'?'#c1e4c7':label==='Bể bơi'?'#98d9ea':'#fff';
      return `<g><rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="9" stroke="${active?color:'#a6bbc9'}" stroke-width="3" fill="${color}"/><text x="${x}" y="${y+10}" text-anchor="middle" font-weight="700" font-size="${label.length>3?25:32}" fill="${active?'white':'#31495e'}">${label}</text></g>`;
    }).join('')}
    ${route?`<polyline points="${points(route.path)}" fill="none" stroke="#604ee1" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`+
      route.path.filter((p,i,l)=>i===0||i===l.length-1).map((p,i)=>`<circle cx="${campusNodes[p][0]}" cy="${campusNodes[p][1]}" r="17" stroke="white" stroke-width="5" fill="${i?'#027a64':'#5545d8'}"/>`).join(''):''}
    <g opacity="${zoom&&route?0:1}" transform="translate(158,1252)" font-size="33" fill="#334760"><text font-weight="700">Bách khoa Hà Nội</text><text y="54" font-size="29">Sơ đồ ước lệ · Không theo tỷ lệ</text>
    ${route?`<text y="137" font-size="54" font-weight="700" fill="#5143c5">${hop.a} → ${hop.b}</text><text y="204" font-size="38">${hop.a===hop.b?'Cùng tòa':'≈ '+hop.time+' phút đi bộ'}</text>`:''}</g></svg>`;
}
function showRoutes(){
  cancelPreview();
  modal('Di chuyển giữa các lớp',`<div class="routeLayout">
    <div><div id="campusMap"></div><div class="between routeOpts"><label for="pace">Bạn đi từ D3 đến D9 mất</label><select class="field" id="pace">${Array.from({length:30},(_,i)=>`<option value="${i+1}" ${(prefs.pace||5)===i+1?'selected':''}>${i+1} phút</option>`).join('')}</select></div></div>
    <div><h3 id="tripSummary"></h3><div id="tripLegs"></div></div></div>
    <p id="tripNote" class="copy"></p>
    <p class="copy">Ước tính theo lối đi trên sơ đồ, lấy D3 đến D9 làm mốc giả định ban đầu là 5 phút. Chỉ tính giữa các tòa trong cùng ngày, kể cả giờ nghỉ trưa. Chưa tính cầu thang, tìm phòng hay chờ qua đường.</p>`,
    button('close','Đóng')+'<button class="btn" id="setPace">Lưu mốc</button><button class="btn primary" id="goWalk">Xếp ít đi bộ</button>');
  let index=-1,zoom=false;
  function refresh(){
    const w=walking(chosenPlan(),+$('pace').value,week,true,termWeeks);
    const routes=w.routes;
    if(index<0)index=routes.findIndex(h=>h.time>0);
    if(index<0)index=0;
    $('tripSummary').textContent=(week?'Tuần '+week:w.weekly?'Tuần mẫu':'Cả học kỳ')+' · '+(w.legs&&w.missing===w.legs?'Chưa rõ':('≈ '+timeLabel(w.minutes)));
    $('tripNote').textContent=[w.missing?w.missing+' lượt chưa nhận diện đủ tòa, chưa cộng vào tổng. Khi xếp, lịch thiếu ít chặng hơn được ưu tiên.':'',w.assumed?(w.weekly?'Thiếu thông tin tuần, tính một tuần mẫu.':'Buổi thiếu tuần được tính trong các tuần học đã biết.'):'',week?'Nút xếp lịch áp dụng cho cả kỳ.':''].filter(Boolean).join(' ');
    $('tripLegs').innerHTML=routes.map((r,i)=>`<button class="tripLeg" data-leg="${i}" aria-pressed="${i===index}">
      <span><strong>${dayName(r.m.day)} · ${esc(r.a||r.prev.room||'?')} → ${esc(r.b||r.m.room||'?')}</strong><small>${clock(r.prev.end)} – ${clock(r.m.start)} · Nghỉ ${r.gap} phút</small><small>${r.prev.code} → ${r.m.code}${w.weekly?'':' · '+r.weeks.length+' lượt'}</small></span>
      <b class="${r.time>r.gap?'warn':''}">${r.time===null?'Chưa rõ':r.a===r.b?'Cùng tòa':'≈ '+r.time+' phút'}${r.time>r.gap?'<small class="warn">Có thể trễ</small>':''}</b>
    </button>`).join('')||'<p class="notice">Không có hai buổi học liên tiếp trong cùng ngày ở lịch đang xem.</p>';
    const hop=routes[index],known=hop&&hop.time!==null;
    $('campusMap').innerHTML=campusDrawing(hop,zoom)+(known?
      `<button id="zoomRoute" class="btn" aria-pressed="${zoom}">${icon('search',15)}${zoom?'Toàn trường':'Phóng to'}</button>`:'');
    if(known)$('zoomRoute').onclick=()=>{zoom=!zoom;refresh();};
  }
  $('tripLegs').onclick=e=>{
    const leg=e.target.closest('[data-leg]');
    if(!leg)return;
    const {scrollTop,scrollLeft}=$('tripLegs');
    index=+leg.dataset.leg;refresh();$('tripLegs').scrollTo(scrollLeft,scrollTop);
    $('tripLegs').children[index].focus({preventScroll:true});
  };
  $('pace').onchange=refresh;
  $('setPace').onclick=()=>{
    const active=labelsOf(chosenPlan());
    prefs.pace=+$('pace').value;closeModal();compute(active,week);toast('Đã cập nhật thời gian đi bộ.');
  };
  $('goWalk').onclick=()=>{prefs.pace=+$('pace').value;closeModal();prioritizeWalk(true);};
  refresh();
}
function prioritizeWalk(enabled=prefs.rank!=='walk'){
  prefs.rank=enabled?'walk':'standard';
  if(mode==='manual'&&enabled)mode='hybrid';
  if(mode==='hybrid')filled=true;
  const last=walking(chosenPlan(),prefs.pace,0,false,termWeeks);
  const complete=chosenPlan().length===selected.length;
  compute();
  if(!result.count)return toast(result.why);
  const now=walking(chosenPlan(),prefs.pace,0,false,termWeeks);
  const saved=last.minutes-now.minutes;
  if(enabled&&complete&&!last.missing&&!now.missing&&!last.assumed&&!now.assumed&&saved>0)
    toast('Giảm khoảng '+timeLabel(saved)+' đi bộ trong kỳ so với lịch vừa xem.');
  else toast(enabled?'Đã ưu tiên ít đi bộ cho cả kỳ. Các lớp ghim được giữ nguyên.':'Đã trở về thứ tự trong tệp.');
}
