<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePrescriptionRequest;
use App\Models\ClinicalTerm;
use App\Models\Drug;
use App\Models\DrugForm;
use App\Models\Patient;
use App\Models\Prescription;
use App\Models\PrescriptionTemplate;
use App\Models\Setting;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Prescription writer + printable page, ported from DCMIS
 * Livewire\Prescription\Write and PrescriptionPrintController.
 */
class PrescriptionController extends Controller
{
    /** DCMIS Write::FREQUENCIES */
    public const FREQUENCIES = [
        'Once daily', 'Twice daily', 'Three times daily', 'Four times daily',
        'Every 8 hours', 'Every 6 hours', 'At bedtime', 'As needed (PRN)',
    ];

    /** DCMIS Write::DURATIONS */
    public const DURATIONS = [
        '1 day', '2 days', '3 days', '5 days', '7 days',
        '10 days', '14 days', '1 month', 'Until finished',
    ];

    /** DCMIS Write::INSTRUCTION_OPTIONS */
    public const INSTRUCTION_OPTIONS = [
        '', 'Before meals', 'After meals', 'With meals',
        'With plenty of water', 'At bedtime', 'As needed', 'Other',
    ];

    /** Prescription writer page (existing-patient + walk-in modes). */
    public function create(Request $request): Response
    {
        // Optional ?patient= prebind (e.g. coming from the patient profile).
        $prebound = null;
        if ($request->filled('patient')) {
            $p = Patient::find($request->integer('patient'));
            if ($p) {
                $prebound = [
                    'id' => $p->id,
                    'name' => trim($p->full_name.' '.$p->surname),
                    'patient_code' => $p->patient_code,
                    'age' => $p->age,
                    'sex' => $p->sex,
                    'phone' => $p->phone,
                ];
            }
        }

        return Inertia::render('prescriptions/write', [
            'preboundPatient' => $prebound,
            'drugs' => Drug::orderBy('name')
                ->get(['id', 'name', 'generic_name', 'form', 'strength']),
            'drugForms' => DrugForm::orderBy('sort_order')->orderBy('id')
                ->get(['id', 'name', 'name_dari', 'sort_order']),
            'clinicalTerms' => [
                'symptom' => ClinicalTerm::category(ClinicalTerm::CATEGORY_SYMPTOM)->orderBy('sort_order')->pluck('name'),
                'lab_finding' => ClinicalTerm::category(ClinicalTerm::CATEGORY_LAB_FINDING)->orderBy('sort_order')->pluck('name'),
                'diagnosis' => ClinicalTerm::category(ClinicalTerm::CATEGORY_DIAGNOSIS)->orderBy('sort_order')->pluck('name'),
            ],
            'templates' => PrescriptionTemplate::orderBy('id')->get()
                ->map(fn (PrescriptionTemplate $t) => $this->templateProps($t))
                ->values(),
            'defaultTemplateId' => PrescriptionTemplate::query()->where('is_default', true)->value('id'),
            'clinic' => $this->clinicProps(),
            'frequencies' => self::FREQUENCIES,
            'durations' => self::DURATIONS,
            'instructionOptions' => self::INSTRUCTION_OPTIONS,
        ]);
    }

    /** Save prescription + items and go straight to the print page. */
    public function store(StorePrescriptionRequest $request): \Symfony\Component\HttpFoundation\Response
    {
        $data = $request->validated();
        $walkIn = $data['mode'] === 'walkin';

        $vitals = array_filter(
            $data['vitals'] ?? [],
            fn ($v) => $v !== '' && $v !== null
        );

        $prescription = Prescription::create([
            'patient_id' => $walkIn ? null : $data['patient_id'],
            'doctor_id' => Auth::id(),
            'date' => now(),
            'instructions' => ($data['instructions'] ?? null) ?: null,
            'vitals' => $vitals ?: null,
            'symptoms' => ($data['symptoms'] ?? []) ?: null,
            'lab_findings' => ($data['lab_findings'] ?? []) ?: null,
            'diagnoses' => ($data['diagnoses'] ?? []) ?: null,
            'template_id' => $data['template_id'] ?? null,
            'walk_in_name' => $walkIn ? $data['walk_in_name'] : null,
            'walk_in_age' => $walkIn ? ($data['walk_in_age'] ?? null) : null,
            'walk_in_sex' => $walkIn ? ($data['walk_in_sex'] ?? null) : null,
            'walk_in_phone' => $walkIn ? ($data['walk_in_phone'] ?? null) : null,
            'walk_in_address' => $walkIn ? ($data['walk_in_address'] ?? null) : null,
        ]);

        foreach ($data['items'] as $item) {
            $prescription->items()->create([
                'medicine_name' => $item['medicine_name'],
                'strength' => ($item['strength'] ?? null) ?: null,
                'form' => ($item['form'] ?? null) ?: null,
                'dosage' => $item['dosage'],
                'frequency' => $item['frequency'],
                'duration' => $item['duration'],
                'note' => ($item['note'] ?? null) ?: null,
            ]);
        }

        // Auto-print page opens right after saving (DCMIS behaviour). The print
        // page is a plain Blade view (not Inertia), so use Inertia::location to
        // force a full-page visit rather than an XHR that Inertia can't render.
        return Inertia::location(route('prescription.print', ['prescription' => $prescription->id]));
    }

    /**
     * Printable page (standalone Blade, auto-fires window.print()).
     * A4 → portrait; A5 → two side-by-side halves on A4 landscape.
     */
    public function print(Prescription $prescription): View
    {
        $prescription->load(['items', 'patient', 'doctor', 'template']);

        $template = $prescription->template
            ?? PrescriptionTemplate::query()->where('is_default', true)->first()
            ?? PrescriptionTemplate::query()->first();

        $innerView = match ($template?->key) {
            PrescriptionTemplate::KEY_CLINIC_COMPACT => 'prescriptions.templates.clinic-compact',
            default => 'prescriptions.templates.clinic-blue',
        };

        return view('prescriptions.print', [
            'prescription' => $prescription,
            'template' => $template,
            'clinic' => Setting::first(),
            'innerView' => $innerView,
        ]);
    }

    public function destroy(Prescription $prescription): RedirectResponse
    {
        $prescription->delete(); // items cascade

        return back();
    }

    /**
     * Patient autocomplete for the writer (same JSON shape as
     * appointments.search-patients, plus surname). A dedicated route is
     * used because appointments.search-patients sits behind the
     * appointment.view permission which prescription writers may lack.
     */
    public function searchPatients(Request $request): JsonResponse
    {
        $term = trim((string) $request->input('q', ''));

        if ($term === '') {
            return response()->json([]);
        }

        $patients = Patient::query()
            ->where(function ($q) use ($term) {
                $q->where('full_name', 'like', "%{$term}%")
                    ->orWhere('surname', 'like', "%{$term}%")
                    ->orWhere('patient_code', 'like', "%{$term}%")
                    ->orWhere('phone', 'like', "%{$term}%");
            })
            ->orderBy('full_name')
            ->limit(8)
            ->get(['id', 'full_name', 'surname', 'patient_code', 'phone']);

        return response()->json($patients);
    }

    /** Designer + preview fields for one template. */
    private function templateProps(PrescriptionTemplate $t): array
    {
        return [
            'id' => $t->id,
            'key' => $t->key,
            'label' => $t->label,
            'is_default' => (bool) $t->is_default,
            'paper_size' => $t->paper_size,
            'show_default_header' => (bool) $t->show_default_header,
            'show_default_footer' => (bool) $t->show_default_footer,
            'logo_position' => $t->logo_position,
            'header_text' => $t->header_text,
            'clinic_name' => $t->clinic_name,
            'doctor_name' => $t->doctor_name,
            'specialty_lines' => $t->specialty_lines ?? [],
            'phones' => $t->phones ?? [],
            'address' => $t->address,
            'footer_note' => $t->footer_note,
            'signature_label' => $t->signature_label,
            'accent_color' => $t->accent_color,
            'accent_light' => $t->accent_light,
            'logo_url' => $t->logo_path ? Storage::url($t->logo_path) : null,
            'sehat_logo_url' => $t->sehat_logo_path ? Storage::url($t->sehat_logo_path) : null,
            'header_image_url' => $t->header_image_path ? Storage::url($t->header_image_path) : null,
            'footer_image_url' => $t->footer_image_path ? Storage::url($t->footer_image_path) : null,
        ];
    }

    /** Clinic Setting fields the paper preview falls back to. */
    private function clinicProps(): ?array
    {
        $clinic = Setting::first();
        if (! $clinic) {
            return null;
        }

        return [
            'clinic_name' => $clinic->clinic_name,
            'clinic_name_dari' => $clinic->clinic_name_dari,
            'doctor_name_dari' => $clinic->doctor_name_dari,
            'header_text' => $clinic->header_text,
            'specialty_lines' => $clinic->specialty_lines ?? [],
            'phones' => $clinic->phones ?? [],
            'clinic_address' => $clinic->clinic_address,
            'footer_note' => $clinic->footer_note,
            'calendar_type' => $clinic->calendar_type,
            'logo_url' => $clinic->logo_path ? Storage::url($clinic->logo_path) : null,
            'sehat_logo_url' => $clinic->sehat_logo_path ? Storage::url($clinic->sehat_logo_path) : null,
        ];
    }
}
