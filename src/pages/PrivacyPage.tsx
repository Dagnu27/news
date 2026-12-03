import React from 'react';
import { ShieldCheck, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

export function PrivacyPage() {
  const { t } = useTranslation();
  const items = t('privacy.items', { returnObjects: true }) as string[];
  const promiseText = `${t('privacy.title')}. ${t('privacy.body')}`;
  const promisePlayback = useClipPlaybackStatus('safety_card_2', promiseText);
  const cannotHideAllText = `${t('privacy.cannotHideTitle')}. ${items.join('. ')}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section
        className={`rounded-3xl border bg-white p-5 sm:p-6 shadow-sm space-y-3 transition-all ${
          promisePlayback.isActive
            ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15'
            : 'border-plum/15'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-teal shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold text-plum">{t('privacy.title')}</h1>
          </div>
          <SpeakerButton
            audioKey="safety_card_2"
            text={promiseText}
          />
        </div>
        <p className="text-sm leading-relaxed text-plum/90">{t('privacy.body')}</p>
      </section>

      <section className="rounded-3xl border border-orange/35 bg-sunrise/25 p-5 sm:p-6 space-y-3">
        <ReadableText
          audioKey="privacy_cannot_hide"
          text={cannotHideAllText}
          ariaLabel={t('common.readAloud')}
        >
          <div className="flex items-center gap-2">
            <EyeOff className="h-5 w-5 text-plum shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold text-plum">{t('privacy.cannotHideTitle')}</h2>
          </div>
        </ReadableText>
        <ul className="space-y-2 text-xs leading-relaxed text-plum/90">
          {items.map((item, idx) => (
            <li key={item}>
              <ReadableText
                id={`privacy_item_${idx}`}
                audioKey={`privacy_item_${idx}`}
                text={item}
                ariaLabel={t('common.readAloud')}
              >
                <span className="flex items-start gap-2">
                  <span aria-hidden="true">•</span>
                  <span>{item}</span>
                </span>
              </ReadableText>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
