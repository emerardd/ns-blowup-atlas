async function chapterTo(page,i){await page.evaluate(i=>{const start=document.querySelector('#introduction').offsetHeight;const duration=document.querySelector('.scroll-track').offsetHeight-innerHeight;window.scrollTo({top:start+i/5*duration,behavior:'instant'});window.dispatchEvent(new Event('scroll'));},i);await page.waitForFunction(i=>window.__atlas?.getState().chapter===i&&window.__atlas?.getState().narrative==='exhibit',i)}
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if(m.type()==='error' && !m.text().includes('404')) errors.push(m.text()); });
await page.goto('http://127.0.0.1:5173');
await page.waitForFunction(() => window.__atlas?.getState().renderCalls > 0);
await chapterTo(page,0);await page.waitForTimeout(1200);
await page.screenshot({ path: 'artifacts/desktop.png' });
await page.locator('#param-twist').fill('1.65');
assert.equal(await page.evaluate(() => window.__atlas.getState().values[0].twist), 1.65);
await page.locator('#reset-params').click();
assert.equal(await page.evaluate(() => window.__atlas.getState().values[0].twist), 1);
const frames = [], shapes = [];
for (let i = 0; i < 6; i++) {
  await chapterTo(page,i);
  await page.waitForFunction(i => window.__atlas.getState().chapter === i, i);
  assert.equal(await page.locator('#controls input').count(), 2);
  assert.equal(await page.locator('.katex-error').count(), 0);
  frames.push(await page.evaluate(() => window.__atlas.getState().frame.pixelsPerUnit));
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => window.__atlas.getState());
  shapes.push([s.shape.twist, s.shape.stretch, s.shape.inflow, s.renderScale.radius, s.renderScale.length].map(n => n.toFixed(3)).join(' '));
  if (i === 3) { await page.waitForTimeout(700); await page.screenshot({ path: 'artifacts/pulses.png' }); }
}
// The scene box is the same in every act, so the sculpture is drawn at one size.
assert.ok(Math.max(...frames) - Math.min(...frames) < Math.min(...frames) * .01, `Sculpture drawn at different sizes per act: ${frames}`);
// Every act opens on the same sculpture: its own sliders are what deform it.
assert.equal(new Set(shapes).size, 1, `Acts open on different geometry: ${shapes.join(' | ')}`);
await page.locator('#about-open').click();
assert.equal(await page.locator('#about').evaluate(e => e.open), true);
await page.keyboard.press('Escape');
assert.equal(await page.locator('#about').evaluate(e => e.open), false);
await page.locator('#pause').click();
assert.equal(await page.evaluate(() => window.__atlas.getState().paused), true);
await chapterTo(page,0);
await page.waitForTimeout(500);
const before=await page.locator('canvas').screenshot();
await page.locator('#param-twist').fill('1.8');
await page.waitForTimeout(700);
const after=await page.locator('canvas').screenshot();
assert.notEqual(Buffer.compare(before,after),0,'Slider must change actual rendered canvas');
await page.locator('#reset-params').click();
await page.mouse.move(960, 470); await page.mouse.down(); await page.mouse.move(1100, 500, { steps: 8 }); await page.mouse.up();
await page.locator('#reset-camera').click();
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
mobile.on('pageerror', e => errors.push(e.message));
mobile.on('console', m => { if(m.type()==='error' && !m.text().includes('404')) errors.push(m.text()); });
await mobile.goto('http://127.0.0.1:5173');
await mobile.waitForFunction(() => window.__atlas?.getState().renderCalls > 0);
await chapterTo(mobile,0);await mobile.screenshot({ path: 'artifacts/mobile.png' });
assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
assert.equal(await mobile.evaluate(() => window.__atlas.getState().paused), true);
assert.equal(await mobile.locator('canvas').evaluate(e=>getComputedStyle(e).touchAction),'pan-y');
const mobileFrames = [];
for(let i=0;i<6;i++) { await chapterTo(mobile,i); await mobile.waitForFunction(i=>window.__atlas.getState().chapter===i,i); const box=await mobile.locator('#controls').boundingBox(); const footer=await mobile.locator('footer').boundingBox(); assert.ok(box.y+box.height<footer.y,`Mobile controls overlap footer in chapter ${i}`); mobileFrames.push(await mobile.evaluate(() => window.__atlas.getState().frame.pixelsPerUnit)); }
// The phone layout hands every act the same box too, so the size must not move at all.
assert.ok(Math.max(...mobileFrames) - Math.min(...mobileFrames) < Math.min(...mobileFrames) * .01, `Sculpture size drifts between acts on mobile: ${mobileFrames}`);
assert.deepEqual(errors, []);
console.log(JSON.stringify({ result:'passed', chapters:6, checks:['WebGL renders','sliders update state','reset','timeline chapters','KaTeX','dialog and Escape','pause','camera drag','desktop and mobile overflow','mobile control bounds','reduced motion'], render:await page.evaluate(()=>window.__atlas.getState()), errors },null,2));
await browser.close();
