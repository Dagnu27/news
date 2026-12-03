import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { UssdSessionState } from './ussd.js';

export interface SeedData {
  services: Array<{
    id: string;
    name: string;
    organization: string;
    region: string;
    city: string;
    serviceTypes: string[];
    languages: string[];
    isFree: boolean;
    costLabel: string;
    isChildSafe: boolean;
    accessible: string[];
    phone: string;
    lat: number;
    lng: number;
    hours: string;
    isDemo: true;
  }>;
  professionals: Array<{
    id: string;
    displayName: string;
    role: 'lawyer' | 'counsellor';
    trustedBadge: boolean;
    proBonoSlotsMonthly: number;
    languages: string[];
    regions: string[];
    isFree: boolean;
    priceEtb: number;
    waitEstimate: string;
    isDemo: true;
  }>;
  enatBranches: Array<{
    id: string;
    name: string;
    region: string;
    area: string;
    note: string;
    isDemo: true;
  }>;
  sampleCases: Array<{
    caseCode: string;
    pin: string;
    incidents: string[];
    whenBand: string;
    safeNow: string;
    wantedHelp: string[];
    region: string;
    contactPref: string;
    isMinor: boolean;
    status: 'Received' | 'Connected' | 'Closed';
  }>;
  trendSeedCounts: Array<{
    region: string;
    incidentType: string;
    count: number;
  }>;
}

export interface StoredReport {
  id: string;
  caseCode: string;
  pinHash: string;
  pinSalt: string;
  incidents: string[];
  whenBand: string;
  safeNow: string;
  wantedHelp: string[];
  region: string;
  contactPref: string;
  isMinor: boolean;
  channel: 'pwa' | 'ussd';
  status: 'Received' | 'Connected' | 'Closed';
  retentionDays: number;
  expiresAt: string;
  createdAt: string;
}

export interface StoredReferral {
  id: string;
  caseCode: string;
  partnerId: string;
  partnerName: string;
  serviceType: string;
  consentedPacket: {
    serviceType: string;
    region: string;
    contactPref: string;
    urgency: string;
  };
  status: 'Received' | 'Connected' | 'Closed';
  createdAt: string;
}

export interface StoredBooking {
  id: string;
  bookingCode: string;
  professionalId: string;
  professionalName: string;
  isProBono: boolean;
  priceEtb: number;
  platformFeeEtb: number;
  survivorFeeEtb: 0;
  voucherCode?: string;
  status: 'Requested (SIMULATED)';
  createdAt: string;
}

export interface StoredCheckin {
  id: string;
  trustedPerson: string;
  deadlineAt: string;
  pinHash: string;
  pinSalt: string;
  duressPinHash?: string;
  status: 'active' | 'safe' | 'missed' | 'duress_silent';
  createdAt: string;
}

export interface OutboxEntry {
  id: string;
  checkinId: string;
  kind: 'missed_timer' | 'duress_silent' | 'ussd_urgent';
  message: string;
  createdAt: string;
  simulated: true;
}

function loadSeed(): SeedData {
  const candidates = [
    path.resolve(process.cwd(), 'server/seed.json'),
    path.resolve(process.cwd(), 'seed.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf8')) as SeedData;
    }
  }
  throw new Error('Could not locate server/seed.json');
}

export function hashPinScrypt(pin: string, salt?: string): { hash: string; salt: string } {
  const s = salt ?? randomBytes(16).toString('hex');
  const derived = scryptSync(pin, s, 32).toString('hex');
  return { hash: derived, salt: s };
}

export function verifyPinScrypt(pin: string, salt: string, expectedHash: string): boolean {
  const candidate = scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export function hmacPhone(phone: string): string {
  const secret = process.env.USSD_HMAC_SECRET || 'demo-only-replace-with-32-byte-secret';
  return createHmac('sha256', secret).update(phone.replace(/\s+/g, '')).digest('hex');
}

export interface InMemoryStore {
  seed: SeedData;
  reports: StoredReport[];
  referrals: StoredReferral[];
  bookings: StoredBooking[];
  checkins: StoredCheckin[];
  outbox: OutboxEntry[];
  ussdSessions: Map<string, UssdSessionState>;
  consents: Array<{
    id: string;
    caseCode: string;
    what: string;
    who: string;
    when: string;
    revoked: boolean;
  }>;
}

function buildInitialStore(): InMemoryStore {
  const seed = loadSeed();
  const nowIso = new Date().toISOString();
  const reports: StoredReport[] = seed.sampleCases.map((sc) => {
    const { hash, salt } = hashPinScrypt(sc.pin);
    return {
      id: randomUUID(),
      caseCode: sc.caseCode,
      pinHash: hash,
      pinSalt: salt,
      incidents: sc.incidents,
      whenBand: sc.whenBand,
      safeNow: sc.safeNow,
      wantedHelp: sc.wantedHelp,
      region: sc.region,
      contactPref: sc.contactPref,
      isMinor: sc.isMinor,
      channel: 'pwa',
      status: sc.status,
      retentionDays: 90,
      expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
      createdAt: nowIso,
    };
  });

  const referrals: StoredReferral[] = [
    {
      id: 'ref-seed-1',
      caseCode: 'TF-2026-101',
      partnerId: 'svc-gandhi-osc',
      partnerName: 'Gandhi Memorial One Stop Centre (DEMO)',
      serviceType: 'medical',
      consentedPacket: {
        serviceType: 'medical',
        region: 'Addis Ababa',
        contactPref: 'check_back',
        urgency: 'Prompt',
      },
      status: 'Received',
      createdAt: nowIso,
    },
    {
      id: 'ref-seed-2',
      caseCode: 'TF-2026-202',
      partnerId: 'svc-ewla-addis',
      partnerName: 'EWLA Free Legal Aid Clinic (DEMO)',
      serviceType: 'legal',
      consentedPacket: {
        serviceType: 'legal',
        region: 'Oromia',
        contactPref: 'check_back',
        urgency: 'Standard',
      },
      status: 'Connected',
      createdAt: nowIso,
    },
  ];

  const { hash: chkHash, salt: chkSalt } = hashPinScrypt('1234');
  const checkins: StoredCheckin[] = [
    {
      id: 'chk-seed-1',
      trustedPerson: 'Sister Selam (DEMO)',
      deadlineAt: new Date(Date.now() + 3600_000).toISOString(),
      pinHash: chkHash,
      pinSalt: chkSalt,
      status: 'active',
      createdAt: nowIso,
    },
  ];

  const consents = referrals.map((r) => ({
    id: `con-${r.id}`,
    caseCode: r.caseCode,
    what: `Minimal referral (${r.serviceType})`,
    who: r.partnerName,
    when: nowIso,
    revoked: false,
  }));

  return {
    seed,
    reports,
    referrals,
    bookings: [],
    checkins,
    outbox: [],
    ussdSessions: new Map(),
    consents,
  };
}

let storeInstance: InMemoryStore = buildInitialStore();

export function getStore(): InMemoryStore {
  return storeInstance;
}

export function resetDemoStore(): InMemoryStore {
  storeInstance = buildInitialStore();
  return storeInstance;
}

export function createReportInStore(input: {
  incidents: string[];
  whenBand?: string;
  safeNow?: string;
  wantedHelp: string[];
  region: string;
  contactPref?: string;
  isMinor?: boolean;
  pin: string;
  channel: 'pwa' | 'ussd';
}): StoredReport {
  const s = getStore();
  const caseCode = `TF-${Math.floor(1000 + Math.random() * 9000)}`;
  const { hash, salt } = hashPinScrypt(input.pin);
  const now = new Date().toISOString();
  const report: StoredReport = {
    id: randomUUID(),
    caseCode,
    pinHash: hash,
    pinSalt: salt,
    incidents: input.incidents.length ? input.incidents : ['other'],
    whenBand: input.whenBand || 'today',
    safeNow: input.safeNow || 'unsure',
    wantedHelp: input.wantedHelp,
    region: input.region || 'Addis Ababa',
    contactPref: input.contactPref || 'check_back',
    isMinor: Boolean(input.isMinor),
    channel: input.channel,
    status: 'Received',
    retentionDays: 90,
    expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
    createdAt: now,
  };
  s.reports.unshift(report);

  // Create minimal consented referral packets for each opted-in help service
  for (const svcType of report.wantedHelp) {
    const partner =
      s.seed.services.find(
        (svc) =>
          svc.isFree &&
          svc.serviceTypes.includes(svcType) &&
          (!report.isMinor || svc.isChildSafe)
      ) || s.seed.services[0];
    if (!partner) continue;

    s.referrals.unshift({
      id: randomUUID(),
      caseCode: report.caseCode,
      partnerId: partner.id,
      partnerName: partner.name,
      serviceType: svcType,
      consentedPacket: {
        serviceType: svcType,
        region: report.region,
        contactPref: report.contactPref,
        urgency: report.safeNow === 'no' ? 'Urgent' : 'Standard',
      },
      status: 'Received',
      createdAt: now,
    });

    s.consents.unshift({
      id: randomUUID(),
      caseCode: report.caseCode,
      what: `Minimal referral (${svcType})`,
      who: partner.name,
      when: now,
      revoked: false,
    });
  }

  return report;
}

export function evaluateCheckinDeadlines(): void {
  const s = getStore();
  const now = Date.now();
  for (const chk of s.checkins) {
    if (chk.status === 'active' && new Date(chk.deadlineAt).getTime() <= now) {
      chk.status = 'missed';
      s.outbox.unshift({
        id: randomUUID(),
        checkinId: chk.id,
        kind: 'missed_timer',
        message: `SIMULATED ALERT: ${chk.trustedPerson} notified — missed safe-return check-in (${chk.id.slice(
          0,
          8
        )}). Helpline 7711 details queued.`,
        createdAt: new Date().toISOString(),
        simulated: true,
      });
    }
  }
}

export function computeInsightsTable(): Array<{
  region: string;
  incidentType: string;
  displayCount: string;
  rawCount: number;
}> {
  const s = getStore();
  const counts = new Map<string, number>();

  for (const seedTrend of s.seed.trendSeedCounts) {
    const key = `${seedTrend.region}|${seedTrend.incidentType}`;
    counts.set(key, (counts.get(key) ?? 0) + seedTrend.count);
  }
  for (const r of s.reports) {
    for (const inc of r.incidents) {
      const key = `${r.region}|${inc}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries()).map(([key, rawCount]) => {
    const [region, incidentType] = key.split('|');
    return {
      region,
      incidentType,
      // Section 13: any count under 5 shown as "<5"
      displayCount: rawCount < 5 ? '<5' : String(rawCount),
      rawCount,
    };
  });
}
