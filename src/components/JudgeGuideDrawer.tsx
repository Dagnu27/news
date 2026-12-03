import React, { useState } from 'react';
import { BookOpen, X, RotateCcw, CheckSquare, Wifi } from 'lucide-react';
import { useAppState, type AppScreen } from '@/state/appState';
import { ReadableText } from '@/components/SpeakerButton';

const SCREEN_GUIDE: Record<
  AppScreen,
  { what: string; howProtects: string; criterion: string; next: string; am: string }
> = {
  disguise: {
    what: 'Everyday Calendar app with month/week views, agenda, and tasks.',
    howProtects: 'Abuser inspecting shared phone sees an ordinary calendar and task reminders only.',
    criterion: 'Safety/Privacy 30%',
    next: 'Tap Work → Errands → Personal → Work (or search "enat").',
    am: 'ቀላል የቀን መቁጠሪያ ሽፋን ስክሪን።',
  },
  decoy: {
    what: 'Duress decoy showing harmless calendar events & tasks.',
    howProtects: 'Forced unlock reveals zero survivor data.',
    criterion: 'Safety/Privacy 30%',
    next: 'Return via Quick Exit or refresh.',
    am: 'የማስገደጃ ሽፋን የቀን መቁጠሪያ።',
  },
  onboarding: {
    what: 'Language selection, 3 skippable safety cards & trusted contact.',
    howProtects: 'Honest "What this app cannot hide" disclosure upfront.',
    criterion: 'Feasibility & Inclusion 25%',
    next: 'Finish setup to enter Tesfa Home.',
    am: 'ቋንቋ እና የደህንነት መግቢያ።',
  },
  home: {
    what: '6 big picture tiles with icon, short word & speaker button.',
    howProtects: 'Zero typing, calm sunrise/cream palette, Quick Exit always visible.',
    criterion: 'Feasibility & Inclusion 25%',
    next: 'Tap Tile 2 "Tell what happened" for tap-only report.',
    am: '6 ትላልቅ ምስላዊ ቁልፎች።',
  },
  help_now: {
    what: 'Giant 7711 & 991 dial buttons with honest disclaimer.',
    howProtects: 'States plainly the app never places silent or automatic calls.',
    criterion: 'Safety/Privacy 30%',
    next: 'Tap Nearest help or Back to Home.',
    am: 'አፋጣኝ የ7711 እና 991 ጥሪ።',
  },
  report: {
    what: 'Tap-only 6-step report + big NumberPad 4-digit PIN.',
    howProtects: 'No names, no free text, no perpetrator data; PIN hashed with Node scrypt.',
    criterion: 'Impact 25% + Safety 30%',
    next: 'Finish to get Case Code, then inspect /partner.',
    am: 'በመንካት ብቻ የሚሞላ ሪፖርት።',
  },
  status: {
    what: 'Anonymous Case Code + PIN status lookup & Withdraw/Delete.',
    howProtects: 'No account needed; one-tap delete wipes server & session artifacts.',
    criterion: 'Safety/Privacy 30%',
    next: 'Check seeded case TF-2026-101 (PIN 1234) or your new code.',
    am: 'የጉዳይ ሁኔታ መፈተሻ።',
  },
  near_me: {
    what: 'Free-first filtered directory with tel: and Maps links (DEMO DATA).',
    howProtects: 'Free public/NGO options always rank strictly before paid options.',
    criterion: 'Impact 25%',
    next: 'Try Lawyer & Counsellor or Money & Independence.',
    am: 'ነጻ አገልግሎቶች ይቀድማሉ።',
  },
  lawyer: {
    what: 'Free legal aid first, then verified pros with Trusted pro bono badge (SIMULATED).',
    howProtects: 'Survivor pays 0 ETB; fees never affect ranking.',
    criterion: 'Innovation & Sustainability 20%',
    next: 'Explore Money & Independence (Enat Bank).',
    am: 'ጠበቃና አማካሪ (ነጻ ይቀድማል)።',
  },
  money: {
    what: 'Enat Bank (proposed partner) financial safety & Safe Fund voucher (SIMULATED).',
    howProtects: 'No logins, balances, or report data shared with the bank; free help first.',
    criterion: 'Innovation & Sustainability 20%',
    next: 'Try Check-in 20s DEMO timer.',
    am: 'ገንዘብና ነፃነት (እናት ባንክ የታቀደ አጋር)።',
  },
  checkin: {
    what: 'Safe-return timer (incl. 20s DEMO) + Duress PIN.',
    howProtects: 'Duress PIN shows normal confirmation while silently flagging SIMULATED outbox.',
    criterion: 'Safety/Privacy 30%',
    next: 'Let 20s timer expire and check Partner Outbox.',
    am: 'የ20 ሰከንድ ሙከራ ቼክ-ኢን።',
  },
  safety_plan: {
    what: 'Session-only safety plan checklist.',
    howProtects: 'Never stored on phone or sent anywhere.',
    criterion: 'Impact 25%',
    next: 'Return Home.',
    am: 'የደህንነት እቅድ ዝርዝር።',
  },
  privacy: {
    what: 'Plain-language Privacy Promise & "What this app cannot hide".',
    howProtects: 'Transparent limits around browser history, icons & telecom logs.',
    criterion: 'Safety/Privacy 30%',
    next: 'Check Legal & Privacy Status.',
    am: 'የግላዊነት ቃል ኪዳን።',
  },
  legal_status: {
    what: 'Compliance by design status + consent ledger.',
    howProtects: 'Marks Ethiopian-law review as PENDING; zero real data processed.',
    criterion: 'Safety/Privacy 30%',
    next: 'Test Quick Exit.',
    am: 'የህግ እና ግላዊነት ሁኔታ።',
  },
  settings: {
    what: 'Audio-first, text size, contrast & Delete Everything.',
    howProtects: 'One-tap Delete wipes local preferences & memory.',
    criterion: 'Feasibility & Inclusion 25%',
    next: 'Return Home.',
    am: 'ቅንብሮች።',
  },
  roadmap: {
    what: 'Clearly labelled Roadmap slides (not fake features).',
    howProtects: 'Honest separation between built MVP and future operator/bank integrations.',
    criterion: 'Feasibility 25%',
    next: 'Return Home.',
    am: 'የወደፊት እቅድ።',
  },
};

const STORY_CHECKLIST = [
  '1. Calendar disguise -> secret taps unlock Tesfa',
  '2. Tap-only report -> Case Code + 4-digit PIN',
  '3. Partner updates status -> survivor checks status',
  '4. 20s Check-in missed -> SIMULATED outbox alert',
  '5. /demo split-screen -> *111# feature phone reaches same help',
  '6. Enat Bank Money & Independence -> Quick Exit to Calendar',
];

export function JudgeGuideDrawer() {
  const { demoMode, guideOpen, setGuideOpen, screen, textSize, setTextSize, language } =
    useAppState();
  const [guideLang, setGuideLang] = useState<'en' | 'am'>(language === 'am' ? 'am' : 'en');
  const [resetMsg, setResetMsg] = useState('');

  if (!demoMode) return null;

  const info = SCREEN_GUIDE[screen] ?? SCREEN_GUIDE.home;
  const screenText = `${guideLang === 'am' ? info.am : info.what} ${info.howProtects} ${info.next}`;
  const checklistText = STORY_CHECKLIST.join('. ');
  const criteriaText =
    'Safety, Privacy, Do No Harm 30%: Calendar disguise, tap-only, scrypt, honest limits. Impact 25%: Ethiopia 72h care, free-first services, Enat Bank independence. Feasibility and Inclusion 25%: Blind-first audio, 56px+ targets, *111# USSD. Innovation and Execution 20%: Live demo split screen, Safe Fund and Gap Insights.';

  const handleResetDemo = async () => {
    const res = await fetch('/api/demo/reset', { method: 'POST' });
    if (res.ok) {
      setResetMsg('Demo data reset to clean seed!');
      setTimeout(() => setResetMsg(''), 3000);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="judge-guide-btn"
        onClick={() => setGuideOpen(true)}
        className="fixed bottom-20 right-3 z-50 inline-flex items-center gap-1.5 rounded-full bg-plum px-3.5 py-2.5 text-xs font-bold text-white shadow-lg"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Guide
      </button>

      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Judge Guide"
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
        >
          <div className="h-full w-full max-w-sm overflow-y-auto bg-white p-4 text-xs text-plum space-y-3 shadow-xl">
            <div className="flex items-center justify-between border-b border-plum/15 pb-2">
              <h2 className="text-base font-bold">Judge Guide (Demo Mode)</h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setGuideLang((l) => (l === 'en' ? 'am' : 'en'))}
                  className="rounded-lg border border-plum/20 px-2 py-1 font-semibold"
                >
                  {guideLang === 'en' ? 'አማርኛ' : 'EN'}
                </button>
                <button
                  type="button"
                  aria-label="Close guide"
                  onClick={() => setGuideOpen(false)}
                  className="rounded-lg p-1.5 hover:bg-cream"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-cream p-2.5">
              <span className="inline-flex items-center gap-1 font-semibold text-teal">
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                Offline-ready PWA shell
              </span>
              <button
                type="button"
                onClick={() => setTextSize(textSize === 'm' ? 'l' : 'm')}
                className="rounded-lg border border-plum/20 bg-white px-2 py-1 font-semibold"
              >
                Presenter Size ({textSize.toUpperCase()})
              </button>
            </div>

            <ReadableText
              audioKey={`guide_screen_${screen}`}
              text={screenText}
              align="start"
              className="rounded-xl border border-plum/15 bg-sunrise/25 p-3"
            >
              <div className="space-y-1.5">
                <p className="font-bold uppercase text-[10px]">
                  Current Screen: {screen} · {info.criterion}
                </p>
                <p>
                  <strong>Does:</strong> {guideLang === 'am' ? info.am : info.what}
                </p>
                <p>
                  <strong>Protects her:</strong> {info.howProtects}
                </p>
                <p>
                  <strong>Next step:</strong> {info.next}
                </p>
              </div>
            </ReadableText>

            <div className="space-y-1">
              <ReadableText audioKey="guide_story_checklist" text={checklistText}>
                <p className="font-bold">4-Minute Story Checklist</p>
              </ReadableText>
              {STORY_CHECKLIST.map((item) => (
                <div key={item} className="flex items-start gap-1.5 rounded-lg bg-cream p-2">
                  <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <ReadableText
              audioKey="guide_criteria_map"
              text={criteriaText}
              align="start"
              className="rounded-xl border border-plum/15 p-2.5"
            >
              <div className="space-y-1">
                <p className="font-bold">Judging Criteria Map</p>
                <p>Safety/Privacy/Do No Harm (30%): Calendar disguise, tap-only, scrypt, honest limits.</p>
                <p>Impact (25%): Ethiopia 72h care, free-first services, Enat Bank independence.</p>
                <p>Feasibility & Inclusion (25%): Blind-first audio, 56px+ targets, *111# USSD.</p>
                <p>Innovation & Execution (20%): Live /demo split screen, Safe Fund & Gap Insights.</p>
              </div>
            </ReadableText>

            <button
              type="button"
              data-testid="reset-demo-btn"
              onClick={() => void handleResetDemo()}
              className="touch-target flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal px-3 py-2.5 font-bold text-white"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Demo Data
            </button>
            {resetMsg && <p className="font-bold text-teal">{resetMsg}</p>}
          </div>
        </div>
      )}
    </>
  );
}
