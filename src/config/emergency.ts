/**
 * CENTRAL EMERGENCY CONTACT CONFIGURATION
 * =============================================================================
 * VERIFY BEFORE DEMO: Confirm all numbers and operating hours with official
 * Ethiopian GBV/helpline authorities before any live presentation or deployment.
 * =============================================================================
 */

export interface EmergencyContact {
  id: string;
  labelKey: string;
  defaultLabel: string;
  number: string;
  telHref: string;
  availability: string;
  descriptionKey: string;
  defaultDescription: string;
  verifyStatus: 'VERIFY BEFORE DEMO';
}

export const EMERGENCY_CONFIG = {
  verifyNotice: 'VERIFY BEFORE DEMO',
  quickExitFallbackUrl:
    (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_QUICK_EXIT_URL) ||
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_QUICK_EXIT_URL) ||
    'https://www.wikipedia.org',
  helpline: {
    id: 'helpline-7711',
    labelKey: 'emergency.helplineLabel',
    defaultLabel: 'National GBV Helpline (7711)',
    number: '7711',
    telHref: 'tel:7711',
    availability: '24/7 toll-free (verify local carrier availability)',
    descriptionKey: 'emergency.helplineDesc',
    defaultDescription: 'Free confidential support and referrals in Ethiopia.',
    verifyStatus: 'VERIFY BEFORE DEMO',
  } satisfies EmergencyContact,
  police: {
    id: 'police-991',
    labelKey: 'emergency.policeLabel',
    defaultLabel: 'Emergency Police (991)',
    number: '991',
    telHref: 'tel:991',
    availability: '24/7 emergency dispatch',
    descriptionKey: 'emergency.policeDesc',
    defaultDescription: 'Immediate physical danger response. Never required to report.',
    verifyStatus: 'VERIFY BEFORE DEMO',
  } satisfies EmergencyContact,
  ewla: {
    id: 'ewla-legal',
    labelKey: 'emergency.ewlaLabel',
    defaultLabel: 'Ethiopian Women Lawyers Association (EWLA)',
    number: '+251 11 550 8394',
    telHref: 'tel:+251115508394',
    availability: 'Mon–Fri business hours (verify before demo)',
    descriptionKey: 'emergency.ewlaDesc',
    defaultDescription: 'Free legal aid and advocacy for women.',
    verifyStatus: 'VERIFY BEFORE DEMO',
  } satisfies EmergencyContact,
} as const;

export const ALL_EMERGENCY_CONTACTS: EmergencyContact[] = [
  EMERGENCY_CONFIG.helpline,
  EMERGENCY_CONFIG.police,
  EMERGENCY_CONFIG.ewla,
];
