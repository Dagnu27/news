# Section 13.13 — Extended Design, Architecture & Security Deliverables

---

## 1. User Personas (5)

| Persona | Context & Constraints | Key Needs Met in WomenSafe |
| :--- | :--- | :--- |
| **1. Alem (Rural Woman, Basic Phone)** | Shared feature phone, no mobile data, Amharic speaker, limited privacy at home | `*123#` USSD engine (`<=160` chars), HMAC phone privacy, codes-only report, SMS `HELP`/`SAFE` fallback, Free-First directory |
| **2. Tigist (Woman with Visual Impairment)** | Android user relying on TalkBack & audio feedback | Semantic ARIA landmarks, 48px+ touch targets, TTS `Listen` buttons on onboarding/triage, high-contrast mode, adjustable font size |
| **3. Rahel (Woman with Hearing Impairment)** | Deaf survivor needing visual & text-first communication | Text-first flows, visual alert cues (`.visual-alert-active`), full captions on breathing audio, Deaf-partner sign-language video placeholders, no phone-call-only trap |
| **4. Meron (University Student)** | Smartphone with patchy campus Wi-Fi, fears academic retaliation | Isolated `/white-label` campus channel, `PBKDF2`/`AES-GCM` report, 72h medical pathway info, Private Support pro bono lawyer/counsellor |
| **5. Selam (Living with Person Causing Harm)** | Shared phone checked by partner at night | "Daily Notes" disguise + working calculator, 7-tap entry, Duress PIN decoy, `Esc`/triple-tap Quick Exit, memory-only default, living-with-harm safety plan |

---

## 2. Journey Maps

### Journey A: Disguised PWA Crisis -> Confidential Report -> Free Referral
```text
[Opens "Daily Notes"] -> [7-tap Version in Settings] -> [Language + TTS + "What App Cannot Hide"]
  -> [Set PIN + Duress PIN] -> [Triage (5 skippable Qs + 7711 banner)]
  -> [Encrypted Report (EXIF strip + AES-256-GCM + Case Code)]
  -> [Free-First Directory -> Minimal Hybrid-Encrypted Referral (SIMULATED)] -> [Quick Exit]
```

### Journey B: Basic-Phone USSD (`*123#`)
```text
[Dial *123#] -> [1-4 Language] -> [Privacy line + 4-digit PIN]
  -> [Main Menu <= 5 opts: Urgent / Services / Report / Check-in / Private Care]
  -> [Codes-only submission -> Case Code + PIN] -> [0 Exit]
```

---

## 3. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  PARTNERS ||--o{ REFERRALS : receives
  REPORTS ||--o{ REFERRALS : "optional link"
  PROFESSIONALS ||--o{ BOOKINGS : fulfills
  VOUCHERS ||--o{ BOOKINGS : sponsors
  BOOKINGS ||--|| LEDGER_ENTRIES : records

  REPORTS {
    uuid id PK
    text verifier_hash UK
    text ciphertext
    text iv
    text incident_code
    text setting
    text relationship_category
    text time_band
    text region
    boolean is_minor
    timestamptz expires_at
  }
  REFERRALS {
    uuid id PK
    uuid partner_id FK
    text encrypted_packet
    text wrapped_key
    text status
  }
  PROFESSIONALS {
    uuid id PK
    text role
    boolean trusted_badge
    text pricing_tier
    int price_etb
  }
  BOOKINGS {
    uuid id PK
    text booking_code UK
    uuid professional_id FK
    text encrypted_packet
    boolean is_pro_bono
  }
  CHECKINS {
    uuid id PK
    text verifier_hash
    timestamptz deadline_at
    boolean duress_flagged
  }
  CONSENT_LEDGER {
    uuid id PK
    text verifier_hash
    text scope
    timestamptz revoked_at
  }
```

---

## 4. One-Page Threat Model
- **Assets Protected:** Survivor identity, report narrative & photos, location, trusted contact number, check-in status.
- **Primary Adversary:** Abuser with physical access to a shared/unlocked phone.
- **Secondary Adversaries:** Curious family member, malicious insider/DB breach, network/tile observer, coerced biometric unlock.
- **Controls:**
  1. Disguised shell (`Daily Notes`) + memory-only Zustand state + `Esc`/triple-tap/shake Quick Exit.
  2. Duress PIN wipes survivor session data and loads convincing decoy notes; biometrics opt-in with coercion warning and disabled on duress.
  3. Client-side `PBKDF2 (600k)` + `HKDF` + `AES-256-GCM` (random 96-bit IV) + client-side EXIF/GPS strip.
  4. Two-layer hybrid encryption (`RSA-OAEP` + `AES-GCM`) for referrals; list-default directory avoids third-party map tile leakage.
  5. Hard schema ban on perpetrator PII and raw phone numbers (`HMAC-SHA256` only); `min_group >= 5` on Gap Map.
- **Residual Risks (Disclosed in App):** Browser history outside Incognito, installed PWA icon, shared OS cloud backups, operator USSD/SMS CDR logs.

---

## 5. Wireframes for Roadmap / Extended Modules (360×640 Mobile)
```text
+----------------------------------+  +----------------------------------+
| Daily Notes [Lock][Settings][Exit]|  | My Plan                          |
+----------------------------------+  | [Case][Health][Legal][Safe][Well]|
| [!] Danger? Call 7711 / 991      |  +----------------------------------+
|                                  |  | General info, not legal advice.  |
| [ I need help now              ] |  | Lawyer review: PENDING.          |
| [ Find help (Free first)       ] |  |----------------------------------|
| [ Make encrypted report        ] |  | Editable Draft Summary:          |
| [ Check-in & Opt-in SOS        ] |  | [______________________________] |
| [ Private support (Pro bono 1st) ]|  | [x] ID copy  [ ] Medical card    |
| [ My case & plan               ] |  | [ Export Personal Draft (.txt) ] |
+----------------------------------+  +----------------------------------+
| Home | Help | Report | Check |Plan|  | Home | Help | Report | Check |Plan|
+----------------------------------+  +----------------------------------+
```

---

## 6. Security Checklist
- [x] Zero plaintext survivor narratives stored on server (`ciphertext` + `iv` + `verifier_hash` only).
- [x] Zero perpetrator identifiers (`name`, `photo`, `phone`) anywhere in DB or API schemas (`.strict()` Zod validation).
- [x] Zero raw phone numbers stored (`HMAC-SHA256` with `USSD_HMAC_SECRET`).
- [x] Client-side EXIF/GPS stripping on photo uploads (`stripImageExif`).
- [x] Duress PIN isolates decoy view and clears survivor memory; biometrics excluded from duress path.
- [x] Small-cell suppression (`count >= 5`) enforced in Gap Map API and SQL view.
- [x] Security headers (`X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`).
- [x] No analytics, ads, or external font CDNs (self-hosted `Noto Sans Ethiopic`).
- [ ] **Future Work:** Independent third-party penetration test & cryptographic audit prior to production launch.
