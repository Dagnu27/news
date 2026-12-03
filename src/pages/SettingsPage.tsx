import React from 'react';
import { Check, Settings, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANG_LIST } from '@/lib/i18n';
import { useAppState } from '@/state/appState';
import { ReadableText, SpeakerButton } from '@/components/SpeakerButton';

export function SettingsPage() {
  const { t } = useTranslation();
  const {
    language,
    setLanguage,
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    audioFirstMode,
    setAudioFirstMode,
    deleteEverything,
  } = useAppState();

  return (
    <div className="mx-auto max-w-2xl space-y-4 text-xs">
      <section className="rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <ReadableText audioKey="settings_title" text={t('settings.title')}>
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-plum shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold text-plum">{t('settings.title')}</h1>
          </div>
        </ReadableText>

        <div className="space-y-2">
          <ReadableText audioKey="settings_language" text={t('settings.languageLabel')}>
            <p className="font-semibold text-plum">{t('settings.languageLabel')}</p>
          </ReadableText>
          <div className="grid grid-cols-2 gap-2">
            {LANG_LIST.map((l) => (
              <div key={l.code} className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid={`settings-lang-${l.code}`}
                  onClick={() => setLanguage(l.code)}
                  className={`touch-target flex flex-1 items-center justify-between rounded-xl border px-3.5 py-2.5 text-left font-bold transition-colors ${
                    language === l.code
                      ? 'border-plum bg-sunrise/40 text-plum'
                      : 'border-plum/15 bg-cream text-plum hover:bg-sunrise/20'
                  }`}
                >
                  <span>{l.nativeLabel}</span>
                  {language === l.code && <Check className="h-4 w-4" aria-hidden="true" />}
                </button>
                <SpeakerButton
                  audioKey={`settings_lang_${l.code}`}
                  text={l.nativeLabel}
                  langOverride={l.code}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex min-h-[44px] flex-1 items-center justify-between font-semibold text-plum cursor-pointer">
            <span>{t('settings.audioFirstLabel')}</span>
            <input
              type="checkbox"
              checked={audioFirstMode}
              onChange={(e) => setAudioFirstMode(e.target.checked)}
              className="h-5 w-5 accent-teal"
            />
          </label>
          <SpeakerButton
            audioKey="settings_audio_first"
            text={t('settings.audioFirstLabel')}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="flex min-h-[44px] flex-1 items-center justify-between font-semibold text-plum cursor-pointer">
            <span>{t('settings.highContrastLabel')}</span>
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="h-5 w-5 accent-teal"
            />
          </label>
          <SpeakerButton
            audioKey="settings_high_contrast"
            text={t('settings.highContrastLabel')}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>

        <div className="space-y-1.5">
          <ReadableText audioKey="settings_text_size" text={t('settings.textSizeLabel')}>
            <label htmlFor="text-size-sel" className="block font-semibold text-plum">
              {t('settings.textSizeLabel')}
            </label>
          </ReadableText>
          <select
            id="text-size-sel"
            value={textSize}
            onChange={(e) => setTextSize(e.target.value as 's' | 'm' | 'l' | 'xl')}
            className="touch-target w-full rounded-xl border border-plum/20 bg-cream px-3 font-semibold text-plum"
          >
            <option value="s">{t('settings.sizes.s')}</option>
            <option value="m">{t('settings.sizes.m')}</option>
            <option value="l">{t('settings.sizes.l')}</option>
            <option value="xl">{t('settings.sizes.xl')}</option>
          </select>
        </div>
      </section>

      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="delete-everything-btn"
          onClick={deleteEverything}
          className="touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emergency py-3.5 font-bold text-white"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>{t('settings.deleteAllBtn')}</span>
        </button>
        <SpeakerButton
          audioKey="settings_delete_all"
          text={t('settings.deleteAllBtn')}
          compact
          ariaLabel={t('common.readAloud')}
        />
      </div>
    </div>
  );
}
