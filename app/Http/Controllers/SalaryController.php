<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\LedgerEntry;
use App\Models\Salary;
use App\Services\LedgerService;
use App\Services\PayrollDeductionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SalaryController extends Controller
{
    public function index(Request $request): Response
    {
        // Build available months from existing salary records
        $months = Salary::selectRaw('DISTINCT month')
            ->orderByDesc('month')
            ->limit(12)
            ->pluck('month')
            ->values();

        // Default to most recent month in DB, or the requested month
        $defaultMonth = $months->first() ?? '';
        $month = $request->get('month', $defaultMonth);

        $employees = Employee::orderBy('name')->get()->map(fn ($e) => [
            'id' => $e->id,
            'name' => $e->name,
            'role' => $e->role,
            'is_active' => $e->is_active,
            'base_salary' => $e->base_salary,
        ]);

        $salaries = Salary::with('employee')
            ->where('month', $month)
            ->get()
            ->map(fn ($s) => $this->format($s));

        // Auto-deduction preview per active employee for the selected month,
        // so the salary form can show absence/unpaid-leave deductions before a
        // row is saved (they're applied authoritatively on store/update).
        $deductionSuggestions = $employees
            ->where('is_active', true)
            ->mapWithKeys(fn ($e) => [
                $e['id'] => $this->deductionsFor((int) $e['id'], (int) $e['base_salary'], $month),
            ]);

        return Inertia::render('salaries/index', [
            'employees' => $employees,
            'salaries' => $salaries,
            'selectedMonth' => $month,
            'months' => $months,
            'deductionSuggestions' => $deductionSuggestions,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'month' => 'required|string|size:7',
            'base_amount' => 'required|integer|min:0',
            'bonuses' => 'nullable|integer|min:0',
            'deductions' => 'nullable|integer|min:0',
            'amount' => 'required|integer|min:0',
            'status' => 'required|in:paid,pending,partial',
            'payment_date' => 'nullable|date',
            'notes' => 'nullable|string|max:500',
        ]);

        $data = $this->applyAutoDeductions($data);

        $salary = Salary::create($data);

        if ($salary->status === 'paid') {
            $this->recordLedger($salary);
        }

        return back();
    }

    public function update(Request $request, Salary $salary): RedirectResponse
    {
        $wasNotPaid = $salary->status !== 'paid';

        $data = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'month' => 'required|string|size:7',
            'base_amount' => 'required|integer|min:0',
            'bonuses' => 'nullable|integer|min:0',
            'deductions' => 'nullable|integer|min:0',
            'amount' => 'required|integer|min:0',
            'status' => 'required|in:paid,pending,partial',
            'payment_date' => 'nullable|date',
            'notes' => 'nullable|string|max:500',
        ]);

        $data = $this->applyAutoDeductions($data);

        $salary->update($data);

        // Create ledger entry when first marked as paid
        if ($wasNotPaid && $salary->fresh()->status === 'paid') {
            $this->recordLedger($salary->fresh());
        }

        return back();
    }

    public function destroy(Salary $salary): RedirectResponse
    {
        LedgerEntry::where('reference', 'SAL-'.$salary->id)->delete();
        $salary->delete();

        return back();
    }

    public function markAsPaid(Salary $salary): RedirectResponse
    {
        if ($salary->status === 'paid') {
            return back();
        }

        $salary->update([
            'status' => 'paid',
            'payment_date' => now()->toDateString(),
        ]);

        $this->recordLedger($salary->fresh());

        return back();
    }

    /**
     * Compute absence/unpaid-leave deductions from attendance data for the
     * given employee+month and fold them into the row: leave_deductions and
     * absence_deductions are set server-side, and the net `amount` is
     * recomputed so it always reflects the real attendance record.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function applyAutoDeductions(array $data): array
    {
        $auto = $this->deductionsFor(
            (int) $data['employee_id'],
            (int) $data['base_amount'],
            (string) $data['month'],
        );

        $data['leave_deductions'] = $auto['leave_deductions'];
        $data['absence_deductions'] = $auto['absence_deductions'];

        $data['amount'] = max(0,
            (int) $data['base_amount']
            + (int) ($data['bonuses'] ?? 0)
            - (int) ($data['deductions'] ?? 0)
            - $auto['leave_deductions']
            - $auto['absence_deductions']
        );

        return $data;
    }

    /**
     * @return array{leave_deductions: int, absence_deductions: int}
     */
    private function deductionsFor(int $employeeId, int $base, string $month): array
    {
        return [
            'leave_deductions' => PayrollDeductionService::leaveDeductionsForMonth($employeeId, $base, $month),
            'absence_deductions' => PayrollDeductionService::absenceDeductionsForMonth($employeeId, $base, $month),
        ];
    }

    private function recordLedger(Salary $salary): void
    {
        LedgerService::record(
            type: 'salary',
            reference: 'SAL-'.$salary->id,
            description: 'معاش '.($salary->employee->name ?? '').' — '.$salary->month,
            amount: $salary->amount,
            direction: 'out',
            category: 'salary',
        );
    }

    private function format(Salary $s): array
    {
        return [
            'id' => $s->id,
            'employee_id' => $s->employee_id,
            'employee_name' => $s->employee->name ?? '',
            'month' => $s->month,
            'base_amount' => $s->base_amount,
            'bonuses' => $s->bonuses,
            'deductions' => $s->deductions,
            'leave_deductions' => (int) $s->leave_deductions,
            'absence_deductions' => (int) $s->absence_deductions,
            'amount' => $s->amount,
            'status' => $s->status,
            'payment_date' => $s->payment_date?->toDateString(),
            'notes' => $s->notes,
        ];
    }
}
