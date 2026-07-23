<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreLabOrderRequest;
use App\Http\Requests\UpdateLabOrderRequest;
use App\Models\Laboratory;
use App\Models\LabOrder;
use App\Models\LabPayment;
use App\Models\LabService;
use App\Models\Patient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Lab orders per laboratory (ported from DCMIS Livewire\Admin\LabOrders,
 * OrderShow and OrderEdit): searchable order list + create modal, detail
 * page with payments, and a full edit page.
 */
class LabOrderController extends Controller
{
    /**
     * Orders list for one laboratory. The create modal needs the lab's
     * active services and a patient type-ahead (?patient_search=...).
     */
    public function index(Request $request, Laboratory $laboratory): Response
    {
        $filters = $request->only(['search', 'patient_search']);

        $orders = $laboratory->orders()
            ->with('patient')
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('order_number', 'like', '%'.$search.'%'))
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (LabOrder $order) => $this->formatOrder($order));

        // DCMIS only queries patients once the user types, capped at 50 rows.
        $patientSearch = trim((string) ($filters['patient_search'] ?? ''));
        $patients = $patientSearch !== ''
            ? Patient::query()
                ->where(function ($q) use ($patientSearch) {
                    $q->where('full_name', 'like', '%'.$patientSearch.'%')
                        ->orWhere('patient_code', 'like', '%'.$patientSearch.'%');
                })
                ->orderBy('full_name')
                ->limit(50)
                ->get(['id', 'full_name', 'surname', 'patient_code'])
            : collect();

        return Inertia::render('laboratories/orders', [
            'laboratory' => $this->formatLaboratory($laboratory),
            'orders' => $orders,
            'services' => $this->activeServices($laboratory),
            'patients' => $patients,
            'statuses' => LabOrder::statuses(),
            'filters' => $filters,
        ]);
    }

    public function store(StoreLabOrderRequest $request, Laboratory $laboratory): RedirectResponse
    {
        $data = $request->validated();
        $items = $this->buildItems($data['items']);
        $totals = $this->totals($laboratory, $items);

        DB::transaction(function () use ($laboratory, $data, $items, $totals) {
            $order = LabOrder::create([
                'order_number' => LabOrder::generateOrderNumber(), // LO-YmdHis
                'patient_id' => $data['patient_id'],
                'laboratory_id' => $laboratory->id,
                'order_date' => $data['order_date'],
                'due_date' => $data['due_date'] ?? null,
                'status' => $data['status'] ?? LabOrder::STATUS_PENDING,
                'subtotal' => $totals['subtotal'],
                'discount_amount' => $totals['discount_amount'],
                'total_amount' => $totals['total_amount'],
                'paid_amount' => 0,
                'balance_due' => $totals['total_amount'],
                'notes' => $data['notes'] ?? null,
                'created_by' => Auth::id(),
            ]);

            $order->items()->createMany($items);
        });

        return back();
    }

    public function show(Laboratory $laboratory, LabOrder $order): Response
    {
        $order->load(['patient', 'items.service', 'payments.creator', 'creator']);

        return Inertia::render('laboratories/order-show', [
            'laboratory' => $this->formatLaboratory($laboratory),
            'order' => $this->formatOrder($order, detailed: true),
            'statuses' => LabOrder::statuses(),
        ]);
    }

    public function edit(Laboratory $laboratory, LabOrder $order): Response
    {
        $order->load(['patient', 'items.service']);

        // DCMIS OrderEdit bounds the dropdown at 100 patients and always
        // includes the order's current patient so the selection renders.
        $patients = Patient::query()
            ->orderBy('full_name')
            ->limit(100)
            ->get(['id', 'full_name', 'surname', 'patient_code']);

        if ($order->patient_id && ! $patients->contains('id', $order->patient_id)) {
            $selected = Patient::select('id', 'full_name', 'surname', 'patient_code')->find($order->patient_id);
            if ($selected) {
                $patients->prepend($selected);
            }
        }

        return Inertia::render('laboratories/order-edit', [
            'laboratory' => $this->formatLaboratory($laboratory),
            'order' => $this->formatOrder($order, detailed: true),
            'patients' => $patients->values(),
            'services' => $this->activeServices($laboratory),
            'statuses' => LabOrder::statuses(),
        ]);
    }

    public function update(UpdateLabOrderRequest $request, Laboratory $laboratory, LabOrder $order): RedirectResponse
    {
        $data = $request->validated();
        $items = $this->buildItems($data['items']);
        $totals = $this->totals($laboratory, $items);

        // DCMIS OrderEdit: saving a still-pending order without touching the
        // status automatically progresses it to in_progress.
        $status = $data['status'];
        if ($order->status === LabOrder::STATUS_PENDING && $status === $order->status) {
            $status = LabOrder::STATUS_IN_PROGRESS;
        }

        DB::transaction(function () use ($order, $data, $items, $totals, $status) {
            $order->update([
                'patient_id' => $data['patient_id'],
                'order_date' => $data['order_date'],
                'due_date' => $data['due_date'] ?? null,
                'status' => $status,
                'subtotal' => $totals['subtotal'],
                'discount_amount' => $totals['discount_amount'],
                'total_amount' => $totals['total_amount'],
                'balance_due' => $totals['total_amount'] - $order->paid_amount,
                'notes' => $data['notes'] ?? null,
            ]);

            // Rewrite the items (DCMIS deletes + recreates).
            $order->items()->delete();
            $order->items()->createMany($items);

            if ($status === LabOrder::STATUS_DELIVERED) {
                $order->markDelivered(); // also generates the invoice
            }
        });

        return redirect()->route('lab-orders.show', [$laboratory, $order]);
    }

    /** Mark delivered — the model generates the LI- invoice when missing. */
    public function markDelivered(LabOrder $order): RedirectResponse
    {
        $order->markDelivered();

        return back();
    }

    public function destroy(LabOrder $order): RedirectResponse
    {
        DB::transaction(function () use ($order) {
            LabPayment::where('lab_order_id', $order->id)->delete();
            $order->invoices()->each(function ($invoice) {
                $invoice->items()->delete();
                $invoice->delete();
            });
            $order->delete(); // items cascade
        });

        return back();
    }

    // ── Helpers ────────────────────────────────────────────────

    /**
     * Server-side copy of DCMIS LabOrders::updatedOrderItems(): the unit
     * price always comes from the selected service and each line total is
     * quantity × unit price — client-sent prices are never trusted.
     */
    private function buildItems(array $items): array
    {
        return array_map(function (array $item) {
            $unitPrice = (float) (LabService::find($item['lab_service_id'])?->unit_price ?? 0);
            $quantity = (int) $item['quantity'];

            return [
                'lab_service_id' => $item['lab_service_id'],
                'tooth_numbers' => $item['tooth_numbers'] ?? null,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'total_price' => round($quantity * $unitPrice, 2),
                'notes' => $item['notes'] ?? null,
            ];
        }, $items);
    }

    /** Subtotal of all lines minus the lab's agreed discount percentage. */
    private function totals(Laboratory $laboratory, array $items): array
    {
        $subtotal = round(array_sum(array_column($items, 'total_price')), 2);
        $discount = round($subtotal * ((float) $laboratory->discount_percentage) / 100, 2);

        return [
            'subtotal' => $subtotal,
            'discount_amount' => $discount,
            'total_amount' => round($subtotal - $discount, 2),
        ];
    }

    private function activeServices(Laboratory $laboratory)
    {
        return $laboratory->services()
            ->where('is_active', true)
            ->orderBy('service_name')
            ->get()
            ->map(fn (LabService $service) => [
                'id' => $service->id,
                'service_name' => $service->service_name,
                'service_code' => $service->service_code,
                'unit_price' => (float) $service->unit_price,
                'estimated_days' => (int) $service->estimated_days,
            ])
            ->values();
    }

    private function formatLaboratory(Laboratory $laboratory): array
    {
        return [
            'id' => $laboratory->id,
            'name' => $laboratory->name,
            'discount_percentage' => (float) $laboratory->discount_percentage,
            'payment_terms' => (int) $laboratory->payment_terms,
            'is_active' => (bool) $laboratory->is_active,
        ];
    }

    /** Shared lab-order JSON shape (list rows + detail pages). */
    private function formatOrder(LabOrder $order, bool $detailed = false): array
    {
        $base = [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'patient_id' => $order->patient_id,
            'patient' => $order->patient ? [
                'id' => $order->patient->id,
                'full_name' => $order->patient->full_name,
                'surname' => $order->patient->surname,
                'patient_code' => $order->patient->patient_code,
            ] : null,
            'order_date' => $order->order_date?->toDateString(),
            'due_date' => $order->due_date?->toDateString(),
            'delivery_date' => $order->delivery_date?->toDateString(),
            'status' => $order->status,
            'subtotal' => (float) $order->subtotal,
            'discount_amount' => (float) $order->discount_amount,
            'total_amount' => (float) $order->total_amount,
            'paid_amount' => (float) $order->paid_amount,
            'balance_due' => (float) $order->balance_due,
            'notes' => $order->notes,
        ];

        if (! $detailed) {
            return $base;
        }

        return $base + [
            'items' => $order->items->map(fn ($item) => [
                'id' => $item->id,
                'lab_service_id' => $item->lab_service_id,
                'service_name' => $item->service?->service_name,
                'tooth_numbers' => $item->tooth_numbers,
                'quantity' => (int) $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'total_price' => (float) $item->total_price,
                'notes' => $item->notes,
            ])->values(),
            'payments' => $order->payments->map(fn (LabPayment $payment) => [
                'id' => $payment->id,
                'payment_date' => $payment->payment_date?->toDateString(),
                'amount' => (float) $payment->amount,
                'payment_method' => $payment->payment_method,
                'reference_number' => $payment->reference_number,
                'notes' => $payment->notes,
                'created_by_name' => $payment->creator?->name,
            ])->values(),
            'created_by_name' => $order->creator?->name,
            'created_at' => $order->created_at?->toDateTimeString(),
        ];
    }
}
