import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';

const targetUrl = process.env.DEMO_URL || 'http://127.0.0.1:3000/demo';
const outPath = path.resolve(process.cwd(), 'public', 'demo-qr.svg');

const svg = await QRCode.toString(targetUrl, { type: 'svg', margin: 1 });
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, svg, 'utf8');
console.log(`Generated local QR SVG at ${outPath} for ${targetUrl}`);
