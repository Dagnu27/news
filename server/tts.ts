export type SupportedTtsLang = 'am' | 'ti' | 'om' | 'en';

const SUPPORTED_SET = new Set<string>(['am', 'ti', 'om', 'en']);
const MAX_CACHE_ENTRIES = 300;
const ttsCache = new Map<string, Buffer>();

export function isSupportedTtsLang(lang: string): lang is SupportedTtsLang {
  return SUPPORTED_SET.has(lang);
}

export function normalizeTextForTts(text: string): string {
  return text
    .replace(/(\d)፡(\d)/g, '$1:$2')
    .replace(/፡/g, ', ')
    .replace(/[«»“”"]/g, ' ')
    .replace(/[·|—–]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Ethiopic 7-order consonant rows: [a(1st), u(2nd), i(3rd), aa(4th), e(5th), 0(6th), o(7th)]
const GEEZ_ROWS: Record<string, readonly [string, string, string, string, string, string, string]> = {
  ch: ['ቸ', 'ቹ', 'ቺ', 'ቻ', 'ቼ', 'ች', 'ቾ'],
  dh: ['ደ', 'ዱ', 'ዲ', 'ዳ', 'ዴ', 'ድ', 'ዶ'],
  ny: ['ኘ', 'ኙ', 'ኚ', 'ኛ', 'ኜ', 'ኝ', 'ኞ'],
  ph: ['ጰ', 'ጱ', 'ጲ', 'ጳ', 'ጴ', 'ጵ', 'ጶ'],
  sh: ['ሸ', 'ሹ', 'ሺ', 'ሻ', 'ሼ', 'ሽ', 'ሾ'],
  b: ['በ', 'ቡ', 'ቢ', 'ባ', 'ቤ', 'ብ', 'ቦ'],
  c: ['ጨ', 'ጩ', 'ጪ', 'ጫ', 'ጬ', 'ጭ', 'ጮ'],
  d: ['ደ', 'ዱ', 'ዲ', 'ዳ', 'ዴ', 'ድ', 'ዶ'],
  f: ['ፈ', 'ፉ', 'ፊ', 'ፋ', 'ፌ', 'ፍ', 'ፎ'],
  g: ['ገ', 'ጉ', 'ጊ', 'ጋ', 'ጌ', 'ግ', 'ጎ'],
  h: ['ሀ', 'ሁ', 'ሂ', 'ሃ', 'ሄ', 'ህ', 'ሆ'],
  j: ['ጀ', 'ጁ', 'ጂ', 'ጃ', 'ጄ', 'ጅ', 'ጆ'],
  k: ['ከ', 'ኩ', 'ኪ', 'ካ', 'ኬ', 'ክ', 'ኮ'],
  l: ['ለ', 'ሉ', 'ሊ', 'ላ', 'ሌ', 'ል', 'ሎ'],
  m: ['መ', 'ሙ', 'ሚ', 'ማ', 'ሜ', 'ም', 'ሞ'],
  n: ['ነ', 'ኑ', 'ኒ', 'ና', 'ኔ', 'ን', 'ኖ'],
  p: ['ፐ', 'ፑ', 'ፒ', 'ፓ', 'ፔ', 'ፕ', 'ፖ'],
  q: ['ቀ', 'ቁ', 'ቂ', 'ቃ', 'ቄ', 'ቅ', 'ቆ'],
  r: ['ረ', 'ሩ', 'ሪ', 'ራ', 'ሬ', 'ር', 'ሮ'],
  s: ['ሰ', 'ሱ', 'ሲ', 'ሳ', 'ሴ', 'ስ', 'ሶ'],
  t: ['ተ', 'ቱ', 'ቲ', 'ታ', 'ቴ', 'ት', 'ቶ'],
  v: ['ቨ', 'ቩ', 'ቪ', 'ቫ', 'ቬ', 'ቭ', 'ቮ'],
  w: ['ወ', 'ዉ', 'ዊ', 'ዋ', 'ዌ', 'ው', 'ዎ'],
  x: ['ጠ', 'ጡ', 'ጢ', 'ጣ', 'ጤ', 'ጥ', 'ጦ'],
  y: ['የ', 'ዩ', 'ዪ', 'ያ', 'ዬ', 'ይ', 'ዮ'],
  z: ['ዘ', 'ዙ', 'ዚ', 'ዛ', 'ዜ', 'ዝ', 'ዞ'],
  "'": ['አ', 'ኡ', 'ኢ', 'ኣ', 'ኤ', 'እ', 'ኦ'],
};

const OROMO_CONSONANT_KEYS = [
  'ch',
  'dh',
  'ny',
  'ph',
  'sh',
  'b',
  'c',
  'd',
  'f',
  'g',
  'h',
  'j',
  'k',
  'l',
  'm',
  'n',
  'p',
  'q',
  'r',
  's',
  't',
  'v',
  'w',
  'x',
  'y',
  'z',
] as const;

const VOWEL_TO_ORDER: Record<string, number> = {
  // Oromo has no Amharic 1st-order 'ä' vowel: both short 'a' and long 'aa' are open /a/ (4th order).
  a: 3,
  u: 1,
  i: 2,
  e: 4,
  o: 6,
};

const OROMO_ONES = [
  'duwwaa',
  'tokko',
  'lama',
  'sadii',
  'afur',
  'shan',
  'jaha',
  'torba',
  'saddeet',
  'sagal',
] as const;

const OROMO_TENS = [
  '',
  'kudhan',
  'digdama',
  'soddoma',
  'afurtama',
  'shantama',
  'jaatama',
  'torbaatama',
  'saddeettama',
  'sagaltama',
] as const;

const OROMO_TENS_COMB = [
  '',
  'kudha',
  'digdamii',
  'soddomii',
  'afurtamii',
  'shantamii',
  'jaatamii',
  'torbaatamii',
  'saddeettamii',
  'sagaltamii',
] as const;

function numberToOromoWords(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 10) return OROMO_ONES[n];
  if (n === 10) return 'kudhan';
  if (n < 20) return `kudha ${OROMO_ONES[n - 10]}`;
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? OROMO_TENS[t] : `${OROMO_TENS_COMB[t]} ${OROMO_ONES[u]}`;
  }
  if (n < 1000) {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    const hWord = `dhibba ${OROMO_ONES[h]}`;
    return rem === 0 ? hWord : `${hWord} fi ${numberToOromoWords(rem)}`;
  }
  if (n < 1_000_000) {
    const k = Math.floor(n / 1000);
    const rem = n % 1000;
    const kWord = `kuma ${numberToOromoWords(k)}`;
    return rem === 0 ? kWord : `${kWord} fi ${numberToOromoWords(rem)}`;
  }
  return digitsToOromoWords(String(n));
}

function digitsToOromoWords(digits: string): string {
  return digits
    .split('')
    .map((d) => (d === '0' ? 'zeeroo' : OROMO_ONES[Number(d)]))
    .join(' ');
}

function ordinalToOromoWords(n: number): string {
  const specials: Record<number, string> = {
    1: 'tokkoffaa',
    2: 'lammaffaa',
    3: 'sadaffaa',
    4: 'arfaffaa',
    5: 'shanaffaa',
    6: 'jahaffaa',
    7: 'torbaffaa',
    8: 'saddeettaffaa',
    9: 'saglaffaa',
    10: 'kurnaffaa',
  };
  if (specials[n]) return specials[n];
  return `${numberToOromoWords(n)}ffaa`;
}

function convertOromoNumbersToWords(text: string): string {
  return text
    // USSD shortcode *111#
    .replace(/\*(\d+)#/g, (_m, d: string) => `urjii ${digitsToOromoWords(d)} cufaa`)
    // 24/7 availability
    .replace(/\b24\/7\b/g, "sa'aatii digdamii afur, torban guutuu")
    // Ordinals like 1ffaa, 2ffaa
    .replace(/\b(\d+)ffaa\b/gi, (_m, d: string) => ordinalToOromoWords(Number(d)))
    // Times like 09:30, 11:00, 14:00
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_m, hh: string, mm: string) => {
      const hNum = Number(hh);
      const mNum = Number(mm);
      if (mNum === 0) return numberToOromoWords(hNum);
      return `${numberToOromoWords(hNum)} fi ${numberToOromoWords(mNum)}`;
    })
    // Phone / hotline numbers (+251..., 7711, 991)
    .replace(/\+\d[\d\s-]{6,}/g, (m) => digitsToOromoWords(m.replace(/\D/g, '')))
    .replace(/\b(7711|991|111)\b/g, (m) => digitsToOromoWords(m))
    // Alphanumeric case code digits like TF-2026-101
    .replace(/\bTF-(\d+)-(\d+)\b/g, (_m, a: string, b: string) => {
      return `ti ef, ${digitsToOromoWords(a)}, ${digitsToOromoWords(b)}`;
    })
    // Slash-separated numbers like 1321/2024
    .replace(/\b(\d+)\/(\d+)\b/g, (_m, a: string, b: string) => {
      return `${numberToOromoWords(Number(a))} bara ${numberToOromoWords(Number(b))}`;
    })
    // Any remaining standalone or attached integers (ensures Amharic TTS never reads digits in Amharic)
    .replace(/\d+/g, (d) => {
      if (d.length > 5) return digitsToOromoWords(d);
      return numberToOromoWords(Number(d));
    });
}

function transliterateOromoWord(word: string): string {
  const lower = word.toLowerCase().replace(/[’`]/g, "'");
  if (lower === 'ykn') return transliterateOromoWord('yookiin');
  if (lower === 'fkn') return transliterateOromoWord('fakkeenyaaf');

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];

    // Glottal stop (hudhaa) between/before vowels/consonants
    if (ch === "'") {
      if (i === 0 || i === lower.length - 1) {
        i += 1;
        continue;
      }
      const next = lower[i + 1];
      if (next && next in VOWEL_TO_ORDER) {
        const order = next === 'a' ? 0 : VOWEL_TO_ORDER[next];
        out += GEEZ_ROWS["'"][order];
        i += next === lower[i + 2] ? 3 : 2;
      } else {
        out += GEEZ_ROWS["'"][5];
        i += 1;
      }
      continue;
    }

    // Standalone/initial vowel
    if (ch in VOWEL_TO_ORDER) {
      const order = ch === 'a' ? 0 : VOWEL_TO_ORDER[ch];
      out += GEEZ_ROWS["'"][order];
      i += lower[i + 1] === ch ? 2 : 1;
      continue;
    }

    // Match longest consonant (digraphs first)
    let matchedKey: string | null = null;
    for (const key of OROMO_CONSONANT_KEYS) {
      if (lower.startsWith(key, i)) {
        matchedKey = key;
        break;
      }
    }

    if (!matchedKey) {
      out += ch;
      i += 1;
      continue;
    }

    i += matchedKey.length;

    // Collapse geminate consonants (e.g. "tt", "kk", "dhdh") to avoid false epenthetic vowels
    while (lower.startsWith(matchedKey, i)) {
      i += matchedKey.length;
    }

    const vowel = lower[i];
    if (vowel && vowel in VOWEL_TO_ORDER) {
      const isDoubleVowel = lower[i + 1] === vowel;
      const order = VOWEL_TO_ORDER[vowel];
      out += GEEZ_ROWS[matchedKey][order];
      i += isDoubleVowel ? 2 : 1;
    } else {
      out += GEEZ_ROWS[matchedKey][5];
    }
  }

  return out;
}

/**
 * Converts Afaan Oromoo (Qubee) text into pure Oromo-phonetic Ge'ez Fidel
 * (converting all numbers/times/codes to Oromo words and mapping 'a' to
 * open 4th-order /a/ instead of Amharic 'ä') so speech output stays 100% Oromo.
 */
export function transliterateOromoToGeez(text: string): string {
  const withOromoNumbers = convertOromoNumbersToWords(normalizeTextForTts(text))
    .replace(/\bUSSD\b/g, 'yu es es di')
    .replace(/\bSMS\b/g, 'es em es')
    .replace(/\bPIN\b/g, 'pi ay en')
    .replace(/\bTF\b/g, 'ti ef');

  return withOromoNumbers
    .replace(/[A-Za-z][A-Za-z'’]*/g, (token) => transliterateOromoWord(token))
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitTextIntoTtsChunks(text: string, maxLen = 160): string[] {
  const clean = normalizeTextForTts(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  let remaining = clean;

  while (remaining.length > maxLen) {
    const windowStr = remaining.slice(0, maxLen + 1);
    let splitIdx = -1;

    for (const sep of ['።', '.', '!', '?', '፣', ',', ';']) {
      const idx = windowStr.lastIndexOf(sep);
      if (idx > Math.floor(maxLen * 0.35)) {
        splitIdx = Math.max(splitIdx, idx + 1);
      }
    }

    if (splitIdx === -1) {
      const spaceIdx = windowStr.lastIndexOf(' ');
      if (spaceIdx > 0) {
        splitIdx = spaceIdx;
      } else {
        splitIdx = maxLen;
      }
    }

    const piece = remaining.slice(0, splitIdx).trim();
    if (piece) chunks.push(piece);
    remaining = remaining.slice(splitIdx).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }
  return chunks;
}

function getUpstreamLanguageCode(lang: SupportedTtsLang): string {
  // Amharic, Tigrigna, and Qubee-transliterated Afaan Oromoo share the
  // Ethiopian Ge'ez Fidel syllabary and ejective phonology; using 'am'
  // pronounces all three Ethiopian languages natively.
  if (lang === 'ti' || lang === 'om') return 'am';
  return lang;
}

async function fetchTtsChunk(chunk: string, tl: string): Promise<Buffer> {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
    tl
  )}&q=${encodeURIComponent(chunk)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      Referer: 'https://translate.google.com/',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`TTS upstream failed with HTTP ${res.status}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('audio')) {
    throw new Error(`Unexpected TTS content-type: ${contentType}`);
  }
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

export async function synthesizeTtsAudio(
  rawText: string,
  lang: SupportedTtsLang
): Promise<Buffer> {
  const normalized = normalizeTextForTts(rawText);
  if (!normalized) {
    throw new Error('Empty TTS text');
  }

  const cacheKey = `${lang}:${normalized}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const tl = getUpstreamLanguageCode(lang);
  const spokenText = lang === 'om' ? transliterateOromoToGeez(normalized) : normalized;
  const chunks = splitTextIntoTtsChunks(spokenText, 160);
  const buffers = await Promise.all(chunks.map((chunk) => fetchTtsChunk(chunk, tl)));
  const combined = Buffer.concat(buffers);

  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(cacheKey, combined);

  return combined;
}
