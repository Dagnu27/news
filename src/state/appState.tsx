import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import i18n, { type LangCode } from '@/lib/i18n';
import { stopAllAudio } from '@/lib/audio';

export type AppScreen =
  | 'disguise'
  | 'decoy'
  | 'onboarding'
  | 'home'
  | 'help_now'
  | 'report'
  | 'status'
  | 'near_me'
  | 'lawyer'
  | 'money'
  | 'checkin'
  | 'safety_plan'
  | 'privacy'
  | 'legal_status'
  | 'settings'
  | 'roadmap';

export type TextSize = 's' | 'm' | 'l' | 'xl';

// Neutral localStorage keys (preferences & SHA-256 unlock hashes only — zero survivor data)
const LS_LANG = 'mk_pref_lang';
const LS_SIZE = 'mk_pref_size';
const LS_HC = 'mk_pref_hc';
const LS_SEQ = 'mk_seq_a';
const LS_DURESS = 'mk_seq_b';

// Default SHA-256 hashes computed dynamically for demo defaults:
// unlock: "work,errands,personal,work" | word: "enat" | duress: "errands,errands,work"
export const DEFAULT_TAP_SEQUENCE = ['work', 'errands', 'personal', 'work'];
export const DEFAULT_DURESS_SEQUENCE = ['errands', 'errands', 'work'];
export const DEFAULT_SEARCH_SECRET = 'enat';

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface AppContextValue {
  screen: AppScreen;
  setScreen: (s: AppScreen) => void;
  hasOnboarded: boolean;
  completeOnboarding: () => void;
  language: LangCode;
  setLanguage: (l: LangCode) => void;
  textSize: TextSize;
  setTextSize: (s: TextSize) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  muted: boolean;
  setMuted: (v: boolean) => void;
  audioFirstMode: boolean;
  setAudioFirstMode: (v: boolean) => void;
  audioStatusNotice: string;
  setAudioStatusNotice: (msg: string) => void;
  headphonesPrompted: boolean;
  dismissHeadphonesPrompt: () => void;
  trustedPerson: string;
  setTrustedPerson: (name: string) => void;
  unlockHash: string;
  duressHash: string;
  demoMode: boolean;
  guideOpen: boolean;
  setGuideOpen: (v: boolean) => void;
  lastCaseCode: string;
  setLastCaseCode: (c: string) => void;
  safetyPlanChecked: Record<string, boolean>;
  toggleSafetyPlanItem: (id: string) => void;
  quickExit: () => void;
  deleteEverything: () => void;
  touchActivity: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function safeGetLs(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetLs(key: string, val: string): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, val);
  } catch {
    // ignore
  }
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [screen, setScreen] = useState<AppScreen>('disguise');
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [language, setLangState] = useState<LangCode>(
    () => (safeGetLs(LS_LANG) as LangCode) || 'en'
  );
  const [textSize, setTextSizeState] = useState<TextSize>(
    () => (safeGetLs(LS_SIZE) as TextSize) || 'm'
  );
  const [highContrast, setHcState] = useState(() => safeGetLs(LS_HC) === '1');
  const [muted, setMuted] = useState(false);
  const [audioFirstMode, setAudioFirstMode] = useState(false);
  const [audioStatusNotice, setAudioStatusNotice] = useState('');
  const [headphonesPrompted, setHeadphonesPrompted] = useState(false);
  const [trustedPerson, setTrustedPerson] = useState('');
  const [unlockHash, setUnlockHash] = useState(() => safeGetLs(LS_SEQ) || '');
  const [duressHash, setDuressHash] = useState(() => safeGetLs(LS_DURESS) || '');
  const [guideOpen, setGuideOpen] = useState(false);
  const [lastCaseCode, setLastCaseCode] = useState('');
  const [safetyPlanChecked, setSafetyPlanChecked] = useState<Record<string, boolean>>({});
  const lastActivityRef = useRef<number>(Date.now());

  const [demoMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isDemoPath = window.location.pathname.startsWith('/demo');
    const hasParam = new URLSearchParams(window.location.search).get('demo') === '1';
    if (isDemoPath || hasParam) {
      try {
        window.sessionStorage.setItem('mk_demo_mode', '1');
      } catch {
        // ignore
      }
      return true;
    }
    try {
      return window.sessionStorage.getItem('mk_demo_mode') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    void i18n.changeLanguage(language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const setLanguage = (l: LangCode) => {
    stopAllAudio();
    setAudioStatusNotice('');
    setLangState(l);
    safeSetLs(LS_LANG, l);
    void i18n.changeLanguage(l);
  };

  const setTextSize = (s: TextSize) => {
    setTextSizeState(s);
    safeSetLs(LS_SIZE, s);
  };

  const setHighContrast = (v: boolean) => {
    setHcState(v);
    safeSetLs(LS_HC, v ? '1' : '0');
  };

  const touchActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  const quickExit = useCallback(() => {
    stopAllAudio();
    setTrustedPerson('');
    setLastCaseCode('');
    setSafetyPlanChecked({});
    setHasOnboarded(false);
    setAudioFirstMode(false);
    setScreen('disguise');
    if (typeof window !== 'undefined') {
      const target = demoMode ? '/?demo=1' : '/';
      window.location.replace(target);
    }
  }, [demoMode]);

  const deleteEverything = () => {
    stopAllAudio();
    try {
      window.localStorage.removeItem(LS_SEQ);
      window.localStorage.removeItem(LS_DURESS);
      window.sessionStorage.clear();
    } catch {
      // ignore
    }
    setUnlockHash('');
    setDuressHash('');
    setTrustedPerson('');
    setLastCaseCode('');
    setSafetyPlanChecked({});
    setHasOnboarded(false);
    setScreen('disguise');
  };

  // Global Esc Quick Exit & 60s inactivity auto-lock when unlocked
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && screen !== 'disguise' && screen !== 'decoy') {
        quickExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, quickExit]);

  useEffect(() => {
    if (screen === 'disguise' || screen === 'decoy') return;
    lastActivityRef.current = Date.now();
    const onAct = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', onAct, { passive: true });
    window.addEventListener('keydown', onAct);
    const id = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current > 60_000) {
        stopAllAudio();
        setScreen('disguise');
      }
    }, 5000);
    return () => {
      window.removeEventListener('pointerdown', onAct);
      window.removeEventListener('keydown', onAct);
      window.clearInterval(id);
    };
  }, [screen]);

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        hasOnboarded,
        completeOnboarding: () => {
          setHasOnboarded(true);
          setScreen('home');
        },
        language,
        setLanguage,
        textSize,
        setTextSize,
        highContrast,
        setHighContrast,
        muted,
        setMuted: (v) => {
          if (v) stopAllAudio();
          setMuted(v);
        },
        audioFirstMode,
        setAudioFirstMode,
        audioStatusNotice,
        setAudioStatusNotice,
        headphonesPrompted,
        dismissHeadphonesPrompt: () => setHeadphonesPrompted(true),
        trustedPerson,
        setTrustedPerson,
        unlockHash,
        duressHash,
        demoMode,
        guideOpen,
        setGuideOpen,
        lastCaseCode,
        setLastCaseCode,
        safetyPlanChecked,
        toggleSafetyPlanItem: (id) =>
          setSafetyPlanChecked((prev) => ({ ...prev, [id]: !prev[id] })),
        quickExit,
        deleteEverything,
        touchActivity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
