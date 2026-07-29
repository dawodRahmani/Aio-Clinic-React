<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\EmployeeAdvance;
use App\Models\EmployeeLeave;
use App\Models\Holiday;
use App\Models\LedgerEntry;
use App\Models\Salary;
use App\Models\Setting;
use App\Support\ShamsiDate;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PayrollService
{
    /**
     * Generate (or refresh) pending salary rows for every active employee for
     * the given month. Idempotent: clicking "Generate" repeatedly is safe.
     *
     *   - Missing rows are created fresh.
     *   - Existing PENDING rows are refreshed against current data — base
     *     from Employee::base_salary (prorated) and advances from current
     *     outstanding totals. Admin-entered fields (bonuses, deductions,
     *     notes) are preserved.
     *   - PAID / PARTIAL rows are locked and never touched.
     *
     * @return Collection<int, Salary> Created or refreshed rows.
     */
    public static function generateForMonth(string $month): Collection
    {
        return DB::transaction(function () use ($month) {
            $employees = Employee::where('is_active', true)->get();
            $touched = collect();

            foreach ($employees as $employee) {
                $existing = Salary::where('employee_id', $employee->id)
                    ->where('month', $month)
                    ->first();

                // Settled rows are immutable — generating again won't undo a
                // payment.
                if ($existing && $existing->status !== 'pending') {
                    continue;
                }

                $fullBase = (int) ($employee->base_salary ?? 0);
                $base = self::prorateBaseForHireDate($fullBase, $employee->hire_date, $month);

                $advancesSuggested = $employee->outstandingAdvanceTotal();

                // Subtract advances already earmarked on another pending
                // salary row. Without this, generating Jawza while Saur is
                // still pending would suggest the same advance twice — and
                // even after Saur is later marked paid (which absorbs the
                // advance), Jawza's stale snapshot would keep deducting it.
                $earmarkedElsewhere = (int) Salary::where('employee_id', $employee->id)
                    ->where('status', 'pending')
                    ->where('month', '!=', $month)
                    ->when($existing, fn ($q) => $q->where('id', '!=', $existing->id))
                    ->sum('advance_deductions');
                $advancesSuggested = max(0, $advancesSuggested - $earmarkedElsewhere);

                // Cap suggested advance deduction at the base so net never
                // turns negative out of the gate — admin can still override.
                $advancesSuggested = min($advancesSuggested, $base);

                $leaveDeductions = self::leaveDeductionsForMonth($employee->id, $fullBase, $month);
                $absenceDeductions = self::absenceDeductionsForMonth($employee->id, $fullBase, $month);

                if ($existing) {
                    // Refresh: keep admin overrides (bonuses/deductions/notes)
                    // but recompute base + advances + leave/absence deductions from live data.
                    $bonuses = (int) $existing->bonuses;
                    $deductions = (int) $existing->deductions;
                    $net = self::computeNet($base, $bonuses, $deductions, $advancesSuggested, $leaveDeductions, $absenceDeductions);

                    $existing->update([
                        'base_amount' => $base,
                        'advance_deductions' => $advancesSuggested,
                        'leave_deductions' => $leaveDeductions,
                        'absence_deductions' => $absenceDeductions,
                        'amount' => $net,
                    ]);

                    $touched->push($existing);
                } else {
                    $net = self::computeNet($base, 0, 0, $advancesSuggested, $leaveDeductions, $absenceDeductions);

                    $salary = Salary::create([
                        'employee_id' => $employee->id,
                        'month' => $month,
                        'base_amount' => $base,
                        'bonuses' => 0,
                        'deductions' => 0,
                        'advance_deductions' => $advancesSuggested,
                        'leave_deductions' => $leaveDeductions,
                        'absence_deductions' => $absenceDeductions,
                        'amount' => $net,
                        'paid_amount' => 0,
                        'status' => 'pending',
                    ]);

                    $touched->push($salary);
                }
            }

            return $touched;
        });
    }

    public static function computeNet(int $base, int $bonuses, int $deductions, int $advances, int $leaveDeductions = 0, int $absenceDeductions = 0): int
    {
        return max(0, $base + $bonuses - $deductions - $advances - $leaveDeductions - $absenceDeductions);
    }

    /**
     * Calculate total unpaid leave deduction for an employee in a given Shamsi
     * month. Daily rate = base_salary / actual days in that Shamsi month
     * (31 for months 1-6, 30 for 7-11, 29/30 for month 12).
     */
    public static function leaveDeductionsForMonth(int $employeeId, int $base, string $month): int
    {
        [$monthStart, $monthEnd] = ShamsiDate::gregorianRangeForShamsiMonth($month);

        $unpaidDays = EmployeeLeave::where('employee_id', $employeeId)
            ->where('leave_type', 'unpaid')
            ->where('start_date', '<=', $monthEnd)
            ->where('end_date', '>=', $monthStart)
            ->get()
            ->sum(function (EmployeeLeave $leave) use ($monthStart, $monthEnd) {
                $overlapStart = max($leave->start_date->toDateString(), $monthStart);
                $overlapEnd = min($leave->end_date->toDateString(), $monthEnd);

                return Carbon::parse($overlapStart)->diffInDays(Carbon::parse($overlapEnd)) + 1;
            });

        if ($unpaidDays <= 0) {
            return 0;
        }

        // Use the real days in this Shamsi month as the divisor so the daily
        // rate is accurate for 29-day (حوت), 30-day, and 31-day months.
        if (preg_match('/^(\d{4})-(\d{2})$/', $month, $m)) {
            $daysInMonth = ShamsiDate::daysInMonth((int) $m[1], (int) $m[2]);
        } else {
            $daysInMonth = 30;
        }

        return (int) round(($base / $daysInMonth) * $unpaidDays);
    }

    /**
     * Calculate the total deduction for unexcused absences in a given Shamsi
     * month. Same daily rate as leaves: base_salary / days in that Shamsi month.
     *
     * Days that never deduct, even when an absent record exists on them:
     *   - public holidays and the configured weekly off day(s);
     *   - days covered by any leave record — leaves own those days (paid leave
     *     deducts nothing, unpaid leave is already handled by
     *     leaveDeductionsForMonth), so counting them here would double-charge.
     */
    public static function absenceDeductionsForMonth(int $employeeId, int $base, string $month): int
    {
        [$monthStart, $monthEnd] = ShamsiDate::gregorianRangeForShamsiMonth($month);

        // whereDate throughout: date-cast columns are stored with a time part
        // ("Y-m-d 00:00:00"), so plain string comparison against "Y-m-d" would
        // silently drop records on the boundary days.
        $absentDates = Attendance::where('employee_id', $employeeId)
            ->where('status', 'absent')
            ->whereDate('date', '>=', $monthStart)
            ->whereDate('date', '<=', $monthEnd)
            ->pluck('date')
            ->map(fn ($d) => $d->toDateString());

        if ($absentDates->isEmpty()) {
            return 0;
        }

        $holidayDates = Holiday::whereDate('date', '>=', $monthStart)
            ->whereDate('date', '<=', $monthEnd)
            ->pluck('date')
            ->map(fn ($d) => $d->toDateString())
            ->all();

        $weeklyOff = Setting::current()->weeklyOffDays();

        $leaves = EmployeeLeave::where('employee_id', $employeeId)
            ->whereDate('start_date', '<=', $monthEnd)
            ->whereDate('end_date', '>=', $monthStart)
            ->get();

        $deductibleDays = $absentDates
            ->filter(function (string $date) use ($holidayDates, $weeklyOff, $leaves) {
                if (in_array($date, $holidayDates, true)) {
                    return false;
                }

                if (in_array(strtolower(Carbon::parse($date)->englishDayOfWeek), $weeklyOff, true)) {
                    return false;
                }

                foreach ($leaves as $leave) {
                    if ($date >= $leave->start_date->toDateString() && $date <= $leave->end_date->toDateString()) {
                        return false;
                    }
                }

                return true;
            })
            ->count();

        if ($deductibleDays <= 0) {
            return 0;
        }

        if (preg_match('/^(\d{4})-(\d{2})$/', $month, $m)) {
            $daysInMonth = ShamsiDate::daysInMonth((int) $m[1], (int) $m[2]);
        } else {
            $daysInMonth = 30;
        }

        return (int) round(($base / $daysInMonth) * $deductibleDays);
    }

    /**
     * Prorate the base salary when the employee's hire_date falls inside the
     * payroll month. Rule: days missed = day-of-Shamsi-month on which they
     * were hired (e.g. hired on Saur 3 → 3 days docked from that month only).
     *
     * Outside the hire month the full base salary is returned unchanged.
     * The payroll month string is expected in Shamsi "YYYY-MM" form, but
     * legacy Gregorian "YYYY-MM" is tolerated (years >= 1500 are converted).
     */
    public static function prorateBaseForHireDate(int $fullBase, $hireDate, string $month): int
    {
        if ($fullBase <= 0 || ! $hireDate) {
            return $fullBase;
        }

        if (! preg_match('/^(\d{4})-(\d{2})$/', $month, $mm)) {
            return $fullBase;
        }

        $targetYear = (int) $mm[1];
        $targetMonth = (int) $mm[2];

        // Accept legacy Gregorian month strings transparently.
        if ($targetYear >= 1500) {
            [$targetYear, $targetMonth] = ShamsiDate::gregorianToJalali($targetYear, $targetMonth, 1);
        }

        $hire = $hireDate instanceof CarbonInterface
            ? $hireDate
            : Carbon::parse($hireDate);

        [$hy, $hm, $hd] = ShamsiDate::toJalali($hire);

        if ($hy !== $targetYear || $hm !== $targetMonth) {
            return $fullBase;
        }

        $daysInMonth = ShamsiDate::daysInMonth($targetYear, $targetMonth);
        // User rule: joined on day N → deduct N days (days 1..N not worked).
        $missedDays = min($hd, $daysInMonth);
        $workedDays = max(0, $daysInMonth - $missedDays);

        return (int) floor(($fullBase * $workedDays) / $daysInMonth);
    }

    /**
     * Mark a salary as paid (full or partial), post ledger entry, and link
     * outstanding advances that this payroll cycle absorbed.
     */
    public static function markPaid(Salary $salary, int $paidAmount, ?string $paymentDate = null): Salary
    {
        return DB::transaction(function () use ($salary, $paidAmount, $paymentDate) {
            // Lock the row for the duration of the transaction so a concurrent
            // pay/reset (e.g. a double-clicked button) can't interleave.
            $salary = Salary::lockForUpdate()->findOrFail($salary->id);

            $amount = (int) $salary->amount;
            $paidAmount = max(0, min($paidAmount, $amount));

            if ($amount <= 0) {
                // Net payable is zero — advances/deductions consumed the whole
                // salary. There's no cash to hand over, but confirming payment
                // must still settle the row as paid so the admin can close the
                // month and the earmarked advances get absorbed below.
                $status = 'paid';
            } elseif ($paidAmount >= $amount && $paidAmount > 0) {
                $status = 'paid';
            } elseif ($paidAmount > 0) {
                $status = 'partial';
            } else {
                $status = 'pending';
            }

            $salary->update([
                'paid_amount' => $paidAmount,
                'status' => $status,
                'payment_date' => $paymentDate ?? now()->toDateString(),
            ]);

            // Recompute how much of each advance is repaid from the settled
            // salaries. Idempotent, and spreads a large advance across as many
            // months as it takes (partial repayment).
            self::recomputeAdvanceRepayments($salary->employee_id);

            // Ledger — record actual cash paid
            if ($paidAmount > 0) {
                LedgerEntry::where('reference', 'SAL-'.$salary->id)->delete();
                LedgerService::record(
                    type: 'salary',
                    reference: 'SAL-'.$salary->id,
                    description: 'معاش '.($salary->employee->name ?? '').' — '.ShamsiDate::formatMonthLabel($salary->month),
                    amount: (float) $paidAmount,
                    direction: 'out',
                    category: 'salary',
                    date: $salary->payment_date?->toDateString(),
                );
            }

            return $salary->fresh();
        });
    }

    /**
     * Rebuild each advance's repaid_amount/status for an employee purely from
     * their settled salary rows. The total recovered = sum of advance_deductions
     * across paid/partial salaries; it's distributed oldest advance first, and
     * an advance flips to 'deducted' once fully repaid (back to 'outstanding' if
     * a payment is later reset). Being a pure function of the salaries, it's
     * fully idempotent — safe to call after any pay/reset/delete. Cancelled
     * advances are left untouched.
     */
    public static function recomputeAdvanceRepayments(int $employeeId): void
    {
        $totalDeducted = (int) Salary::where('employee_id', $employeeId)
            ->whereIn('status', ['paid', 'partial'])
            ->sum('advance_deductions');

        $advances = EmployeeAdvance::where('employee_id', $employeeId)
            ->where('status', '!=', 'cancelled')
            ->orderBy('advance_date')
            ->orderBy('id')
            ->get();

        $left = $totalDeducted;
        foreach ($advances as $adv) {
            $repaid = min((int) $adv->amount, max(0, $left));
            $left -= $repaid;

            $fullyRepaid = $repaid >= (int) $adv->amount;
            $adv->repaid_amount = $repaid;
            $adv->status = $fullyRepaid ? 'deducted' : 'outstanding';
            if (! $fullyRepaid) {
                $adv->deducted_in_month = null;
                $adv->salary_id = null;
            }
            $adv->save();
        }
    }
}
