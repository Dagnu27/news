import React from 'react';
import { PhoneCall, MapPin, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EMERGENCY_CONTACTS } from '@/config/appConfig';
import { useAppState } from '@/state/appState';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

export function HelpNowPage() {
  const { t } = useTranslation();
  const { setScreen } = useAppState();
  const helpline = EMERGENCY_CONTACTS[0];
  const police = EMERGENCY_CONTACTS[1];

  const headerText = `${t('emergency.title')}. ${t('emergency.voicePrompt')}`;
  const headerPlayback = useClipPlaybackStatus('help_now_tips', headerText);
  const helplineLabel = t('emergency.callLabel', {
    number: helpline.number,
    label: t('emergency.contacts.helpline.label'),
  });
  const policeLabel = t('emergency.callLabel', {
    number: police.number,
    label: t('emergency.contacts.police.label'),
  });
  const stepsAllText = `${t('emergency.quickStepsTitle')}. ${t('emergency.step1')} ${t('emergency.step2')} ${t('emergency.step3')}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="rounded-3xl border border-emergency/25 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div
          className={`flex items-center justify-between gap-2 rounded-2xl p-2 -m-2 transition-all ${
            headerPlayback.isActive ? 'bg-sunrise/40 ring-2 ring-teal/40' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 text-emergency">
            <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold">{t('emergency.title')}</h1>
          </div>
          <SpeakerButton audioKey="help_now_tips" text={headerText} />
        </div>

        <ReadableText
          audioKey="emergency_notice"
          text={t('emergency.honestNotice')}
          className="rounded-2xl bg-cream px-4 py-3 text-xs font-semibold leading-relaxed text-plum"
        >
          <p>{t('emergency.honestNotice')}</p>
        </ReadableText>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <a
              href={helpline.telHref}
              className="touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emergency px-4 py-4 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
            >
              <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{helplineLabel}</span>
            </a>
            <SpeakerButton
              audioKey="call_helpline"
              text={helplineLabel}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>

          <div className="flex items-center gap-2">
            <a
              href={police.telHref}
              className="touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emergency px-4 py-4 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
            >
              <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{policeLabel}</span>
            </a>
            <SpeakerButton
              audioKey="call_police"
              text={policeLabel}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-sunrise/30 p-4 text-xs space-y-2 text-plum">
          <ReadableText
            audioKey="emergency_steps_all"
            text={stepsAllText}
            ariaLabel={t('common.readAloud')}
          >
            <p className="font-bold">{t('emergency.quickStepsTitle')}</p>
          </ReadableText>
          {(['step1', 'step2', 'step3'] as const).map((k) => (
            <ReadableText
              key={k}
              audioKey={`emergency_${k}`}
              text={t(`emergency.${k}`)}
              ariaLabel={t('common.readAloud')}
            >
              <p>• {t(`emergency.${k}`)}</p>
            </ReadableText>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScreen('near_me')}
            className="touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl bg-teal py-3.5 text-sm font-bold text-white"
          >
            <MapPin className="h-5 w-5" aria-hidden="true" />
            <span>{t('emergency.nearestBtn')}</span>
          </button>
          <SpeakerButton
            audioKey="emergency_nearest"
            text={t('emergency.nearestBtn')}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>
      </section>
    </div>
  );
}
