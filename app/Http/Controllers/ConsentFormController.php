<?php

namespace App\Http\Controllers;

use App\Models\ConsentTemplate;
use App\Models\Patient;
use App\Models\PatientConsent;
use App\Models\Treatement_plan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Consent forms module (ported from DCMIS Livewire\ConsentForms).
 * Two tabs: reusable templates and signed patient consents.
 */
class ConsentFormController extends Controller
{
    public function index(Request $request): Response
    {
        $templates = ConsentTemplate::query()
            ->with('creator:id,name')
            ->latest()
            ->paginate(10, ['*'], 'templates_page')
            ->withQueryString()
            ->through(fn (ConsentTemplate $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'procedure_type' => $t->procedure_type,
                'content' => $t->content,
                'is_active' => (bool) $t->is_active,
                'creator' => $t->creator ? ['id' => $t->creator->id, 'name' => $t->creator->name] : null,
                'created_at' => $t->created_at?->toISOString(),
            ]);

        $consentSearch = $request->input('consent_search', '');

        $consents = PatientConsent::query()
            ->with(['patient:id,full_name,surname,patient_code', 'consentTemplate:id,name', 'creator:id,name'])
            ->when($consentSearch, function ($q) use ($consentSearch) {
                $q->whereHas('patient', function ($pq) use ($consentSearch) {
                    $pq->where('full_name', 'like', '%'.$consentSearch.'%')
                        ->orWhere('surname', 'like', '%'.$consentSearch.'%')
                        ->orWhere('patient_code', 'like', '%'.$consentSearch.'%');
                });
            })
            ->latest()
            ->paginate(10, ['*'], 'consents_page')
            ->withQueryString()
            ->through(fn (PatientConsent $c) => [
                'id' => $c->id,
                'patient' => $c->patient ? [
                    'id' => $c->patient->id,
                    'full_name' => $c->patient->full_name,
                    'surname' => $c->patient->surname,
                    'patient_code' => $c->patient->patient_code,
                ] : null,
                'template' => $c->consentTemplate ? ['id' => $c->consentTemplate->id, 'name' => $c->consentTemplate->name] : null,
                'treatment_plan_id' => $c->treatment_plan_id,
                'patient_name_signed' => $c->patient_name_signed,
                'signed_at' => $c->signed_at?->toISOString(),
                'witnessed_by' => $c->witnessed_by,
                'notes' => $c->notes,
                'creator' => $c->creator ? ['id' => $c->creator->id, 'name' => $c->creator->name] : null,
                'created_at' => $c->created_at?->toISOString(),
            ]);

        // Patient type-ahead for the consent form (2+ characters, max 8 hits).
        $patientSearch = trim((string) $request->input('patient_search', ''));
        $patients = [];
        if (mb_strlen($patientSearch) >= 2) {
            $patients = Patient::query()
                ->where(function ($q) use ($patientSearch) {
                    $q->where('full_name', 'like', '%'.$patientSearch.'%')
                        ->orWhere('surname', 'like', '%'.$patientSearch.'%')
                        ->orWhere('patient_code', 'like', '%'.$patientSearch.'%');
                })
                ->limit(8)
                ->get(['id', 'full_name', 'surname', 'patient_code'])
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'full_name' => $p->full_name,
                    'surname' => $p->surname,
                    'patient_code' => $p->patient_code,
                ])
                ->values()
                ->all();
        }

        // Treatment plans of the selected patient (optional link on a consent).
        $treatmentPlans = [];
        if ($request->filled('patient_id')) {
            $treatmentPlans = Treatement_plan::where('patient_id', $request->integer('patient_id'))
                ->orderByDesc('created_at')
                ->get(['id', 'status', 'description', 'start_date', 'created_at'])
                ->map(fn ($p) => [
                    'id' => $p->id,
                    'status' => $p->status,
                    'description' => $p->description,
                    'start_date' => $p->start_date?->toDateString(),
                    'created_at' => $p->created_at?->toISOString(),
                ])
                ->values()
                ->all();
        }

        $activeTemplates = ConsentTemplate::active()
            ->orderBy('name')
            ->get(['id', 'name', 'procedure_type', 'content'])
            ->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'procedure_type' => $t->procedure_type,
                'content' => $t->content,
            ])
            ->values()
            ->all();

        return Inertia::render('consent-forms/index', [
            'templates' => $templates,
            'consents' => $consents,
            'activeTemplates' => $activeTemplates,
            'patients' => $patients,
            'treatmentPlans' => $treatmentPlans,
            'filters' => [
                'consent_search' => $consentSearch,
                'patient_search' => $patientSearch,
                'patient_id' => $request->input('patient_id'),
            ],
        ]);
    }

    // ── Template CRUD ──────────────────────────────────────────

    public function storeTemplate(Request $request): RedirectResponse
    {
        $data = $this->validateTemplate($request);

        ConsentTemplate::create($data + ['created_by' => Auth::id()]);

        return back();
    }

    public function updateTemplate(Request $request, ConsentTemplate $template): RedirectResponse
    {
        $template->update($this->validateTemplate($request));

        return back();
    }

    public function destroyTemplate(ConsentTemplate $template): RedirectResponse
    {
        $template->delete();

        return back();
    }

    // ── Consent records ────────────────────────────────────────

    public function storeConsent(Request $request): RedirectResponse
    {
        [$data, $recordSignature] = $this->validateConsent($request);

        if ($recordSignature && ! empty($data['patient_name_signed'])) {
            $data['signed_at'] = now();
        }

        PatientConsent::create($data + ['created_by' => Auth::id()]);

        return back();
    }

    /** Update an existing consent — used by the "sign" flow (records signed_at). */
    public function updateConsent(Request $request, PatientConsent $consent): RedirectResponse
    {
        [$data, $recordSignature] = $this->validateConsent($request);

        if ($recordSignature && ! empty($data['patient_name_signed'])) {
            $data['signed_at'] = now();
        }

        $consent->update($data);

        return back();
    }

    public function destroyConsent(PatientConsent $consent): RedirectResponse
    {
        $consent->delete();

        return back();
    }

    // ── Validation helpers (DCMIS rules) ───────────────────────

    private function validateTemplate(Request $request): array
    {
        $data = $request->validate([
            'name' => 'required|string|min:2|max:255',
            'procedure_type' => 'nullable|string|max:100',
            'content' => 'required|string|min:10',
            'is_active' => 'nullable|boolean',
        ]);

        return [
            'name' => $data['name'],
            'procedure_type' => ($data['procedure_type'] ?? null) ?: null,
            'content' => $data['content'],
            'is_active' => $data['is_active'] ?? true,
        ];
    }

    private function validateConsent(Request $request): array
    {
        $data = $request->validate([
            'patient_id' => 'required|exists:patients,id',
            'consent_template_id' => 'nullable|exists:consent_templates,id',
            'treatment_plan_id' => 'nullable|exists:treatement_plans,id',
            'patient_name_signed' => 'nullable|string|max:255',
            'witnessed_by' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
            'record_signature' => 'nullable|boolean',
        ]);

        return [[
            'patient_id' => $data['patient_id'],
            'consent_template_id' => $data['consent_template_id'] ?? null,
            'treatment_plan_id' => $data['treatment_plan_id'] ?? null,
            'patient_name_signed' => $data['patient_name_signed'] ?? null,
            'witnessed_by' => $data['witnessed_by'] ?? null,
            'notes' => $data['notes'] ?? null,
        ], (bool) ($data['record_signature'] ?? false)];
    }
}
