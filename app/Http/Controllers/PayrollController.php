<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\LedgerEntry;
use App\Models\Salary;
use App\Models\Setting;
use App\Services\LedgerService;
use App\Services\PayrollService;
use App\Support\ShamsiDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class PayrollController extends Controller
{
    public function index(Request $request): Response
    {
        $months = Salary::selectRaw('DISTINCT month')
            ->orderByDesc('month')
            ->limit(24)
            ->pluck('month')
            ->values();

        $defaultMonth = $months->first() ?? ShamsiDate::currentYm();
        $month = $request->get('month', $defaultMonth);

        $rows = Salary::with('employee')
            ->where('month', $month)
            ->get()
            ->sortBy(fn ($s) => $s->employee?->name ?? '')
            ->values()
            ->map(fn ($s) => $this->format($s));

        $activeEmployeeCount = Employee::where('is_active', true)->count();
        $generatedCount = $rows->count();

        $summary = [
            'total_gross' => $rows->sum(fn ($r) => $r['base_amount'] + $r['bonuses']),
            'total_deductions' => $rows->sum(fn ($r) => $r['deductions']),
            'total_advances' => $rows->sum(fn ($r) => $r['advance_deductions']),
            'total_leave_deductions' => $rows->sum(fn ($r) => $r['leave_deductions']),
            'total_absence_deductions' => $rows->sum(fn ($r) => $r['absence_deductions']),
            'total_net' => $rows->sum(fn ($r) => $r['amount']),
            'total_paid' => $rows->sum(fn ($r) => $r['paid_amount']),
            'pending_count' => $rows->where('status', 'pending')->count(),
            'paid_count' => $rows->where('status', 'paid')->count(),
            'partial_count' => $rows->where('status', 'partial')->count(),
            'active_employees' => $activeEmployeeCount,
            'generated_count' => $generatedCount,
        ];

        return Inertia::render('payroll/index', [
            'rows' => $rows,
            'selectedMonth' => $month,
            'months' => $months,
            'summary' => $summary,
        ]);
    }

    public function generate(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'month' => 'required|string|size:7',
        ]);

        PayrollService::generateForMonth($data['month']);

        return redirect()->route('payroll.index', ['month' => $data['month']]);
    }

    public function update(Request $request, Salary $salary): RedirectResponse
    {
        $data = $request->validate([
            'base_amount' => 'required|integer|min:0',
            'bonuses' => 'required|integer|min:0',
            'deductions' => 'required|integer|min:0',
            'advance_deductions' => 'required|integer|min:0',
            'notes' => 'nullable|string|max:500',
        ]);

        $net = PayrollService::computeNet(
            $data['base_amount'],
            $data['bonuses'],
            $data['deductions'],
            $data['advance_deductions'],
            (int) $salary->leave_deductions,
            (int) $salary->absence_deductions,
        );

        DB::transaction(function () use ($salary, $data, $net) {
            $salary->update(array_merge($data, ['amount' => $net]));

            // Reconcile the payment + cash ledger entry to the edited amounts so
            // accounting never drifts or duplicates. Cash recorded as paid can't
            // exceed the new net; status follows from what's actually paid.
            $paid = min((int) $salary->paid_amount, $net);
            $status = $paid <= 0 ? 'pending' : ($paid >= $net ? 'paid' : 'partial');
            $salary->update(['paid_amount' => $paid, 'status' => $status]);

            // Rebuild the single SAL ledger entry (clears any duplicates) — only
            // when there's an actual amount paid.
            LedgerEntry::where('reference', 'SAL-'.$salary->id)->delete();
            if ($paid > 0) {
                LedgerService::record(
                    type: 'salary',
                    reference: 'SAL-'.$salary->id,
                    description: 'معاش '.($salary->employee->name ?? '').' — '.ShamsiDate::formatMonthLabel($salary->month),
                    amount: (float) $paid,
                    direction: 'out',
                    category: 'salary',
                    date: $salary->payment_date?->toDateString(),
                );
            }

            // Keep advance recovery in step with the row's new settled state.
            PayrollService::recomputeAdvanceRepayments($salary->employee_id);
        });

        return back();
    }

    public function pay(Request $request, Salary $salary): RedirectResponse
    {
        $data = $request->validate([
            'paid_amount' => 'required|integer|min:0',
            'payment_date' => 'nullable|date',
        ]);

        PayrollService::markPaid(
            $salary,
            $data['paid_amount'],
            $data['payment_date'] ?? null,
        );

        return back();
    }

    public function resetPayment(Salary $salary): RedirectResponse
    {
        if ($salary->status === 'pending') {
            return back();
        }

        // Lock the row and run atomically so a concurrent pay/reset can't
        // interleave (the cause of duplicate SAL ledger entries + torn rows).
        DB::transaction(function () use ($salary) {
            $salary = Salary::lockForUpdate()->findOrFail($salary->id);

            LedgerEntry::where('reference', 'SAL-'.$salary->id)->delete();

            $salary->update([
                'status' => 'pending',
                'paid_amount' => 0,
                'payment_date' => null,
            ]);

            // Rebuild advance repayments now that this row no longer counts as
            // settled — re-opens any advance that was being repaid by it.
            PayrollService::recomputeAdvanceRepayments($salary->employee_id);
        });

        return back();
    }

    public function destroy(Salary $salary): RedirectResponse
    {
        $employeeId = $salary->employee_id;

        DB::transaction(function () use ($salary, $employeeId) {
            LedgerEntry::where('reference', 'SAL-'.$salary->id)->delete();
            $salary->delete();

            PayrollService::recomputeAdvanceRepayments($employeeId);
        });

        return back();
    }

    public function roster(Request $request): Response
    {
        $month = $request->get('month');

        if (! $month) {
            $month = Salary::orderByDesc('month')->value('month') ?? ShamsiDate::currentYm();
        }

        $rows = Salary::with('employee')
            ->where('month', $month)
            ->get()
            ->sortBy(fn ($s) => $s->employee?->name ?? '')
            ->values()
            ->map(fn ($s) => [
                'id' => $s->id,
                'employee_name' => $s->employee?->name ?? '—',
                'employee_father_name' => $s->employee?->father_name ?? '',
                'employee_role' => $s->employee?->role ?? '',
                'employee_phone' => $s->employee?->phone ?? '',
                'base_amount' => (int) $s->base_amount,
                'bonuses' => (int) $s->bonuses,
                'deductions' => (int) $s->deductions,
                'advance_deductions' => (int) $s->advance_deductions,
                'leave_deductions' => (int) $s->leave_deductions,
                'absence_deductions' => (int) $s->absence_deductions,
                'amount' => (int) $s->amount,
                'paid_amount' => (int) $s->paid_amount,
                'status' => $s->status,
                'payment_date' => $s->payment_date?->toDateString(),
            ]);

        $totals = [
            'base_amount' => $rows->sum('base_amount'),
            'bonuses' => $rows->sum('bonuses'),
            'deductions' => $rows->sum('deductions'),
            'advance_deductions' => $rows->sum('advance_deductions'),
            'leave_deductions' => $rows->sum('leave_deductions'),
            'absence_deductions' => $rows->sum('absence_deductions'),
            'amount' => $rows->sum('amount'),
            'paid_amount' => $rows->sum('paid_amount'),
        ];

        return Inertia::render('payroll/roster', [
            'month' => $month,
            'rows' => $rows->values()->all(),
            'totals' => $totals,
            'clinic' => $this->clinicHeader(),
            'logoUrl' => $this->logoUrl(),
        ]);
    }

    public function payslip(Salary $salary): Response
    {
        $salary->load('employee');

        return Inertia::render('payroll/payslip', [
            'salary' => [
                'id' => $salary->id,
                'employee_id' => $salary->employee_id,
                'employee_name' => $salary->employee?->name ?? '',
                'employee_role' => $salary->employee?->role ?? '',
                'employee_phone' => $salary->employee?->phone ?? '',
                'month' => $salary->month,
                'base_amount' => (int) $salary->base_amount,
                'bonuses' => (int) $salary->bonuses,
                'deductions' => (int) $salary->deductions,
                'advance_deductions' => (int) $salary->advance_deductions,
                'leave_deductions' => (int) $salary->leave_deductions,
                'absence_deductions' => (int) $salary->absence_deductions,
                'amount' => (int) $salary->amount,
                'paid_amount' => (int) $salary->paid_amount,
                'status' => $salary->status,
                'payment_date' => $salary->payment_date?->toDateString(),
                'notes' => $salary->notes,
            ],
            'clinic' => $this->clinicHeader(),
            'logoUrl' => $this->logoUrl(),
        ]);
    }

    /** @return array{name: string, address: string, phone: string} */
    private function clinicHeader(): array
    {
        $setting = Setting::first();

        return [
            'name' => $setting?->clinic_name_dari ?: ($setting?->clinic_name ?: config('app.name')),
            'address' => $setting?->clinic_address ?? '',
            'phone' => $setting?->phone_number ?? '',
        ];
    }

    private function logoUrl(): ?string
    {
        $path = Setting::first()?->logo_path;

        return $path ? Storage::disk('public')->url($path) : null;
    }

    private function format(Salary $s): array
    {
        return [
            'id' => $s->id,
            'employee_id' => $s->employee_id,
            'employee_name' => $s->employee?->name ?? '',
            'employee_role' => $s->employee?->role ?? '',
            'month' => $s->month,
            'base_amount' => (int) $s->base_amount,
            'bonuses' => (int) $s->bonuses,
            'deductions' => (int) $s->deductions,
            'advance_deductions' => (int) $s->advance_deductions,
            'leave_deductions' => (int) $s->leave_deductions,
            'absence_deductions' => (int) $s->absence_deductions,
            'amount' => (int) $s->amount,
            'paid_amount' => (int) $s->paid_amount,
            'status' => $s->status,
            'payment_date' => $s->payment_date?->toDateString(),
            'notes' => $s->notes,
        ];
    }
}
