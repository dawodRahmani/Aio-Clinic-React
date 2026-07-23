<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePatientRequest;
use App\Http\Requests\UpdatePatientRequest;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class PatientController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'from_date', 'to_date']);

        $patients = Patient::query()
            ->with('assignedDoctor:id,name')
            ->when($filters['search'] ?? null, function ($query, $search) {
                $term = '%'.trim($search).'%';
                $query->where(function ($q) use ($term) {
                    $q->where('full_name', 'like', $term)
                        ->orWhere('phone', 'like', $term)
                        ->orWhere('patient_code', 'like', $term)
                        ->orWhere('patient_number', 'like', $term);
                });
            })
            ->when($filters['from_date'] ?? null, fn ($query, $date) => $query->whereDate('reg_date', '>=', $date))
            ->when($filters['to_date'] ?? null, fn ($query, $date) => $query->whereDate('reg_date', '<=', $date))
            ->orderByDesc('created_at')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Patient $p) => $this->transform($p));

        return Inertia::render('patients/index', [
            'patients' => $patients,
            'doctors' => $this->doctors(),
            'filters' => $filters,
        ]);
    }

    public function show(Patient $patient): Response
    {
        $patient->load([
            'assignedDoctor:id,name,specialty',
            'conditions',
            'painHistory',
            'medicalHistories' => fn ($q) => $q->latest(),
            'patientFiles' => fn ($q) => $q->latest(),
            'appointments' => fn ($q) => $q->with('dentist:id,name')
                ->orderByDesc('appointment_date')
                ->orderByRaw('time(appointment_time) desc'),
            'treatmentPlans' => fn ($q) => $q->with('doctor:id,name')
                ->withCount('treatement_plan_items')
                ->withSum('treatement_plan_items', 'final_price')
                ->latest(),
            'payments' => fn ($q) => $q->with('paymentItems')->latest('payments.created_at'),
            'dentalChart.teeth',
            'visitNotes' => fn ($q) => $q->with('doctor:id,name')->latest()->orderByDesc('id'),
            'orthoRecords' => fn ($q) => $q->with([
                'doctor:id,name',
                'visits' => fn ($v) => $v->orderByDesc('visit_date')->orderByDesc('id'),
            ])->latest(),
            'perioCharts' => fn ($q) => $q->with(['doctor:id,name', 'teeth'])
                ->orderByDesc('chart_date')
                ->orderByDesc('id'),
            'prescriptions' => fn ($q) => $q->with('doctor:id,name')
                ->withCount('items')
                ->latest()
                ->orderByDesc('id'),
            'followUps' => fn ($q) => $q->with('dentist:id,name')
                ->orderByDesc('follow_up_date')
                ->orderByRaw('time(follow_up_time) desc')
                ->orderByDesc('id'),
        ]);

        $data = $this->transform($patient) + [
            'medical_conditions' => $patient->conditions->where('type', 'medical_history')->pluck('value')->values()->all(),
            'treatments' => $patient->conditions->where('type', 'treatment')->pluck('value')->values()->all(),
            'habits' => $patient->conditions->where('type', 'habit')->pluck('value')->values()->all(),
            'pain_history' => $patient->painHistory ? [
                'has_pain' => (bool) $patient->painHistory->has_pain,
                'onset' => $patient->painHistory->onset,
                'duration' => $patient->painHistory->duration,
                'nature' => $patient->painHistory->nature,
                'character' => $patient->painHistory->character,
                'aggravating' => $patient->painHistory->aggravating,
                'relieving' => $patient->painHistory->relieving,
                'remarks' => $patient->painHistory->remarks,
            ] : null,
            'medical_histories' => $patient->medicalHistories->map(fn ($h) => [
                'id' => $h->id,
                'condition' => $h->condition,
                'description' => $h->description,
                'diagnosis_date' => $h->diagnosis_date?->toDateString(),
                'treatment' => $h->treatment,
                'status' => $h->status,
                'notes' => $h->notes,
                'created_at' => $h->created_at?->toISOString(),
            ])->values()->all(),
            'files' => $patient->patientFiles->map(fn ($f) => [
                'id' => $f->id,
                'title' => $f->title,
                'file_type' => $f->file_type,
                'file_path' => $f->file_path,
                'file_url' => $f->file_path ? Storage::url($f->file_path) : null,
                'file_name' => $f->file_name,
                'description' => $f->description,
                'date' => $f->date?->toDateString(),
                'created_at' => $f->created_at?->toISOString(),
            ])->values()->all(),
            'appointments' => $patient->appointments->map(fn ($a) => [
                'id' => $a->id,
                'appointment_date' => $a->appointment_date?->toDateString(),
                'appointment_time' => $a->appointment_time?->format('H:i'),
                'status' => $a->status,
                'check_in_status' => $a->check_in_status,
                'room' => $a->room,
                'duration_minutes' => $a->duration_minutes,
                'dentist' => $a->dentist ? ['id' => $a->dentist->id, 'name' => $a->dentist->name] : null,
            ])->values()->all(),
            'treatment_plans' => $patient->treatmentPlans->map(fn ($p) => [
                'id' => $p->id,
                'status' => $p->status,
                'description' => $p->description,
                'start_date' => $p->start_date?->toDateString(),
                'end_date' => $p->end_date?->toDateString(),
                'doctor' => $p->doctor ? ['id' => $p->doctor->id, 'name' => $p->doctor->name] : null,
                'total_amount' => (float) ($p->treatement_plan_items_sum_final_price ?? 0),
                'items_count' => (int) $p->treatement_plan_items_count,
            ])->values()->all(),
            'payments' => $patient->payments->map(fn ($pay) => [
                'id' => $pay->id,
                'treatment_plan_id' => $pay->treatment_plan_id,
                'total_amount' => (float) $pay->total_amount,
                'original_amount' => (float) $pay->original_amount,
                'discount_percentage' => (float) $pay->discount_percentage,
                'discount_amount' => (float) $pay->discount_amount,
                'paid_amount' => (float) $pay->paid_amount,
                'remaining_amount' => (float) $pay->remaining_amount,
                'status' => $pay->status,
                'created_at' => $pay->created_at?->toISOString(),
                'items' => $pay->paymentItems->map(fn ($i) => [
                    'id' => $i->id,
                    'amount' => (float) $i->amount,
                    'created_at' => $i->created_at?->toISOString(),
                ])->values()->all(),
            ])->values()->all(),
            'dental_chart' => $patient->dentalChart ? [
                'id' => $patient->dentalChart->id,
                'notes' => $patient->dentalChart->notes,
                'teeth' => (object) $patient->dentalChart->teeth->mapWithKeys(fn ($t) => [
                    (string) $t->tooth_number => [
                        'conditions' => array_values($t->conditions ?? []),
                        'surface_notes' => $t->surface_notes,
                    ],
                ])->all(),
            ] : ['id' => null, 'notes' => null, 'teeth' => (object) []],
            'visit_notes' => $patient->visitNotes->map(fn ($n) => [
                'id' => $n->id,
                'appointment_id' => $n->appointment_id,
                'doctor_id' => $n->doctor_id,
                'doctor_name' => $n->doctor?->name,
                'chief_complaint' => $n->chief_complaint,
                'clinical_findings' => $n->clinical_findings,
                'procedures_performed' => $n->procedures_performed,
                'anesthesia_type' => $n->anesthesia_type,
                'anesthesia_dose' => $n->anesthesia_dose,
                'anesthesia_teeth' => $n->anesthesia_teeth,
                'patient_instructions' => $n->patient_instructions,
                'next_visit_plan' => $n->next_visit_plan,
                'notes' => $n->notes,
                'created_at' => $n->created_at?->toISOString(),
            ])->values()->all(),
            'ortho_records' => $patient->orthoRecords->map(fn ($r) => [
                'id' => $r->id,
                'doctor' => $r->doctor ? ['id' => $r->doctor->id, 'name' => $r->doctor->name] : null,
                'file_no' => $r->file_no,
                'bracket_type' => $r->bracket_type,
                'start_date' => $r->start_date?->toDateString(),
                'estimated_end_date' => $r->estimated_end_date?->toDateString(),
                'total_fee' => (float) $r->total_fee,
                'paid_amount' => (float) $r->paid_amount,
                'remaining_amount' => (float) $r->remaining_amount,
                'progress_percentage' => $r->progress_percentage,
                'status' => $r->status,
                'notes' => $r->notes,
                // Case report — history + exam sections
                'chief_complaint' => $r->chief_complaint,
                'medical_history' => $r->medical_history,
                'dental_history' => $r->dental_history,
                'extraoral' => $r->extraoral,
                'intraoral' => $r->intraoral,
                'malocclusion' => $r->malocclusion,
                'dentition' => $r->dentition,
                'diagnostic_aids' => $r->diagnostic_aids,
                // Diagnosis narrative
                'diagnosis' => $r->diagnosis,
                'treatment_objective' => $r->treatment_objective,
                'treatment_plan' => $r->treatment_plan,
                // Consent + proof of acceptance
                'consented' => (bool) $r->consented,
                'consent_date' => $r->consent_date?->toDateString(),
                'patient_signature' => $r->patient_signature,
                'doctor_signature' => $r->doctor_signature,
                'created_at' => $r->created_at?->toISOString(),
                'visits' => $r->visits->map(fn ($v) => [
                    'id' => $v->id,
                    'visit_date' => $v->visit_date?->toDateString(),
                    'upper' => $v->upper,
                    'lower' => $v->lower,
                    'complications' => $v->complications,
                    'comments' => $v->comments,
                    'next_visit_date' => $v->next_visit_date?->toDateString(),
                    'created_at' => $v->created_at?->toISOString(),
                ])->values()->all(),
            ])->values()->all(),
            'perio_charts' => $patient->perioCharts->map(fn ($c) => [
                'id' => $c->id,
                'chart_date' => $c->chart_date?->toDateString(),
                'doctor' => $c->doctor ? ['id' => $c->doctor->id, 'name' => $c->doctor->name] : null,
                'notes' => $c->notes,
                'avg_pocket_depth' => $c->teeth->isEmpty() ? null : $c->averagePocketDepth(),
            ])->values()->all(),
            'prescriptions' => $patient->prescriptions->map(fn ($rx) => [
                'id' => $rx->id,
                'prescription_number' => $rx->prescription_number,
                'date' => $rx->date?->toDateString(),
                'doctor_name' => $rx->doctor?->name,
                'diagnoses' => is_array($rx->diagnoses) ? array_values($rx->diagnoses) : [],
                'instructions' => $rx->instructions,
                'items_count' => (int) $rx->items_count,
                'created_at' => $rx->created_at?->toISOString(),
            ])->values()->all(),
            'follow_ups' => $patient->followUps->map(fn ($f) => [
                'id' => $f->id,
                'follow_up_date' => $f->follow_up_date?->toDateString(),
                'follow_up_time' => $f->follow_up_time?->format('H:i'),
                'doctor' => $f->dentist ? ['id' => $f->dentist->id, 'name' => $f->dentist->name] : null,
                'appointment_id' => $f->appointment_id,
                'status' => $f->status,
                'notes' => $f->notes,
                'treatment_progress' => $f->treatment_progress,
                'created_at' => $f->created_at?->toISOString(),
            ])->values()->all(),
        ];

        return Inertia::render('patients/show', [
            'patient' => $data,
            'doctors' => $this->doctors(),
        ]);
    }

    public function store(StorePatientRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $patient = Patient::create([
            'full_name' => $data['full_name'],
            'surname' => $data['surname'] ?? null,
            'father_name' => $data['father_name'] ?? null,
            'photo' => $request->hasFile('photo')
                ? $request->file('photo')->store('patient-photos', 'public')
                : null,
            'age' => $data['age'] ?? null,
            'sex' => $data['sex'],
            'marital_status' => $data['marital_status'] ?? null,
            'occupation' => $data['occupation'] ?? null,
            'phone' => $data['phone'] ?? null,
            'relative_phone' => $data['relative_phone'] ?? null,
            'email' => $data['email'] ?? null,
            'blood_type' => $data['blood_type'] ?? null,
            'address' => $data['address'] ?? null,
            'reg_date' => $data['reg_date'] ?? null,
            'assigned_doctor_id' => $data['assigned_doctor_id'] ?? null,
            'notes' => $data['notes'] ?? null,
            'patient_number' => ($data['patient_number'] ?? null) ?: Patient::nextPatientNumber(),
            'patient_code' => (new Patient)->generatePatientCode(),
        ]);

        $this->syncSections($patient, $data);

        return back();
    }

    public function update(UpdatePatientRequest $request, Patient $patient): RedirectResponse
    {
        $data = $request->validated();

        $attributes = [
            'full_name' => $data['full_name'],
            'surname' => $data['surname'] ?? null,
            'father_name' => $data['father_name'] ?? null,
            'age' => $data['age'] ?? null,
            'sex' => $data['sex'],
            'marital_status' => $data['marital_status'] ?? null,
            'occupation' => $data['occupation'] ?? null,
            'phone' => $data['phone'] ?? null,
            'relative_phone' => $data['relative_phone'] ?? null,
            'email' => $data['email'] ?? null,
            'blood_type' => $data['blood_type'] ?? null,
            'address' => $data['address'] ?? null,
            'reg_date' => $data['reg_date'] ?? null,
            'assigned_doctor_id' => $data['assigned_doctor_id'] ?? null,
            'notes' => $data['notes'] ?? null,
            'patient_number' => ($data['patient_number'] ?? null) ?: Patient::nextPatientNumber(),
        ];

        if ($request->hasFile('photo')) {
            $attributes['photo'] = $request->file('photo')->store('patient-photos', 'public');
        }

        $patient->update($attributes);

        $this->syncSections($patient, $data);

        return back();
    }

    public function destroy(Patient $patient): RedirectResponse
    {
        $patient->delete(); // soft delete

        return redirect()->route('patients.index');
    }

    /** Persist the checkbox sections and pain history for a patient. */
    private function syncSections(Patient $patient, array $data): void
    {
        $patient->conditions()->delete();

        $rows = [];
        foreach ($data['medical_conditions'] ?? [] as $value) {
            $rows[] = ['type' => 'medical_history', 'value' => $value];
        }
        foreach ($data['treatments'] ?? [] as $value) {
            $rows[] = ['type' => 'treatment', 'value' => $value];
        }
        foreach ($data['habits'] ?? [] as $value) {
            $rows[] = ['type' => 'habit', 'value' => $value];
        }
        foreach ($rows as $row) {
            $patient->conditions()->create($row);
        }

        $pain = $data['pain'] ?? [];

        $patient->painHistory()->updateOrCreate(
            ['patient_id' => $patient->id],
            [
                'has_pain' => (bool) ($pain['has_pain'] ?? false),
                'onset' => $pain['onset'] ?? null,
                'duration' => $pain['duration'] ?? null,
                'nature' => $pain['nature'] ?? null,
                'character' => $pain['character'] ?? null,
                'aggravating' => $pain['aggravating'] ?? null,
                'relieving' => $pain['relieving'] ?? null,
                'remarks' => $pain['remarks'] ?? null,
            ]
        );
    }

    /** Users holding the "doctor" role, for assignment dropdowns. */
    private function doctors(): array
    {
        return User::role('doctor')
            ->orderBy('name')
            ->get(['id', 'name', 'specialty'])
            ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'specialty' => $u->specialty])
            ->all();
    }

    private function transform(Patient $p): array
    {
        return [
            'id' => $p->id,
            'patient_number' => $p->patient_number,
            'patient_code' => $p->patient_code,
            'full_name' => $p->full_name,
            'surname' => $p->surname,
            'father_name' => $p->father_name,
            'photo' => $p->photo,
            'photo_url' => $p->photo_url,
            'age' => $p->age,
            'sex' => $p->sex,
            'marital_status' => $p->marital_status,
            'phone' => $p->phone,
            'occupation' => $p->occupation,
            'relative_phone' => $p->relative_phone,
            'email' => $p->email,
            'blood_type' => $p->blood_type,
            'address' => $p->address,
            'reg_date' => $p->reg_date?->toDateString(),
            'assigned_doctor_id' => $p->assigned_doctor_id,
            'assigned_doctor' => $p->assignedDoctor
                ? [
                    'id' => $p->assignedDoctor->id,
                    'name' => $p->assignedDoctor->name,
                    'specialty' => $p->assignedDoctor->specialty,
                ]
                : null,
            'notes' => $p->notes,
            'created_at' => $p->created_at?->toISOString(),
        ];
    }
}
