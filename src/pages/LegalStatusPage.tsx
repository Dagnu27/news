import React from 'react';
import { Scale } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { APP_CONFIG } from '@/config/appConfig';
import { ReadableText } from '@/components/SpeakerButton';

export function LegalStatusPage() {
  const { t } = useTranslation();

  const residencyText = `${t('legal.residencyLabel')}: ${APP_CONFIG.dataRegion}. ${t('legal.residencyBody')}`;
  const guidanceText = `${t('legal.guidanceLabel')}: ${t('legal.guidanceBody')}`;
  const enatValue =
    APP_CONFIG.enatPartnerStatus === 'confirmed'
      ? t('legal.enatConfirmed')
      : t('legal.enatProposed');
  const enatText = `${t('legal.enatLabel')}: ${enatValue}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-3.5 text-xs leading-relaxed text-plum">
        <ReadableText audioKey="legal_title" text={t('legal.title')}>
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-plum shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold">{t('legal.title')}</h1>
          </div>
        </ReadableText>

        <ReadableText
          audioKey="legal_banner"
          text={t('legal.banner')}
          className="rounded-2xl border border-orange/35 bg-sunrise/35 p-3.5"
        >
          <p data-testid="legal-status-banner" className="font-bold text-plum">
            {t('legal.banner')}
          </p>
        </ReadableText>

        <ReadableText audioKey="legal_residency" text={residencyText}>
          <p>
            <strong>{t('legal.residencyLabel')}:</strong> {APP_CONFIG.dataRegion}.{' '}
            {t('legal.residencyBody')}
          </p>
        </ReadableText>

        <ReadableText audioKey="legal_guidance" text={guidanceText}>
          <p>
            <strong>{t('legal.guidanceLabel')}:</strong> {t('legal.guidanceBody')}
          </p>
        </ReadableText>

        <ReadableText audioKey="legal_enat" text={enatText}>
          <p>
            <strong>{t('legal.enatLabel')}:</strong> {enatValue}
          </p>
        </ReadableText>
      </section>
    </div>
  );
}
