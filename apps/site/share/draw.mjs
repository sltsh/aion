// Redraws the two pictures that open with the site's heading: public/share.png, which links to the
// site show, and assets/readme-hero.png, the top of the repository README.
// PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node apps/site/share/draw.mjs
import { fileURLToPath } from 'node:url';

const PICTURES = [
  { from: 'share.html', to: '../public/share.png', width: 1200, height: 630, scale: 1 },
  { from: 'readme.html', to: '../../../assets/readme-hero.png', width: 1200, height: 900, scale: 1.5 },
];

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
await Promise.all(PICTURES.map(async ({ from, to, width, height, scale }) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(new URL(from, import.meta.url).href);
  await page.waitForSelector('html[data-ready]', { state: 'attached' });
  await page.screenshot({ path: fileURLToPath(new URL(to, import.meta.url)) });
}));
await browser.close();
