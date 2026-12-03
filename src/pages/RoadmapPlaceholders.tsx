import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/state/appState';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

export function RoadmapPlaceholder({
  title,
  summary,
}: {
  title: string;
  phase?: string;
  summary: string;
}) {
  const { t } = useTranslation();
  const { setScreen } = useAppState();
  const fullText = `${t('roadmap.badge')}. ${title}. ${summary}`;
  const { isActive } = useClipPlaybackStatus(`roadmap_${title}`, fullText);

  return (
    <section
      className={`mx-auto max-w-xl rounded-3xl border bg-white p-5 sm:p-6 shadow-sm space-y-4 transition-all ${
        isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15' : 'border-plum/15'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-bold text-teal">{t('roadmap.badge')}</p>
          <h1 className="text-xl font-bold text-plum">{title}</h1>
        </div>
        <SpeakerButton
          audioKey={`roadmap_${title}`}
          text={fullText}
          ariaLabel={t('common.readAloud')}
        />
      </div>
      <p className="text-sm leading-relaxed text-plum/85">{summary}</p>
      <button
        type="button"
        onClick={() => setScreen('home')}
        className="touch-target w-full rounded-2xl bg-teal py-3 text-sm font-bold text-white"
      >
        {t('common.backToHome')}
      </button>
    </section>
  );
}

export function RoadmapSlidesPage() {
  const { t } = useTranslation();
  const { setScreen } = useAppState();
  const slides = t('roadmap.slides', { returnObjects: true }) as string[];
  const headerText = `${t('roadmap.badge')}. ${t('roadmap.slidesTitle')}`;

  return (
    <section className="mx-auto max-w-2xl rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-4 text-xs">
      <ReadableText audioKey="roadmap_slides_title" text={headerText}>
        <div className="space-y-1">
          <p className="text-xs font-bold text-teal">{t('roadmap.badge')}</p>
          <h1 className="text-xl font-bold text-plum">{t('roadmap.slidesTitle')}</h1>
        </div>
      </ReadableText>

      <ul className="space-y-2.5 text-sm text-plum/90">
        {slides.map((s, idx) => (
          <li key={s}>
            <ReadableText
              id={`roadmap_slide_${idx}`}
              audioKey={`roadmap_slide_${idx}`}
              text={s}
              ariaLabel={t('common.readAloud')}
            >
              <span className="flex items-start gap-2">
                <span aria-hidden="true">•</span>
                <span>{s}</span>
              </span>
            </ReadableText>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setScreen('home')}
        className="touch-target w-full rounded-2xl bg-teal py-3 text-sm font-bold text-white"
      >
        {t('common.backToHome')}
      </button>
    </section>
  );
}
