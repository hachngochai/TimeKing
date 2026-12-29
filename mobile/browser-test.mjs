import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  for(const width of [340,390,780]){
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:true});
    page.setDefaultTimeout(6000);
    const errors=[],network=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
    await page.goto(new URL('www/index.html',import.meta.url).href);
    const tab=async name=>{
      await page.locator('#dock [data-screen="'+name+'"]').tap();
      assert.ok(await page.isVisible('#'+name));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width+' '+name);
    };
    assert.ok(await page.isVisible('#today'));
    await page.locator('.dateKey').first().tap();
    await page.selectOption('#phoneWeek','2');
    await tab('editor');await tab('personal');await tab('register');await tab('today');
    await page.locator('#dock [data-screen="scan"]').tap();
    assert.ok(await page.isVisible('#photoPick'));
    await page.locator('#modalFoot [data-act="close"]').tap();
    await tab('editor');
    if(width!==780){
      const spec=readFileSync(new URL('../test/photo-ui.js',import.meta.url),'utf8').replaceAll('sessionStorage.','localStorage.');
      await page.addScriptTag({content:spec});
      console.log(width,await page.evaluate(()=>testPhotoUI()));
      await page.reload();
      assert.match(await page.innerText('#today'),/Lịch đã đăng ký/);
      await page.locator('.dateKey').nth(1).tap();
      assert.match(await page.innerText('#today'),/C7/);
      await page.locator('.dateKey').nth(2).tap();
      assert.match(await page.innerText('#today'),/C4/);
      assert.match(await page.innerText('#today'),/1 lớp chưa có giờ/);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    await page.close();
    console.log('PASS offline mobile tabs and layout',width);
  }
}finally{await browser.close();}
