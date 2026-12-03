import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import App from './App';
import {
  computeInsightsTable,
  createReportInStore,
  hashPinScrypt,
  hmacPhone,
  resetDemoStore,
  verifyPinScrypt,
} from '../server/store';
import {
  createInitialUssdSession,
  handleSmsFallbackKeyword,
  processUssdInput,
  USSD_MAX_CHARS,
} from '../server/ussd';
import { resources } from './lib/i18n';
import {
  getAudioStateSnapshot,
  pauseAudio,
  resumeAudio,
  stopAllAudio,
  toggleReadAloud,
} from './lib/audio';
import {
  isSupportedTtsLang,
  normalizeTextForTts,
  splitTextIntoTtsChunks,
  transliterateOromoToGeez,
} from '../server/tts';

describe('Tesfa P0 Backend, scrypt, USSD *111#, and Anonymity', () => {
  beforeEach(() => {
    resetDemoStore();
  });

  it('hashes and verifies 4-digit PINs with Node scrypt', () => {
    const { hash, salt } = hashPinScrypt('2468');
    expect(verifyPinScrypt('2468', salt, hash)).toBe(true);
    expect(verifyPinScrypt('9999', salt, hash)).toBe(false);
  });

  it('never stores raw phone numbers and suppresses insights < 5 as "<5"', () => {
    const h = hmacPhone('+251 911 223 344');
    expect(h).not.toContain('911223344');
    expect(h).toHaveLength(64);

    const insights = computeInsightsTable();
    const amhara = insights.find((i) => i.region === 'Amhara');
    expect(amhara?.displayCount).toBe('<5');

    const addis = insights.find(
      (i) => i.region === 'Addis Ababa' && i.incidentType === 'physical'
    );
    expect(Number(addis?.displayCount)).toBeGreaterThanOrEqual(5);
  });

  it('processes USSD *111# within 160 chars, handles 90s timeout and creates report in shared store', () => {
    const startMs = 1_700_000_000_000;
    const s0 = createInitialUssdSession('u-1', 'hmac-1', startMs);
    const r0 = processUssdInput(s0, '*111#', {
      onCreateReport: (inp) => ({ caseCode: createReportInStore(inp).caseCode }),
      onStartCheckin: () => {},
      onUrgentCheckin: () => {},
    }, startMs + 1000);
    expect(r0.action).toBe('CON');
    expect(r0.message.length).toBeLessThanOrEqual(USSD_MAX_CHARS);

    // Timeout after 91 seconds
    const rExpired = processUssdInput(r0.session, '4', {
      onCreateReport: () => ({ caseCode: 'X' }),
      onStartCheckin: () => {},
      onUrgentCheckin: () => {},
    }, startMs + 95_000);
    expect(rExpired.action).toBe('END');
    expect(rExpired.message).toMatch(/90s/i);

    expect(handleSmsFallbackKeyword('HELP')).toContain('7711');
    expect(handleSmsFallbackKeyword('SAFE')).toMatch(/safe/i);
  });
});

describe('Global Single-Language Localization & Audio Isolation', () => {
  it('contains zero mixed-language placeholders or Mama’s Kitchen leaks across en, am, om, ti', () => {
    for (const [lang, bundle] of Object.entries(resources)) {
      const serialized = JSON.stringify(bundle);
      expect(serialized, `Language ${lang} leaked review marker`).not.toContain(
        'needs native-speaker review'
      );
      expect(serialized, `Language ${lang} mixed brand string`).not.toContain(
        'Tesfa / ተስፋ'
      );
      expect(serialized, `Language ${lang} leaked Mama's Kitchen`).not.toMatch(
        /mama'?s kitchen/i
      );
    }
  });

  it('provides localized calendar events, months, weekdays, and Read Aloud controls in every language', () => {
    for (const [lang, bundle] of Object.entries(resources)) {
      const cal = bundle.translation.calendar;
      const common = bundle.translation.common;
      expect(cal.months, `Missing 12 months in ${lang}`).toHaveLength(12);
      expect(cal.weekdaysShort, `Missing 7 weekdays in ${lang}`).toHaveLength(7);
      expect(Object.keys(cal.presetEvents)).toHaveLength(6);
      expect(Object.keys(cal.presetTasks)).toHaveLength(4);
      expect(common.readAloud.length).toBeGreaterThan(0);
      expect(common.pause.length).toBeGreaterThan(0);
      expect(common.resume.length).toBeGreaterThan(0);
      expect(common.stop.length).toBeGreaterThan(0);
      expect(common.readingNow.length).toBeGreaterThan(0);

      if (lang === 'en') {
        expect(bundle.translation.app.calendarTitle).toBe('Calendar');
      } else if (lang === 'am' || lang === 'ti') {
        expect(bundle.translation.app.calendarTitle).not.toMatch(/[A-Za-z]/);
        expect(bundle.translation.home.title).not.toMatch(/[A-Za-z]/);
        expect(common.readAloud).not.toMatch(/[A-Za-z]/);
        expect(common.pause).not.toMatch(/[A-Za-z]/);
        expect(common.stop).not.toMatch(/[A-Za-z]/);
      }
    }
  });

  it('toggles play/pause/resume/stop cleanly and enforces strict language TTS matching', async () => {
    const speakCalls: unknown[] = [];
    const origSpeech = (window as unknown as { speechSynthesis?: unknown }).speechSynthesis;
    const origUtterance = (globalThis as unknown as { SpeechSynthesisUtterance?: unknown })
      .SpeechSynthesisUtterance;
    const origAudio = (globalThis as unknown as { Audio?: unknown }).Audio;

    class MockUtterance {
      text: string;
      voice: unknown = null;
      lang = '';
      volume = 1;
      rate = 1;
      onstart: (() => void) | null = null;
      onpause: (() => void) | null = null;
      onresume: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    const audioUrls: string[] = [];
    let shouldFailAudio = false;
    class MockAudio {
      src: string;
      volume = 1;
      paused = true;
      ended = false;
      currentTime = 0;
      onplay: (() => void) | null = null;
      onpause: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        this.src = url;
        audioUrls.push(url);
      }
      play() {
        if (shouldFailAudio) {
          return Promise.reject(new Error('Audio unavailable'));
        }
        this.paused = false;
        this.onplay?.();
        return Promise.resolve();
      }
      pause() {
        this.paused = true;
        this.onpause?.();
      }
    }

    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
      MockUtterance;
    (globalThis as unknown as { Audio: unknown }).Audio = MockAudio;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [{ lang: 'en-US', name: 'English US' }],
        speak: (u: unknown) => speakCalls.push(u),
        cancel: () => {},
        pause: () => {},
        resume: () => {},
        addEventListener: () => {},
      },
    });

    try {
      stopAllAudio();
      expect(getAudioStateSnapshot().status).toBe('idle');

      // English text with matching en-US voice starts playing
      const resPlay = await toggleReadAloud('clip-1', 'home_title', 'You are safe', 'en', false);
      expect(resPlay.played).toBe(true);
      expect(resPlay.source).toBe('speechSynthesis');
      expect(speakCalls).toHaveLength(1);
      expect(getAudioStateSnapshot().status).toBe('playing');
      expect(getAudioStateSnapshot().activeId).toBe('clip-1');

      // Tapping same active clip pauses, then resumes
      await toggleReadAloud('clip-1', 'home_title', 'You are safe', 'en', false);
      expect(getAudioStateSnapshot().status).toBe('paused');

      resumeAudio();
      expect(getAudioStateSnapshot().status).toBe('playing');

      pauseAudio();
      expect(getAudioStateSnapshot().status).toBe('paused');

      stopAllAudio();
      expect(getAudioStateSnapshot().status).toBe('idle');
      expect(getAudioStateSnapshot().activeId).toBeNull();

      // Amharic uses /api/tts?lang=am&... and supports Pause/Resume/Stop
      const resAm = await toggleReadAloud('clip-am', 'home_title', 'ሰላም', 'am', false);
      expect(resAm.played).toBe(true);
      expect(resAm.source).toBe('mp3');
      expect(audioUrls[0]).toContain('/api/tts?lang=am&');
      expect(getAudioStateSnapshot().status).toBe('playing');
      await toggleReadAloud('clip-am', 'home_title', 'ሰላም', 'am', false);
      expect(getAudioStateSnapshot().status).toBe('paused');
      await toggleReadAloud('clip-am', 'home_title', 'ሰላም', 'am', false);
      expect(getAudioStateSnapshot().status).toBe('playing');
      stopAllAudio();

      // Tigrigna uses /api/tts?lang=ti&... and supports playback
      const resTi = await toggleReadAloud('clip-ti', 'home_title', 'ዓውደ ኣዋርሕ', 'ti', false);
      expect(resTi.played).toBe(true);
      expect(resTi.source).toBe('mp3');
      expect(audioUrls[1]).toContain('/api/tts?lang=ti&');
      stopAllAudio();

      // Afaan Oromoo uses /api/tts?lang=om&... and supports Pause/Resume/Stop
      const resOm = await toggleReadAloud('clip-om', 'home_title', 'Kophaa kee miti.', 'om', false);
      expect(resOm.played).toBe(true);
      expect(resOm.source).toBe('mp3');
      expect(audioUrls[2]).toContain('/api/tts?lang=om&');
      expect(getAudioStateSnapshot().status).toBe('playing');
      await toggleReadAloud('clip-om', 'home_title', 'Kophaa kee miti.', 'om', false);
      expect(getAudioStateSnapshot().status).toBe('paused');
      await toggleReadAloud('clip-om', 'home_title', 'Kophaa kee miti.', 'om', false);
      expect(getAudioStateSnapshot().status).toBe('playing');
      stopAllAudio();

      // Offline strict language isolation: Amharic and Oromo must NOT fall back to en-US voice
      shouldFailAudio = true;
      const resAmOffline = await toggleReadAloud('clip-2', 'home_title', 'ሰላም', 'am', false);
      expect(resAmOffline.played).toBe(false);
      expect(resAmOffline.source).toBe('coming_soon');
      const resOmOffline = await toggleReadAloud('clip-om-off', 'home_title', 'Kaaleendarii', 'om', false);
      expect(resOmOffline.played).toBe(false);
      expect(resOmOffline.source).toBe('coming_soon');
      expect(speakCalls).toHaveLength(1);

      // Muted blocks playback
      const resMuted = await toggleReadAloud('clip-3', 'home_title', 'Hello', 'en', true);
      expect(resMuted.played).toBe(false);
      expect(resMuted.source).toBe('muted');
    } finally {
      stopAllAudio();
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: origSpeech,
      });
      (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
        origUtterance;
      (globalThis as unknown as { Audio: unknown }).Audio = origAudio;
    }
  });

  it('normalizes, transliterates Afaan Oromoo, and chunks strings for /api/tts', () => {
    expect(isSupportedTtsLang('am')).toBe(true);
    expect(isSupportedTtsLang('ti')).toBe(true);
    expect(isSupportedTtsLang('om')).toBe(true);
    expect(isSupportedTtsLang('en')).toBe(true);

    expect(normalizeTextForTts('«ሰላም» — ሰዓት 11፡00')).toBe('ሰላም , ሰዓት 11:00');
    const longTi =
      'በይንኺ ኣይኮንክን። ኩሉ ነጻን ኣብ ትሕቲ ቁጽጽርክን እዩ። ናይ ግሊ መስኮት እንተዘይተጠቒምኪ ታሪኽ መርበብ ኣይሕባእን። ኣብ ዝኾነ ግዜ ውጻእ ብምጥዋቕ ብቕጽበት ክትወጽኢ ትኽእሊ። ጸብጻብ ብምጥዋቕ ጥራይ እዩ።';
    const chunks = splitTextIntoTtsChunks(longTi, 100);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(100);
    }

    // Oromo Qubee -> pure Oromo-phonetic Ge'ez Fidel (open /a/ vowel, Oromo numbers/times/ordinals/codes, zero digits)
    expect(transliterateOromoToGeez('Kaaleendarii')).toBe('ካሌንዳሪ');
    expect(transliterateOromoToGeez('Afaan Oromoo')).toBe('አፋን ኦሮሞ');
    expect(transliterateOromoToGeez('Deebi’i')).toBe('ዴቢኢ');
    expect(transliterateOromoToGeez('Kophaa kee miti.')).toBe('ኮጳ ኬ ሚቲ.');
    expect(transliterateOromoToGeez('Xumurameera')).toBe('ጡሙራሜራ');
    expect(transliterateOromoToGeez('Qindaa’ina')).toBe('ቂንዳኢና');
    expect(transliterateOromoToGeez('Sadarkaa 1ffaa')).toBe('ሳዳርካ ቶኮፋ');
    expect(transliterateOromoToGeez('Walga’ii Garee ykn SMS 7711')).not.toMatch(/\d/);
    expect(transliterateOromoToGeez('Walga’ii Garee ykn SMS 7711')).toBe(
      'ዋልጋኢ ጋሬ ዮኪን ኤስ ኤም ኤስ ቶርባ ቶርባ ቶኮ ቶኮ'
    );
    expect(transliterateOromoToGeez('sa’aatii 72 keessatti')).toBe(
      'ሳአቲ ቶርባታሚ ላማ ኬሳቲ'
    );
    expect(transliterateOromoToGeez('TF-2026-101')).toBe(
      'ቲ ኤፍ, ላማ ዜሮ ላማ ጃሃ, ቶኮ ዜሮ ቶኮ'
    );
  });
});

describe('UI Render & Navigation Smoke Test', () => {
  afterEach(() => {
    cleanup();
    stopAllAudio();
  });

  it('renders Calendar and unlocks into Tesfa screens without runtime errors', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      ({
        ok: true,
        json: async () => ({ services: [], referrals: [], outbox: [] }),
      }) as Response) as typeof fetch;

    try {
      render(React.createElement(App));
      expect(screen.getByRole('heading', { name: 'Calendar' })).toBeTruthy();

      // Unlock sequence: work -> errands -> personal -> work
      fireEvent.click(screen.getByTestId('calendar-cat-work'));
      fireEvent.click(screen.getByTestId('calendar-cat-errands'));
      fireEvent.click(screen.getByTestId('calendar-cat-personal'));
      fireEvent.click(screen.getByTestId('calendar-cat-work'));

      await waitFor(() => {
        expect(screen.getByTestId('onboarding-skip-all')).toBeTruthy();
      });

      fireEvent.click(screen.getByTestId('onboarding-skip-all'));
      await waitFor(() => {
        expect(screen.getByTestId('home-tile-help_now')).toBeTruthy();
      });

      fireEvent.click(screen.getByTestId('home-tile-report'));
      await waitFor(() => {
        expect(screen.getByTestId('incident-physical')).toBeTruthy();
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

