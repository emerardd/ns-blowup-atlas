import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const meta = await browser.newPage();
  await meta.setContent(await readFile('dist/en/index.html', 'utf8'));
  assert.equal(await meta.locator('meta[property="og:image:alt"]').getAttribute('content'), 'A vortex core drawn from three-dimensional streamlines, beside the title "One flow. Countless possibilities."');
  await meta.close();
  for (const lang of ['zh', 'en']) for (const viewport of [{ width: 360, height: 640 }, { width: 375, height: 667 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    await page.goto(`http://127.0.0.1:5173/${lang}/`);
    await page.waitForFunction(() => window.__atlas);
    await page.evaluate(() => document.fonts.ready);
    for (let i = 2; i < 6; i++) {
      await page.evaluate(i => {
        scrollTo({ top: document.querySelector('#introduction').offsetHeight + i / 5 * (document.querySelector('.scroll-track').offsetHeight - innerHeight), behavior: 'instant' });
        dispatchEvent(new Event('scroll'));
      }, i);
      await page.waitForFunction(i => window.__atlas.getState().chapter === i, i);
      const bounds = await page.evaluate(() => {
        const rect = s => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; };
        return { note: rect('#note'), toggle: rect('#panel-toggle'), buttons: rect('.experiment'), story: rect('.story'), footer: rect('footer'), folded: !document.querySelector('#instruments').checkVisibility() };
      });
      assert.ok(bounds.folded, 'Measurements must start folded');
      assert.ok(bounds.buttons.bottom < bounds.story.top, JSON.stringify(bounds));
      assert.ok(bounds.note.bottom < bounds.footer.top, JSON.stringify(bounds));
      assert.ok(bounds.toggle.bottom < bounds.footer.top, JSON.stringify(bounds));
      const scale = await page.evaluate(() => window.__atlas.getState().frame.pixelsPerUnit);
      await page.locator('#panel-toggle').click();
      const panel = await page.locator('#instruments').boundingBox();
      assert.ok(panel.y > 0 && panel.y + panel.height < bounds.footer.top, 'Unfolded measurements must sit inside the screen');
      assert.equal(await page.evaluate(() => window.__atlas.getState().frame.pixelsPerUnit), scale, 'Unfolding must not resize the sculpture');
      if (i === 4) await page.screenshot({ path: `artifacts/share-fixed-${lang}-${viewport.width}.png` });
      await page.locator('#panel-toggle').click();
    }
    await page.close();
  }
  console.log('PASS: complete quoted OG alt; 16 short-phone scenes start with folded measurements that unfold inside the screen without resizing the sculpture.');
} finally { await browser.close(); }
