// Redraws public/share.png, the 1200 by 630 picture that links to the site show.
// PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node apps/site/share/draw.mjs
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(new URL('share.html', import.meta.url).href);
await page.waitForSelector('html[data-ready]', { state: 'attached' });
await page.screenshot({ path: fileURLToPath(new URL('../public/share.png', import.meta.url)) });
await browser.close();
