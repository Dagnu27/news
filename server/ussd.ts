/**
 * Pure TypeScript USSD *111# State Machine (Section 11)
 * =============================================================================
 * - Connected to the same backend store as the PWA
 * - Screens <= 160 characters, <= 5 numbered options (plus 0 Exit)
 * - 90-second session timeout, * Back, 0 Exit
 * - SMS fallback keywords: HELP, SAFE
 * - Phone numbers never stored raw (HMAC-SHA256 only)
 * =============================================================================
 */

export type UssdLang = 'am' | 'om' | 'ti' | 'en';

export interface UssdSessionState {
  sessionId: string;
  phoneHmac: string;
  lang: UssdLang;
  step:
    | 'LANG'
    | 'PRIVACY_PIN'
    | 'MENU'
    | 'URGENT'
    | 'SERVICES'
    | 'REPORT_TYPE'
    | 'REPORT_REGION'
    | 'REPORT_HELP'
    | 'CHECKIN_MENU'
    | 'CHECKIN_TIMER'
    | 'LAWYER'
    | 'MONEY';
  pin?: string;
  draftReport?: {
    incidentCode?: string;
    region?: string;
    helpCode?: string;
  };
  expiresAtMs: number;
}

export interface UssdReportInput {
  incidents: string[];
  region: string;
  wantedHelp: string[];
  pin: string;
  channel: 'ussd';
}

export interface UssdBackendCallbacks {
  onCreateReport: (input: UssdReportInput) => { caseCode: string };
  onStartCheckin: (durationSeconds: number) => void;
  onUrgentCheckin: () => void;
}

export interface UssdResponse {
  action: 'CON' | 'END';
  message: string;
  session: UssdSessionState;
}

export const USSD_SESSION_TTL_MS = 90_000; // Section 11: 90-second timeout
export const USSD_MAX_CHARS = 160;
const REGIONS = ['Addis Ababa', 'Oromia', 'Amhara', 'Tigray', 'Sidama'];

const COPY: Record<
  UssdLang,
  {
    privacyPin: string;
    menu: string;
    urgent: string;
    services: string;
    reportType: string;
    reportRegion: string;
    reportHelp: string;
    checkinMenu: string;
    checkinTimer: string;
    lawyer: string;
    money: string;
    bye: string;
    timeout: string;
  }
> = {
  en: {
    privacyPin: 'Operator logs USSD. Set 4-digit PIN (0 Exit):',
    menu: 'Tesfa:\n1 Urgent 7711\n2 Find help\n3 Report\n4 Check-in\n5 Care 6 Money\n0 Exit',
    urgent: 'Urgent:\nCall 7711 (24/7)\nPolice 991\n* Back 0 Exit',
    services: 'Free first:\n1 Gandhi OSC\n2 EWLA Legal\n3 AWSAD Shelter\n* Back 0 Exit',
    reportType: 'Type:\n1 Hurt body\n2 Forced sex\n3 Threats\n4 Money/Other\n* Back',
    reportRegion: 'Region:\n1 Addis\n2 Oromia\n3 Amhara\n4 Tigray\n5 Sidama',
    reportHelp: 'Help wanted:\n1 Medical\n2 Shelter\n3 Legal\n4 Info only',
    checkinMenu: 'Check-in:\n1 I am safe\n2 Timer\n3 Need help\n* Back 0 Exit',
    checkinTimer: 'Timer:\n1 20s DEMO\n2 30 min\n3 1 hour\n* Back 0 Exit',
    lawyer: 'Free first:\n1 Free EWLA Legal\n2 Counsellor\n3 Both\n* Back 0 Exit',
    money: 'Enat Bank (Proposed): Visit branch in person; ask women savings. Free help 1st.\n* Back',
    bye: 'Closed safely.',
    timeout: '90s timeout for safety. Dial again.',
  },
  am: {
    privacyPin: 'USSD ይመዘገባል። ባለ 4 አሃዝ PIN ይፍጠሩ (0 ውጣ):',
    menu: 'ተስፋ:\n1 7711\n2 እርዳታ\n3 ሪፖርት\n4 ቼክ-ኢን\n5 ጠበቃ 6 ገንዘብ\n0 ውጣ',
    urgent: 'አፋጣኝ:\n7711 ወይም 991 ይደውሉ\n* ተመለስ 0 ውጣ',
    services: 'ነጻ ይቀድማል:\n1 ጋንዲ OSC\n2 EWLA ህግ\n3 AWSAD መጠለያ\n* ተመለስ',
    reportType: 'ዓይነት:\n1 አካላዊ\n2 ወሲባዊ\n3 ዛቻ\n4 ገንዘብ/ሌላ\n* ተመለስ',
    reportRegion: 'ክልል:\n1 አዲስ\n2 ኦሮሚያ\n3 አማራ\n4 ትግራይ\n5 ሲዳማ',
    reportHelp: 'እርዳታ:\n1 ህክምና\n2 መጠለያ\n3 ህግ\n4 መረጃ',
    checkinMenu: '1 ደህና ነኝ\n2 ሰዓት\n3 እርዳታ\n* ተመለስ 0 ውጣ',
    checkinTimer: 'ሰዓት:\n1 20s DEMO\n2 30 ደ\n3 1 ሰ\n* ተመለስ',
    lawyer: 'ነጻ ይቀድማል:\n1 ነጻ EWLA\n2 አማካሪ\n3 ሁለቱም\n* ተመለስ',
    money: 'እናት ባንክ (የታቀደ): በቅርንጫፍ ይጠይቁ። ነጻ እርዳታ ይቀድማል። * ተመለስ',
    bye: 'በደህና ተዘግቷል።',
    timeout: '90 ሰከንድ አልፏል። እንደገና ይደውሉ።',
  },
  om: {
    privacyPin: 'USSD ni galmaa’a. PIN dijiitii 4 uumi (0 Bahi):',
    menu: 'Tesfa:\n1 7711\n2 Gargaarsa\n3 Gabaasa\n4 Sakatta’a\n5 Seera 6 Maallaqa\n0 Bahi',
    urgent: 'Ariifataa:\n7711 ykn 991 bilbili\n* Deebi’i 0 Bahi',
    services: 'Bilisaa dursa:\n1 Gandhi OSC\n2 EWLA Seera\n3 AWSAD\n* Deebi’i',
    reportType: 'Gosa:\n1 Qaama\n2 Saalaa\n3 Doorsisa\n4 Maallaqa\n* Deebi’i',
    reportRegion: 'Naannoo:\n1 Finfinnee\n2 Oromiyaa\n3 Amaaraa\n4 Tigraay\n5 Sidaamaa',
    reportHelp: 'Deeggarsa:\n1 Yaala\n2 Qubsuma\n3 Seera\n4 Odeeffannoo',
    checkinMenu: '1 Nagaa\n2 Sa’aatii\n3 Gargaarsa\n* Deebi’i 0 Bahi',
    checkinTimer: '1 20s DEMO\n2 Daq 30\n3 Sa’a 1\n* Deebi’i',
    lawyer: 'Bilisaa dursa:\n1 EWLA\n2 Gorsaa\n3 Lama\n* Deebi’i',
    money: 'Enat Bank (Proposed): Damee biratti gaafadhu. Bilisaa dursa. * Deebi’i',
    bye: 'Nagaatti.',
    timeout: 'Yeroon 90s dhumeera.',
  },
  ti: {
    privacyPin: 'USSD ይምዝገብ። 4-ቁጽሪ PIN ፍጠሪ (0 ውጻእ):',
    menu: 'ተስፋ:\n1 7711\n2 ሓገዝ\n3 ጸብጻብ\n4 ምርግጋጽ\n5 ጠበቃ 6 ገንዘብ\n0 ውጻእ',
    urgent: 'ህጹጽ:\n7711 ወይ 991 ደውሊ\n* ተመለስ 0 ውጻእ',
    services: 'ነጻ ይቅድም:\n1 ጋንዲ\n2 EWLA\n3 AWSAD\n* ተመለስ',
    reportType: 'ዓይነት:\n1 ኣካላዊ\n2 ጾታዊ\n3 ምፍርራሕ\n4 ገንዘብ\n* ተመለስ',
    reportRegion: 'ክልል:\n1 ኣዲስ\n2 ኦሮሚያ\n3 ኣምሓራ\n4 ትግራይ\n5 ሲዳማ',
    reportHelp: 'ሓገዝ:\n1 ሕክምና\n2 መዕቆቢ\n3 ሕጊ\n4 ሓበሬታ',
    checkinMenu: '1 ደሓን\n2 ሰዓት\n3 ሓገዝ\n* ተመለስ 0 ውጻእ',
    checkinTimer: '1 20s DEMO\n2 30 ደ\n3 1 ሰ\n* ተመለስ',
    lawyer: 'ነጻ ይቅድም:\n1 EWLA\n2 ኣማኻሪ\n3 ክልቲኡ\n* ተመለስ',
    money: 'Enat Bank (Proposed): ናብ ጨንፈር ኪዲ። ነጻ ሓገዝ ይቅድም። * ተመለስ',
    bye: 'ብሰላም ተዓጽዩ።',
    timeout: '90s ኣብቂዑ።',
  },
};

export function clampUssd(msg: string): string {
  return msg.length <= USSD_MAX_CHARS
    ? msg
    : msg.slice(0, USSD_MAX_CHARS - 3) + '...';
}

export function createInitialUssdSession(
  sessionId: string,
  phoneHmac: string,
  nowMs: number = Date.now()
): UssdSessionState {
  return {
    sessionId,
    phoneHmac,
    lang: 'en',
    step: 'LANG',
    expiresAtMs: nowMs + USSD_SESSION_TTL_MS,
  };
}

export function handleSmsFallbackKeyword(keyword: string): string {
  const k = keyword.trim().toUpperCase();
  if (k === 'HELP') {
    return clampUssd('SIMULATED SMS: Urgent help -> Call 7711 (24/7) or 991. Dial *111# anytime.');
  }
  if (k === 'SAFE') {
    return clampUssd('SIMULATED SMS: Safe check-in recorded. Stay well.');
  }
  return clampUssd('SIMULATED SMS: Text HELP for 7711 or SAFE to check in.');
}

export function processUssdInput(
  session: UssdSessionState,
  rawText: string,
  callbacks: UssdBackendCallbacks,
  nowMs: number = Date.now(),
  shortcode: string = '*111#'
): UssdResponse {
  const c = COPY[session.lang];

  if (nowMs > session.expiresAtMs) {
    return { action: 'END', message: clampUssd(c.timeout), session };
  }

  const input = rawText.trim();
  const next: UssdSessionState = {
    ...session,
    expiresAtMs: nowMs + USSD_SESSION_TTL_MS,
    draftReport: { ...(session.draftReport ?? {}) },
  };

  if (input === '0') {
    return { action: 'END', message: clampUssd(c.bye), session: next };
  }

  if (input === '*' && next.step !== 'LANG') {
    next.step = 'MENU';
    return { action: 'CON', message: clampUssd(COPY[next.lang].menu), session: next };
  }

  if (session.step === 'LANG' && (input === '' || input === shortcode || input === '*111#')) {
    return {
      action: 'CON',
      message: clampUssd('Tesfa:\n1 አማርኛ\n2 Afaan Oromoo\n3 ትግርኛ\n4 English\n0 Exit'),
      session: next,
    };
  }

  switch (session.step) {
    case 'LANG': {
      const map: Record<string, UssdLang> = { '1': 'am', '2': 'om', '3': 'ti', '4': 'en' };
      next.lang = map[input] ?? 'en';
      next.step = 'PRIVACY_PIN';
      return { action: 'CON', message: clampUssd(COPY[next.lang].privacyPin), session: next };
    }

    case 'PRIVACY_PIN': {
      if (!/^\d{4}$/.test(input)) {
        return { action: 'CON', message: clampUssd(COPY[next.lang].privacyPin), session: next };
      }
      next.pin = input;
      next.step = 'MENU';
      return { action: 'CON', message: clampUssd(COPY[next.lang].menu), session: next };
    }

    case 'MENU': {
      if (input === '1') {
        next.step = 'URGENT';
        return { action: 'CON', message: clampUssd(c.urgent), session: next };
      }
      if (input === '2') {
        next.step = 'SERVICES';
        return { action: 'CON', message: clampUssd(c.services), session: next };
      }
      if (input === '3') {
        next.step = 'REPORT_TYPE';
        return { action: 'CON', message: clampUssd(c.reportType), session: next };
      }
      if (input === '4') {
        next.step = 'CHECKIN_MENU';
        return { action: 'CON', message: clampUssd(c.checkinMenu), session: next };
      }
      if (input === '5') {
        next.step = 'LAWYER';
        return { action: 'CON', message: clampUssd(c.lawyer), session: next };
      }
      if (input === '6') {
        next.step = 'MONEY';
        return { action: 'CON', message: clampUssd(c.money), session: next };
      }
      return { action: 'CON', message: clampUssd(c.menu), session: next };
    }

    case 'REPORT_TYPE': {
      const map: Record<string, string> = {
        '1': 'physical',
        '2': 'sexual',
        '3': 'emotional',
        '4': 'economic',
      };
      next.draftReport!.incidentCode = map[input] ?? 'other';
      next.step = 'REPORT_REGION';
      return { action: 'CON', message: clampUssd(c.reportRegion), session: next };
    }

    case 'REPORT_REGION': {
      const idx = Math.max(0, Math.min(REGIONS.length - 1, Number(input) - 1));
      next.draftReport!.region = REGIONS[idx] ?? 'Addis Ababa';
      next.step = 'REPORT_HELP';
      return { action: 'CON', message: clampUssd(c.reportHelp), session: next };
    }

    case 'REPORT_HELP': {
      const helpMap: Record<string, string> = {
        '1': 'medical',
        '2': 'shelter',
        '3': 'legal',
        '4': 'info',
      };
      const help = helpMap[input] ?? 'info';
      const created = callbacks.onCreateReport({
        incidents: [next.draftReport!.incidentCode ?? 'other'],
        region: next.draftReport!.region ?? 'Addis Ababa',
        wantedHelp: help === 'info' ? [] : [help],
        pin: next.pin ?? '1234',
        channel: 'ussd',
      });
      return {
        action: 'END',
        message: clampUssd(
          `Saved (${next.draftReport!.region}). Code: ${created.caseCode}. PIN: ${next.pin ?? '1234'}. Check in PWA or call 7711.`
        ),
        session: next,
      };
    }

    case 'CHECKIN_MENU': {
      if (input === '1') {
        return { action: 'END', message: clampUssd('SIMULATED: Safe check-in recorded.'), session: next };
      }
      if (input === '2') {
        next.step = 'CHECKIN_TIMER';
        return { action: 'CON', message: clampUssd(c.checkinTimer), session: next };
      }
      if (input === '3') {
        callbacks.onUrgentCheckin();
        return {
          action: 'END',
          message: clampUssd('SIMULATED Alert flagged. Call 7711 or 991 now.'),
          session: next,
        };
      }
      return { action: 'CON', message: clampUssd(c.checkinMenu), session: next };
    }

    case 'CHECKIN_TIMER': {
      const secs = input === '1' ? 20 : input === '2' ? 1800 : 3600;
      callbacks.onStartCheckin(secs);
      return {
        action: 'END',
        message: clampUssd(`SIMULATED: ${secs < 60 ? '20s DEMO' : `${secs / 60}m`} timer started.`),
        session: next,
      };
    }

    default:
      return { action: 'CON', message: clampUssd(c.menu), session: next };
  }
}
