<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeLeave;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class EmployeeLeaveController extends Controller
{
    public function store(Request $request, Employee $employee): RedirectResponse
    {
        $data = $request->validate([
            'leave_type' => 'required|in:paid,unpaid',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:1000',
        ]);

        $days = Carbon::parse($data['start_date'])->diffInDays(Carbon::parse($data['end_date'])) + 1;

        $employee->leaves()->create([
            ...$data,
            'days' => $days,
            'created_by' => auth()->id(),
        ]);

        return back();
    }

    public function update(Request $request, EmployeeLeave $leave): RedirectResponse
    {
        $data = $request->validate([
            'leave_type' => 'required|in:paid,unpaid',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:1000',
        ]);

        $days = Carbon::parse($data['start_date'])->diffInDays(Carbon::parse($data['end_date'])) + 1;

        $leave->update([...$data, 'days' => $days]);

        return back();
    }

    public function destroy(EmployeeLeave $leave): RedirectResponse
    {
        $leave->delete();

        return back();
    }
}
