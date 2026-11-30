// Exports avatar.svg to the 1000x1000 avatar.png that is uploaded in org settings.
// Usage: node avatar/export.mjs   (from build/; set PLAYWRIGHT_MODULE to use Playwright from elsewhere)
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const pwModule = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(pwModule ? pathToFileURL(pwModule).href : 'playwright');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1000 } });
await page.goto(pathToFileURL(path.join(here, 'avatar.svg')).href);
await page.screenshot({ path: path.join(here, 'avatar.png') });
await browser.close();
console.log('wrote', path.join(here, 'avatar.png'));
