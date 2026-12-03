import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import {
  computeInsightsTable,
  createReportInStore,
  evaluateCheckinDeadlines,
  getStore,
  hashPinScrypt,
  hmacPhone,
  resetDemoStore,
  verifyPinScrypt,
} from './store.js';
import {
  createInitialUssdSession,
  handleSmsFallbackKeyword,
  processUssdInput,
} from './ussd.js';
import { isSupportedTtsLang, synthesizeTtsAudio } from './tts.js';

export function createApp() {
  const app = express();
  app.use(express.json());

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'DEMO DATA' });
  });

  // Read-Aloud Speech Synthesis for Amharic (am), Tigrigna (ti), and English (en)
  app.get('/api/tts', async (req, res) => {
    const lang = String(req.query.lang || 'en').trim().toLowerCase();
    const text = String(req.query.text || '').trim();
    if (!isSupportedTtsLang(lang)) {
      res.status(400).json({ error: 'Unsupported TTS language' });
      return;
    }
    if (!text || text.length > 1500) {
      res.status(400).json({ error: 'Text must be 1 to 1500 characters' });
      return;
    }

    try {
      const audio = await synthesizeTtsAudio(text, lang);
      const total = audio.length;
      const range = req.headers.range;

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      if (range) {
        const match = /^bytes=(\d+)-(\d*)$/.exec(range);
        if (match) {
          const start = Number(match[1]);
          const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
          if (start >= total || start > end) {
            res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
            return;
          }
          const slice = audio.subarray(start, end + 1);
          res
            .status(206)
            .setHeader('Content-Range', `bytes ${start}-${end}/${total}`)
            .setHeader('Content-Length', String(slice.length))
            .send(slice);
          return;
        }
      }

      res.setHeader('Content-Length', String(total));
      res.send(audio);
    } catch {
      res.status(502).json({ error: 'Unable to synthesize speech audio' });
    }
  });

  // 1. Reports (tap-only, scrypt PIN, zero free text, zero perpetrator fields)
  app.post('/api/reports', (req, res) => {
    const body = req.body ?? {};
    if (!/^\d{4}$/.test(String(body.pin || ''))) {
      res.status(400).json({ error: '4-digit PIN required' });
      return;
    }
    const created = createReportInStore({
      incidents: Array.isArray(body.incidents) ? body.incidents : [],
      whenBand: body.whenBand,
      safeNow: body.safeNow,
      wantedHelp: Array.isArray(body.wantedHelp) ? body.wantedHelp : [],
      region: String(body.region || 'Addis Ababa'),
      contactPref: body.contactPref,
      isMinor: Boolean(body.isMinor),
      pin: String(body.pin),
      channel: 'pwa',
    });
    res.status(201).json({
      caseCode: created.caseCode,
      status: created.status,
      expiresAt: created.expiresAt,
      referralCount: created.wantedHelp.length,
    });
  });

  // 2. Status Check & Withdraw/Delete
  app.post('/api/status', (req, res) => {
    const { caseCode, pin } = req.body ?? {};
    const store = getStore();
    const found = store.reports.find(
      (r) => r.caseCode.toUpperCase() === String(caseCode || '').trim().toUpperCase()
    );
    if (!found || !verifyPinScrypt(String(pin || ''), found.pinSalt, found.pinHash)) {
      res.status(404).json({ error: 'Case code or PIN did not match.' });
      return;
    }
    const referrals = store.referrals.filter((r) => r.caseCode === found.caseCode);
    const consents = store.consents.filter((c) => c.caseCode === found.caseCode);
    res.json({
      caseCode: found.caseCode,
      status: found.status,
      region: found.region,
      createdAt: found.createdAt,
      expiresAt: found.expiresAt,
      referrals,
      consents,
    });
  });

  app.delete('/api/status', (req, res) => {
    const { caseCode, pin } = req.body ?? {};
    const store = getStore();
    const found = store.reports.find(
      (r) => r.caseCode.toUpperCase() === String(caseCode || '').trim().toUpperCase()
    );
    if (!found || !verifyPinScrypt(String(pin || ''), found.pinSalt, found.pinHash)) {
      res.status(404).json({ error: 'Case code or PIN did not match.' });
      return;
    }
    store.reports = store.reports.filter((r) => r.caseCode !== found.caseCode);
    store.referrals = store.referrals.filter((r) => r.caseCode !== found.caseCode);
    store.consents = store.consents.map((c) =>
      c.caseCode === found.caseCode ? { ...c, revoked: true } : c
    );
    res.json({ deleted: true });
  });

  // 3. Directory (DEMO DATA, strictly FREE FIRST)
  app.get('/api/directory', (req, res) => {
    const { region, service, lang, freeOnly, accessibleOnly, minorOnly } = req.query;
    const store = getStore();
    const filtered = store.seed.services.filter((s) => {
      if (region && region !== 'all' && s.region !== region) return false;
      if (service && service !== 'all' && !s.serviceTypes.includes(String(service))) return false;
      if (lang && lang !== 'all' && !s.languages.includes(String(lang))) return false;
      if (freeOnly === '1' && !s.isFree) return false;
      if (accessibleOnly === '1' && s.accessible.length === 0) return false;
      if (minorOnly === '1' && !s.isChildSafe) return false;
      return true;
    });
    filtered.sort((a, b) => (a.isFree === b.isFree ? a.name.localeCompare(b.name) : a.isFree ? -1 : 1));
    res.json({
      services: filtered,
      professionals: [...store.seed.professionals].sort((a, b) =>
        a.isFree === b.isFree ? a.priceEtb - b.priceEtb : a.isFree ? -1 : 1
      ),
      enatBranches: store.seed.enatBranches,
      isDemoData: true,
    });
  });

  // 4. Lawyer/Counsellor & Proposed Enat Bank Safe Fund Bookings (SIMULATED)
  app.post('/api/bookings', (req, res) => {
    const { professionalId, voucherCode } = req.body ?? {};
    const store = getStore();
    const pro =
      store.seed.professionals.find((p) => p.id === professionalId) ??
      store.seed.professionals[0];
    const isProBono = pro.isFree || Boolean(voucherCode);
    const platformFeeEtb = isProBono ? 0 : Math.round(pro.priceEtb * 0.12);

    const booking = {
      id: randomUUID(),
      bookingCode: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
      professionalId: pro.id,
      professionalName: pro.displayName,
      isProBono,
      priceEtb: pro.priceEtb,
      platformFeeEtb,
      survivorFeeEtb: 0 as const,
      voucherCode: voucherCode ? String(voucherCode) : undefined,
      status: 'Requested (SIMULATED)' as const,
      createdAt: new Date().toISOString(),
    };
    store.bookings.unshift(booking);
    res.status(201).json({ booking, simulated: true });
  });

  // 5. Check-in Timer & Duress PIN
  app.get('/api/checkins', (_req, res) => {
    evaluateCheckinDeadlines();
    res.json({ checkins: getStore().checkins, simulated: true });
  });

  app.post('/api/checkins', (req, res) => {
    const { action, id, trustedPerson, durationSeconds, pin, duressPin } = req.body ?? {};
    const store = getStore();

    if (action === 'cancel' || action === 'resolve') {
      const chk = store.checkins.find((c) => c.id === id) ?? store.checkins[0];
      if (!chk) {
        res.status(404).json({ error: 'Check-in not found' });
        return;
      }
      if (
        chk.duressPinHash &&
        pin &&
        verifyPinScrypt(String(pin), chk.pinSalt, chk.duressPinHash)
      ) {
        chk.status = 'duress_silent';
        store.outbox.unshift({
          id: randomUUID(),
          checkinId: chk.id,
          kind: 'duress_silent',
          message: `SIMULATED DURESS ESCALATION: Silent duress code entered for ${chk.trustedPerson}. Helpline 7711 flagged.`,
          createdAt: new Date().toISOString(),
          simulated: true,
        });
        res.json({
          checkin: chk,
          displayMessage: 'Check-in recorded. Stay well.',
          simulated: true,
        });
        return;
      }

      chk.status = 'safe';
      res.json({
        checkin: chk,
        displayMessage: 'Check-in recorded. Timer cancelled.',
        simulated: true,
      });
      return;
    }

    const secs = Math.max(10, Math.min(7200, Number(durationSeconds || 1800)));
    const { hash, salt } = hashPinScrypt(String(pin || '1234'));
    const duressHash = duressPin
      ? hashPinScrypt(String(duressPin), salt).hash
      : undefined;

    const record = {
      id: randomUUID(),
      trustedPerson: String(trustedPerson || 'Sister Selam (DEMO)'),
      deadlineAt: new Date(Date.now() + secs * 1000).toISOString(),
      pinHash: hash,
      pinSalt: salt,
      duressPinHash: duressHash,
      status: 'active' as const,
      createdAt: new Date().toISOString(),
    };
    store.checkins.unshift(record);
    res.status(201).json({ checkin: record, simulated: true });
  });

  // 6. SIMULATED Outbox
  app.get('/api/outbox', (_req, res) => {
    evaluateCheckinDeadlines();
    res.json({ outbox: getStore().outbox, simulated: true });
  });

  // 7. USSD *111# Gateway Adapter (shared backend with PWA)
  app.post('/api/ussd', (req, res) => {
    const { sessionId, phoneNumber, text, smsKeyword } = req.body ?? {};
    if (smsKeyword) {
      res.json({ reply: handleSmsFallbackKeyword(String(smsKeyword)), simulated: true });
      return;
    }

    const store = getStore();
    const sid = String(sessionId || `ussd-${Date.now()}`);
    const phoneHmac = hmacPhone(String(phoneNumber || '+251911000000'));
    const existing =
      store.ussdSessions.get(sid) ?? createInitialUssdSession(sid, phoneHmac);

    const out = processUssdInput(
      existing,
      String(text ?? ''),
      {
        onCreateReport: (input) => {
          const rep = createReportInStore(input);
          return { caseCode: rep.caseCode };
        },
        onStartCheckin: (secs) => {
          const { hash, salt } = hashPinScrypt('1234');
          store.checkins.unshift({
            id: randomUUID(),
            trustedPerson: 'USSD Trusted Contact (DEMO)',
            deadlineAt: new Date(Date.now() + secs * 1000).toISOString(),
            pinHash: hash,
            pinSalt: salt,
            status: 'active',
            createdAt: new Date().toISOString(),
          });
        },
        onUrgentCheckin: () => {
          store.outbox.unshift({
            id: randomUUID(),
            checkinId: 'ussd-urgent',
            kind: 'ussd_urgent',
            message: 'SIMULATED USSD URGENT: User pressed 3 Need help on *111#.',
            createdAt: new Date().toISOString(),
            simulated: true,
          });
        },
      },
      Date.now(),
      process.env.VITE_USSD_SHORTCODE || '*111#'
    );

    if (out.action === 'END') {
      store.ussdSessions.delete(sid);
    } else {
      store.ussdSessions.set(sid, out.session);
    }

    res.json({
      action: out.action,
      message: out.message,
      charCount: out.message.length,
      simulated: true,
    });
  });

  // 8. Partner Inbox, Status Updates, Insights (<5), Revenue & Impact
  app.get('/api/partner/overview', (req, res) => {
    const password = String(req.headers['x-partner-password'] || '');
    const expected = process.env.PARTNER_DEMO_PASSWORD || 'tesfa-partner-2026';
    if (password !== expected) {
      res.status(401).json({ error: 'Invalid partner demo password' });
      return;
    }
    evaluateCheckinDeadlines();
    const store = getStore();
    const insights = computeInsightsTable();
    const totalFees = store.bookings.reduce((s, b) => s + b.platformFeeEtb, 0) + 144;
    const totalVouchers =
      store.bookings.filter((b) => b.voucherCode).length + 4;
    const proBonoHours =
      store.bookings.filter((b) => b.isProBono).length + 12;

    res.json({
      referrals: store.referrals,
      outbox: store.outbox,
      insights,
      metrics: {
        bookingsCount: store.bookings.length + 14,
        platformFeesEtb: totalFees,
        sponsoredVouchers: totalVouchers,
        proBonoHours,
        medianTimeToFirstHelp: '18 mins (DEMO)',
      },
      isDemoData: true,
    });
  });

  app.patch('/api/partner/referrals/:id', (req, res) => {
    const password = String(req.headers['x-partner-password'] || '');
    const expected = process.env.PARTNER_DEMO_PASSWORD || 'tesfa-partner-2026';
    if (password !== expected) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { status } = req.body ?? {};
    if (!['Received', 'Connected', 'Closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const store = getStore();
    const ref = store.referrals.find((r) => r.id === req.params.id);
    if (!ref) {
      res.status(404).json({ error: 'Referral not found' });
      return;
    }
    ref.status = status;
    // Sync report status so survivor Status Check reflects partner update immediately
    const rep = store.reports.find((r) => r.caseCode === ref.caseCode);
    if (rep) rep.status = status;
    res.json({ referral: ref });
  });

  // 9. Demo Reset (re-seeds synthetic DEMO DATA)
  app.post('/api/demo/reset', (_req, res) => {
    resetDemoStore();
    res.json({ reset: true, isDemoData: true });
  });

  // Serve built Vite SPA in production
  const isProdRuntime =
    process.env.NODE_ENV === 'production' ||
    process.argv[1]?.endsWith('index.js');
  const distDir = path.resolve(process.cwd(), 'dist');
  if (isProdRuntime && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

// Start server when run as entrypoint
const isMain =
  process.argv[1]?.endsWith('index.ts') ||
  process.argv[1]?.endsWith('index.js');

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const app = createApp();

  const isDevTs =
    process.env.NODE_ENV !== 'production' &&
    process.argv[1]?.endsWith('.ts');

  if (isDevTs) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Section 16: check deadlines every 10 seconds
  setInterval(() => evaluateCheckinDeadlines(), 10_000).unref();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[tesfa] Express + PWA server listening on http://0.0.0.0:${port}`);
  });
}

if (isMain) {
  void startServer();
}
