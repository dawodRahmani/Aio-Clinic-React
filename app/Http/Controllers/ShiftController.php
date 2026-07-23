<?php

namespace App\Http\Controllers;

use App\Models\Shift;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ShiftController extends Controller
{
    // Array form is required — the regex contains a pipe, which the string
    // rule syntax would split on.
    private const TIME_RULE = ['required', 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'];

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'start_time' => self::TIME_RULE,
            'end_time' => self::TIME_RULE,
            'is_active' => 'boolean',
        ]);

        Shift::create($data);

        return back();
    }

    public function update(Request $request, Shift $shift): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'start_time' => self::TIME_RULE,
            'end_time' => self::TIME_RULE,
            'is_active' => 'boolean',
        ]);

        $shift->update($data);

        return back();
    }

    public function destroy(Shift $shift): RedirectResponse
    {
        // employees.shift_id is nullOnDelete — staff on this shift simply
        // become unassigned.
        $shift->delete();

        return back();
    }
}
