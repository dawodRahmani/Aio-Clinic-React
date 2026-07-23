<?php

namespace App\Http\Controllers;

use App\Models\ClinicalTerm;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Clinical terms catalog (symptoms / lab findings / diagnoses), tabbed by
 * category. Ported from DCMIS Livewire\Prescription\ClinicalData.
 */
class ClinicalTermController extends Controller
{
    public function index(): Response
    {
        $byCategory = fn (string $category) => ClinicalTerm::category($category)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'category', 'name', 'sort_order']);

        return Inertia::render('prescription/clinical-data', [
            'terms' => [
                'symptom' => $byCategory(ClinicalTerm::CATEGORY_SYMPTOM),
                'lab_finding' => $byCategory(ClinicalTerm::CATEGORY_LAB_FINDING),
                'diagnosis' => $byCategory(ClinicalTerm::CATEGORY_DIAGNOSIS),
            ],
            'categories' => ClinicalTerm::CATEGORIES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'category' => 'required|in:'.implode(',', ClinicalTerm::CATEGORIES),
            'name' => 'required|string|max:255',
        ]);

        ClinicalTerm::create([
            'category' => $data['category'],
            'name' => $data['name'],
            'sort_order' => (ClinicalTerm::category($data['category'])->max('sort_order') ?? 0) + 1,
        ]);

        return back();
    }

    public function update(Request $request, ClinicalTerm $clinicalTerm): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $clinicalTerm->update(['name' => $data['name']]);

        return back();
    }

    public function destroy(ClinicalTerm $clinicalTerm): RedirectResponse
    {
        $clinicalTerm->delete();

        return back();
    }
}
