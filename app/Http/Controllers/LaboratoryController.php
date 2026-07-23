<?php

namespace App\Http\Controllers;

use App\Models\Laboratory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dental laboratories registry (ported from DCMIS Livewire\Admin\Laboratories):
 * searchable paginated list + modal CRUD.
 */
class LaboratoryController extends Controller
{
    /** DCMIS Laboratories::rules() */
    private const RULES = [
        'name' => 'required|string|max:255',
        'contact_person' => 'nullable|string|max:255',
        'email' => 'nullable|email',
        'phone' => 'nullable|string|max:50',
        'address' => 'nullable|string',
        'payment_terms' => 'nullable|integer|min:0',
        'discount_percentage' => 'nullable|numeric|min:0',
        'is_active' => 'boolean',
        'notes' => 'nullable|string',
    ];

    public function index(Request $request): Response
    {
        $filters = $request->only(['search']);

        $labs = Laboratory::query()
            ->withCount(['services', 'orders'])
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where('name', 'like', '%'.$search.'%'))
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Laboratory $lab) => [
                'id' => $lab->id,
                'name' => $lab->name,
                'contact_person' => $lab->contact_person,
                'email' => $lab->email,
                'phone' => $lab->phone,
                'address' => $lab->address,
                'payment_terms' => (int) $lab->payment_terms,
                'discount_percentage' => (float) $lab->discount_percentage,
                'is_active' => (bool) $lab->is_active,
                'notes' => $lab->notes,
                'services_count' => $lab->services_count,
                'orders_count' => $lab->orders_count,
            ]);

        return Inertia::render('laboratories/index', [
            'labs' => $labs,
            'filters' => $filters,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Laboratory::create($this->validated($request));

        return back();
    }

    public function update(Request $request, Laboratory $laboratory): RedirectResponse
    {
        $laboratory->update($this->validated($request));

        return back();
    }

    public function destroy(Laboratory $laboratory): RedirectResponse
    {
        // Orders carry financial history (payments / invoices) — refuse to
        // delete a laboratory that has any instead of failing on the FK.
        if ($laboratory->orders()->exists()) {
            throw ValidationException::withMessages([
                'laboratory' => __('This laboratory has orders and cannot be deleted.'),
            ]);
        }

        $laboratory->delete(); // services cascade

        return back();
    }

    /** Validate + apply the DCMIS defaults (payment_terms 30, discount 0). */
    private function validated(Request $request): array
    {
        $data = $request->validate(self::RULES);

        return [
            'name' => $data['name'],
            'contact_person' => $data['contact_person'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'payment_terms' => $data['payment_terms'] ?? 30,
            'discount_percentage' => $data['discount_percentage'] ?? 0,
            'is_active' => (bool) ($data['is_active'] ?? true),
            'notes' => $data['notes'] ?? null,
        ];
    }
}
