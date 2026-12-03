import React, { useState } from 'react';
import { FolderSearch, CheckCircle2, Clock, Archive, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/state/appState';
import { NumberPad } from '@/components/NumberPad';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';

export function StatusCheckPage() {
  const { t } = useTranslation();
  const { lastCaseCode } = useAppState();
  const [code, setCode] = useState(lastCaseCode || '');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    caseCode: string;
    status: 'Received' | 'Connected' | 'Closed';
    region: string;
    expiresAt: string;
    consents: Array<{ id: string; what: string; who: string; when: string; revoked: boolean }>;
  } | null>(null);

  const checkStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    const res = await fetch('/api/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseCode: code.trim(), pin }),
    });
    if (!res.ok) {
      setError(t('status.notFoundError'));
      return;
    }
    setResult(await res.json());
  };

  const handleWithdrawDelete = async () => {
    const res = await fetch('/api/status', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseCode: code.trim(), pin }),
    });
    if (res.ok) {
      setResult(null);
      setCode('');
      setPin('');
      setError(t('status.withdrawnMsg'));
    }
  };

  const translateRegion = (region: string) => {
    const known = ['Addis Ababa', 'Oromia', 'Amhara', 'Tigray', 'Sidama', 'Dire Dawa'];
    return known.includes(region) ? t(`regions.${region}`) : region;
  };

  const resultSummary = result
    ? `${t('status.statusLabel')}: ${t(`status.states.${result.status}`)}. ${result.caseCode}, ${translateRegion(result.region)}`
    : '';
  const resultPlayback = useClipPlaybackStatus('status_result', resultSummary);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="rounded-3xl border border-plum/15 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <ReadableText audioKey="status_title" text={t('status.title')}>
          <div className="flex items-center gap-2.5">
            <FolderSearch className="h-5 w-5 text-teal shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold text-plum">{t('status.title')}</h1>
          </div>
        </ReadableText>

        <form onSubmit={checkStatus} className="space-y-4">
          <input
            type="text"
            aria-label={t('status.caseAria')}
            data-testid="status-case-input"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('status.casePlaceholder')}
            className="touch-target w-full rounded-2xl border border-plum/25 px-3.5 font-mono text-sm"
          />
          <div className="space-y-1">
            <div className="flex items-center justify-end">
              <SpeakerButton
                audioKey="status_pin_label"
                text={t('status.pinLabel')}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>
            <NumberPad value={pin} onChange={setPin} label={t('status.pinLabel')} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!code.trim() || pin.length !== 4}
              data-testid="check-status-btn"
              className="touch-target flex-1 rounded-2xl bg-teal py-3.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {t('status.checkBtn')}
            </button>
            <SpeakerButton
              audioKey="status_check_btn"
              text={t('status.checkBtn')}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>
        </form>

        {error && (
          <ReadableText audioKey="status_error" text={error}>
            <p className="text-xs font-bold text-emergency">{error}</p>
          </ReadableText>
        )}

        {result && (
          <div
            data-testid="status-result"
            className={`rounded-2xl p-4 space-y-3 transition-all ${
              resultPlayback.isActive
                ? 'bg-sunrise/50 ring-2 ring-teal/50'
                : 'bg-sunrise/30'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                {result.status === 'Connected' ? (
                  <CheckCircle2 className="h-10 w-10 text-teal shrink-0" aria-hidden="true" />
                ) : result.status === 'Closed' ? (
                  <Archive className="h-10 w-10 text-plum shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-10 w-10 text-orange shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="text-xs font-bold text-plum/75">{t('status.statusLabel')}</p>
                  <p className="text-xl font-bold text-plum">
                    {t(`status.states.${result.status}`)}
                  </p>
                  <p className="text-xs text-plum/85">
                    {result.caseCode} · {translateRegion(result.region)}
                  </p>
                </div>
              </div>
              <SpeakerButton
                audioKey="status_result"
                text={resultSummary}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>

            {result.consents.length > 0 && (
              <div className="rounded-xl bg-white p-3 text-xs space-y-1.5">
                <ReadableText
                  audioKey="status_consent_heading"
                  text={t('status.consentLedger')}
                >
                  <p className="font-bold text-plum">{t('status.consentLedger')}</p>
                </ReadableText>
                {result.consents.map((c) => {
                  const line = `${c.what} → ${c.who} (${c.revoked ? t('status.revoked') : t('status.active')})`;
                  return (
                    <ReadableText
                      key={c.id}
                      id={`consent_${c.id}`}
                      audioKey={`consent_${c.id}`}
                      text={line}
                    >
                      <p className="text-plum/85">{line}</p>
                    </ReadableText>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="withdraw-delete-btn"
                onClick={() => void handleWithdrawDelete()}
                className="touch-target flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emergency py-3 text-xs font-bold text-white"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('status.withdrawBtn')}</span>
              </button>
              <SpeakerButton
                audioKey="status_withdraw_btn"
                text={t('status.withdrawBtn')}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
