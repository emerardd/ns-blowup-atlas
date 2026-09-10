import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
for(const viewport of [{width:1440,height:1000},{width:1280,height:720},{width:390,height:844},{width:390,height:667}]){
 const context=await browser.newContext({viewport,reducedMotion:'reduce'});const p=await context.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto('http://127.0.0.1:5173/');await p.waitForFunction(()=>window.__atlas);await p.evaluate(()=>document.fonts.ready);
 if(viewport.width===1440)await p.screenshot({path:'artifacts/type-zh.png'});
 await p.locator('#language-switch').click();await p.waitForFunction(()=>document.documentElement.lang==='en');await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({path:`artifacts/type-en-${viewport.width}-${viewport.height}.png`});
 async function noChinese(){const leftovers=await p.evaluate(()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const result=[];let n;while(n=w.nextNode()){if(n.parentElement.closest('script,style,#language-switch')||!n.parentElement.getClientRects().length)continue;if(/[\u3400-\u9fff]/.test(n.nodeValue))result.push(n.nodeValue)}return result});assert.deepEqual(leftovers,[])}
 await noChinese();
 for(let i=0;i<6;i++){
  await p.evaluate(i=>{window.scrollTo({top:document.querySelector('#introduction').offsetHeight+i/5*(document.querySelector('.scroll-track').offsetHeight-innerHeight),behavior:'instant'});window.dispatchEvent(new Event('scroll'))},i);
  await p.waitForFunction(i=>window.__atlas.getState().chapter===i,i);await p.waitForTimeout(80);await noChinese();
  if(viewport.width>800){const story=await p.locator('.story').boundingBox(),footer=await p.locator('footer').boundingBox();assert.ok(story.y+story.height<footer.y,`English story overlaps footer: ${i}`)}
  if(i>=2){const footer=await p.locator('footer').boundingBox(),toggle=await p.locator('#panel-toggle').boundingBox();assert.ok(toggle.y+toggle.height<footer.y,`EN chart toggle overlaps the footer: ${i} at ${viewport.height}`);await p.locator('#panel-toggle').click();await p.waitForTimeout(60);await noChinese();const panel=await p.locator('#instruments').boundingBox();assert.ok(panel.y>0&&panel.y+panel.height<footer.y,`EN chart escapes the screen: ${i} at ${viewport.height}: ${JSON.stringify(panel)}`);await p.locator('#panel-toggle').click()}
  if(i===4){await p.locator('#param-exponent').fill('1.5');await p.locator('#follow-view').click();const before=await p.evaluate(()=>window.__atlas.getState());await p.locator('#language-switch').click();await p.waitForTimeout(100);await p.locator('#language-switch').click();await p.waitForTimeout(100);const after=await p.evaluate(()=>window.__atlas.getState());assert.equal(after.chapter,before.chapter);assert.equal(after.values[4].exponent,1.5);assert.equal(after.follow,before.follow);await p.screenshot({path:`artifacts/scene-en-${viewport.width}-${viewport.height}.png`})}
 }
 await p.locator('#chapter-nav button').last().evaluate(e=>e.click());await p.waitForTimeout(100);await noChinese();
 await p.locator('#about-open').click();await p.waitForTimeout(100);await noChinese();await p.keyboard.press('Escape');
 await p.reload();await p.waitForFunction(()=>window.__atlas);assert.equal(await p.locator('html').getAttribute('lang'),'en');await p.locator('#language-switch').click();assert.equal(await p.locator('html').getAttribute('lang'),'zh-CN');
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await context.close();
}
assert.deepEqual(errors,[]);await browser.close();console.log('PASS: EN/ZH, no untranslated visible text, preserved scene/variables/view, persisted preference, mobile bounds, fonts loaded, no console errors.');
