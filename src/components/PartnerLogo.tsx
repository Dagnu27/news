import React from 'react';
import { useTranslation } from 'react-i18next';
import { APP_CONFIG } from '@/config/appConfig';

/**
 * Enat Bank Logo Rule:
 * - Single shared component using /partners/enat-bank-logo.webp
 * - Shown ONLY on Money header, /partner footer, and pitch slides.
 * - NEVER shown on Mama's Kitchen disguise, manifest, splash, tab title, USSD, or Home tile.
 */
export function PartnerLogo({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const caption =
    APP_CONFIG.enatPartnerStatus === 'confirmed'
      ? t('partner.enatConfirmed')
      : t('partner.enatProposed');

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src="/partners/enat-bank-logo.webp"
        alt="Enat Bank logo"
        referrerPolicy="no-referrer"
        className="h-7 w-auto rounded border border-plum/15 bg-white px-1.5 py-0.5 object-contain"
      />
      <span className="text-[11px] font-semibold text-plum">{caption}</span>
    </div>
  );
}
