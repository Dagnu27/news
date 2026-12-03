# WomenSafe ("Calculator") — 5-Minute Hackathon Pitch Script

**Total Runtime:** 5:00 · **Demo Device Viewport:** 360×640 mobile (`DEMO DATA` / `SIMULATED` badges visible)

---

### 0:00 – 0:45 | The Problem & Calculator Disguise
- **Speaker:** "In Ethiopia, women who share phones with an abuser cannot safely open a GBV app. So WomenSafe opens as a working **Calculator**—neutral grey, safe arithmetic, zero trace."
- **Demo:** Calculate `3+4=` -> `7`. Then type secret formula **`1+1=`** (customizable in Settings) -> unlocks the **6-tile Home screen** with English/Amharic icons & speaker buttons.

### 0:45 – 1:45 | "No Reading, No Typing" Tap-Only Report & Free-First Directory
- **Demo:** Tap **Tell what happened** (`የሆነውን ንገሪን`) -> tap picture icons (`Hurt body`, `Today`, `Yes I'm safe`, `Medical care`, `Addis Ababa`, `Check back`), pick a 4-digit PIN on the **56px+ NumberPad** -> encrypted client-side (`PBKDF2` + `AES-256-GCM`) -> Case Code read aloud.
- **Demo:** Open **Help near me** -> Free public/NGO services strictly ranked first -> send minimal consented packet (`SIMULATED`).

### 1:45 – 2:45 | Partner Inbox, 20-Second Check-in & SIMULATED Outbox
- **Demo:** Open **Check-in "I'm safe"** -> start **`20s DEMO`** timer (or duress check-in) -> switch to `/partner` -> show Referral Inbox (minimal packet only), **SIMULATED Outbox** alert, and `<5` suppressed Insights / Gap Map.

### 2:45 – 3:45 | Enat Bank "Money & Independence" & USSD `*123#`
- **Demo:** Open **Money & independence** (`/money`) -> text-only, *"Proposed partner, services to be confirmed"*, no account linking/logins, free help first, and **`SIMULATED` Proposed Enat Bank Safe Fund** voucher paid directly to a lawyer/counsellor so nothing shows on her statement.
- **Demo:** Open **`*123#` USSD Simulator** (`/ussd`) -> basic-phone zero-data access including `6 Money`.

### 3:45 – 4:25 | Quick Exit, Duress Notes & Judging Criteria Map
- **Demo:** Press **Quick Exit** (`Esc` / triple-tap / button) -> stops audio, wipes memory, returns to **Calculator**. Type **`2+2=`** -> opens harmless shopping-list **Notes**.
- **Judging Alignment:** Safety/Privacy/Do No Harm (30%) · Impact (25%) · Inclusion/No-Typing/USSD (25%) · Execution & Enat Bank Sustainability (20%).

### 4:25 – 5:00 | Roadmap Slide (Future Work)
- Native Android wrapper for covert SMS where web APIs are restricted.
- Formal Ethio Telecom / Safaricom Ethiopia `*123#` USSD partnership.
- Real **Enat Bank** partnership & Safe Fund governance confirmation.
- Production Telebirr / Chapa payments, native-speaker translation & Deaf sign-language review, Ethiopian legal review, and independent penetration test.
