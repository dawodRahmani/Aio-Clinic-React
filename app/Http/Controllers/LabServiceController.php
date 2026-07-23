<?php

namespace App\Http\Controllers;

use App\Models\Laboratory;
use App\Models\LabService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Per-laboratory service catalog (ported from DCMIS
 * Livewire\Admin\LabServices): searchable paginated list + modal CRUD.
 */
class LabServiceController extends Controller
{
    /** DCMIS LabServices::rules() */
    private const RULES = [
        'service_name' => 'required|string|max:255',
        'service_code' => 'nullable|string|max:50',
        'description' => 'nullable|string',
        'unit_price' => 'nullable|numeric|min:0',
        'estimated_days' => 'nullable|integer|min:0',
        'is_active' => 'boolean',
    ];

    public function index(Request $request, Laboratory $laboratory): Response
    {
        $filters = $request->only(['search']);

        $services = $laboratory->services()
            ->when($filters['search'] ?? null, fn ($query, $search) => $query->where(function ($q) use ($search) {
                $q->where('service_name', 'like', '%'.$search.'%')
                    ->orWhere('service_code', 'like', '%'.$search.'%');
            }))
            ->orderBy('service_name')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (LabService $service) => $this->format($service));

        return Inertia::render('laboratories/services', [
            'laboratory' => [
                'id' => $laboratory->id,
                'name' => $laboratory->name,
                'is_active' => (bool) $laboratory->is_active,
            ],
            'services' => $services,
            'filters' => $filters,
        ]);
    }

    public function store(Request $request, Laboratory $laboratory): RedirectResponse
    {
        $laboratory->services()->create($this->validated($request));

        return back();
    }

    public function update(Request $request, Laboratory $laboratory, LabService $service): RedirectResponse
    {
        $service->update($this->validated($request));

        return back();
    }

    public function destroy(Laboratory $laboratory, LabService $service): RedirectResponse
    {
        $service->delete();

        return back();
    }

    /** Validate + apply the DCMIS defaults (unit_price 0, estimated_days 7). */
    private function validated(Request $request): array
    {
        $data = $request->validate(self::RULES);

        return [
            'service_name' => $data['service_name'],
            'service_code' => $data['service_code'] ?? null,
            'description' => $data['description'] ?? null,
            'unit_price' => $data['unit_price'] ?? 0,
            'estimated_days' => $data['estimated_days'] ?? 7,
            'is_active' => (bool) ($data['is_active'] ?? true),
        ];
    }

    private function format(LabService $service): array
    {
        return [
            'id' => $service->id,
            'laboratory_id' => $service->laboratory_id,
            'service_name' => $service->service_name,
            'service_code' => $service->service_code,
            'description' => $service->description,
            'unit_price' => (float) $service->unit_price,
            'estimated_days' => (int) $service->estimated_days,
            'is_active' => (bool) $service->is_active,
        ];
    }
}
