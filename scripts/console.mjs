import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();page.on('console',m=>{if(m.type()==='error')console.log(m.text())});await page.goto('http://127.0.0.1:5173');await page.waitForTimeout(2000);await browser.close();
