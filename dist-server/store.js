import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual, } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
function loadSeed() {
    const candidates = [
        path.resolve(process.cwd(), 'server/seed.json'),
        path.resolve(process.cwd(), 'seed.json'),
    ];
    for (const p of candidates) {
        if (fs.existsSync(p)) {
            return JSON.parse(fs.readFileSync(p, 'utf8'));
        }
    }
    throw new Error('Could not locate server/seed.json');
}
export function hashPinScrypt(pin, salt) {
    const s = salt ?? randomBytes(16).toString('hex');
    const derived = scryptSync(pin, s, 32).toString('hex');
    return { hash: derived, salt: s };
}
export function verifyPinScrypt(pin, salt, expectedHash) {
    const candidate = scryptSync(pin, salt, 32);
    const expected = Buffer.from(expectedHash, 'hex');
    if (candidate.length !== expected.length)
        return false;
    return timingSafeEqual(candidate, expected);
}
export function hmacPhone(phone) {
    const secret = process.env.USSD_HMAC_SECRET || 'demo-only-replace-with-32-byte-secret';
    return createHmac('sha256', secret).update(phone.replace(/\s+/g, '')).digest('hex');
}
function buildInitialStore() {
    const seed = loadSeed();
    const nowIso = new Date().toISOString();
    const reports = seed.sampleCases.map((sc) => {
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
    const referrals = [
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
    const checkins = [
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
let storeInstance = buildInitialStore();
export function getStore() {
    return storeInstance;
}
export function resetDemoStore() {
    storeInstance = buildInitialStore();
    return storeInstance;
}
export function createReportInStore(input) {
    const s = getStore();
    const caseCode = `TF-${Math.floor(1000 + Math.random() * 9000)}`;
    const { hash, salt } = hashPinScrypt(input.pin);
    const now = new Date().toISOString();
    const report = {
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
        const partner = s.seed.services.find((svc) => svc.isFree &&
            svc.serviceTypes.includes(svcType) &&
            (!report.isMinor || svc.isChildSafe)) || s.seed.services[0];
        if (!partner)
            continue;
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
export function evaluateCheckinDeadlines() {
    const s = getStore();
    const now = Date.now();
    for (const chk of s.checkins) {
        if (chk.status === 'active' && new Date(chk.deadlineAt).getTime() <= now) {
            chk.status = 'missed';
            s.outbox.unshift({
                id: randomUUID(),
                checkinId: chk.id,
                kind: 'missed_timer',
                message: `SIMULATED ALERT: ${chk.trustedPerson} notified — missed safe-return check-in (${chk.id.slice(0, 8)}). Helpline 7711 details queued.`,
                createdAt: new Date().toISOString(),
                simulated: true,
            });
        }
    }
}
export function computeInsightsTable() {
    const s = getStore();
    const counts = new Map();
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
