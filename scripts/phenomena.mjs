async function chapterTo(page,i){await page.evaluate(i=>{const start=document.querySelector('#introduction').offsetHeight;const duration=document.querySelector('.scroll-track').offsetHeight-innerHeight;window.scrollTo({top:start+i/5*duration,behavior:'instant'});window.dispatchEvent(new Event('scroll'));},i);await page.waitForFunction(i=>window.__atlas?.getState().chapter===i&&window.__atlas?.getState().narrative==='exhibit',i)}
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
// Run the same numerical preflight as CI before the browser smoke test.
execFileSync(process.execPath, ['--test', 'test/physics.test.mjs'], {
  cwd: new URL('..', import.meta.url),
  stdio: 'inherit',
});

const { chromium } = await import('@playwright/test');
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:5173/');await page.waitForFunction(()=>window.__atlas);
const state=()=>page.evaluate(()=>window.__atlas.getState());
await chapterTo(page,4);await page.waitForFunction(()=>window.__atlas.getState().chapter===4);
await page.locator('#param-exponent').fill('0');await page.waitForTimeout(900);const initial=await state();
await page.screenshot({path:'artifacts/energy-start.png'});
await page.locator('#param-exponent').fill('2');await page.waitForTimeout(900);const late=await state();
assert.ok(late.phaseRate>initial.phaseRate*10,'Actual particle phase rate must increase noticeably');
assert.ok(late.renderScale.radius<initial.renderScale.radius*.15,'Geometry must shrink with scale');
assert.ok(late.slowdown>1,'Fast playback must disclose slow motion');
await page.screenshot({path:'artifacts/energy-fixed.png'});
await page.locator('#follow-view').click();await page.waitForTimeout(900);const follow=await state();assert.ok(follow.renderScale.radius>.95);assert.equal(follow.scales.speed,late.scales.speed);
await page.screenshot({path:'artifacts/energy-follow.png'});
await page.locator('#param-exponent').fill('0');await page.locator('#play-experiment').click();await page.waitForTimeout(500);assert.ok((await state()).values[4].exponent>0);await page.locator('#pause').click();const stopped=(await state()).motionPhase;await page.waitForTimeout(250);assert.equal((await state()).motionPhase,stopped);
await chapterTo(page,3);await page.waitForFunction(()=>window.__atlas.getState().chapter===3);await page.locator('#param-pulseTime').fill('0.45');await page.waitForTimeout(500);await page.screenshot({path:'artifacts/pulse-peak.png'});await page.locator('#param-pulseTime').fill('1');assert.ok((await state()).pulse.amplitude<1e-12);
await chapterTo(page,5);await page.waitForFunction(()=>window.__atlas.getState().chapter===5);await page.locator('#param-correction').fill('0');const r0=(await state()).balance.residual;await page.locator('#param-correction').fill('1');assert.ok((await state()).balance.residual<r0/999);await page.screenshot({path:'artifacts/balance.png'});
for(const height of [844,667]){
 await page.setViewportSize({width:390,height});
 for(const i of [2,3,4,5]){await chapterTo(page,i);await page.waitForFunction(i=>window.__atlas.getState().chapter===i,i);
  const footer=await page.locator('footer').boundingBox(),toggle=await page.locator('#panel-toggle').boundingBox();
  assert.equal(await page.locator('#instruments').isVisible(),false,`Chart must start folded at ${height}px chapter ${i}`);
  assert.ok(toggle.y+toggle.height<footer.y,`Chart toggle overlaps the footer at ${height}px chapter ${i}`);
  const folded=await page.evaluate(()=>window.__atlas.getState().frame.pixelsPerUnit);
  await page.locator('#panel-toggle').click();
  const panel=await page.locator('#instruments').boundingBox();
  assert.ok(panel.y>0&&panel.y+panel.height<footer.y,`Unfolded chart escapes the screen at ${height}px chapter ${i}: ${JSON.stringify(panel)}`);
  assert.equal(await page.evaluate(()=>window.__atlas.getState().frame.pixelsPerUnit),folded,'Unfolding the chart must not resize the sculpture');
  await page.locator('#panel-toggle').click();}
 await chapterTo(page,4);await page.waitForFunction(()=>window.__atlas.getState().chapter===4);await page.screenshot({path:`artifacts/energy-mobile-${height}.png`});
}
assert.deepEqual(errors,[]);await browser.close();console.log('PASS: scale identities, visible speed increase, geometry contraction, explicit slow motion, follow view, evolution playback/pause, pulse lifecycle/damping, signed cancellation, folded charts that unfold in bounds without resizing the sculpture.');
