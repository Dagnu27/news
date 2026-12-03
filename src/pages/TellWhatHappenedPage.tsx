import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  HandHeart,
  HeartPulse,
  Home,
  Coins,
  MessageSquareWarning,
  PhoneCall,
  Scale,
  ShieldAlert,
  Smartphone,
  SkipForward,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/state/appState';
import { playAudioClip } from '@/lib/audio';
import { ReadableText, SpeakerButton, useClipPlaybackStatus } from '@/components/SpeakerButton';
import { NumberPad } from '@/components/NumberPad';

const INCIDENTS = [
  { code: 'physical', icon: ShieldAlert },
  { code: 'sexual', icon: HeartPulse },
  { code: 'emotional', icon: MessageSquareWarning },
  { code: 'economic', icon: Coins },
  { code: 'online', icon: Smartphone },
  { code: 'other', icon: HandHeart },
] as const;

const HELP_TOGGLES = [
  { id: 'medical', icon: HeartPulse },
  { id: 'psychosocial', icon: UserCheck },
  { id: 'legal', icon: Scale },
  { id: 'shelter', icon: Home },
  { id: 'money', icon: Coins },
  { id: 'info', icon: HandHeart },
] as const;

const REGIONS = [
  'Addis Ababa',
  'Oromia',
  'Amhara',
  'Tigray',
  'Sidama',
  'Dire Dawa',
] as const;

export function TellWhatHappenedPage() {
  const { t } = useTranslation();
  const { language, muted, setLastCaseCode, setScreen } = useAppState();
  const [step, setStep] = useState(0); // 0..6
  const [incidents, setIncidents] = useState<string[]>([]);
  const [whenBand, setWhenBand] = useState('today');
  const [safeNow, setSafeNow] = useState<'yes' | 'no' | 'unsure'>('yes');
  const [wantedHelp, setWantedHelp] = useState<string[]>(['medical']);
  const [region, setRegion] = useState('Addis Ababa');
  const [contactPref, setContactPref] = useState('check_back');
  const [isMinor, setIsMinor] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ caseCode: string; referralCount: number } | null>(null);

  const stepPrompts = [
    { key: 'report_q1', text: t('report.q1Voice') },
    { key: 'report_q2', text: t('report.q2Voice') },
    { key: 'report_q3', text: t('report.q3Voice') },
    { key: 'report_q4', text: t('report.q4Voice') },
    { key: 'report_q5', text: t('report.q5Voice') },
    { key: 'report_q6', text: t('report.q6Voice') },
    { key: 'report_pin', text: t('report.pinVoice') },
  ];

  const currentPrompt = stepPrompts[step];
  const stepPlayback = useClipPlaybackStatus(currentPrompt.key, currentPrompt.text);
  const receiptVoiceText = receipt ? t('report.savedVoice', { caseCode: receipt.caseCode }) : '';
  const receiptPlayback = useClipPlaybackStatus('report_done', receiptVoiceText);

  const toggleArr = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSubmit = async () => {
    if (pin.length !== 4) return;
    setBusy(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidents,
          whenBand,
          safeNow,
          wantedHelp: wantedHelp.filter((x) => x !== 'info'),
          region,
          contactPref,
          isMinor,
          pin,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastCaseCode(data.caseCode);
        setReceipt(data);
        void playAudioClip(
          'report_done',
          t('report.savedVoice', { caseCode: data.caseCode }),
          language,
          muted
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (receipt) {
    const summaryText = `${t('report.caseCodeLabel')}: ${receipt.caseCode}. ${t('report.referralsCount', { count: receipt.referralCount })}`;
    return (
      <section
        className={`mx-auto max-w-xl rounded-3xl border bg-white p-5 sm:p-6 shadow-sm space-y-4 transition-all ${
          receiptPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/15' : 'border-teal/30'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-teal">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <h1 className="text-xl font-bold">{t('report.savedTitle')}</h1>
          </div>
          <SpeakerButton audioKey="report_done" text={receiptVoiceText} />
        </div>
        <div className="rounded-2xl bg-sunrise/35 p-5 space-y-2">
          <ReadableText audioKey="report_case_summary" text={summaryText}>
            <div className="text-center space-y-1.5">
              <p className="text-xs font-bold text-plum/80">{t('report.caseCodeLabel')}</p>
              <p data-testid="receipt-case-code" className="font-mono text-2xl font-bold tabular-nums text-plum">
                {receipt.caseCode}
              </p>
              <p className="text-xs font-semibold text-plum">
                {t('report.referralsCount', { count: receipt.referralCount })}
              </p>
            </div>
          </ReadableText>
        </div>
        <ReadableText
          audioKey="report_not_stored"
          text={t('report.notStoredNotice')}
          className="rounded-xl bg-cream px-4 py-3"
        >
          <p className="text-xs font-semibold leading-relaxed text-plum">
            {t('report.notStoredNotice')}
          </p>
        </ReadableText>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setScreen('status')}
            className="touch-target rounded-2xl bg-teal py-3 text-xs font-bold text-white"
          >
            {t('report.checkStatusBtn')}
          </button>
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="touch-target rounded-2xl border border-plum/20 bg-white py-3 text-xs font-bold text-plum"
          >
            {t('common.backToHome')}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Top controls: Back | Progress dots | Repeat | Skip */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (step === 0 ? setScreen('home') : setStep(step - 1))}
          className="touch-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-plum/20 bg-white px-3.5 text-xs font-bold text-plum"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t('common.back')}</span>
        </button>

        <div
          className="flex items-center gap-1.5"
          aria-label={t('common.stepOf', { current: step + 1, total: 7 })}
        >
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-5 bg-plum' : i < step ? 'w-2.5 bg-teal' : 'w-2.5 bg-plum/20'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={t('report.repeatQuestion')}
            onClick={() =>
              void playAudioClip(
                stepPrompts[step].key,
                stepPrompts[step].text,
                language,
                muted
              )
            }
            className="touch-target inline-flex items-center justify-center rounded-xl border border-plum/20 bg-sunrise px-3 text-plum"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          {step < 6 && (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="touch-target inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-plum/20 bg-white px-3 text-xs font-bold text-plum"
            >
              <span>{t('common.skip')}</span>
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Step 0: What happened (multi-select icons, zero typing) */}
      {step === 0 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-4 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-plum">{t('report.q1Title')}</h1>
              <p className="text-xs text-plum/75">{t('report.q1Hint')}</p>
            </div>
            <SpeakerButton audioKey="report_q1" text={stepPrompts[0].text} />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {INCIDENTS.map((item) => {
              const Icon = item.icon;
              const active = incidents.includes(item.code);
              const label = t(`report.incidents.${item.code}`);
              return (
                <div
                  key={item.code}
                  className={`flex items-start gap-1 rounded-2xl border p-2.5 transition-colors ${
                    active
                      ? 'border-plum bg-sunrise/40 ring-2 ring-plum'
                      : 'border-plum/15 bg-cream hover:bg-sunrise/20'
                  }`}
                >
                  <button
                    type="button"
                    data-testid={`incident-${item.code}`}
                    onClick={() => toggleArr(incidents, item.code, setIncidents)}
                    className="touch-target flex flex-1 flex-col items-start gap-2 p-1 text-left"
                  >
                    <div className="flex w-full items-center gap-1.5">
                      <Icon className="h-6 w-6 text-plum shrink-0" aria-hidden="true" />
                      {active && <Check className="h-4 w-4 text-plum shrink-0" aria-hidden="true" />}
                    </div>
                    <span className="text-sm font-bold text-plum">{label}</span>
                  </button>
                  <SpeakerButton
                    audioKey={`incident_${item.code}`}
                    text={label}
                    compact
                    ariaLabel={t('common.readAloud')}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex min-h-[48px] flex-1 items-center justify-between rounded-2xl bg-cream px-4 py-3 text-xs font-bold text-plum cursor-pointer">
              <span>{t('report.under18')}</span>
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(e) => setIsMinor(e.target.checked)}
                className="h-5 w-5 accent-plum"
              />
            </label>
            <SpeakerButton
              audioKey="report_under18"
              text={t('report.under18')}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>

          <button
            type="button"
            data-testid="report-next"
            onClick={() => setStep(1)}
            className="touch-target w-full rounded-2xl bg-teal py-3.5 text-sm font-bold text-white"
          >
            {t('common.next')}
          </button>
        </section>
      )}

      {/* Step 1: When */}
      {step === 1 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-3 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.q2Title')}</h1>
            <SpeakerButton audioKey="report_q2" text={stepPrompts[1].text} />
          </div>
          {(['today', 'week', 'longer'] as const).map((val) => {
            const label = t(`report.whenOptions.${val}`);
            return (
              <div key={val} className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid={`when-${val}`}
                  onClick={() => {
                    setWhenBand(val);
                    setStep(2);
                  }}
                  className="touch-target flex-1 rounded-2xl border border-plum/15 bg-cream px-4 py-3.5 text-left text-sm font-bold text-plum hover:bg-sunrise/25 transition-colors"
                >
                  {label}
                </button>
                <SpeakerButton
                  audioKey={`when_${val}`}
                  text={label}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            );
          })}
        </section>
      )}

      {/* Step 2: Are you safe now */}
      {step === 2 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-3 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.q3Title')}</h1>
            <SpeakerButton audioKey="report_q3" text={stepPrompts[2].text} />
          </div>
          {safeNow === 'no' && (
            <div className="rounded-2xl border border-emergency/25 bg-emergency/10 p-4 text-xs space-y-2.5">
              <ReadableText audioKey="report_danger_alert" text={t('report.dangerAlert')}>
                <p className="font-bold text-emergency">{t('report.dangerAlert')}</p>
              </ReadableText>
              <a
                href="tel:7711"
                className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-emergency px-4 py-2 font-bold text-white"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>{t('report.call7711')}</span>
              </a>
            </div>
          )}
          {(['yes', 'unsure', 'no'] as const).map((val) => {
            const label = t(`report.safeOptions.${val}`);
            return (
              <div key={val} className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid={`safe-${val}`}
                  onClick={() => {
                    setSafeNow(val);
                    if (val !== 'no') setStep(3);
                  }}
                  className="touch-target flex-1 rounded-2xl border border-plum/15 bg-cream px-4 py-3.5 text-left text-sm font-bold text-plum hover:bg-sunrise/25 transition-colors"
                >
                  {label}
                </button>
                <SpeakerButton
                  audioKey={`safe_${val}`}
                  text={label}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            );
          })}
          {safeNow === 'no' && (
            <button
              type="button"
              onClick={() => setStep(3)}
              className="touch-target w-full rounded-2xl bg-teal py-3 text-sm font-bold text-white"
            >
              {t('report.continueReport')}
            </button>
          )}
        </section>
      )}

      {/* Step 3: Consent toggles */}
      {step === 3 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-4 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.q4Title')}</h1>
            <SpeakerButton audioKey="report_q4" text={stepPrompts[3].text} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {HELP_TOGGLES.map((opt) => {
              const Icon = opt.icon;
              const active = wantedHelp.includes(opt.id);
              const label = t(`report.helpToggles.${opt.id}`);
              return (
                <div
                  key={opt.id}
                  className={`flex items-start gap-1 rounded-2xl border p-2.5 transition-colors ${
                    active
                      ? 'border-teal bg-teal/10 ring-2 ring-teal'
                      : 'border-plum/15 bg-cream hover:bg-sunrise/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleArr(wantedHelp, opt.id, setWantedHelp)}
                    className="touch-target flex flex-1 flex-col items-start gap-2 p-1 text-left"
                  >
                    <div className="flex w-full items-center gap-1.5">
                      <Icon className="h-5 w-5 text-plum shrink-0" aria-hidden="true" />
                      {active && <Check className="h-4 w-4 text-teal shrink-0" aria-hidden="true" />}
                    </div>
                    <span className="text-xs font-bold text-plum">{label}</span>
                  </button>
                  <SpeakerButton
                    audioKey={`help_toggle_${opt.id}`}
                    text={label}
                    compact
                    ariaLabel={t('common.readAloud')}
                  />
                </div>
              );
            })}
          </div>
          <button
            type="button"
            data-testid="report-next"
            onClick={() => setStep(4)}
            className="touch-target w-full rounded-2xl bg-teal py-3.5 text-sm font-bold text-white"
          >
            {t('common.next')}
          </button>
        </section>
      )}

      {/* Step 4: Region */}
      {step === 4 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-4 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.q5Title')}</h1>
            <SpeakerButton audioKey="report_q5" text={stepPrompts[4].text} />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {REGIONS.map((r) => {
              const label = t(`regions.${r}`);
              return (
                <div key={r} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`region-${r}`}
                    onClick={() => {
                      setRegion(r);
                      setStep(5);
                    }}
                    className="touch-target flex-1 rounded-2xl border border-plum/15 bg-cream px-3 py-3 text-xs font-bold text-plum hover:bg-sunrise/25 transition-colors"
                  >
                    {label}
                  </button>
                  <SpeakerButton
                    audioKey={`region_${r}`}
                    text={label}
                    compact
                    ariaLabel={t('common.readAloud')}
                  />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Step 5: Contact preference */}
      {step === 5 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-3 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.q6Title')}</h1>
            <SpeakerButton audioKey="report_q6" text={stepPrompts[5].text} />
          </div>
          {(['check_back', 'call', 'sms'] as const).map((val) => {
            const label = t(`report.contactOptions.${val}`);
            return (
              <div key={val} className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid={`contact-${val}`}
                  onClick={() => {
                    setContactPref(val);
                    setStep(6);
                  }}
                  className="touch-target flex-1 rounded-2xl border border-plum/15 bg-cream px-4 py-3.5 text-left text-xs font-bold text-plum hover:bg-sunrise/25 transition-colors"
                >
                  {label}
                </button>
                <SpeakerButton
                  audioKey={`contact_${val}`}
                  text={label}
                  compact
                  ariaLabel={t('common.readAloud')}
                />
              </div>
            );
          })}
        </section>
      )}

      {/* Step 6: 4-digit PIN on big NumberPad */}
      {step === 6 && (
        <section
          className={`rounded-3xl border bg-white p-5 shadow-sm space-y-4 transition-all ${
            stepPlayback.isActive ? 'border-teal ring-2 ring-teal/40 bg-sunrise/10' : 'border-plum/15'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-plum">{t('report.pinTitle')}</h1>
            <SpeakerButton audioKey="report_pin" text={stepPrompts[6].text} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-end">
              <SpeakerButton
                audioKey="report_pin_label"
                text={t('report.pinLabel')}
                compact
                ariaLabel={t('common.readAloud')}
              />
            </div>
            <NumberPad value={pin} onChange={setPin} label={t('report.pinLabel')} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || pin.length !== 4}
              data-testid="submit-report-btn"
              onClick={() => void handleSubmit()}
              className="touch-target flex-1 rounded-2xl bg-teal py-3.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {busy ? t('report.savingBtn') : t('report.submitBtn')}
            </button>
            <SpeakerButton
              audioKey="report_submit_btn"
              text={t('report.submitBtn')}
              compact
              ariaLabel={t('common.readAloud')}
            />
          </div>
        </section>
      )}
    </div>
  );
}
