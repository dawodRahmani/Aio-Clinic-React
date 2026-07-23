<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTreatmentPlanRequest;
use App\Http\Requests\UpdateTreatmentPlanRequest;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\Payment_item;
use App\Models\Service;
use App\Models\Treatement_plan;
use App\Models\Treatement_plan_item;
use App\Models\Treatement_plan_note;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TreatmentPlanController extends Controller
{
    private const STATUSES = ['pending', 'in_progress', 'completed', 'cancelled'];

    // ── Create ─────────────────────────────────────────────────

    public function create(Patient $patient): Response
    {
        return Inertia::render('treatment-plans/create', [
            'patient' => [
                'id' => $patient->id,
                'full_name' => $patient->full_name,
                'patient_code' => $patient->patient_code,
            ],
            'services' => $this->services(),
            'doctors' => $this->doctors(),
            'statuses' => self::STATUSES,
            'dentalChart' => $this->chartFor($patient),
        ]);
    }

    /**
     * DCMIS TreatementPlan::SaveTreatement — create the plan, one item per
     * (quadrant, tooth, service) selection priced at the service base_price,
     * general services as is_general_service rows, then auto-create the
     * Payment with total = sum(final_price). All in one transaction.
     */
    public function store(StoreTreatmentPlanRequest $request, Patient $patient): RedirectResponse
    {
        $data = $request->validated();

        $plan = DB::transaction(function () use ($data, $patient) {
            $plan = Treatement_plan::create([
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'doctor_id' => $data['doctor_id'],
                'patient_id' => $patient->id,
                'status' => $data['status'],
                'description' => $data['description'],
            ]);

            // Tooth-specific items — unit price (override or catalog) × quantity.
            foreach ($data['items'] ?? [] as $item) {
                $service = Service::findOrFail($item['service_id']);
                $unit = isset($item['price']) ? (float) $item['price'] : (float) $service->base_price;
                $qty = (int) ($item['quantity'] ?? 1);

                Treatement_plan_item::create([
                    'treatment_plan_id' => $plan->id,
                    'tooth_number' => $item['tooth_number'],
                    'service_id' => $service->id,
                    'services_price' => $unit,
                    'discount_percentage' => 0,
                    'discount_amount' => 0,
                    'final_price' => $unit * $qty,
                    'quantity' => $qty,
                    'quadrant' => $item['quadrant'],
                    'note' => $item['note'] ?? '',
                    'is_general_service' => false,
                ]);
            }

            // General / external services — no tooth or quadrant.
            foreach ($data['general_services'] ?? [] as $item) {
                $service = Service::findOrFail($item['service_id']);
                $unit = isset($item['price']) ? (float) $item['price'] : (float) $service->base_price;
                $qty = (int) ($item['quantity'] ?? 1);

                Treatement_plan_item::create([
                    'treatment_plan_id' => $plan->id,
                    'service_id' => $service->id,
                    'services_price' => $unit,
                    'discount_percentage' => 0,
                    'discount_amount' => 0,
                    'final_price' => $unit * $qty,
                    'quantity' => $qty,
                    'note' => $item['note'] ?? '',
                    'is_general_service' => true,
                    'tooth_number' => null,
                    'quadrant' => null,
                ]);
            }

            // Auto-create the payment record from the items total.
            $totalAmount = Treatement_plan_item::where('treatment_plan_id', $plan->id)->sum('final_price');

            Payment::create([
                'treatment_plan_id' => $plan->id,
                'total_amount' => $totalAmount,
                'original_amount' => $totalAmount,
                'discount_percentage' => 0,
                'discount_amount' => 0,
                'paid_amount' => 0,
                'remaining_amount' => $totalAmount,
                'status' => 'pending',
                'notes' => 'Payment created for treatment plan #'.$plan->id,
            ]);

            return $plan;
        });

        return redirect()->route('treatment.show', ['patient' => $patient->id, 'plan' => $plan->id]);
    }

    // ── Edit ───────────────────────────────────────────────────

    public function edit(Treatement_plan $plan): Response
    {
        $plan->load(['treatement_plan_items.service:id,name', 'patient:id,full_name,patient_code']);

        $toothItems = [];
        $generalServices = [];

        foreach ($plan->treatement_plan_items as $item) {
            if ($item->is_general_service) {
                $generalServices[] = [
                    'id' => $item->id,
                    'service_id' => $item->service_id,
                    'service_name' => $item->service?->name,
                    'services_price' => (float) $item->services_price,
                    'quantity' => (int) ($item->quantity ?? 1),
                    'note' => $item->note,
                ];
            } else {
                $toothItems[] = [
                    'id' => $item->id,
                    'service_id' => $item->service_id,
                    'service_name' => $item->service?->name,
                    'services_price' => (float) $item->services_price,
                    'quantity' => (int) ($item->quantity ?? 1),
                    'quadrant' => $item->quadrant,
                    'tooth_number' => $item->tooth_number,
                    'note' => $item->note,
                ];
            }
        }

        return Inertia::render('treatment-plans/edit', [
            'patient' => [
                'id' => $plan->patient->id,
                'full_name' => $plan->patient->full_name,
                'patient_code' => $plan->patient->patient_code,
            ],
            'plan' => [
                'id' => $plan->id,
                'start_date' => $plan->start_date?->toDateString(),
                'end_date' => $plan->end_date?->toDateString(),
                'doctor_id' => $plan->doctor_id,
                'status' => $plan->status,
                'description' => $plan->description,
            ],
            'items' => $toothItems,
            'generalServices' => $generalServices,
            'services' => $this->services(),
            'doctors' => $this->doctors(),
            'statuses' => self::STATUSES,
            'dentalChart' => $this->chartFor($plan->patient),
        ]);
    }

    /**
     * DCMIS EditTreatementPlan::updatePlan — rewrite header + items, then
     * recalculate the linked Payment totals preserving paid_amount.
     */
    public function update(UpdateTreatmentPlanRequest $request, Treatement_plan $plan): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($data, $plan) {
            $plan->update([
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'doctor_id' => $data['doctor_id'],
                'status' => $data['status'],
                'description' => $data['description'],
            ]);

            // Rewrite all tooth-specific items from the submitted grid state
            // (DCMIS deletes every non-general item and recreates from the grid).
            $plan->treatement_plan_items()->where('is_general_service', false)->delete();

            foreach ($data['items'] ?? [] as $item) {
                $service = Service::findOrFail($item['service_id']);
                $unit = isset($item['price']) ? (float) $item['price'] : (float) $service->base_price;
                $qty = (int) ($item['quantity'] ?? 1);

                $plan->treatement_plan_items()->create([
                    'service_id' => $service->id,
                    'services_price' => $unit,
                    'discount_percentage' => 0,
                    'discount_amount' => 0,
                    'final_price' => $unit * $qty,
                    'quantity' => $qty,
                    'quadrant' => $item['quadrant'],
                    'tooth_number' => $item['tooth_number'],
                    'note' => $item['note'] ?? '',
                    'is_general_service' => false,
                ]);
            }

            // Sync general services: update rows with an id, create rows without,
            // delete existing general rows the client no longer sends.
            $submitted = $data['general_services'] ?? [];
            $keptIds = collect($submitted)->pluck('id')->filter()->all();

            $plan->treatement_plan_items()
                ->where('is_general_service', true)
                ->when($keptIds !== [], fn ($q) => $q->whereNotIn('id', $keptIds))
                ->delete();

            foreach ($submitted as $generalService) {
                $service = Service::findOrFail($generalService['service_id']);
                $unit = isset($generalService['price']) ? (float) $generalService['price'] : (float) $service->base_price;
                $qty = (int) ($generalService['quantity'] ?? 1);

                if (! empty($generalService['id'])) {
                    $item = Treatement_plan_item::find($generalService['id']);
                    if ($item && (int) $item->treatment_plan_id === (int) $plan->id) {
                        $item->update([
                            'service_id' => $service->id,
                            'services_price' => $unit,
                            'discount_percentage' => 0,
                            'discount_amount' => 0,
                            'final_price' => $unit * $qty,
                            'quantity' => $qty,
                            'note' => $generalService['note'] ?? '',
                        ]);
                    }
                } else {
                    $plan->treatement_plan_items()->create([
                        'service_id' => $service->id,
                        'services_price' => $unit,
                        'discount_percentage' => 0,
                        'discount_amount' => 0,
                        'final_price' => $unit * $qty,
                        'quantity' => $qty,
                        'note' => $generalService['note'] ?? '',
                        'is_general_service' => true,
                        'quadrant' => null,
                        'tooth_number' => null,
                    ]);
                }
            }

            // Recalculate payment totals — DCMIS semantics, paid_amount preserved.
            $total = $plan->treatement_plan_items()->sum('final_price');
            $payment = $plan->payment;

            if ($payment) {
                if ($payment->original_amount == 0) {
                    $payment->original_amount = $total;
                }

                if ($payment->discount_percentage == 0 && $payment->discount_amount == 0) {
                    // No discounts applied yet — total tracks the items sum directly.
                    $payment->total_amount = $total;
                    $payment->original_amount = $total;
                } else {
                    // Recalculate with the existing discounts (DCMIS formula: flat
                    // stored discount + percentage of the pre-update original).
                    $discountAmount = $payment->discount_amount + ($payment->original_amount * $payment->discount_percentage / 100);
                    $payment->original_amount = $total;
                    $payment->total_amount = max($total - $discountAmount, 0);
                }

                $payment->remaining_amount = max($payment->total_amount - $payment->paid_amount, 0);
                $payment->save();
                $payment->updatePaymentStatus();
            }
        });

        return redirect()->route('patients.show', $plan->patient_id);
    }

    // ── Show (read-only dental chart viewer) ───────────────────

    /**
     * DCMIS TreatmentShowFixed — all of the patient's plans, a selected plan
     * (requested or latest), and its items mapped per quadrant/tooth plus the
     * external (general) services.
     */
    public function show(Patient $patient, ?Treatement_plan $plan = null): Response
    {
        if ($plan && (int) $plan->patient_id !== (int) $patient->id) {
            abort(404);
        }

        $plans = Treatement_plan::where('patient_id', $patient->id)
            ->with(['treatement_plan_items.service:id,name', 'doctor:id,name', 'payment'])
            ->latest()
            ->get();

        $selected = $plan
            ? $plans->firstWhere('id', $plan->id)
            : $plans->first();

        [$teethTreatments, $externalServices] = $this->mapTreatments($selected);

        $notes = [];

        if ($selected) {
            $notes = $selected->notes()
                ->with('author:id,name')
                ->latest()
                ->get()
                ->map(fn (Treatement_plan_note $n) => [
                    'id' => $n->id,
                    'note' => $n->note,
                    'author_name' => $n->author?->name,
                    'created_at' => $n->created_at?->toISOString(),
                ])
                ->all();
        }

        return Inertia::render('treatment-plans/show', [
            'patient' => [
                'id' => $patient->id,
                'full_name' => $patient->full_name,
                'patient_code' => $patient->patient_code,
            ],
            'plans' => $plans->map(fn (Treatement_plan $p) => $this->planSummary($p))->values()->all(),
            'selectedPlan' => $selected ? $this->planSummary($selected) : null,
            'teethTreatments' => $teethTreatments,
            'externalServices' => $externalServices,
            'dentalChart' => $this->chartFor($patient),
            'notes' => $notes,
        ]);
    }

    /**
     * Append a timestamped progress note to a plan — a treatment can span
     * several visits, so the doctor logs a note each time.
     */
    public function storeNote(Request $request, Treatement_plan $plan): RedirectResponse
    {
        $data = $request->validate([
            'note' => ['required', 'string', 'max:2000'],
        ]);

        $plan->notes()->create([
            'user_id' => $request->user()->id,
            'note' => $data['note'],
        ]);

        return back();
    }

    // ── Destroy ────────────────────────────────────────────────

    /**
     * Transactional delete of the plan with its items, payment and payment
     * items (soft deletes throughout).
     */
    public function destroy(Treatement_plan $plan): RedirectResponse
    {
        $patientId = $plan->patient_id;

        DB::transaction(function () use ($plan) {
            $payment = $plan->payment;

            if ($payment) {
                Payment_item::where('payment_id', $payment->id)->delete();
                $payment->delete();
            }

            $plan->treatement_plan_items()->delete();
            $plan->delete();
        });

        return redirect()->route('patients.show', $patientId);
    }

    // ── Helpers ────────────────────────────────────────────────

    /** Serialize a plan for the chart viewer lists. */
    private function planSummary(Treatement_plan $plan): array
    {
        return [
            'id' => $plan->id,
            'status' => $plan->status,
            'start_date' => $plan->start_date?->toDateString(),
            'end_date' => $plan->end_date?->toDateString(),
            'description' => $plan->description,
            'doctor' => $plan->doctor ? ['id' => $plan->doctor->id, 'name' => $plan->doctor->name] : null,
            'total_amount' => (float) $plan->treatement_plan_items->sum('final_price'),
            'payment_id' => $plan->payment?->id,
        ];
    }

    /**
     * Build the { quadrant: { tooth: [treatments] } } map plus the external
     * services list for a plan (DCMIS TreatmentShowFixed::loadTeethTreatments).
     */
    private function mapTreatments(?Treatement_plan $plan): array
    {
        $teethTreatments = [];
        $externalServices = [];

        if (! $plan) {
            return [$teethTreatments, $externalServices];
        }

        foreach ($plan->treatement_plan_items as $item) {
            $row = [
                'service_name' => $item->service?->name ?? 'Unknown Service',
                'price' => (float) ($item->services_price ?? 0),
                'final_price' => (float) ($item->final_price ?? $item->services_price ?? 0),
                'status' => (string) ($plan->status ?? 'pending'),
                'note' => is_string($item->note) ? $item->note : '',
            ];

            // No quadrant or tooth → external/general service.
            if (! $item->quadrant || ! $item->tooth_number) {
                $externalServices[] = $row;

                continue;
            }

            $quadrant = (string) $item->quadrant;
            $tooth = (string) $item->tooth_number; // "1"-"8" or "A"-"E"

            $teethTreatments[$quadrant][$tooth][] = $row;
        }

        return [$teethTreatments, $externalServices];
    }

    /**
     * The patient's dental chart in the same shape PatientController@show uses,
     * so the builder's odontogram can mark tooth conditions inline.
     */
    private function chartFor(Patient $patient): array
    {
        $patient->loadMissing('dentalChart.teeth');
        $chart = $patient->dentalChart;

        if (! $chart) {
            return ['id' => null, 'notes' => null, 'teeth' => (object) []];
        }

        return [
            'id' => $chart->id,
            'notes' => $chart->notes,
            'teeth' => (object) $chart->teeth->mapWithKeys(fn ($t) => [
                (string) $t->tooth_number => [
                    'conditions' => array_values($t->conditions ?? []),
                    'surface_notes' => $t->surface_notes,
                ],
            ])->all(),
        ];
    }

    /** Active services for the treatment grid. */
    private function services(): array
    {
        return Service::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'scope', 'base_price'])
            ->map(fn (Service $s) => [
                'id' => $s->id,
                'code' => $s->code,
                'name' => $s->name,
                'scope' => $s->scope ?? 'specific',
                'base_price' => (float) $s->base_price,
            ])
            ->all();
    }

    /** Users holding the "doctor" role, for assignment dropdowns. */
    private function doctors(): array
    {
        return User::role('doctor')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn ($u) => ['id' => $u->id, 'name' => $u->name])
            ->all();
    }
}
