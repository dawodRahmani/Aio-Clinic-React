<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\EmployeeLeave;
use App\Models\Holiday;
use App\Models\Setting;
use App\Support\ShamsiDate;
use Carbon\Carbon;

/**
 * Computes the salary deductions that flow out of attendance data:
 *   - unpaid leaves (leaveDeductionsForMonth)
 *   - unexcused absences (absenceDeductionsForMonth)
 *
 * Both use the same daily rate: base_salary ÷ actual days in the Shamsi month.
 * The month string is expected in Shamsi "YYYY-MM" form (matching how the
 * clinic stores salary months).
 */
class PayrollDeductionService
{
    /**
     * Total unpaid-leave deduction for an employee in a given Shamsi month.
     * Paid leave never deducts.
     */
    public static function leaveDeductionsForMonth(int $employeeId, int $base, string $month): int
    {
        if ($base <= 0) {
            return 0;
        }

        [$monthStart, $monthEnd] = ShamsiDate::gregorianRangeForShamsiMonth($month);

        $unpaidDays = EmployeeLeave::where('employee_id', $employeeId)
            ->where('leave_type', 'unpaid')
            ->whereDate('start_date', '<=', $monthEnd)
            ->whereDate('end_date', '>=', $monthStart)
            ->get()
            ->sum(function (EmployeeLeave $leave) use ($monthStart, $monthEnd) {
                $overlapStart = max($leave->start_date->toDateString(), $monthStart);
                $overlapEnd = min($leave->end_date->toDateString(), $monthEnd);

                return Carbon::parse($overlapStart)->diffInDays(Carbon::parse($overlapEnd)) + 1;
            });

        if ($unpaidDays <= 0) {
            return 0;
        }

        return (int) round(($base / self::daysInMonth($month)) * $unpaidDays);
    }

    /**
     * Total deduction for unexcused absences in a given Shamsi month.
     *
     * Days that never deduct, even with an absence record on them:
     *   - public holidays and the configured weekly off day(s);
     *   - days covered by any leave record — leaves own those days (paid leave
     *     deducts nothing, unpaid leave is handled by leaveDeductionsForMonth),
     *     so counting them here would double-charge.
     */
    public static function absenceDeductionsForMonth(int $employeeId, int $base, string $month): int
    {
        if ($base <= 0) {
            return 0;
        }

        [$monthStart, $monthEnd] = ShamsiDate::gregorianRangeForShamsiMonth($month);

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

        return (int) round(($base / self::daysInMonth($month)) * $deductibleDays);
    }

    /** Days in the Shamsi month, falling back to 30 for malformed input. */
    private static function daysInMonth(string $month): int
    {
        if (preg_match('/^(\d{4})-(\d{2})$/', $month, $m)) {
            return ShamsiDate::daysInMonth((int) $m[1], (int) $m[2]);
        }

        return 30;
    }
}
