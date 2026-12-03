import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const outPath = path.resolve(process.cwd(), 'public', 'partners', 'enat-bank-logo.webp');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
const dataUrl = await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 56;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF8E7';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#3B2A5A';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  ctx.fillStyle = '#3B2A5A';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ENAT BANK', 18, 28);
  ctx.font = '11px sans-serif';
  ctx.fillText('Placeholder — replace official SVG', 18, 44);
  return c.toDataURL('image/webp', 0.9);
});
await browser.close();

const b64 = dataUrl.split(',')[1];
fs.writeFileSync(outPath, Buffer.from(b64, 'base64'));
console.log('Created valid WebP at', outPath);
