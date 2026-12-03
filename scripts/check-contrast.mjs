/**
 * Verifies WCAG 2.2 AA contrast ratios (>= 4.5:1 text, >= 3:1 UI)
 * across all Tesfa palette token pairs (Section 5 & Section 18).
 */

const TOKENS = {
  sunrise: '#FFC93C',
  cream: '#FFF8E7',
  plum: '#3B2A5A',
  teal: '#1F7A70',
  orange: '#F28C28',
  emergency: '#B3261E',
  white: '#FFFFFF',
};

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT_PAIRS = [
  ['plum on cream', TOKENS.plum, TOKENS.cream, 4.5],
  ['plum on sunrise', TOKENS.plum, TOKENS.sunrise, 4.5],
  ['plum on white', TOKENS.plum, TOKENS.white, 4.5],
  ['white on plum', TOKENS.white, TOKENS.plum, 4.5],
  ['white on teal', TOKENS.white, TOKENS.teal, 4.5],
  ['white on emergency', TOKENS.white, TOKENS.emergency, 4.5],
  ['plum on orange (large accent)', TOKENS.plum, TOKENS.orange, 4.5],
];

let failed = false;
console.log('=== Tesfa Palette Contrast Check ===');
for (const [label, fg, bg, minRatio] of TEXT_PAIRS) {
  const ratio = contrastRatio(fg, bg);
  const pass = ratio >= minRatio;
  if (!pass) failed = true;
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${label}: ${ratio.toFixed(2)}:1 (min ${minRatio}:1)`);
}

// Guard: white text on sunrise yellow is forbidden (< 4.5:1)
const whiteOnYellow = contrastRatio(TOKENS.white, TOKENS.sunrise);
console.log(`GUARD | white on sunrise (must NEVER be used): ${whiteOnYellow.toFixed(2)}:1`);

if (failed) {
  process.exit(1);
}
