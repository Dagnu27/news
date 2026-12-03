import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppStateProvider, useAppState } from '@/state/appState';
import { DuressCalendarDecoy, SimpleCalendarDisguise } from '@/disguises/SimpleCalendar';
import { TesfaShell } from '@/components/TesfaShell';
import { JudgeGuideDrawer } from '@/components/JudgeGuideDrawer';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { HomePage } from '@/pages/HomePage';
import { HelpNowPage } from '@/pages/HelpNowPage';
import { TellWhatHappenedPage } from '@/pages/TellWhatHappenedPage';
import { StatusCheckPage } from '@/pages/StatusCheckPage';
import { HelpNearMePage } from '@/pages/HelpNearMePage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { LegalStatusPage } from '@/pages/LegalStatusPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { PartnerPage } from '@/pages/PartnerPage';
import { RoadmapPlaceholder, RoadmapSlidesPage } from '@/pages/RoadmapPlaceholders';

function AppContent() {
  const { t } = useTranslation();
  const {
    screen,
    setScreen,
    hasOnboarded,
    unlockHash,
    duressHash,
    demoMode,
  } = useAppState();

  const ctx = {
    unlockHash,
    duressHash,
    demoMode,
    onUnlock: () => setScreen(hasOnboarded ? 'home' : 'onboarding'),
    onDuress: () => setScreen('decoy'),
  };

  if (screen === 'disguise') {
    return <>{SimpleCalendarDisguise.render(ctx)}</>;
  }
  if (screen === 'decoy') {
    return <DuressCalendarDecoy ctx={ctx} />;
  }

  return (
    <TesfaShell>
      {screen === 'onboarding' && <OnboardingPage />}
      {screen === 'home' && <HomePage />}
      {screen === 'help_now' && <HelpNowPage />}
      {screen === 'report' && <TellWhatHappenedPage />}
      {screen === 'status' && <StatusCheckPage />}
      {screen === 'near_me' && <HelpNearMePage />}
      {screen === 'privacy' && <PrivacyPage />}
      {screen === 'legal_status' && <LegalStatusPage />}
      {screen === 'settings' && <SettingsPage />}
      {screen === 'roadmap' && <RoadmapSlidesPage />}
      {screen === 'lawyer' && (
        <RoadmapPlaceholder
          title={t('roadmap.lawyerTitle')}
          summary={t('roadmap.lawyerSummary')}
        />
      )}
      {screen === 'money' && (
        <RoadmapPlaceholder
          title={t('roadmap.moneyTitle')}
          summary={t('roadmap.moneySummary')}
        />
      )}
      {screen === 'checkin' && (
        <RoadmapPlaceholder
          title={t('roadmap.checkinTitle')}
          summary={t('roadmap.checkinSummary')}
        />
      )}
      {screen === 'safety_plan' && (
        <RoadmapPlaceholder
          title={t('roadmap.safetyPlanTitle')}
          summary={t('roadmap.safetyPlanSummary')}
        />
      )}
    </TesfaShell>
  );
}

function MainRouter() {
  const { t } = useTranslation();
  const { textSize, highContrast } = useAppState();
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';

  if (path.startsWith('/partner')) {
    return <PartnerPage />;
  }

  if (path.startsWith('/demo')) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6 space-y-4">
        <div className="rounded-2xl bg-sunrise px-4 py-3 text-center text-sm font-bold text-plum">
          {t('shell.menuDemo')}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border-4 border-plum bg-white overflow-hidden">
            <AppContent />
          </div>
          <div className="rounded-3xl border-4 border-plum bg-cream p-5 space-y-3 text-xs text-plum">
            <p className="text-xs font-bold text-teal">{t('roadmap.badge')}</p>
            <h2 className="text-lg font-bold">*111# USSD</h2>
            <p className="leading-relaxed">
              {t('roadmap.slides.3')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const sizeClass = `text-scale-${textSize}`;
  const hcClass = highContrast ? 'high-contrast' : '';

  return (
    <div className={`${sizeClass} ${hcClass}`}>
      <AppContent />
      <JudgeGuideDrawer />
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <MainRouter />
    </AppStateProvider>
  );
}
