# Orthodontics Rebuild — Professional Case Report + Per-Specialty Workflow

## Goal
Replace the current shallow Orthodontics tab (a fee tracker + wire log) with a
professional, full-fidelity digital version of the **VIVAN Orthodontic Case
Report** (4 pages), and route each doctor into the workflow that matches their
specialty. The general **Dental Chart**, **Treatment Plan**, and **Perio** tabs
stay as they are — they are not in scope.

## Decisions (locked with the user)
- **Scope:** Orthodontics only. Do not touch dental chart / treatment plan / perio.
- **Doctor routing:** Per specialty. Add a specialty to doctors; orthodontists get
  the ortho case report by default, general dentists get the dental/procedures
  workflow. Everyone can still access any tab if needed (routing = defaults +
  emphasis, not hard walls).
- **Ortho depth:** Full 4-page fidelity, printable to match the paper form.

## Reference material (in `../Treatment/`)
- `Screenshot 2026-07-21 10153*.png` — Danfa's integrated procedures/diagnostics/
  symptoms + tooth-chart UI (design inspiration for layout & tooth picker).
- `ortho 1–4.jpeg` — the VIVAN **Orthodontic Case Report** we are digitizing:
  - **Page 1** — Header (name, age, file no, sex, phone, address), Chief complaint,
    Medical history, Dental history, **Extra-oral / functional exam**: Profile
    (Convex/Concave/Straight), Facial Divergence (Anterior/Posterior/Straight),
    Facial Symmetry (Symmetrical/Asymmetrical), Nasolabial Angle (Normal/Acute/
    Obtuse), Tongue Size (Normal/Small/Large), TMJ (Normal/Pain/Clicking), Path of
    Closure (Normal/Deviated left/Deviated right), Shape of Head (Mesocephalic/
    Dolicocephalic/Brachycephalic), Shape of Face (Round/Oval/Square), Lips
    (Competent/Incompetent/Everted), Mentolabial Sulcus (Normal/Deep/Shallow),
    Tongue Activity (Normal/Tongue thrusting), Frenum (Normal/Abnormal), Breathing
    (Oral/Nasal/Oronasal).
  - **Page 2** — Permanent + Deciduous **dentition chart** (FDI numbering), Gums,
    Palate, Frenum, Overjet, Overbite, Molar relationship, Canine relationship,
    **Malocclusion detail** checklist: Crowding, Spacing, Open bite, Deep bite,
    Rotation, Proclination, Anterior cross bite, Posterior cross bite.
  - **Page 3** — **Diagnostic aids** (Study models, Photographs, OPG, Lateral
    cephalogram, Bitewing, Occlusal radiographs), Diagnosis, Treatment objective,
    Treatment plan, **Consent** paragraph (EN + Dari) with Dr. Sign / Patient Sign.
  - **Page 4** — **Per-visit procedure grid** ("Treatment procedures for
    orthodontic patients in each visit"): columns = Visiting date, Bracket, Wire,
    E-chain, O-ring, Ligature wire, Band, Open coil spring, Closed coil spring,
    Bite plane, Retainer (fix/removable), Complications, Comments — each visit row
    split into **MAX** (maxilla/upper) and **MAND** (mandible/lower).

## Current state (what we replace)
- `ortho_records` table: `patient_id, doctor_id, bracket_type, start_date,
  estimated_end_date, total_fee, paid_amount, status, notes`.
- `ortho_visits` table: `ortho_record_id, visit_date, upper_wire, lower_wire,
  teeth_adjusted, next_interval_weeks, doctor_notes, created_by`.
- Frontend: [ortho-tab.tsx](../resources/js/modules/ortho/components/ortho-tab.tsx)
  (record cards + expand → visit list), [types](../resources/js/modules/ortho/types/index.ts).
- Controller: [OrthoController.php](../app/Http/Controllers/OrthoController.php).
- Wired into the profile at
  [patient-tabs.tsx](../resources/js/modules/patients/components/patient-tabs.tsx)
  as the `orthodontics` tab; data arrives as `patient.ortho_records`.

The financial half (total/paid/status/progress) is good and stays. What's missing
is the entire **clinical case report** and a **structured per-visit grid**.

---

## Target data model

Keep the existing money/status fields on `ortho_records` and **extend** it into a
full case record. Store the many small exam fields as grouped JSON (SQLite-friendly,
avoids 40+ columns) and keep first-class columns only for the things we query.

### `ortho_records` (extend — one migration, additive)
Existing kept: `doctor_id, bracket_type, start_date, estimated_end_date,
total_fee, paid_amount, status, notes`.

Add:
| Column | Type | Notes |
|---|---|---|
| `file_no` | string nullable | case file number (page 1 header) |
| `chief_complaint` | text nullable | |
| `medical_history` | text nullable | |
| `dental_history` | text nullable | |
| `extraoral` | json nullable | keyed exam values (profile, facial_divergence, …, breathing) |
| `intraoral` | json nullable | gums, palate, frenum, overjet, overbite, molar_relationship, canine_relationship |
| `malocclusion` | json nullable | array of flags: crowding, spacing, open_bite, deep_bite, rotation, proclination, anterior_cross_bite, posterior_cross_bite |
| `dentition` | json nullable | per-tooth marks (permanent + deciduous), FDI keys |
| `diagnostic_aids` | json nullable | flags: study_models, photographs, opg, lateral_cephalogram, bitewing, occlusal |
| `diagnosis` | text nullable | |
| `treatment_objective` | text nullable | |
| `treatment_plan` | text nullable | |
| `consented` | boolean default false | patient consented to the plan |
| `consent_date` | date nullable | |
| `patient_signature` | longText nullable | **drawn** signature, base64 PNG data URL — the proof of acceptance |
| `doctor_signature` | longText nullable | optional drawn signature of the treating doctor |

Age/sex/phone/address already live on `Patient` — pull from there, don't duplicate.

### Digital signature (proof of acceptance) — in scope
When the patient **accepts the treatment plan** (the consent step on the case), we
capture an actual **drawn** signature as legal proof — not just a typed name (the
current `PatientConsent` flow only records `patient_name_signed`, no drawn image).

- **Capture:** a reusable, dependency-free `SignaturePad` canvas component
  (`resources/js/components/ui/signature-pad.tsx`) using pointer events → exports a
  base64 PNG data URL. No npm package / CDN — fully offline-safe, self-contained.
  Supports mouse + touch (tablet-friendly), Clear, and shows the saved signature
  read-only once set.
- **Store:** `ortho_records.patient_signature` (+ optional `doctor_signature`),
  stamped together with `consented = true` and `consent_date`. A signed case's
  signature is immutable in the UI (Clear/re-sign requires an explicit "re-open
  consent" edit) so it stays trustworthy as proof.
- **Print:** the drawn signature image renders in the consent block of the 4-page
  report instead of a blank sign line.
- **Reusable:** the same `SignaturePad` is written generically so the general
  `PatientConsent` flow can adopt it later (out of scope now, but no rework needed).

### `ortho_visits` (replace shallow columns — additive migration + backfill)
Keep `visit_date, created_by`. Add structured grid:
| Column | Type | Notes |
|---|---|---|
| `upper` | json nullable | maxilla row: bracket, wire, e_chain, o_ring, ligature_wire, band, open_coil_spring, closed_coil_spring, bite_plane, retainer_fix, retainer_removable |
| `lower` | json nullable | mandible row: same keys |
| `complications` | text nullable | |
| `comments` | text nullable | |
| `next_visit_date` | date nullable | replaces `next_interval_weeks` (keep old col, stop using) |

Legacy `upper_wire`/`lower_wire`/`teeth_adjusted` mapped into `upper.wire` /
`lower.wire` / `comments` by a one-time backfill; columns kept nullable for safety,
removed in a later cleanup migration once verified.

### Field option catalogs
The exam dropdown options (Convex/Concave/Straight, etc.) are a **fixed clinical
vocabulary** — define them once in a shared TS constants file
(`resources/js/modules/ortho/constants.ts`) and mirror the allowed values in a PHP
validation array. No DB table needed; these don't change per clinic.

---

## Doctor specialty (per-specialty routing)

Doctors are `User::role('doctor')`. Add a lightweight specialty attribute:

- **Migration:** add `specialty` (string, nullable) to `users`. Values from a small
  enum: `general`, `orthodontist`, `periodontist`, `endodontist`, `oral_surgeon`,
  `other`. Nullable → existing doctors default to "general" behavior.
- **Doctors screen** ([DoctorController](../app/Http/Controllers/DoctorController.php)
  + `doctors/index.tsx`): add a specialty select to the create/edit form and show it
  in the list.
- **Routing behavior (soft):**
  - When the assigned/active doctor is an orthodontist, the profile opens on the
    **Orthodontics** tab and it's visually emphasized; the ortho "New case" is the
    primary action.
  - For general dentists, current behavior (dental chart / treatment) stays primary.
  - No hard hiding — all tabs remain reachable so a mixed-practice doctor isn't
    blocked. This is defaults + emphasis, per the locked decision.
- Expose `specialty` on the doctor options already passed to the profile
  (`$this->doctors()` in PatientController / TreatmentPlanController) so the frontend
  can decide the default tab.

---

## Backend work

1. **Migrations** (3): extend `ortho_records`, extend `ortho_visits` (+ backfill),
   add `users.specialty`.
2. **Models:** update `OrthoRecord` fillable + casts (json casts for the new JSON
   columns; `consented` bool; `consent_date` date). Update `OrthoVisit` fillable +
   `upper`/`lower` json casts, `next_visit_date` date. Add `specialty` to `User`
   fillable.
3. **[OrthoController](../app/Http/Controllers/OrthoController.php):** expand
   `validateRecord()` and `validateVisit()` to cover the new fields. Validate JSON
   sub-keys against the fixed option vocab with `Rule::in(...)`. Malocclusion /
   diagnostic_aids validated as arrays of allowed flags.
4. **Profile payload:** the `patients/show` resource that builds `ortho_records`
   must serialize the new columns. Confirm the JSON columns are returned decoded.
5. **Permissions:** reuse existing `ortho.view/create/edit/delete` — no new
   permission keys. (Specialty edit rides on existing doctor/user management perms.)
6. **Print:** new `OrthoCaseReportPrintController@print` → a Blade view that renders
   the 4-page A4 layout (mirrors the existing
   [TreatmentPlanPrintController](../app/Http/Controllers/TreatmentPlanPrintController.php)
   pattern: open in new tab, auto-print). Includes the Dari consent paragraph and
   renders the captured **drawn** patient (and optional doctor) signature image.

---

## Frontend work

Rebuild the Orthodontics tab as a **case-centric** workflow (not the flat record
card list it is now). Structure mirrors the paper's 4 pages as sections/steps.

### Components (`resources/js/modules/ortho/`)
- `constants.ts` — all exam option vocabularies + i18n key mapping.
- `types/index.ts` — extend `OrthoRecord` / `OrthoVisit` with the new shape.
- `components/ortho-tab.tsx` — list of cases for the patient + "New case"; opens a
  case into the editor.
- `components/case-form/` (the 4-page report, tabbed or accordion):
  - `header-section.tsx` — file no, chief complaint, medical/dental history
    (name/age/sex/phone/address shown read-only from patient).
  - `extraoral-section.tsx` — the segmented-choice exam grid (reuse a small
    `ChoiceRow` component: label + radio pills) — matches page 1 visually.
  - `intraoral-section.tsx` — gums/palate/frenum/overjet/overbite/molar/canine +
    the **dentition chart** (a compact FDI tooth picker with permanent/deciduous
    toggle, modeled on the existing `dentition-toggle` + odontogram components) +
    malocclusion checklist.
  - `aids-diagnosis-section.tsx` — diagnostic-aids checkboxes, diagnosis,
    treatment objective, treatment plan, consent checkbox + date, "Print" button.
- `components/visit-grid/` — the page-4 per-visit procedure grid:
  - `visit-grid.tsx` — table of visits (date columns), each with MAX/MAND rows;
    add/edit/delete a visit.
  - `visit-form-dialog.tsx` — one visit: date, next visit, MAX row + MAND row of
    the procedure fields (bracket, wire, e-chain, o-ring, ligature, band, open/
    closed coil spring, bite plane, retainer fix/removable), complications, comments.
- Keep the existing **financial summary + progress** UI (total/paid/remaining/
  status) — reuse from the current tab, attach to the case header.

### UX / conventions
- RTL, logical CSS props, all strings via i18n (`ortho.*` keys in `en`/`da`).
- Shamsi date inputs (`ShamsiDateInput`) for all dates, Persian-digit normalization
  (`toEnglishDigits`) on numeric fields — consistent with current ortho tab.
- Auto-save per section is nice-to-have; v1 can use an explicit "Save case" per
  section (simpler, matches current patch-on-submit pattern).

### i18n
Add the full `ortho.*` vocabulary to
`resources/js/i18n/locales/{en,da}/translation.json` — every exam label, option,
grid column, and the consent paragraph.

---

## Print / A4 output
One printable document reproducing all 4 pages, header with clinic logo/branding
(reuse whatever the treatment-plan print uses), the exam values rendered as
ticked boxes, the dentition chart, and the visit grid. Dari consent text + signature
lines at the bottom of the diagnosis page.

---

## Rollout phases
1. **Data + specialty foundation** — migrations, model updates, `users.specialty` +
   doctor form. Backfill legacy ortho visits. *(No UI risk; verify old records still
   render.)*
2. **Case report UI** — header + extra-oral + intra-oral + diagnosis sections wired
   to the extended `ortho_records`. *(Largest chunk.)*
3. **Visit grid** — page-4 grid replacing the old visit list.
4. **Print** — 4-page A4 report.
5. **Per-specialty routing** — default-tab logic + emphasis based on doctor specialty.
6. **Polish** — i18n completeness pass, RTL/print QA, permission checks.

## Risks / watch-outs
- **Legacy data:** existing `ortho_records`/`ortho_visits` rows must keep rendering.
  Backfill maps old wire fields into the new JSON; test with real data before
  dropping old columns.
- **Payload size:** the profile already loads many tabs' data eagerly. The ortho
  case JSON is small, but confirm `patients/show` isn't over-fetching.
- **Scope creep:** dentition chart could balloon. v1 = simple FDI grid with a
  per-tooth mark toggle; full color-coded odontogram parity is a later polish.
- **Signatures:** the patient's drawn digital signature is captured at consent and
  is the proof of acceptance (in scope, see above). Immutable once signed.

## Out of scope
Dental Chart, Treatment Plan, Perio Chart, Visit Notes tabs; billing/ledger changes
(ortho payments continue through the existing flow).
