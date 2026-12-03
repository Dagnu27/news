import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Lock, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PartnerLogo } from '@/components/PartnerLogo';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

interface PartnerReferral {
  id: string;
  caseCode: string;
  partnerName: string;
  serviceType: string;
  consentedPacket: {
    serviceType: string;
    region: string;
    contactPref: string;
    urgency: string;
  };
  status: 'Received' | 'Connected' | 'Closed';
}

interface OutboxItem {
  id: string;
  message: string;
  createdAt: string;
}

export function PartnerPage() {
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [authedPassword, setAuthedPassword] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);

  const load = useCallback(
    async (pw: string) => {
      const res = await fetch('/api/partner/overview', {
        headers: { 'x-partner-password': pw },
      });
      if (!res.ok) {
        setErr(t('partner.wrongPassword'));
        return false;
      }
      const data = await res.json();
      setReferrals(data.referrals ?? []);
      setOutbox(data.outbox ?? []);
      setErr('');
      return true;
    },
    [t]
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await load(password)) {
      setAuthedPassword(password);
    }
  };

  useEffect(() => {
    if (!authedPassword) return;
    const id = window.setInterval(() => void load(authedPassword), 5000);
    return () => window.clearInterval(id);
  }, [authedPassword, load]);

  const updateStatus = async (
    id: string,
    status: 'Received' | 'Connected' | 'Closed'
  ) => {
    if (!authedPassword) return;
    await fetch(`/api/partner/referrals/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-partner-password': authedPassword,
      },
      body: JSON.stringify({ status }),
    });
    await load(authedPassword);
  };

  const loginSpeech = `${t('partner.title')}. ${t('partner.subtitle')}`;
  const loginPlayback = useClipPlaybackStatus('partner_login', loginSpeech);

  return (
    <div className="min-h-screen bg-cream text-plum">
      <div className="mx-auto max-w-3xl p-4 sm:p-6 space-y-5">
        <a
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-bold underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('partner.backToApp')}</span>
        </a>

        {!authedPassword ? (
          <form
            onSubmit={handleLogin}
            className={`rounded-3xl border bg-white p-5 sm:p-6 shadow-sm space-y-4 transition-all ${
              loginPlayback.isActive
                ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15'
                : 'border-plum/15'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-6 w-6 text-plum shrink-0" aria-hidden="true" />
                <h1 className="text-xl font-bold">{t('partner.title')}</h1>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-plum/70">{t('common.demoData')}</span>
                <SpeakerButton
                  audioKey="partner_login"
                  text={loginSpeech}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            </div>
            <p className="text-xs leading-relaxed text-plum/85">{t('partner.subtitle')}</p>
            <input
              type="password"
              aria-label={t('partner.passwordPlaceholder')}
              data-testid="partner-pw-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('partner.passwordPlaceholder')}
              className="touch-target w-full rounded-2xl border border-plum/25 px-3.5 text-sm"
            />
            {err && (
              <ReadableText audioKey="partner_error" text={err}>
                <p className="text-xs font-bold text-emergency">{err}</p>
              </ReadableText>
            )}
            <div className="flex gap-2.5">
              <button
                type="submit"
                data-testid="partner-login-btn"
                className="touch-target flex-1 rounded-2xl bg-teal py-3 text-sm font-bold text-white"
              >
                {t('partner.signIn')}
              </button>
              <button
                type="button"
                data-testid="partner-quick-fill"
                onClick={async () => {
                  setPassword('tesfa-partner-2026');
                  if (await load('tesfa-partner-2026')) {
                    setAuthedPassword('tesfa-partner-2026');
                  }
                }}
                className="touch-target rounded-2xl border border-plum/20 bg-cream px-4 text-xs font-bold"
              >
                {t('partner.demoSignIn')}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 rounded-3xl border border-plum/15 bg-white p-5 shadow-sm">
              <ReadableText
                audioKey="partner_inbox_title"
                text={t('partner.inboxTitle', { count: referrals.length })}
                className="flex-1"
              >
                <div>
                  <p className="text-xs font-bold text-plum/70">{t('common.demoData')}</p>
                  <h1 className="text-xl font-bold">
                    {t('partner.inboxTitle', { count: referrals.length })}
                  </h1>
                </div>
              </ReadableText>
              <button
                type="button"
                onClick={() => setAuthedPassword(null)}
                className="touch-target shrink-0 rounded-xl border border-plum/20 px-4 text-xs font-bold"
              >
                {t('partner.signOut')}
              </button>
            </div>

            <section className="space-y-3">
              {referrals.map((ref) => {
                const packetText = `${t('partner.packetLabel')}: ${ref.consentedPacket.serviceType}, ${ref.consentedPacket.region}, ${ref.consentedPacket.contactPref}, ${ref.consentedPacket.urgency}`;
                const rowText = `${ref.caseCode}, ${ref.partnerName}, ${t(`status.states.${ref.status}`)}. ${packetText}`;
                return (
                  <div
                    key={ref.id}
                    data-testid={`partner-ref-${ref.caseCode}`}
                    className="rounded-3xl border border-plum/15 bg-white p-5 shadow-sm space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold">
                        {ref.caseCode} · {ref.partnerName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-teal">
                          {t(`status.states.${ref.status}`)}
                        </span>
                        <SpeakerButton
                          id={`partner_ref_${ref.id}`}
                          audioKey={`partner_ref_${ref.id}`}
                          text={rowText}
                          compact
                          ariaLabel={t('common.readAloud')}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-xl bg-cream p-3">
                      <Lock className="h-4 w-4 shrink-0 text-teal" aria-hidden="true" />
                      <span>{packetText}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['Received', 'Connected', 'Closed'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          data-testid={`set-status-${ref.caseCode}-${st}`}
                          onClick={() => void updateStatus(ref.id, st)}
                          className="touch-target rounded-xl border border-plum/20 bg-cream px-3.5 py-2 font-bold hover:bg-sunrise/40"
                        >
                          {t('partner.markLabel', { status: t(`status.states.${st}`) })}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="rounded-3xl border border-orange/30 bg-white p-5 space-y-2.5 text-xs">
              <ReadableText
                audioKey="partner_outbox_title"
                text={t('partner.outboxTitle', { count: outbox.length })}
              >
                <h2 className="font-bold">
                  {t('partner.outboxTitle', { count: outbox.length })}
                </h2>
              </ReadableText>
              {outbox.length === 0 ? (
                <ReadableText
                  audioKey="partner_outbox_empty"
                  text={t('partner.noMissedCheckins')}
                >
                  <p className="text-plum/75">{t('partner.noMissedCheckins')}</p>
                </ReadableText>
              ) : (
                outbox.map((o) => (
                  <ReadableText
                    key={o.id}
                    id={`outbox_${o.id}`}
                    audioKey={`outbox_${o.id}`}
                    text={o.message}
                    className="rounded-xl bg-cream p-2.5"
                  >
                    <p className="font-mono text-[11px]">{o.message}</p>
                  </ReadableText>
                ))
              )}
            </section>
          </>
        )}

        <footer className="flex justify-center border-t border-plum/15 pt-4">
          <PartnerLogo />
        </footer>
      </div>
    </div>
  );
}
