import i18n, { type LangCode } from './i18n';

export type AudioStatus = 'idle' | 'playing' | 'paused';
export type AudioSource = 'mp3' | 'speechSynthesis' | 'muted' | 'coming_soon' | null;

export interface AudioControllerState {
  status: AudioStatus;
  activeId: string | null;
  activeText: string;
  notice: string;
  transcript: string;
  source: AudioSource;
}

export interface PlayAudioResult {
  played: boolean;
  source: Exclude<AudioSource, null>;
  notice?: string;
  transcript?: string;
}

let currentAudio: HTMLAudioElement | null = null;
let currentUtterance: SpeechSynthesisUtterance | null = null;
let playGeneration = 0;

let state: AudioControllerState = {
  status: 'idle',
  activeId: null,
  activeText: '',
  notice: '',
  transcript: '',
  source: null,
};

const listeners = new Set<() => void>();

function emitState(patch: Partial<AudioControllerState>): void {
  state = { ...state, ...patch };
  listeners.forEach((l) => {
    try {
      l();
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeAudioState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAudioStateSnapshot(): AudioControllerState {
  return state;
}

export function hapticSuccess(): void {
  try {
    navigator.vibrate?.(25);
  } catch {
    // ignore
  }
}

export function hapticError(): void {
  try {
    navigator.vibrate?.([80, 40, 80]);
  } catch {
    // ignore
  }
}

function clearMediaHandles(): void {
  try {
    if (currentAudio) {
      currentAudio.onplay = null;
      currentAudio.onpause = null;
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
  } catch {
    // ignore
  }
  try {
    if (currentUtterance) {
      currentUtterance.onstart = null;
      currentUtterance.onpause = null;
      currentUtterance.onresume = null;
      currentUtterance.onend = null;
      currentUtterance.onerror = null;
      currentUtterance = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function stopAllAudio(): void {
  playGeneration += 1;
  clearMediaHandles();
  emitState({
    status: 'idle',
    activeId: null,
    activeText: '',
    notice: '',
    transcript: '',
    source: null,
  });
}

export function pauseAudio(): void {
  if (state.status !== 'playing') return;
  try {
    if (currentAudio && !currentAudio.paused) {
      currentAudio.pause();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
    }
  } catch {
    // ignore
  }
  emitState({ status: 'paused' });
}

export function resumeAudio(): void {
  if (state.status !== 'paused') return;
  try {
    if (currentAudio && currentAudio.paused) {
      void currentAudio.play();
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore
  }
  emitState({ status: 'playing' });
}

async function getVoicesSafe(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return existing;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 200);
  });
}

function findStrictLanguageVoice(
  voices: SpeechSynthesisVoice[],
  lang: LangCode
): SpeechSynthesisVoice | undefined {
  const targetSubtag = lang.toLowerCase();
  return voices.find((v) => {
    const voiceSubtag = v.lang.toLowerCase().split(/[-_]/)[0];
    return voiceSubtag === targetSubtag;
  });
}

function speakWithUtterance(
  clipId: string,
  text: string,
  voice: SpeechSynthesisVoice,
  gen: number
): PlayAudioResult {
  const utter = new SpeechSynthesisUtterance(text);
  utter.voice = voice;
  utter.lang = voice.lang;
  utter.volume = 0.75;
  utter.rate = 0.95;

  currentUtterance = utter;
  emitState({
    status: 'playing',
    activeId: clipId,
    activeText: text,
    notice: '',
    transcript: text,
    source: 'speechSynthesis',
  });

  utter.onstart = () => {
    if (gen !== playGeneration) return;
    emitState({ status: 'playing', activeId: clipId });
  };
  utter.onpause = () => {
    if (gen !== playGeneration) return;
    emitState({ status: 'paused', activeId: clipId });
  };
  utter.onresume = () => {
    if (gen !== playGeneration) return;
    emitState({ status: 'playing', activeId: clipId });
  };
  utter.onend = () => {
    if (gen !== playGeneration) return;
    currentUtterance = null;
    emitState({
      status: 'idle',
      activeId: null,
      activeText: '',
      source: null,
    });
  };
  utter.onerror = () => {
    if (gen !== playGeneration) return;
    currentUtterance = null;
    emitState({
      status: 'idle',
      activeId: null,
      activeText: '',
      source: null,
    });
  };

  window.speechSynthesis.speak(utter);
  return { played: true, source: 'speechSynthesis', transcript: text };
}

function supportsServerTts(lang: LangCode): boolean {
  return lang === 'am' || lang === 'ti' || lang === 'om' || lang === 'en';
}

async function playWithServerTts(
  clipId: string,
  text: string,
  lang: LangCode,
  gen: number
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return false;
  }

  const clean = text.slice(0, 1450);
  const url = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(clean)}`;
  const audio = new Audio(url);
  audio.volume = 0.85;
  currentAudio = audio;

  emitState({
    status: 'playing',
    activeId: clipId,
    activeText: text,
    notice: '',
    transcript: text,
    source: 'mp3',
  });

  audio.onplay = () => {
    if (gen !== playGeneration) return;
    emitState({ status: 'playing', activeId: clipId });
  };

  audio.onpause = () => {
    if (gen !== playGeneration || audio.ended) return;
    emitState({ status: 'paused', activeId: clipId });
  };

  audio.onended = () => {
    if (gen !== playGeneration) return;
    currentAudio = null;
    emitState({
      status: 'idle',
      activeId: null,
      activeText: '',
      source: null,
    });
  };

  const playFailed = (): void => {
    if (gen !== playGeneration) return;
    currentAudio = null;
    emitState({
      status: 'idle',
      activeId: null,
      activeText: '',
      source: null,
    });
  };

  audio.onerror = playFailed;

  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      await playPromise;
    }
    return gen === playGeneration;
  } catch {
    if (gen === playGeneration && state.status === 'paused') {
      return true;
    }
    playFailed();
    return false;
  }
}

/**
 * Audio Policy:
 * 1. Never autoplays on Calendar disguise.
 * 2. Respects global Mute button.
 * 3. For Amharic ('am'), Tigrigna ('ti'), & Afaan Oromoo ('om'), uses server
 *    TTS (/api/tts) first so every browser speaks them clearly, with local
 *    speechSynthesis voice fallback when offline.
 * 4. For English ('en'), uses native speechSynthesis when loaded, else /api/tts.
 * 5. Never falls back to another language's voice; returns localized notice & transcript.
 */
export async function playAudioClip(
  audioKey: string,
  text: string,
  lang: LangCode,
  muted: boolean,
  id?: string
): Promise<PlayAudioResult> {
  const clipId = id ?? `${audioKey}::${text}`;
  const gen = ++playGeneration;
  clearMediaHandles();

  if (muted) {
    const notice = i18n.t('common.audioMutedNotice', { lng: lang });
    emitState({
      status: 'idle',
      activeId: null,
      activeText: '',
      notice,
      transcript: '',
      source: 'muted',
    });
    return { played: false, source: 'muted', notice };
  }

  hapticSuccess();

  if (typeof window === 'undefined') {
    return { played: false, source: 'coming_soon' };
  }

  // English uses local speechSynthesis synchronously when available
  if (lang === 'en' && 'speechSynthesis' in window) {
    const syncVoices = window.speechSynthesis.getVoices();
    const syncVoice = findStrictLanguageVoice(syncVoices, 'en');
    if (syncVoice) {
      return speakWithUtterance(clipId, text, syncVoice, gen);
    }
  }

  // Amharic, Tigrigna (and English without local OS voices) play via /api/tts MP3 stream
  if (supportsServerTts(lang)) {
    const playedServer = await playWithServerTts(clipId, text, lang, gen);
    if (playedServer) {
      return { played: true, source: 'mp3', transcript: text };
    }
    if (gen !== playGeneration) {
      return { played: false, source: 'coming_soon' };
    }
  }

  // Local device speechSynthesis strict-language check (never crosses languages)
  if ('speechSynthesis' in window) {
    const voices = await getVoicesSafe();
    if (gen !== playGeneration) {
      return { played: false, source: 'coming_soon' };
    }
    const matchedVoice = findStrictLanguageVoice(voices, lang);
    if (matchedVoice) {
      return speakWithUtterance(clipId, text, matchedVoice, gen);
    }
  }

  const noticeText = i18n.t('common.audioComingSoon', { lng: lang });
  emitState({
    status: 'idle',
    activeId: null,
    activeText: '',
    notice: noticeText,
    transcript: text,
    source: 'coming_soon',
  });
  return {
    played: false,
    source: 'coming_soon',
    notice: noticeText,
    transcript: text,
  };
}

export async function toggleReadAloud(
  id: string,
  audioKey: string,
  text: string,
  lang: LangCode,
  muted: boolean
): Promise<PlayAudioResult> {
  if (state.activeId === id && state.status === 'playing') {
    pauseAudio();
    return {
      played: true,
      source: state.source === 'mp3' ? 'mp3' : 'speechSynthesis',
      transcript: text,
    };
  }
  if (state.activeId === id && state.status === 'paused') {
    resumeAudio();
    return {
      played: true,
      source: state.source === 'mp3' ? 'mp3' : 'speechSynthesis',
      transcript: text,
    };
  }
  return playAudioClip(audioKey, text, lang, muted, id);
}
