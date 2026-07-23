<?php

namespace App\Http\Controllers;

use App\Models\Holiday;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class HolidayController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'date' => ['required', 'date', Rule::unique('holidays', 'date')],
        ]);

        Holiday::create([
            'name' => $data['name'],
            'date' => Carbon::parse($data['date'])->toDateString(),
        ]);

        return back();
    }

    public function destroy(Holiday $holiday): RedirectResponse
    {
        $holiday->delete();

        return back();
    }
}
