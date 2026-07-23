<?php

namespace App\Http\Controllers;

use App\Models\OrthoRecord;
use App\Models\OrthoVisit;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;

class OrthoController extends Controller
{
    // ── Records ────────────────────────────────────────────────

    public function storeRecord(Request $request, Patient $patient): RedirectResponse
    {
        $patient->orthoRecords()->create($this->validateRecord($request));

        return back();
    }

    public function updateRecord(Request $request, OrthoRecord $orthoRecord): RedirectResponse
    {
        $orthoRecord->update($this->validateRecord($request));

        return back();
    }

    public function destroyRecord(OrthoRecord $orthoRecord): RedirectResponse
    {
        $orthoRecord->delete();

        return back();
    }

    // ── Visits ─────────────────────────────────────────────────

    public function storeVisit(Request $request, OrthoRecord $orthoRecord): RedirectResponse
    {
        $orthoRecord->visits()->create(
            $this->validateVisit($request) + ['created_by' => $request->user()->id]
        );

        return back();
    }

    public function updateVisit(Request $request, OrthoVisit $orthoVisit): RedirectResponse
    {
        // DCMIS PatientOrthoRecords also overwrote created_by on update.
        $orthoVisit->update(
            $this->validateVisit($request) + ['created_by' => $request->user()->id]
        );

        return back();
    }

    public function destroyVisit(OrthoVisit $orthoVisit): RedirectResponse
    {
        $orthoVisit->delete();

        return back();
    }

    // ── Validation (DCMIS PatientOrthoRecords rules) ───────────

    private function validateRecord(Request $request): array
    {
        $extraoral = config('ortho.extraoral');
        $intraoral = config('ortho.intraoral');
        $malocclusion = config('ortho.malocclusion');
        $diagnosticAids = config('ortho.diagnostic_aids');

        $rules = [
            // Financials + status (original contract)
            'doctor_id' => 'nullable|exists:users,id',
            'bracket_type' => 'nullable|string|max:100',
            'start_date' => 'nullable|date',
            'estimated_end_date' => 'nullable|date|after_or_equal:start_date',
            'total_fee' => 'required|numeric|min:0',
            'paid_amount' => 'required|numeric|min:0',
            'status' => 'required|string|in:active,completed,discontinued',
            'notes' => 'nullable|string',

            // Case report — header + history
            'file_no' => 'nullable|string|max:100',
            'chief_complaint' => 'nullable|string',
            'medical_history' => 'nullable|string',
            'dental_history' => 'nullable|string',

            // Exam sections
            'extraoral' => 'nullable|array',
            'intraoral' => 'nullable|array',
            'malocclusion' => 'nullable|array',
            'dentition' => 'nullable|array',
            'diagnostic_aids' => 'nullable|array',

            // Diagnosis narrative
            'diagnosis' => 'nullable|string',
            'treatment_objective' => 'nullable|string',
            'treatment_plan' => 'nullable|string',

            // Consent + proof of acceptance
            'consented' => 'nullable|boolean',
            'consent_date' => 'nullable|date',
            'patient_signature' => ['nullable', 'string', 'max:2000000', $this->signatureRule()],
            'doctor_signature' => ['nullable', 'string', 'max:2000000', $this->signatureRule()],
        ];

        // Constrain each exam key to its allowed vocabulary.
        foreach ($extraoral as $key => $allowed) {
            $rules["extraoral.$key"] = ['nullable', Rule::in($allowed)];
        }
        foreach ($intraoral as $key) {
            $rules["intraoral.$key"] = 'nullable|string|max:255';
        }
        foreach ($malocclusion as $key) {
            $rules["malocclusion.$key"] = 'nullable|boolean';
        }
        foreach ($diagnosticAids as $key) {
            $rules["diagnostic_aids.$key"] = 'nullable|boolean';
        }

        $data = $request->validate($rules);

        // Whitelist JSON sub-keys so no stray input is persisted.
        $data['extraoral'] = Arr::only($data['extraoral'] ?? [], array_keys($extraoral)) ?: null;
        $data['intraoral'] = Arr::only($data['intraoral'] ?? [], $intraoral) ?: null;
        $data['malocclusion'] = Arr::only($data['malocclusion'] ?? [], $malocclusion) ?: null;
        $data['diagnostic_aids'] = Arr::only($data['diagnostic_aids'] ?? [], $diagnosticAids) ?: null;
        $data['dentition'] = $data['dentition'] ?? null;
        $data['consented'] = (bool) ($data['consented'] ?? false);

        return $data;
    }

    private function validateVisit(Request $request): array
    {
        $procedures = config('ortho.visit_procedures');

        $rules = [
            'visit_date' => 'required|date',
            'upper' => 'nullable|array',
            'lower' => 'nullable|array',
            'complications' => 'nullable|string',
            'comments' => 'nullable|string',
            'next_visit_date' => 'nullable|date',
        ];

        foreach ($procedures as $key) {
            $rules["upper.$key"] = 'nullable|string|max:100';
            $rules["lower.$key"] = 'nullable|string|max:100';
        }

        $data = $request->validate($rules);

        $data['upper'] = Arr::only($data['upper'] ?? [], $procedures) ?: null;
        $data['lower'] = Arr::only($data['lower'] ?? [], $procedures) ?: null;

        return $data;
    }

    /**
     * A drawn signature arrives as a base64 PNG data URL. Guard the format; the
     * caller pairs this with a `max` rule to cap the stored blob size.
     */
    private function signatureRule(): string
    {
        return 'regex:/^data:image\/png;base64,/';
    }
}
