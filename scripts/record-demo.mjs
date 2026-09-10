import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

// Record the actual site controls; no substitute render or accelerated simulation.
const dir = 'artifacts/video';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'no-preference', recordVideo: { dir, size: { width: 1920, height: 1080 } } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto('http://127.0.0.1:5173/zh/');
await page.waitForFunction(() => window.__atlas?.getState().renderCalls > 0);
await page.evaluate(() => document.fonts.ready);
const trimStart = await page.evaluate(() => performance.now() / 1000);
const hold = ms => page.waitForTimeout(ms);
async function scene(i) {
  await page.locator('#chapter-nav button').nth(i + 1).click();
  await page.waitForFunction(i => window.__atlas.getState().chapter === i && window.__atlas.getState().narrative === 'exhibit', i);
  await hold(500);
}
async function dragSlider(id, from, to, duration = 1800) {
  const box = await page.locator(id).boundingBox();
  const x = fraction => box.x + 7 + (box.width - 14) * fraction;
  const y = box.y + box.height / 2;
  await page.mouse.move(x(from), y);
  await page.mouse.down();
  for (let n = 1; n <= 45; n++) { await page.mouse.move(x(from + (to - from) * n / 45), y); await hold(duration / 45); }
  await page.mouse.up();
}
await hold(2500);
await scene(0);
await page.mouse.move(1320, 420); await page.mouse.down();
for (let n = 1; n <= 40; n++) { await page.mouse.move(1320 + n * 4, 420 + n * .7); await hold(25); }
await page.mouse.up();
await dragSlider('#param-twist', .4, .9);
await hold(700);
await scene(2);
await dragSlider('#param-exponent', .0875, .62, 2500);
await hold(900);
await page.locator('#follow-view').click();
await hold(1200);
await dragSlider('#param-exponent', .62, .94, 2200);
await hold(1200);
await scene(3);
await page.locator('#play-experiment').click();
await hold(4000);
await scene(5);
await dragSlider('#param-strength', .22, .82, 1500);
await dragSlider('#param-correction', .8, 0, 1200);
await dragSlider('#param-correction', 0, 1, 2000);
await hold(1000);
await page.locator('#chapter-nav button').last().click();
await hold(3500);
const video = page.video();
await context.close();
await video.saveAs(`${dir}/ns-atlas-raw.webm`);
await browser.close();
await writeFile(`${dir}/recording.json`, JSON.stringify({ trimStart, errors }, null, 2), 'utf8');
if (errors.length) throw new Error(errors.join('\n'));
console.log('Recorded artifacts/video/ns-atlas-raw.webm', { trimStart });
