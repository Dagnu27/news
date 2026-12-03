/**
 * Central App & Emergency Configuration (Section 3, 5, 9, 11, 15)
 * =============================================================================
 * VERIFY BEFORE DEMO: Confirm all emergency numbers before any live demo.
 * =============================================================================
 */

export type EnatPartnerStatus = 'proposed' | 'confirmed';

export const APP_CONFIG = {
  realAppName:
    (typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_APP_REAL_NAME) ||
    'Tesfa',
  disguiseName: 'Calendar',
  enatPartnerStatus: ((typeof import.meta !== 'undefined' &&
    import.meta.env?.VITE_ENAT_PARTNER_STATUS) ||
    'proposed') as EnatPartnerStatus,
  ussdShortcode:
    (typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_USSD_SHORTCODE) ||
    '*111#',
  dataRegion:
    (typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_DATA_REGION) ||
    'ET-demo',
} as const;

export interface EmergencyContact {
  id: string;
  label: string;
  amLabel: string;
  number: string;
  telHref: string;
  availability: string;
  verifyNotice: 'VERIFY BEFORE DEMO';
}

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'helpline-7711',
    label: 'National GBV Helpline',
    amLabel: 'የ24/7 የእርዳታ ስልክ',
    number: '7711',
    telHref: 'tel:7711',
    availability: '24/7 toll-free (verify carrier access)',
    verifyNotice: 'VERIFY BEFORE DEMO',
  },
  {
    id: 'police-991',
    label: 'Emergency Police',
    amLabel: 'ድንገተኛ ፖሊስ',
    number: '991',
    telHref: 'tel:991',
    availability: '24/7 emergency dispatch (never required)',
    verifyNotice: 'VERIFY BEFORE DEMO',
  },
  {
    id: 'ewla-legal',
    label: 'EWLA Free Legal Aid',
    amLabel: 'የኢትዮጵያ ሴት ጠበቆች ማህበር',
    number: '+251 11 550 8394',
    telHref: 'tel:+251115508394',
    availability: 'Mon–Fri business hours',
    verifyNotice: 'VERIFY BEFORE DEMO',
  },
];
