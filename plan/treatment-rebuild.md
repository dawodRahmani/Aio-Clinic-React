# Treatment Rebuild — One Unified Flow (danfa-style)

## Problem (today's "scramble")
The clinical work for a patient is split across **three disconnected tabs**, none of
which talk to each other:

| Tab | What it does | Backend |
|-----|--------------|---------|
| **تداوی / Treatment** | Builds a plan via a giant **service × tooth checkbox matrix** (per-quadrant grids), general services, header. Opens as a *separate full page* (`/patients/{id}/treatment-plans/create`). | `Treatement_plan` + `Treatement_plan_item` + auto `Payment` |
| **چارت دندان / Dental Chart** | A schematic odontogram where you click a tooth and tag **conditions** (caries, filled, crown…). Completely disconnected from the plan. | `DentalChart` + `DentalChartTooth` |
| **چارت پریو / Perio Chart** | Periodontal pocket-depth grid. Separate again. | `PerioChart` + `PerioChartTooth` |

So a doctor marks a tooth's condition in one tab, then re-finds that tooth in a
different tab's checkbox grid to plan a procedure, while billing lives somewhere
else. The danfa system fixes this by putting **everything on one tooth-centric
screen**: click a tooth → mark its state and add priced procedure line-items,
right there.

## Goal
Collapse Treatment + Dental Chart (+ drop Perio) into **one "Treatment" flow**
that works like danfa:
- The **tooth chart is the center** of the workflow, not a separate tab.
- Click a tooth → a panel to mark its condition **and** add procedures as
  **line items** (Procedure · Qty · Price · Amount), like danfa's grid.
- Keep it **simple** but still cover every doctor's real workflow.

## Scope decisions
- **Remove** the standalone **چارت پریو (Perio)** tab and the standalone
  **چارت دندان (Dental Chart)** tab.
- **Keep** the odontogram itself — it moves *inside* the Treatment builder.
- **Keep** the existing backend (`Treatement_plan` / `_item` / `Payment`,
  `DentalChart`) — we reuse it, we don't rewrite the DB.
- **Ortho stays as-is** (its own specialty flow, already rebuilt).
- **Payment tab stays** as its own tab (billing view), fed by the same plan.

## The new unified builder (one screen)
Replaces the current create/edit matrix page. Zones, top to bottom:

1. **Plan header** — doctor, start/end date, status, description (unchanged).
2. **Tooth chart (odontogram)** — Adult/Primary toggle. Each tooth is colored by
   its condition and shows a small badge/count when it has procedures attached.
   Clicking a tooth opens the per-tooth panel.
3. **Per-tooth panel** (danfa "Select Teeth & Edit Diagnostics" equivalent):
   - **Condition marks** for that tooth (caries/filled/crown/… — the current
     dental-chart conditions, saved to `DentalChart`).
   - **Procedure line items**: `Procedure (service) · Qty · Price · Amount · ✕`
     with **+ Add item**. Price defaults from the service catalog, editable qty.
   - Optional per-tooth note.
4. **General / whole-mouth services** — line items not tied to a tooth (kept).
5. **Summary bar** — item count + live total + **Save** (creates plan + payment,
   as today).

Net effect: mark-condition and plan-procedure for a tooth happen in the **same
click**, and billing is generated from the same line items — one process.

## Tooth graphics (the one open decision)
danfa uses realistic per-tooth images. Options:
- **A — Clean shaped SVG odontogram (recommended):** dependency-free vector teeth
  drawn per tooth *type* (molar / premolar / canine / incisor), colored by
  condition, with a procedure-count badge. Fully offline, no licensing risk, RTL-safe.
- **B — Source a photoreal tooth set like danfa:** I search for a free
  (MIT/CC0/CC-BY) anatomical tooth SVG/PNG set and wire it in. Closest to danfa,
  but depends on finding one with a usable license; heavier assets.
- **C — Keep the current schematic buttons**, just re-wire them into the new flow.

## Backend changes (small)
- **Add `quantity`** to `treatement_plan_items` (danfa's Qty); `final_price =
  price × quantity`. Migration + model fillable + store/update + summaries.
- The per-tooth **condition** editing reuses the existing
  `dental-chart.tooth` save endpoint — no new table.
- Serialize `dental_chart` + `services` into the treatment builder page props
  (currently the builder only gets services; the chart only lives in its own tab).

## Removal / cleanup
- Drop `dental_chart` and `perio_chart` from `patient-tabs.tsx` (`TAB_KEYS`).
- Leave Perio/DentalChart **backend + routes intact** (dormant) so no data is
  lost and either can be restored; optionally retire perio permissions later.

## Out of scope (keep simple)
- No perio charting rebuild.
- No change to Payment/ledger logic beyond the `quantity`-driven total.
- Diagnosis/symptoms catalog (danfa page 3) — optional later add; not required
  for v1.
