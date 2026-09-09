import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
const root = 'http://127.0.0.1:5173';
const errors = [];
async function open(url, context = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...context });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) });
  await page.goto(url);
  await page.waitForFunction(() => window.__atlas?.getState().renderCalls > 0);
  return { page, ctx };
}

// The routed pages open in their own language, and each carries its own card copy.
for (const [path, lang, title] of [['/en/', 'en', /The edge of flow/], ['/zh/', 'zh-CN', /流动的边界/]]) {
  const { page, ctx } = await open(root + path);
  assert.equal(await page.locator('html').getAttribute('lang'), lang, `${path} lang`);
  assert.match(await page.title(), title, `${path} title`);
  await ctx.close();
}

// A language in the URL is explicit, so it outranks the stored preference.
{
  const { page, ctx } = await open(root + '/');
  await page.evaluate(() => localStorage.setItem('ns-atlas-language', 'en'));
  await page.goto(root + '/zh/');
  await page.waitForFunction(() => window.__atlas);
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', 'URL should outrank localStorage');
  // The root has no language of its own, so there the preference still decides.
  await page.goto(root + '/');
  await page.waitForFunction(() => window.__atlas);
  assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'root should honour the stored preference');
  await ctx.close();
}

// Switching rewrites the URL without reloading, so the scene and variables survive.
{
  const { page, ctx } = await open(root + '/');
  await page.evaluate(() => {
    const start = document.querySelector('#introduction').offsetHeight;
    const duration = document.querySelector('.scroll-track').offsetHeight - innerHeight;
    scrollTo({ top: start + 4 / 5 * duration, behavior: 'instant' });
    dispatchEvent(new Event('scroll'));
  });
  await page.waitForFunction(() => window.__atlas.getState().chapter === 4);
  await page.locator('#param-exponent').fill('1.5');
  const before = await page.evaluate(() => window.__atlas.getState());
  await page.locator('#language-switch').click();
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  assert.equal(new URL(page.url()).pathname, '/en/', 'switching should move the URL to /en/');
  const after = await page.evaluate(() => window.__atlas.getState());
  assert.equal(after.chapter, before.chapter, 'chapter preserved across the switch');
  assert.equal(after.values[4].exponent, 1.5, 'variables preserved across the switch');
  await page.locator('#language-switch').click();
  await page.waitForFunction(() => document.documentElement.lang === 'zh-CN');
  assert.equal(new URL(page.url()).pathname, '/zh/', 'switching back should move the URL to /zh/');
  await page.reload();
  await page.waitForFunction(() => window.__atlas);
  assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', 'reload on /zh/ stays Chinese');
  await ctx.close();
}

await browser.close();
assert.deepEqual(errors, [], 'console errors: ' + errors.join(' | '));
console.log('PASS: /en/ and /zh/ open in their own language and copy, URL outranks the stored preference, the root still remembers it, switching syncs the URL while keeping scene and variables, reload holds.');
