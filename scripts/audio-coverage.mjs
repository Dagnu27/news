import fs from 'node:fs';
import path from 'node:path';

const LANGS = ['am', 'en', 'om', 'ti'];
const KEYS = [
  'home_title',
  'tile_help_now',
  'tile_report',
  'tile_near_me',
  'tile_lawyer',
  'tile_money',
  'tile_checkin',
  'help_now_tips',
  'report_q1',
  'report_q2',
  'report_q3',
  'report_q4',
  'report_q5',
  'report_q6',
  'report_pin',
  'money_overview',
  'checkin_info',
];

console.log('=== Audio File Coverage Report (public/audio/<lang>/<key>.mp3) ===');
console.log('Lang | Present | Missing | Coverage');
for (const lang of LANGS) {
  let present = 0;
  for (const key of KEYS) {
    const filePath = path.resolve(process.cwd(), 'public', 'audio', lang, `${key}.mp3`);
    if (fs.existsSync(filePath)) present++;
  }
  const missing = KEYS.length - present;
  const pct = Math.round((present / KEYS.length) * 100);
  console.log(`${lang.padEnd(4)} | ${String(present).padEnd(7)} | ${String(missing).padEnd(7)} | ${pct}%`);
}
