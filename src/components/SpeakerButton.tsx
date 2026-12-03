import React, { useSyncExternalStore } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LangCode } from '@/lib/i18n';
import { useAppState } from '@/state/appState';
import {
  getAudioStateSnapshot,
  stopAllAudio,
  subscribeAudioState,
  toggleReadAloud,
} from '@/lib/audio';

export function useAudioState() {
  return useSyncExternalStore(
    subscribeAudioState,
    getAudioStateSnapshot,
    getAudioStateSnapshot
  );
}

export function buildAudioClipId(audioKey: string, text: string, id?: string): string {
  return id ?? `${audioKey}::${text}`;
}

export function useClipPlaybackStatus(audioKey: string, text: string, id?: string) {
  const audioState = useAudioState();
  const clipId = buildAudioClipId(audioKey, text, id);
  const isPlaying = audioState.activeId === clipId && audioState.status === 'playing';
  const isPaused = audioState.activeId === clipId && audioState.status === 'paused';
  return {
    clipId,
    isPlaying,
    isPaused,
    isActive: isPlaying || isPaused,
  };
}

function AnimatedSoundBars() {
  return (
    <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
      <span className="w-0.5 h-2 bg-current rounded-full animate-pulse" />
      <span className="w-0.5 h-3.5 bg-current rounded-full animate-bounce" />
      <span className="w-0.5 h-2.5 bg-current rounded-full animate-pulse" />
    </span>
  );
}

export function SpeakerButton({
  id,
  audioKey,
  text,
  label,
  ariaLabel,
  langOverride,
  compact = false,
  className = '',
}: {
  id?: string;
  audioKey: string;
  text: string;
  label?: string;
  ariaLabel?: string;
  langOverride?: LangCode;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const { language, muted, setAudioStatusNotice } = useAppState();
  const activeLang = langOverride ?? language;
  const { clipId, isPlaying, isPaused, isActive } = useClipPlaybackStatus(
    audioKey,
    text,
    id
  );
  const resolvedLabel = label ?? t('common.readAloud');

  if (!text.trim()) return null;

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleReadAloud(clipId, audioKey, text, activeLang, muted);
    if (res.source === 'muted') {
      setAudioStatusNotice(t('common.audioMutedNotice'));
    } else if (res.notice) {
      setAudioStatusNotice(
        res.transcript
          ? `${res.notice} ${t('common.audioTranscriptPrefix')} "${res.transcript}"`
          : res.notice
      );
    } else {
      setAudioStatusNotice('');
    }
  };

  const handleStop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    stopAllAudio();
    setAudioStatusNotice('');
  };

  const buttonTitle = isPlaying
    ? t('common.pause')
    : isPaused
    ? t('common.resume')
    : resolvedLabel;

  const computedAriaLabel = isPlaying
    ? t('common.pause')
    : isPaused
    ? t('common.resume')
    : ariaLabel ?? `${resolvedLabel}: ${text.slice(0, 60)}`;

  return (
    <span className={`inline-flex items-center gap-1 shrink-0 ${className}`}>
      <button
        type="button"
        data-testid={`read-aloud-${audioKey}`}
        data-audio-state={isPlaying ? 'playing' : isPaused ? 'paused' : 'idle'}
        onClick={(e) => void handleToggle(e)}
        aria-label={computedAriaLabel}
        aria-pressed={isActive}
        title={buttonTitle}
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border text-xs font-bold transition-all active:scale-[0.98] ${
          compact ? 'min-h-[38px] min-w-[38px] px-2 py-1.5' : 'touch-target px-3.5 py-2'
        } ${
          isPlaying
            ? 'border-teal bg-teal text-white ring-2 ring-teal/35 shadow-sm'
            : isPaused
            ? 'border-orange bg-sunrise text-plum ring-2 ring-orange/40 shadow-sm'
            : compact
            ? 'border-plum/20 bg-sunrise/75 text-plum hover:bg-sunrise'
            : 'border-plum/20 bg-sunrise text-plum shadow-sm hover:opacity-95'
        }`}
      >
        {isPlaying ? (
          <>
            <AnimatedSoundBars />
            <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {!compact && <span>{t('common.pause')}</span>}
          </>
        ) : isPaused ? (
          <>
            <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
            {!compact && <span>{t('common.resume')}</span>}
          </>
        ) : (
          <>
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!compact && <span>{resolvedLabel}</span>}
          </>
        )}
      </button>

      {isActive && (
        <button
          type="button"
          onClick={handleStop}
          aria-label={t('common.stop')}
          title={t('common.stop')}
          className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-plum/20 bg-plum text-white shadow-sm hover:opacity-90 transition-opacity ${
            compact ? 'min-h-[38px] min-w-[38px] px-2 py-1.5' : 'touch-target px-2.5 py-2'
          }`}
        >
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export function ReadableText({
  id,
  audioKey,
  text,
  children,
  ariaLabel,
  compact = true,
  className = '',
  align = 'center',
}: {
  id?: string;
  audioKey: string;
  text: string;
  children: React.ReactNode;
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
  align?: 'start' | 'center';
}) {
  const { isActive } = useClipPlaybackStatus(audioKey, text, id);

  return (
    <div
      className={`flex justify-between gap-2.5 rounded-xl transition-all ${
        align === 'start' ? 'items-start' : 'items-center'
      } ${
        isActive
          ? 'bg-sunrise/45 ring-2 ring-teal/40 px-2.5 py-1.5 -mx-2.5'
          : ''
      } ${className}`}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <SpeakerButton
        id={id}
        audioKey={audioKey}
        text={text}
        ariaLabel={ariaLabel}
        compact={compact}
      />
    </div>
  );
}
