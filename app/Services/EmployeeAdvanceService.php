<?php

namespace App\Services;

use App\Models\Employee;
use App\Models\EmployeeAdvance;
use App\Models\Salary;
use App\Support\ShamsiDate;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class EmployeeAdvanceService
{
    /**
     * Record an advance against an employee: create the row, post the cash-out
     * ledger entry, and reflect the deduction on the matching pending payroll
     * row immediately.
     */
    public static function record(
        Employee $employee,
        int $amount,
        string $advanceDate,
        ?string $reason = null,
        ?int $createdBy = null,
        ?string $notes = null,
    ): EmployeeAdvance {
        return DB::transaction(function () use ($employee, $amount, $advanceDate, $reason, $createdBy, $notes) {
            $adv = EmployeeAdvance::create([
                'employee_id' => $employee->id,
                'amount' => $amount,
                'advance_date' => $advanceDate,
                'reason' => $reason,
                'status' => 'outstanding',
                'created_by' => $createdBy,
                'notes' => $notes,
            ]);

            // Cash leaves the books the moment the advance is given.
            LedgerService::record(
                type: 'employee_advance',
                reference: 'ADV-'.$adv->id,
                description: 'پیش‌پرداخت به '.$employee->name,
                amount: (float) $adv->amount,
                direction: 'out',
                category: 'employee_advance',
                date: $advanceDate,
            );

            self::refreshPendingDeduction($employee, self::shamsiMonthFor($adv->advance_date), createIfGenerated: true);

            return $adv;
        });
    }

    /**
     * Re-derive a pending payroll row's advance deduction from the employee's
     * current outstanding advance total (capped so net never goes below zero).
     * Optionally creates the row if payroll for that month was already generated.
     */
    public static function refreshPendingDeduction(Employee $employee, string $shamsiMonth, bool $createIfGenerated = false): void
    {
        $pending = Salary::where('employee_id', $employee->id)
            ->where('month', $shamsiMonth)
            ->where('status', 'pending')
            ->first();

        if ($pending) {
            $cap = max(0, (int) $pending->base_amount + (int) $pending->bonuses - (int) $pending->deductions);
            $newAdvances = min($employee->outstandingAdvanceTotal(), $cap);

            $pending->update([
                'advance_deductions' => $newAdvances,
                'amount' => PayrollService::computeNet(
                    (int) $pending->base_amount,
                    (int) $pending->bonuses,
                    (int) $pending->deductions,
                    $newAdvances,
                    (int) $pending->leave_deductions,
                    (int) $pending->absence_deductions,
                ),
            ]);

            return;
        }

        if (! $createIfGenerated) {
            return;
        }

        // No pending row yet. Only create one if the employee has NO row at all
        // for that month — otherwise we'd add a duplicate next to an already
        // paid/partial row. A settled month can't take a new deduction anyway;
        // it rolls to a future cycle.
        $employeeHasRow = Salary::where('employee_id', $employee->id)
            ->where('month', $shamsiMonth)
            ->exists();
        $monthAlreadyGenerated = Salary::where('month', $shamsiMonth)->exists();

        if ($monthAlreadyGenerated && ! $employeeHasRow && $employee->is_active) {
            $fullBase = (int) ($employee->base_salary ?? 0);
            $base = PayrollService::prorateBaseForHireDate($fullBase, $employee->hire_date, $shamsiMonth);
            $leaveDeductions = PayrollService::leaveDeductionsForMonth($employee->id, $fullBase, $shamsiMonth);
            $absenceDeductions = PayrollService::absenceDeductionsForMonth($employee->id, $fullBase, $shamsiMonth);
            $advAmount = min($employee->outstandingAdvanceTotal(), $base);

            Salary::create([
                'employee_id' => $employee->id,
                'month' => $shamsiMonth,
                'base_amount' => $base,
                'bonuses' => 0,
                'deductions' => 0,
                'advance_deductions' => $advAmount,
                'leave_deductions' => $leaveDeductions,
                'absence_deductions' => $absenceDeductions,
                'amount' => PayrollService::computeNet($base, 0, 0, $advAmount, $leaveDeductions, $absenceDeductions),
                'paid_amount' => 0,
                'status' => 'pending',
            ]);
        }
    }

    /** Convert a date to its Shamsi "YYYY-MM" month (for matching payroll rows). */
    public static function shamsiMonthFor($date): string
    {
        $c = $date instanceof CarbonInterface ? $date : Carbon::parse($date);
        [$jy, $jm] = ShamsiDate::toJalali($c);

        return $jy.'-'.str_pad((string) $jm, 2, '0', STR_PAD_LEFT);
    }
}
