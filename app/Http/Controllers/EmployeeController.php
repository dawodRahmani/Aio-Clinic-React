<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\Salary;
use App\Services\PayrollDeductionService;
use App\Support\ShamsiDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EmployeeController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Employee::orderBy('name');

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%'.$request->search.'%')
                    ->orWhere('phone', 'like', '%'.$request->search.'%');
            });
        }

        $employees = $query->get()->map(fn ($e) => $this->format($e));
        $roles = DB::table('roles')->orderBy('name')->get(['id', 'name']);

        return Inertia::render('employees/index', [
            'employees' => $employees,
            'roles' => $roles,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validRoles = DB::table('roles')->pluck('name')->toArray();
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'father_name' => 'nullable|string|max:100',
            'role' => ['required', Rule::in($validRoles)],
            'phone' => 'nullable|string|max:20',
            'hire_date' => 'nullable|date',
            'is_active' => 'boolean',
            'base_salary' => 'nullable|integer|min:0',
            'shift_id' => 'nullable|exists:shifts,id',
        ]);

        Employee::create($data);

        return back();
    }

    public function update(Request $request, Employee $employee): RedirectResponse
    {
        $validRoles = DB::table('roles')->pluck('name')->toArray();
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'father_name' => 'nullable|string|max:100',
            'role' => ['required', Rule::in($validRoles)],
            'phone' => 'nullable|string|max:20',
            'hire_date' => 'nullable|date',
            'is_active' => 'boolean',
            'base_salary' => 'nullable|integer|min:0',
            'shift_id' => 'nullable|exists:shifts,id',
        ]);

        $employee->update($data);

        return back();
    }

    public function destroy(Employee $employee): RedirectResponse
    {
        // Soft-deactivate instead of hard delete if they have salaries
        if ($employee->salaries()->exists()) {
            $employee->update(['is_active' => false]);
        } else {
            $employee->delete();
        }

        return back();
    }

    public function salary(Employee $employee): Response
    {
        $salaries = Salary::where('employee_id', $employee->id)
            ->orderByDesc('month')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'employee_id' => $s->employee_id,
                'month' => $s->month,
                'base_amount' => (float) $s->base_amount,
                'bonuses' => (float) $s->bonuses,
                'deductions' => (float) $s->deductions,
                'leave_deductions' => (int) $s->leave_deductions,
                'absence_deductions' => (int) $s->absence_deductions,
                'amount' => (float) $s->amount,
                'status' => $s->status,
                'payment_date' => $s->payment_date?->toDateString(),
                'notes' => $s->notes,
            ]);

        // Auto-deduction preview keyed by Shamsi month, so the salary form can
        // show absence/unpaid-leave deductions for whichever month is selected.
        // Covers every month that already has a row, plus the current month.
        $base = (int) $employee->base_salary;
        $months = $salaries->pluck('month')
            ->push(ShamsiDate::currentYm())
            ->unique()
            ->values();

        $autoDeductions = $months->mapWithKeys(fn ($month) => [
            $month => [
                'leave_deductions' => PayrollDeductionService::leaveDeductionsForMonth($employee->id, $base, $month),
                'absence_deductions' => PayrollDeductionService::absenceDeductionsForMonth($employee->id, $base, $month),
            ],
        ]);

        $leaves = $employee->leaves()
            ->orderByDesc('start_date')
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'employee_id' => $l->employee_id,
                'leave_type' => $l->leave_type,
                'start_date' => $l->start_date->toDateString(),
                'end_date' => $l->end_date->toDateString(),
                'days' => (int) $l->days,
                'reason' => $l->reason,
                'notes' => $l->notes,
            ]);

        $advances = $employee->advances()
            ->orderByDesc('advance_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'employee_id' => $a->employee_id,
                'amount' => (int) $a->amount,
                'repaid_amount' => (int) $a->repaid_amount,
                'remaining' => $a->remaining(),
                'advance_date' => $a->advance_date->toDateString(),
                'reason' => $a->reason,
                'status' => $a->status,
                'deducted_in_month' => $a->deducted_in_month,
                'notes' => $a->notes,
            ]);

        return Inertia::render('employees/salary', [
            'employee' => $this->format($employee),
            'salaries' => $salaries,
            'autoDeductions' => $autoDeductions,
            'leaves' => $leaves,
            'advances' => $advances,
            'outstandingAdvanceTotal' => $employee->outstandingAdvanceTotal(),
        ]);
    }

    private function format(Employee $e): array
    {
        return [
            'id' => $e->id,
            'name' => $e->name,
            'father_name' => $e->father_name ?? '',
            'role' => $e->role,
            'phone' => $e->phone ?? '',
            'hire_date' => $e->hire_date?->toDateString(),
            'is_active' => $e->is_active,
            'base_salary' => $e->base_salary,
            'shift_id' => $e->shift_id,
        ];
    }
}
