import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for(const width of [390,1280]){
    const trial=await browser.newPage({viewport:{width,height:844}});
    const requests=[];
    trial.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    await trial.goto(pathToFileURL(resolve('index.html')).href);
    await trial.addScriptTag({content:readFileSync('test/photo-ui.js','utf8')});
    console.log(width,await trial.evaluate(()=>testPhotoUI()));
    assert.deepEqual(requests,[]);
    await trial.reload();
    await trial.click('#enrollment');
    assert.match(await trial.innerText('.photoReceipt'),/Đã duyệt/);
    assert.match(await trial.innerText('#enrollAgenda'),/CC3030/);
    assert.match(await trial.innerText('#enrollAgenda'),/BB2020/);
    await trial.close();
  }
  const page=await browser.newPage({viewport:{width:1440,height:950}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const click=act=>page.locator(`[data-act="${act}"]:visible`).first().click();
  const assertFit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await page.locator('.event').count(),10);
  await assertFit();
  await click('register');
  const regCourse=code=>page.locator(`.regItem[data-course="${code}"]`);
  assert.equal(await page.locator('.regItem').count(),6);
  assert.equal(await page.locator('.regItem .idle').count(),6);
  assert.equal(await page.locator('.regPortal').getAttribute('href'),'https://qldt.hust.edu.vn/students');
  assert.match(await page.innerText('.regOtp'),/Mỗi lần xác nhận cần OTP 6 số/);
  assert.equal(await page.locator('#register input').count(),0);
  assert.deepEqual(await regCourse('MI1111').locator('.regCode b').allTextContents(),['156202','156201']);
  assert(await page.isDisabled('[data-act="regReview"]'));
  await regCourse('IT1110').locator('.regStar').click();
  assert.equal(await page.locator('.regItem').first().getAttribute('data-course'),'IT1110');
  for(const code of ['IT1110','MI1111'])await regCourse(code).locator('.regMark').click();
  assert.equal(await page.locator('.regItem .pending').count(),2);
  assert.equal(await page.locator('.regItem .approved').count(),0);
  await click('regReview');
  assert(await page.isDisabled('#regApply'));
  await page.locator('#regResults label').filter({hasText:'IT1110'}).locator('input').check();
  await page.click('#regApply');
  assert.equal(await page.locator('.regItem .approved').count(),1);
  assert.equal(await page.locator('.regItem.done').count(),1);
  assert.equal(await page.locator('.regItem.ready').count(),1);
  await page.reload();await click('register');
  assert.equal(await page.locator('.regItem.done').count(),1);
  await regCourse('MI1111').locator('.regFull').click();
  assert.equal(await page.inputValue('#regUnavailable'),'156202');
  await page.locator('[data-backup]').filter({hasText:'156203'}).click();
  assert.equal(await page.locator('.regItem.ready').count(),0);
  assert.equal(await page.locator('.regItem.done').count(),1);
  assert.match(await regCourse('MI1111').innerText(),/156203/);
  for(const width of [320,390,550,710,711,820,980,1440]){
    await page.setViewportSize({width,height:900});await assertFit();
  }
  await click('regReset');await click('regConfirmReset');
  assert.equal(await page.locator('.regItem.done').count(),0);
  await click('regStageAll');
  assert.equal(await page.locator('.regItem.ready').count(),6);
  assert.equal(await page.locator('.regItem.done').count(),0);
  await click('regReset');await click('regConfirmReset');
  await click('home');
  assert.match(await page.locator('.event[data-id="MI1111"]').first().getAttribute('title'),/156203/);
  await page.setViewportSize({width:1440,height:950});
  await page.reload();
  console.log('Verified manual batches, linked backups, progress and responsive registration layout');
  console.log('Desktop', await page.locator('.board').boundingBox());
  const overflows=await page.locator('.event').evaluateAll(items=>items.filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.textContent.trim()));
  console.log('Cards with hidden metadata',overflows);
  await click('routes');
  assert.equal(await page.locator('.tripLeg').count(),5);
  await page.locator('.tripLeg').nth(1).click();
  await page.click('#zoomRoute');
  assert.match(await page.locator('.campus').getAttribute('aria-label'),/B1 đến D4/);
  await page.selectOption('#pace','7');
  assert.match(await page.locator('.tripLeg').last().innerText(),/7 phút/);
  await page.click('#goWalk');
  assert.match(await page.innerText('#walkBar'),/2 giờ 8 phút/);
  await page.reload();
  await page.selectOption('#program','CT Chuẩn');
  assert.match(await page.innerText('#planNo'),/1\s*\/\s*1/);
  await page.selectOption('#program','');
  await page.locator('#modes [data-id="manual"]').click();
  assert.equal(await page.locator('.event').count(),0);
  await page.fill('#findClass','156201');
  await page.locator('.optionCard [data-act="preview"]').click();
  assert.equal(await page.locator('.ghostEvent').count(),2);
  await page.keyboard.press('Escape');
  await page.locator('.optionCard strong').dragTo(page.locator('#calendar'));
  assert.equal(await page.locator('.event').count(),2);
  await page.fill('#findClass','156529');
  assert.match(await page.innerText('#subjects'),/Trùng lớp đã ghim MI1111/);
  await page.locator('#modes [data-id="hybrid"]').click();
  await page.click('#run');await click('walk');
  assert.match(await page.innerText('#walkBar'),/4 giờ 16 phút/);
  assert.equal(await page.locator('.event[data-id="MI1111"]').count(),2);
  await page.reload();await page.fill('#findClass','156529');
  await page.locator('.optionCard [data-act="place"]').click();
  assert.match(await page.innerText('#modalBody'),/156203/);
  await page.click('#acceptChanges');
  assert.match(await page.innerText('#subjects'),/156529/);
  await page.reload();
  console.log('Verified campus routes, calibration, selection, drag, pins, and assisted changes');
  await click('fix');
  const mi=page.locator('.event[data-id="MI1111"]');
  const courseHours=()=>page.locator('.event:not([data-id="MI1111"])').evaluateAll(cards=>cards.map(c=>c.title));
  const unchanged=await courseHours();
  const oldMI=await mi.evaluateAll(cards=>cards.map(c=>c.title));
  const center=async locator=>{
    const r=await locator.boundingBox();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  const dragToDay=async(source,day,blocked=false)=>{
    await page.mouse.move(...await center(source));
    await page.mouse.down();
    const target=page.locator('.daycol[data-day="'+day+'"] .fix-target').first();
    assert.equal(await target.evaluate(b=>b.classList.contains('blocked')),blocked);
    await page.mouse.move(...await center(target),{steps:15});await page.mouse.up();
  };
  await dragToDay(page.locator('.event[data-id="CH1010"]').first(),2,true);
  assert.match(await page.innerText('#fixHint'),/MI1111/);
  assert(await page.isDisabled('#fixUndo'));
  await dragToDay(mi.first(),7);
  assert.deepEqual(await courseHours(),unchanged);
  assert.equal(await mi.count(),2);
  assert.match(await mi.last().getAttribute('title'),/156203/);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await mi.evaluateAll(cards=>cards.map(c=>c.title)),oldMI);
  await click('redo');await click('undo');
  await mi.first().click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.fix-target').count(),0);
  await mi.first().click();
  await page.locator('.fix-target').last().click();
  await page.getByRole('button',{name:'Xong',exact:true}).click();
  assert.match(await mi.last().getAttribute('title'),/156203/);
  assert.deepEqual(await courseHours(),unchanged);
  await click('save');await click('confirmSave');await click('saved');await click('restore');
  assert.match(await mi.last().getAttribute('title'),/156203/);
  await page.reload();
  console.log('Verified direct drag, conflict rejection, linked meetings, undo, redo and saved class');
  await click('next');assert.match(await page.locator('#planNo').innerText(),/2\s*\/\s*36/);
  await click('prev');
  await page.selectOption('#week','9');
  assert.equal(await page.locator('.event').count(),0);
  await click('all');
  for(const width of [1280,1024,820]){
    await page.setViewportSize({width,height:850});await assertFit();
  }
  await page.setViewportSize({width:1440,height:950});
  await click('list');assert.equal(await page.locator('.entry').count(),10);
  await click('grid');await click('save');await click('confirmSave');await click('saved');await click('restore');
  await click('config');await page.check('.daychecks [value="7"]');await click('applyConfig');
  assert(await page.locator('.event').count()>0);
  const csv=await page.evaluate(()=>csvOutput(demoRows));
  await page.setInputFiles('#sheetFile',{name:'TKB.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await page.waitForSelector('#sheetDrop.loaded');
  const sample=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=340;c.height=175;
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#111';
    ctx.font='28px Arial';
    ['IT1110','MI1111','PH1111'].forEach((s,i)=>ctx.fillText(s,20,40+i*50));
    return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#imageFile',{name:'HP.png',mimeType:'image/png',buffer:Buffer.from(sample,'base64')});
  await page.waitForSelector('#review');
  const codes=await page.locator('#rawCodes').inputValue();
  console.log('Local OCR on screenshot',codes);
  assert(['MI1111','IT1110','PH1111'].every(code=>codes.includes(code)));
  if(process.env.TEST_OCR_CDN==='1'){
    await click('deep');
    await page.waitForFunction(()=>!document.getElementById('deep').disabled,null,{timeout:98000});
    const message=await page.locator('#scanMessage').innerText();
    console.log('Extended scan',message);
    assert(message.includes('Quét xong'));
  }
  await page.fill('#rawCodes','CH1010, IT1110, SSH1111, PH1111');
  await click('applyReview');
  assert.equal(await page.locator('.subject').count(),4);
  assert((await page.locator('.event').count())>=4);
  await click('course');await click('pin');
  await click('add');await page.fill('#query','dai so');await page.check('#matches input');await click('applyCodes');
  assert.equal(await page.locator('.subject').count(),5);
  await click('export');
  const download=page.waitForEvent('download');await click('csv');
  assert.match((await download).suggestedFilename(),/\.csv$/);
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await assertFit();
  assert.equal(await page.locator('.entry').count(),10);
  console.log('Mobile',await page.locator('.board').boundingBox());
  const touch=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  touch.setDefaultTimeout(7000);
  touch.on('pageerror',e=>errors.push(e.message));
  await touch.goto(pathToFileURL(resolve('index.html')).href);
  await touch.tap('#fixToggle');
  await touch.locator('.event[data-id="MI1111"]').first().tap();
  await touch.locator('#quickMoves button').filter({hasText:'T7'}).tap();
  assert.match(await touch.innerText('#fixHint'),/156203/);
  await touch.locator('#fixTools [data-act="fix"]').tap();
  assert.match(await touch.locator('.entry[data-id="MI1111"]').last().getAttribute('title'),/156203/);
  console.log('Touch move and return to list passed');
  await touch.close();
  await click('dktcPaste');
  await page.fill('#dktcText',[
    ['1','100001','A','AA1010 - Test','LT+BT (Offline)','','3','T3 (C)','Tiết 1-2','2-7','C7','ĐK chính thức','Thành công','15/30'],
    ['2','100002','B','AA1010 - Test','LT+BT (Offline)','','3','T4 (C)','Tiết 1-2','2-7','C7','Đã đóng đăng ký','Chưa chọn','0/30'],
    ['1','100003','C','BB2020 - Project','TT (Offline)','','2','','','','','ĐK chính thức','Thành công','5/20']
  ].map(row=>row.join('\t')).join('\n'));
  await page.click('#loadDktc');
  await page.reload();
  assert.match(await page.innerText('#dktcBar'),/BB2020/);
  assert.match(await page.innerText('#stats'),/5 tín chỉ/);
  await click('register');
  assert.equal(await page.locator('.regItem.done').count(),2);
  await click('dktcBrowse');
  assert.equal(await page.locator('.dktcRow').count(),3);
  await page.selectOption('#dktcFilter','closed');
  assert.match(await page.innerText('#dktcRows'),/100002/);
  await assertFit();
  console.log('Verified importing registration data, semester status, untimed courses and reload');
  await click('close');
  await click('enrollment');
  assert.match(await page.innerText('#enrollView'),/5 tín chỉ/);
  assert.equal(await page.locator('#enrollAgenda .enrolled').count(),2);
  await page.selectOption('#enrollWeek','2');
  assert.match(await page.innerText('#enrollAgenda'),/BB2020/);
  await page.getByRole('dialog',{name:'Lịch đã đăng ký'}).getByRole('button',{name:'Cập nhật từ ĐKTC'}).click();
  const row=['1','100001','A','AA1010 - Test','LT+BT (Offline)','','3','T5 (C)','Tiết 1-2','2-7','C8','ĐK chính thức','Thành công','15/30'].join('\t');
  await page.fill('#enrollText',row);
  assert.match(await page.innerText('#enrollPreview'),/Thay đổi 1/);
  assert.match(await page.innerText('#enrollPreview'),/Giữ lớp cũ/);
  assert.equal(await page.locator('#enrollText').evaluate(el=>getComputedStyle(el).userSelect),'text');
  await page.check('#replaceEnroll');
  assert.match(await page.innerText('#enrollPreview'),/Sẽ bỏ/);
  await page.uncheck('#replaceEnroll');
  await page.click('#applyEnroll');
  await assertFit();
  await click('close');
  await page.reload();
  await click('enrollment');
  assert.match(await page.innerText('#enrollAgenda'),/C8/);
  assert.match(await page.innerText('#enrollAgenda'),/BB2020/);
  await click('close');
  assert.match(await page.innerText('#calendar'),/C7/);
  assert.equal(await page.locator('#registerTab').evaluate(el=>getComputedStyle(el).userSelect),'none');
  await click('account');
  await page.waitForSelector('#loginMessage');
  assert.match(await page.innerText('#loginMessage'),/GitHub Pages/);
  await assertFit();
  await click('close');
  console.log('Confirmed snapshot, partial refresh, account fallback and selective text controls passed');
  const checkAccountBar=async guest=>{
    for(const width of [710,711,735,760,761,774,820,840,841]){
      await page.setViewportSize({width,height:900});
      await assertFit();
      const bar=await page.locator('#account').evaluate(b=>{
        const r=b.getBoundingClientRect(),label=b.querySelector('#accountLabel');
        return {
          inView:r.width>0&&r.height>0&&r.right<=innerWidth&&r.left>=document.querySelector('#theme').getBoundingClientRect().right,
          clickable:b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
          labelVisible:label.clientWidth>0,fullLabel:label.scrollWidth<=label.clientWidth
        };
      });
      assert(bar.inView&&bar.clickable&&bar.labelVisible,'Account button at '+width+'px');
      if(guest)assert(bar.fullLabel,'Sign-in text clipped at '+width+'px');
    }
  };
  await page.evaluate(()=>window.scrollTo(0,0));
  await checkAccountBar(true);
  await page.setViewportSize({width:711,height:900});
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await page.waitForSelector('#googleLogin');
  await click('close');
  // Exercise the real signed-in header with a long name and a saved-count badge.
  await page.evaluate(async()=>{
    const user={uid:'test-user',displayName:'Người dùng có tên hiển thị rất dài để thử'};
    await connectAccount({
      user:()=>user,signIn:async()=>user,watch:()=>()=>{},
      driver:()=>({load:async()=>({revision:0,body:null}),save:async()=>({revision:1,updatedAt:Date.now()})})
    },false,false);
    $('savedN').textContent='100';
  });
  await checkAccountBar(false);
  await page.setViewportSize({width:774,height:900});
  await page.click('#account');
  await page.waitForSelector('#boardTitle');
  await click('close');
  console.log('Verified account access at tablet breakpoints for guests and signed-in users');
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed');
} finally { await browser.close(); }
