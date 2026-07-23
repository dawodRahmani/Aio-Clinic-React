<?php

namespace App\Http\Controllers;

use App\Models\DrugForm;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Drug form catalog (Tablet, Syrup, …) with manual sort ordering.
 * Ported from DCMIS Livewire\Prescription\DrugForms.
 */
class DrugFormController extends Controller
{
    private const RULES = [
        'name' => 'required|string|max:64',
        'name_dari' => 'nullable|string|max:64',
    ];

    public function index(): Response
    {
        return Inertia::render('prescription/drug-forms', [
            'forms' => DrugForm::orderBy('sort_order')->orderBy('id')
                ->get(['id', 'name', 'name_dari', 'sort_order']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(self::RULES);
        $data['sort_order'] = (DrugForm::max('sort_order') ?? 0) + 1;

        DrugForm::create($data);

        return back();
    }

    public function update(Request $request, DrugForm $drugForm): RedirectResponse
    {
        $drugForm->update($request->validate(self::RULES));

        return back();
    }

    public function destroy(DrugForm $drugForm): RedirectResponse
    {
        $drugForm->delete();

        return back();
    }

    /** Swap sort_order with the neighbour above/below (DCMIS move()). */
    public function move(Request $request, DrugForm $drugForm): RedirectResponse
    {
        $request->validate(['direction' => 'required|in:up,down']);
        $direction = $request->input('direction');

        $neighbor = DrugForm::query()
            ->when($direction === 'up',
                fn ($q) => $q->where('sort_order', '<', $drugForm->sort_order)->orderByDesc('sort_order'),
                fn ($q) => $q->where('sort_order', '>', $drugForm->sort_order)->orderBy('sort_order'),
            )
            ->first();

        if ($neighbor) {
            [$drugForm->sort_order, $neighbor->sort_order] = [$neighbor->sort_order, $drugForm->sort_order];
            $drugForm->save();
            $neighbor->save();
        }

        return back();
    }
}
