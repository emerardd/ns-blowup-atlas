import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 const page=await browser.newPage({viewport,reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:5173/');await page.waitForFunction(()=>window.__atlas);
 assert.equal(await page.evaluate(()=>window.__atlas.getState().narrative),'intro');
 assert.equal(await page.locator('.exhibit').evaluate(e=>e.inert),true);
 for(let i=0;i<5;i++){await page.locator(`[data-term="${i}"]`).click();assert.equal(await page.locator(`[data-term="${i}"]`).getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.katex-error').count(),0)}
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
 await page.screenshot({path:`artifacts/intro-${viewport.width}.png`});
 await page.locator('#enter-exhibit').click();await page.waitForFunction(()=>window.__atlas.getState().narrative==='exhibit');
 assert.equal(await page.locator('.exhibit').evaluate(e=>e.inert),false);
 await page.locator('#chapter-nav button').last().evaluate(b=>b.click());await page.waitForFunction(()=>window.__atlas.getState().narrative==='outro');
 assert.equal(await page.locator('.exhibit').evaluate(e=>e.inert),true);
 await page.screenshot({path:`artifacts/summary-${viewport.width}.png`});
 await page.locator('#replay-exhibit').click();await page.waitForFunction(()=>window.__atlas.getState().narrative==='exhibit'&&window.__atlas.getState().chapter===0);
 await page.locator('#chapter-nav button').nth(6).evaluate(b=>b.click());await page.waitForFunction(()=>window.__atlas.getState().chapter===5);
 await page.locator('#next').evaluate(b=>b.click());await page.waitForFunction(()=>window.__atlas.getState().narrative==='outro');
 await page.locator('#back-intro').click();await page.waitForFunction(()=>window.__atlas.getState().narrative==='intro');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('#timeline').fill('1000');await page.waitForFunction(()=>window.__atlas.getState().narrative==='outro');
 await page.locator('#timeline').fill('0');await page.waitForFunction(()=>window.__atlas.getState().narrative==='intro');
 await page.close();
}
assert.deepEqual(errors,[]);await browser.close();console.log('PASS: formula terms, intro → 3D → summary, replay, last-chapter exit, back to intro, global timeline, mobile overflow, no console errors.');
