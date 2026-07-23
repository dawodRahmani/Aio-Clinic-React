<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\EmployeeLeave;
use App\Models\Holiday;
use App\Models\Setting;
use App\Models\Shift;
use App\Support\ShamsiDate;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    /**
     * Month grid data shared by the interactive page and the print sheet:
     * per-day calendar info plus employees, absences, and leave ranges.
     *
     * @return array{month: string, monthLabel: string, days: array, employees: Collection, absences: Collection, leaves: Collection, weeklyOffDays: array}
     */
    private function monthGridData(mixed $month): array
    {
        if (! is_string($month) || ! preg_match('/^(\d{4})-(\d{2})$/', $month, $m)) {
            $month = ShamsiDate::currentYm();
            preg_match('/^(\d{4})-(\d{2})$/', $month, $m);
        }

        $jy = (int) $m[1];
        $jm = (int) $m[2];
        $daysInMonth = ShamsiDate::daysInMonth($jy, $jm);

        [$monthStart, $monthEnd] = ShamsiDate::gregorianRangeForShamsiMonth($month);

        $weeklyOffDays = Setting::current()->weeklyOffDays();

        $holidaysInMonth = Holiday::whereDate('date', '>=', $monthStart)
            ->whereDate('date', '<=', $monthEnd)
            ->get()
            ->keyBy(fn ($h) => $h->date->toDateString());

        // One entry per Shamsi day, carrying its Gregorian date + day-off info,
        // so the JS grid never has to do calendar conversion itself.
        $days = [];
        for ($d = 1; $d <= $daysInMonth; $d++) {
            [$gy, $gm, $gd] = ShamsiDate::jalaliToGregorian($jy, $jm, $d);
            $date = sprintf('%04d-%02d-%02d', $gy, $gm, $gd);
            $weekday = strtolower(Carbon::parse($date)->englishDayOfWeek);

            $days[] = [
                'day' => $d,
                'date' => $date,
                'weekday' => $weekday,
                'is_weekly_off' => in_array($weekday, $weeklyOffDays, true),
                'holiday_name' => $holidaysInMonth->get($date)?->name,
            ];
        }

        $employees = Employee::with('shift')
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn ($e) => [
                'id' => $e->id,
                'name' => $e->name,
                'father_name' => $e->father_name ?? '',
                'role' => $e->role,
                'base_salary' => (int) $e->base_salary,
                'photo_url' => $e->photo_url,
                'shift_id' => $e->shift_id,
                'shift_name' => $e->shift?->name,
                'hire_date' => $e->hire_date?->toDateString(),
            ]);

        $absences = Attendance::whereDate('date', '>=', $monthStart)
            ->whereDate('date', '<=', $monthEnd)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'employee_id' => $a->employee_id,
                'date' => $a->date->toDateString(),
                'status' => $a->status,
                'notes' => $a->notes,
            ]);

        $leaves = EmployeeLeave::whereDate('start_date', '<=', $monthEnd)
            ->whereDate('end_date', '>=', $monthStart)
            ->get()
            ->map(fn ($l) => [
                'employee_id' => $l->employee_id,
                'leave_type' => $l->leave_type,
                'start_date' => $l->start_date->toDateString(),
                'end_date' => $l->end_date->toDateString(),
            ]);

        return [
            'month' => $month,
            'monthLabel' => ShamsiDate::formatMonthLabel($month),
            'days' => $days,
            'employees' => $employees,
            'absences' => $absences,
            'leaves' => $leaves,
            'weeklyOffDays' => $weeklyOffDays,
        ];
    }

    public function index(Request $request): Response
    {
        $grid = $this->monthGridData($request->get('month'));

        $shifts = Shift::withCount('employees')
            ->orderBy('name')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'is_active' => $s->is_active,
                'employees_count' => $s->employees_count,
            ]);

        $holidays = Holiday::orderByDesc('date')
            ->limit(100)
            ->get()
            ->map(fn ($h) => [
                'id' => $h->id,
                'name' => $h->name,
                'date' => $h->date->toDateString(),
                'date_shamsi' => ShamsiDate::formatDate($h->date),
            ]);

        return Inertia::render('hr/attendance', [
            ...$grid,
            'today' => now()->toDateString(),
            'shifts' => $shifts,
            'holidays' => $holidays,
        ]);
    }

    /** Print-ready A4 landscape attendance sheet for a month. */
    public function print(Request $request): Response
    {
        $setting = Setting::first();

        return Inertia::render('hr/attendance-print', [
            ...$this->monthGridData($request->get('month')),
            'clinic' => [
                'name' => $setting?->clinic_name_dari ?: ($setting?->clinic_name ?: config('app.name')),
                'address' => $setting?->clinic_address ?? '',
                'phone' => $setting?->phone_number ?? '',
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'employee_id' => 'required|exists:employees,id',
            'date' => 'required|date|before_or_equal:today',
            'notes' => 'nullable|string|max:255',
        ]);

        $date = Carbon::parse($data['date'])->toDateString();

        $onLeave = EmployeeLeave::where('employee_id', $data['employee_id'])
            ->whereDate('start_date', '<=', $date)
            ->whereDate('end_date', '>=', $date)
            ->exists();

        if ($onLeave) {
            throw ValidationException::withMessages([
                'date' => 'این روز برای کارمند رخصتی ثبت شده است',
            ]);
        }

        Attendance::updateOrCreate(
            ['employee_id' => $data['employee_id'], 'date' => $date],
            [
                'status' => 'absent',
                'notes' => $data['notes'] ?? null,
                'created_by' => auth()->id(),
            ],
        );

        return back();
    }

    public function destroy(Attendance $attendance): RedirectResponse
    {
        $attendance->delete();

        return back();
    }

    public function updateWeeklyOffDays(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'weekly_off_days' => 'present|array',
            'weekly_off_days.*' => ['string', Rule::in(Setting::WEEKDAY_KEYS)],
        ]);

        Setting::current()->update([
            'weekly_off_days' => array_values(array_unique($data['weekly_off_days'])),
        ]);

        return back();
    }
}
