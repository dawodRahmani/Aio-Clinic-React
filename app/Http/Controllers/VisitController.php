<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Patient;
use App\Models\Visit;
use App\Services\LedgerService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VisitController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Visit::with(['patient', 'doctor'])
            ->orderByDesc('visit_date')
            ->orderByDesc('id');

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('visit_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('visit_date', '<=', $request->date_to);
        }

        if ($request->filled('search')) {
            $query->whereHas('patient', function ($q) use ($request) {
                $q->where('full_name', 'like', '%'.$request->search.'%')
                    ->orWhere('phone', 'like', '%'.$request->search.'%')
                    ->orWhere('patient_code', 'like', '%'.$request->search.'%');
            });
        }

        $visits = $query->get()->map(fn ($v) => $this->format($v));

        return Inertia::render('visits/index', [
            'visits' => $visits,
            'patients' => Patient::orderBy('full_name')->get(['id', 'full_name as name', 'patient_code as code', 'phone'])->toArray(),
            'doctors' => Employee::where('is_active', true)->orderBy('name')->get(['id', 'name', 'role'])->toArray(),
            'filters' => $request->only(['status', 'date_from', 'date_to', 'search']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Visit::create($this->validateData($request));

        return back();
    }

    public function update(Request $request, Visit $visit): RedirectResponse
    {
        // Paid visits keep their fee locked to the ledger record
        $data = $this->validateData($request);
        if ($visit->status === 'paid') {
            unset($data['fee']);
        }

        $visit->update($data);

        return back();
    }

    public function pay(Visit $visit): RedirectResponse
    {
        if ($visit->status === 'paid') {
            return back();
        }

        DB::transaction(function () use ($visit) {
            $visit->update([
                'status' => 'paid',
                'paid_at' => now(),
            ]);

            LedgerService::record(
                type: 'income',
                reference: 'VISIT-'.$visit->id,
                description: 'فیس ویزیت — '.($visit->patient?->name ?? ''),
                amount: (float) $visit->fee,
                direction: 'in',
                category: 'visit',
            );
        });

        return back();
    }

    public function destroy(Visit $visit): RedirectResponse
    {
        // Paid visits are part of the financial record — deactivate is not
        // possible for visits, so block deletion instead.
        if ($visit->status === 'paid') {
            return back()->withErrors(['visit' => 'ویزیت پرداخت‌شده قابل حذف نیست.']);
        }

        $visit->delete();

        return back();
    }

    private function validateData(Request $request): array
    {
        return $request->validate([
            'patient_id' => 'required|exists:patients,id',
            'appointment_id' => 'nullable|exists:appointments,id',
            'doctor_id' => 'nullable|exists:employees,id',
            'visit_date' => 'required|date',
            'complaint' => 'nullable|string|max:255',
            'diagnosis' => 'nullable|string|max:255',
            'prescription' => 'nullable|string',
            'fee' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);
    }

    private function format(Visit $v): array
    {
        return [
            'id' => $v->id,
            'patient_id' => $v->patient_id,
            'patient_name' => $v->patient?->name ?? '—',
            'patient_code' => $v->patient?->code,
            'appointment_id' => $v->appointment_id,
            'doctor_id' => $v->doctor_id,
            'doctor_name' => $v->doctor?->name,
            'visit_date' => $v->visit_date->toDateString(),
            'complaint' => $v->complaint,
            'diagnosis' => $v->diagnosis,
            'prescription' => $v->prescription,
            'fee' => (float) $v->fee,
            'status' => $v->status,
            'paid_at' => $v->paid_at?->toISOString(),
            'notes' => $v->notes,
        ];
    }
}
