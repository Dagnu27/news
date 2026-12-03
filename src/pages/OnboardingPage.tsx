import React, { useState } from 'react';
import {
  ShieldCheck,
  EyeOff,
  UserCheck,
  ArrowRight,
  SkipForward,
  Check,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANG_LIST } from '@/lib/i18n';
import { useAppState } from '@/state/appState';
import { SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

export function OnboardingPage() {
  const { t } = useTranslation();
  const {
    language,
    setLanguage,
    trustedPerson,
    setTrustedPerson,
    completeOnboarding,
  } = useAppState();

  const [step, setStep] = useState(0);

  const langPromptText = `${t('onboarding.chooseLangTitle')}. ${t('onboarding.chooseLangPrompt')}`;
  const langHeaderPlayback = useClipPlaybackStatus('onboarding_lang', langPromptText);
  const cardText =
    step >= 1 && step <= 3
      ? `${t(`safetyCards.c${step}Title`)}. ${t(`safetyCards.c${step}Body`)}`
      : '';
  const cardPlayback = useClipPlaybackStatus(`safety_card_${step}`, cardText);
  const trustedText = `${t('onboarding.trustedTitle')}. ${t('onboarding.trustedBody')}`;
  const trustedPlayback = useClipPlaybackStatus('onboarding_trusted', trustedText);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {/* Progress Bar & Skip All */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-plum">
          <span>{t('common.stepOf', { current: step + 1, total: 5 })}</span>
          <button
            type="button"
            data-testid="onboarding-skip-all"
            onClick={completeOnboarding}
            className="min-h-[44px] inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3.5 text-plum border border-plum/15 hover:bg-sunrise/20 transition-colors"
          >
            <span>{t('common.skipAll')}</span>
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-colors ${
                i <= step ? 'bg-teal' : 'bg-plum/15'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step 0: Language screen */}
      {step === 0 && (
        <section className="rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div
            className={`rounded-2xl p-2 -m-2 transition-all ${
              langHeaderPlayback.isActive ? 'bg-sunrise/40 ring-2 ring-teal/40' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold text-plum">
                {t('onboarding.chooseLangTitle')}
              </h1>
              <SpeakerButton
                audioKey="onboarding_lang"
                text={langPromptText}
                ariaLabel={t('common.readAloud')}
              />
            </div>
            <p className="mt-1 text-xs text-plum/80">{t('onboarding.chooseLangPrompt')}</p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {LANG_LIST.map((l) => {
              const active = language === l.code;
              return (
                <div
                  key={l.code}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 transition-colors ${
                    active
                      ? 'border-plum bg-sunrise/40'
                      : 'border-plum/15 bg-cream hover:bg-sunrise/15'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`lang-${l.code}`}
                    onClick={() => setLanguage(l.code)}
                    className="touch-target flex flex-1 items-center gap-2 px-2 text-left"
                  >
                    <span className="text-base font-bold text-plum">
                      {l.nativeLabel}
                    </span>
                    {active && <Check className="h-4 w-4 text-plum shrink-0" aria-hidden="true" />}
                  </button>
                  <SpeakerButton
                    audioKey={`lang_opt_${l.code}`}
                    text={l.nativeLabel}
                    langOverride={l.code}
                    compact
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="onboarding-next"
            onClick={() => setStep(1)}
            className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-teal py-3.5 text-sm font-bold text-white shadow-sm hover:opacity-95 transition-opacity"
          >
            <span>{t('common.continue')}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Steps 1–3: Three skippable safety cards */}
      {step >= 1 && step <= 3 && (
        <section
          className={`rounded-3xl border bg-white p-5 sm:p-6 shadow-sm space-y-5 transition-all ${
            cardPlayback.isActive
              ? 'border-teal ring-2 ring-teal/40 bg-sunrise/20'
              : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between">
            {step === 2 ? (
              <EyeOff className="h-8 w-8 text-orange" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-8 w-8 text-teal" aria-hidden="true" />
            )}
            <SpeakerButton
              audioKey={`safety_card_${step}`}
              text={cardText}
            />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-plum">
              {t(`safetyCards.c${step}Title`)}
            </h1>
            <p className="text-sm leading-relaxed text-plum/90">
              {t(`safetyCards.c${step}Body`)}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="touch-target flex-1 rounded-2xl border border-plum/20 bg-cream py-3 text-sm font-bold text-plum hover:bg-sunrise/20"
            >
              {t('common.skip')}
            </button>
            <button
              type="button"
              data-testid="onboarding-next"
              onClick={() => setStep(step + 1)}
              className="touch-target flex-1 rounded-2xl bg-teal py-3 text-sm font-bold text-white"
            >
              {t('common.continue')}
            </button>
          </div>
        </section>
      )}

      {/* Step 4: Optional trusted person */}
      {step === 4 && (
        <section className="rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div
            className={`rounded-2xl p-2 -m-2 transition-all space-y-2 ${
              trustedPlayback.isActive ? 'bg-sunrise/40 ring-2 ring-teal/40' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="h-6 w-6 text-teal" aria-hidden="true" />
                <h1 className="text-lg font-bold text-plum">
                  {t('onboarding.trustedTitle')}
                </h1>
              </div>
              <SpeakerButton
                audioKey="onboarding_trusted"
                text={trustedText}
                compact
              />
            </div>
            <p className="text-xs leading-relaxed text-plum/85">
              {t('onboarding.trustedBody')}
            </p>
          </div>
          <input
            type="text"
            aria-label={t('onboarding.trustedTitle')}
            value={trustedPerson}
            onChange={(e) => setTrustedPerson(e.target.value)}
            placeholder={t('onboarding.trustedPlaceholder')}
            className="touch-target w-full rounded-2xl border border-plum/25 px-3.5 py-2.5 text-sm"
          />
          <button
            type="button"
            data-testid="finish-onboarding-btn"
            onClick={completeOnboarding}
            className="touch-target w-full rounded-2xl bg-teal py-3.5 text-sm font-bold text-white"
          >
            {t('onboarding.finishBtn')}
          </button>
        </section>
      )}
    </div>
  );
}
