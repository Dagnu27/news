import React, { useRef, useState } from 'react';
import {
  LogOut,
  Volume2,
  VolumeX,
  Globe,
  Type,
  Contrast,
  MoreHorizontal,
  Headphones,
  ArrowLeft,
  Check,
  X,
  Pause,
  Play,
  Square,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANG_LIST, type LangCode } from '@/lib/i18n';
import { useAppState } from '@/state/appState';
import { stopAllAudio, toggleReadAloud } from '@/lib/audio';
import { ReadableText, SpeakerButton, useAudioState } from '@/components/SpeakerButton';

export function TesfaShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const {
    screen,
    setScreen,
    language,
    setLanguage,
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    muted,
    setMuted,
    audioStatusNotice,
    headphonesPrompted,
    dismissHeadphonesPrompt,
    quickExit,
  } = useAppState();

  const audioState = useAudioState();
  const [moreOpen, setMoreOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const tapTimesRef = useRef<number[]>([]);

  const handleHeaderTripleTap = () => {
    const now = Date.now();
    const recent = tapTimesRef.current.filter((ts) => now - ts < 700);
    recent.push(now);
    tapTimesRef.current = recent;
    if (recent.length >= 3) {
      tapTimesRef.current = [];
      quickExit();
    }
  };

  const cycleSize = () => {
    const order = ['s', 'm', 'l', 'xl'] as const;
    setTextSize(order[(order.indexOf(textSize) + 1) % order.length]);
  };

  const bottomClipId = 'bottom_nav_read_aloud';
  const isBottomActive = audioState.activeId === bottomClipId && audioState.status !== 'idle';

  const handleBottomListen = async () => {
    await toggleReadAloud(bottomClipId, 'home_title', `${t('home.title')}. ${t('home.subtitle')}`, language, muted);
  };

  return (
    <div className="min-h-screen bg-cream pb-20 text-plum">
      {/* Top Safe Header (Triple-tap Quick Exit + Mute + Quick Exit always visible) */}
      <header
        onClick={handleHeaderTripleTap}
        className="sticky top-0 z-40 border-b border-plum/10 bg-cream/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {screen !== 'home' && screen !== 'onboarding' && (
              <button
                type="button"
                aria-label={t('common.backToHome')}
                onClick={(e) => {
                  e.stopPropagation();
                  setScreen('home');
                }}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-plum/15 bg-white px-2.5 text-plum hover:bg-sunrise/20 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <span className="text-base font-bold tracking-tight text-plum whitespace-nowrap shrink-0">
              {t('app.brand')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="global-mute-btn"
              aria-label={muted ? t('home.unmute') : t('home.mute')}
              onClick={(e) => {
                e.stopPropagation();
                setMuted(!muted);
              }}
              className={`min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition-colors ${
                muted
                  ? 'border-plum bg-plum text-white'
                  : 'border-plum/15 bg-white text-plum hover:bg-sunrise/20'
              }`}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {muted ? t('common.mutedBadge') : t('bottom.mute')}
              </span>
            </button>

            <button
              type="button"
              data-testid="quick-exit-btn"
              onClick={(e) => {
                e.stopPropagation();
                quickExit();
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-emergency px-3.5 text-xs font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('home.quickExit')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-sticky One-time Headphones Prompt */}
      {!headphonesPrompted && screen !== 'onboarding' && (
        <div className="mx-auto max-w-4xl px-4 pt-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-plum/15 bg-sunrise/35 px-4 py-2 text-xs">
            <ReadableText
              audioKey="headphones_prompt"
              text={t('shell.headphonesPrompt')}
              className="flex-1"
              ariaLabel={t('common.readAloud')}
            >
              <span className="flex items-center gap-2 font-semibold text-plum">
                <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('shell.headphonesPrompt')}</span>
              </span>
            </ReadableText>
            <button
              type="button"
              onClick={dismissHeadphonesPrompt}
              className="min-h-[36px] shrink-0 whitespace-nowrap rounded-lg bg-plum px-3 py-1 text-[11px] font-bold text-white"
            >
              {t('shell.headphonesOk')}
            </button>
          </div>
        </div>
      )}

      {/* Global Active Read-Aloud Playback Bar */}
      {audioState.status !== 'idle' && (
        <div aria-live="polite" className="mx-auto max-w-4xl px-4 pt-2.5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-teal/35 bg-sunrise/40 px-4 py-2 text-xs shadow-sm">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Volume2
                className={`h-4 w-4 shrink-0 text-teal ${
                  audioState.status === 'playing' ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              />
              <span className="font-bold text-teal shrink-0">
                {t('common.readingNow')}:
              </span>
              <span className="truncate font-medium text-plum">
                {audioState.activeText}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  void toggleReadAloud(
                    audioState.activeId || 'global',
                    'global',
                    audioState.activeText,
                    language,
                    muted
                  )
                }
                aria-label={
                  audioState.status === 'playing'
                    ? t('common.pause')
                    : t('common.resume')
                }
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-white px-2.5 text-[11px] font-bold text-plum border border-plum/15"
              >
                {audioState.status === 'playing' ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('common.pause')}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>{t('common.resume')}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={stopAllAudio}
                aria-label={t('common.stop')}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-plum px-2.5 text-[11px] font-bold text-white"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{t('common.stop')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {audioStatusNotice && (
        <div aria-live="polite" className="mx-auto max-w-4xl px-4 pt-2.5">
          <p className="rounded-xl border border-plum/15 bg-white px-4 py-2 text-xs font-medium text-plum shadow-sm">
            {audioStatusNotice}
          </p>
        </div>
      )}

      <main className="mx-auto max-w-4xl px-4 py-5">{children}</main>

      {/* Language Picker Sheet */}
      {langOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('bottom.chooseLanguageTitle')}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
          onClick={() => setLangOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-plum">
                {t('bottom.chooseLanguageTitle')}
              </h2>
              <div className="flex items-center gap-1.5">
                <SpeakerButton
                  audioKey="choose_language"
                  text={t('bottom.chooseLanguageTitle')}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
                <button
                  type="button"
                  aria-label={t('common.close')}
                  onClick={() => setLangOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-cream"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {LANG_LIST.map((l) => (
                <div key={l.code} className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`shell-lang-${l.code}`}
                    onClick={() => {
                      setLanguage(l.code as LangCode);
                      setLangOpen(false);
                    }}
                    className={`touch-target flex flex-1 items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-bold transition-colors ${
                      language === l.code
                        ? 'border-plum bg-sunrise/40 text-plum'
                        : 'border-plum/15 bg-cream text-plum hover:bg-sunrise/20'
                    }`}
                  >
                    <span>{l.nativeLabel}</span>
                    {language === l.code && <Check className="h-4 w-4" aria-hidden="true" />}
                  </button>
                  <SpeakerButton
                    audioKey={`lang_opt_${l.code}`}
                    text={l.nativeLabel}
                    langOverride={l.code}
                    compact
                    ariaLabel={t('common.readAloud')}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* More Options Drawer */}
      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('shell.moreTitle')}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
          onClick={() => setMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl space-y-2 text-sm max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-1">
              <h2 className="font-bold text-plum">{t('shell.moreTitle')}</h2>
              <div className="flex items-center gap-1.5">
                <SpeakerButton
                  audioKey="more_options"
                  text={t('shell.moreTitle')}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
                <button
                  type="button"
                  aria-label={t('common.close')}
                  onClick={() => setMoreOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-cream"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
            {(
              [
                ['status', t('shell.menuStatus')],
                ['safety_plan', t('shell.menuSafetyPlan')],
                ['privacy', t('shell.menuPrivacy')],
                ['legal_status', t('shell.menuLegalStatus')],
                ['settings', t('shell.menuSettings')],
                ['roadmap', t('shell.menuRoadmap')],
              ] as const
            ).map(([target, label]) => (
              <div key={target} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setScreen(target);
                    setMoreOpen(false);
                  }}
                  className="touch-target flex-1 rounded-xl border border-plum/15 bg-cream px-4 py-2.5 text-left font-semibold text-plum hover:bg-sunrise/30 transition-colors"
                >
                  {label}
                </button>
                <SpeakerButton
                  audioKey={`menu_${target}`}
                  text={label}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            ))}
            <div className="flex items-center gap-2">
              <a
                href="/partner"
                className="touch-target flex flex-1 items-center rounded-xl border border-plum/15 bg-white px-4 py-2.5 font-semibold text-plum hover:bg-cream"
              >
                {t('shell.menuPartner')}
              </a>
              <SpeakerButton
                audioKey="menu_partner"
                text={t('shell.menuPartner')}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/demo"
                className="touch-target flex flex-1 items-center rounded-xl border border-plum/15 bg-white px-4 py-2.5 font-semibold text-teal hover:bg-cream"
              >
                {t('shell.menuDemo')}
              </a>
              <SpeakerButton
                audioKey="menu_demo"
                text={t('shell.menuDemo')}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Accessibility & Utility Bar */}
      <nav
        aria-label={t('bottom.more')}
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-plum/10 bg-white/95 backdrop-blur-sm"
      >
        <div className="mx-auto grid max-w-4xl grid-cols-5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => void handleBottomListen()}
            aria-pressed={isBottomActive}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
              isBottomActive
                ? 'bg-teal text-white'
                : 'text-plum hover:bg-cream/60'
            }`}
          >
            {isBottomActive && audioState.status === 'playing' ? (
              <Pause className="h-4 w-4 animate-pulse" aria-hidden="true" />
            ) : isBottomActive && audioState.status === 'paused' ? (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="truncate max-w-full px-1">
              {isBottomActive
                ? audioState.status === 'playing'
                  ? t('common.pause')
                  : t('common.resume')
                : t('bottom.listen')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setLangOpen(true)}
            className="min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-plum hover:bg-cream/60"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span className="truncate max-w-full px-1">{t('bottom.lang')}</span>
          </button>
          <button
            type="button"
            onClick={cycleSize}
            className="min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-plum hover:bg-cream/60"
          >
            <Type className="h-4 w-4" aria-hidden="true" />
            <span className="truncate max-w-full px-1">
              {t('bottom.sizePrefix', { size: textSize.toUpperCase() })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setHighContrast(!highContrast)}
            className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 ${
              highContrast ? 'bg-plum text-white' : 'text-plum hover:bg-cream/60'
            }`}
          >
            <Contrast className="h-4 w-4" aria-hidden="true" />
            <span className="truncate max-w-full px-1">{t('bottom.contrast')}</span>
          </button>
          <button
            type="button"
            data-testid="more-menu-btn"
            onClick={() => setMoreOpen(true)}
            className="min-h-[52px] flex flex-col items-center justify-center gap-0.5 text-plum hover:bg-cream/60"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="truncate max-w-full px-1">{t('bottom.more')}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
