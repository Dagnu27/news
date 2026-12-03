import React, { useEffect, useState } from 'react';
import { PhoneCall, ExternalLink, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

interface DirectoryService {
  id: string;
  name: string;
  organization: string;
  region: string;
  city: string;
  serviceTypes: string[];
  languages: string[];
  isFree: boolean;
  costLabel: string;
  isChildSafe: boolean;
  accessible: string[];
  phone: string;
  lat: number;
  lng: number;
  hours: string;
  isDemo: true;
}

const REGION_OPTIONS = ['Addis Ababa', 'Oromia', 'Amhara', 'Tigray', 'Sidama'] as const;
const SERVICE_OPTIONS = ['medical', 'counsel', 'legal', 'shelter', 'child_protection'] as const;

export function HelpNearMePage() {
  const { t } = useTranslation();
  const [services, setServices] = useState<DirectoryService[]>([]);
  const [region, setRegion] = useState('all');
  const [service, setService] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (region !== 'all') params.set('region', region);
    if (service !== 'all') params.set('service', service);
    if (freeOnly) params.set('freeOnly', '1');
    fetch(`/api/directory?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setServices(data.services ?? []))
      .catch(() => {});
  }, [region, service, freeOnly]);

  const translateRegion = (r: string) => {
    const known = ['Addis Ababa', 'Oromia', 'Amhara', 'Tigray', 'Sidama', 'Dire Dawa'];
    return known.includes(r) ? t(`regions.${r}`) : r;
  };

  const headerText = `${t('nearMe.title')}. ${t('nearMe.subtitle')}. ${t('nearMe.freeFirstBadge')}`;
  const headerPlayback = useClipPlaybackStatus('tile_near_me', headerText);

  return (
    <div className="space-y-4">
      <section
        className={`rounded-3xl border bg-white p-5 shadow-sm space-y-3.5 transition-all ${
          headerPlayback.isActive
            ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15'
            : 'border-plum/15'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-teal shrink-0" aria-hidden="true" />
              <h1 className="text-xl font-bold text-plum">{t('nearMe.title')}</h1>
            </div>
            <p className="text-xs text-plum/80">
              {t('nearMe.subtitle')} · {t('nearMe.freeFirstBadge')}
            </p>
          </div>
          <SpeakerButton
            audioKey="tile_near_me"
            text={headerText}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
          <select
            aria-label={t('regions.all')}
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="touch-target rounded-xl border border-plum/20 bg-cream px-3 font-semibold text-plum"
          >
            <option value="all">{t('regions.all')}</option>
            {REGION_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {t(`regions.${r}`)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('nearMe.allServices')}
            value={service}
            onChange={(e) => setService(e.target.value)}
            className="touch-target rounded-xl border border-plum/20 bg-cream px-3 font-semibold text-plum"
          >
            <option value="all">{t('nearMe.allServices')}</option>
            {SERVICE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {t(`nearMe.serviceFilters.${s}`)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2">
          <label className="flex min-h-[44px] flex-1 items-center gap-2.5 text-xs font-semibold text-plum cursor-pointer">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="h-5 w-5 accent-teal"
            />
            <span>{t('nearMe.freeOnlyLabel')}</span>
          </label>
          <SpeakerButton
            audioKey="near_me_free_only"
            text={t('nearMe.freeOnlyLabel')}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>
      </section>

      {services.length === 0 ? (
        <div className="rounded-3xl border border-plum/15 bg-white p-6 text-center text-sm text-plum/75">
          <ReadableText audioKey="near_me_empty" text={t('nearMe.emptyState')}>
            <span>{t('nearMe.emptyState')}</span>
          </ReadableText>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2" aria-label={t('nearMe.title')}>
          {services.map((svc) => (
            <ServiceCard
              key={svc.id}
              svc={svc}
              regionLabel={translateRegion(svc.region)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ServiceCard({
  svc,
  regionLabel,
}: {
  svc: DirectoryService;
  regionLabel: string;
}) {
  const { t } = useTranslation();
  const costText = `${svc.isFree ? t('common.free') : svc.costLabel}`;
  const cardSpeech = `${svc.name}. ${costText}. ${svc.organization}, ${svc.city}, ${regionLabel}. ${svc.hours}. ${t('nearMe.languagesLabel')}: ${svc.languages.join(', ')}. ${t('nearMe.accessibleLabel')}: ${svc.accessible.join(', ') || t('nearMe.standardAccess')}`;
  const { isActive } = useClipPlaybackStatus(`dir_${svc.id}`, cardSpeech);

  return (
    <li
      data-testid={`dir-item-${svc.id}`}
      className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-sm space-y-3 transition-all ${
        isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/20' : 'border-plum/15'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5 min-w-0 flex-1">
          <p className="text-xs font-bold text-teal">
            {costText} · {t('common.demoData')}
          </p>
          <h2 className="text-base font-bold text-plum">{svc.name}</h2>
          <p className="text-xs text-plum/80">
            {svc.organization} · {svc.city}, {regionLabel} · {svc.hours}
          </p>
          <p className="text-[11px] text-plum/75">
            {t('nearMe.languagesLabel')}: {svc.languages.join(', ').toUpperCase()} ·{' '}
            {t('nearMe.accessibleLabel')}:{' '}
            {svc.accessible.join(', ') || t('nearMe.standardAccess')}
          </p>
        </div>
        <SpeakerButton
          audioKey={`dir_${svc.id}`}
          text={cardSpeech}
          compact
          ariaLabel={t('common.readAloud')}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
        <a
          href={`tel:${svc.phone}`}
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-teal px-3 py-2 font-bold text-white"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('nearMe.callBtn')}</span>
        </a>
        <a
          href={`https://maps.google.com/?q=${svc.lat},${svc.lng}`}
          target="_blank"
          rel="noreferrer"
          className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-plum/20 bg-cream px-3 py-2 font-bold text-plum"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('nearMe.mapsBtn')}</span>
        </a>
      </div>
    </li>
  );
}
