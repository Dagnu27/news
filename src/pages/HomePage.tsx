import React, { useEffect, useState } from 'react';
import {
  PhoneCall,
  MessageCircleHeart,
  MapPin,
  Scale,
  Coins,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppState, type AppScreen } from '@/state/appState';
import { playAudioClip } from '@/lib/audio';
import { SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

const TILES: Array<{
  screen: AppScreen;
  keyName: string;
  audioKey: string;
  icon: typeof PhoneCall;
  tone: string;
  emergency?: boolean;
}> = [
  {
    screen: 'help_now',
    keyName: 't1',
    audioKey: 'tile_help_now',
    icon: PhoneCall,
    tone: 'border-emergency/35 bg-emergency/5 hover:bg-emergency/10',
    emergency: true,
  },
  {
    screen: 'report',
    keyName: 't2',
    audioKey: 'tile_report',
    icon: MessageCircleHeart,
    tone: 'border-plum/15 bg-sunrise/35 hover:bg-sunrise/50',
  },
  {
    screen: 'near_me',
    keyName: 't3',
    audioKey: 'tile_near_me',
    icon: MapPin,
    tone: 'border-teal/25 bg-white hover:bg-teal/5',
  },
  {
    screen: 'lawyer',
    keyName: 't4',
    audioKey: 'tile_lawyer',
    icon: Scale,
    tone: 'border-plum/15 bg-white hover:bg-sunrise/15',
  },
  {
    screen: 'money',
    keyName: 't5',
    audioKey: 'tile_money',
    icon: Coins,
    tone: 'border-orange/35 bg-sunrise/25 hover:bg-sunrise/40',
  },
  {
    screen: 'checkin',
    keyName: 't6',
    audioKey: 'tile_checkin',
    icon: ShieldCheck,
    tone: 'border-teal/25 bg-white hover:bg-teal/5',
  },
];

export function HomePage() {
  const { t } = useTranslation();
  const {
    setScreen,
    language,
    muted,
    audioFirstMode,
    setAudioFirstMode,
    setAudioStatusNotice,
  } = useAppState();
  const [armedTile, setArmedTile] = useState<AppScreen | null>(null);
  const headerText = `${t('home.title')}. ${t('home.subtitle')}`;
  const headerPlayback = useClipPlaybackStatus('home_title', headerText);

  useEffect(() => {
    if (audioFirstMode) {
      void playAudioClip('home_title', t('home.subtitle'), language, muted);
    }
  }, [audioFirstMode, language, muted, t]);

  const handleTileTap = async (tile: (typeof TILES)[number]) => {
    const label = t(`home.${tile.keyName}`);
    if (audioFirstMode && armedTile !== tile.screen) {
      setArmedTile(tile.screen);
      setAudioStatusNotice(t('home.audioFirstArmed', { label }));
      await playAudioClip(tile.audioKey, label, language, muted);
      return;
    }
    setArmedTile(null);
    setScreen(tile.screen);
  };

  return (
    <div className="space-y-5">
      <section
        className={`rounded-3xl border bg-white p-5 shadow-sm space-y-4 transition-all ${
          headerPlayback.isActive
            ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15'
            : 'border-plum/15'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-plum">{t('home.title')}</h1>
            <p className="text-sm leading-relaxed text-plum/85">
              {t('home.subtitle')}
            </p>
          </div>
          <SpeakerButton audioKey="home_title" text={headerText} />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="audio-first-toggle"
            onClick={() => setAudioFirstMode(!audioFirstMode)}
            className={`touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-colors ${
              audioFirstMode
                ? 'bg-teal text-white'
                : 'border border-plum/15 bg-cream text-plum hover:bg-sunrise/25'
            }`}
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {audioFirstMode ? t('home.audioFirstOn') : t('home.audioFirstOff')}
            </span>
          </button>
          <SpeakerButton
            audioKey="audio_first_toggle"
            text={audioFirstMode ? t('home.audioFirstOn') : t('home.audioFirstOff')}
            compact
            ariaLabel={t('common.readAloud')}
          />
        </div>
      </section>

      <section
        aria-label={t('home.mainChoicesLabel')}
        className="grid grid-cols-2 gap-3.5 md:grid-cols-3"
      >
        {TILES.map((tile) => (
          <HomeTileCard
            key={tile.screen}
            tile={tile}
            isArmed={armedTile === tile.screen}
            onTap={() => void handleTileTap(tile)}
          />
        ))}
      </section>
    </div>
  );
}

function HomeTileCard({
  tile,
  isArmed,
  onTap,
}: {
  tile: (typeof TILES)[number];
  isArmed: boolean;
  onTap: () => void;
}) {
  const { t } = useTranslation();
  const Icon = tile.icon;
  const label = t(`home.${tile.keyName}`);
  const { isActive } = useClipPlaybackStatus(tile.audioKey, label);

  return (
    <div
      className={`relative flex flex-col rounded-3xl border p-3.5 transition-all ${tile.tone} ${
        isActive ? 'ring-2 ring-teal bg-sunrise/40 shadow-md' : ''
      } ${isArmed ? 'ring-4 ring-teal shadow-md' : ''}`}
    >
      <div className="flex items-start justify-between gap-1">
        <button
          type="button"
          data-testid={`home-tile-${tile.screen}`}
          onClick={onTap}
          className="touch-target flex flex-1 flex-col items-start justify-between gap-2.5 text-left"
        >
          <span
            className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${
              tile.emergency
                ? 'bg-emergency text-white'
                : 'bg-white/90 text-plum shadow-sm'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold leading-snug text-plum">{label}</span>
        </button>

        <SpeakerButton
          audioKey={tile.audioKey}
          text={label}
          compact
          ariaLabel={t('common.readAloud')}
        />
      </div>
    </div>
  );
}
