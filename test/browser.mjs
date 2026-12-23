import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  const page=await browser.newPage({viewport:{width:1440,height:950}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.goto(pathToFileURL(resolve('index.html')).href);
  const click=act=>page.locator(`[data-act="${act}"]:visible`).first().click();
  const assertFit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await page.locator('.event').count(),10);
  await assertFit();
  console.log('Desktop', await page.locator('.board').boundingBox());
  const overflows=await page.locator('.event').evaluateAll(items=>items.filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.textContent.trim()));
  console.log('Cards with hidden metadata',overflows);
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
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed');
} finally { await browser.close(); }
