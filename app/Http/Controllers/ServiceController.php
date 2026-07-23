<?php

namespace App\Http\Controllers;

use App\Models\Service;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Services catalog (ported from DCMIS Livewire\Admin\Services).
 * These feed the treatment-plan pricing matrix.
 */
class ServiceController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->input('search', '');

        $services = Service::query()
            ->when($search, function ($q) use ($search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', '%'.$search.'%')
                        ->orWhere('code', 'like', '%'.$search.'%');
                });
            })
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Service $s) => [
                'id' => $s->id,
                'code' => $s->code,
                'name' => $s->name,
                'scope' => $s->scope ?? 'specific',
                'description' => $s->description,
                'base_price' => (float) $s->base_price,
                'is_active' => (bool) $s->is_active,
                'created_at' => $s->created_at?->toISOString(),
            ]);

        return Inertia::render('services/index', [
            'services' => $services,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Service::create($this->validateService($request));

        return back();
    }

    public function update(Request $request, Service $service): RedirectResponse
    {
        $service->update($this->validateService($request, $service));

        return back();
    }

    public function destroy(Service $service): RedirectResponse
    {
        $service->delete();

        return back();
    }

    /** DCMIS Admin\Services rules. */
    private function validateService(Request $request, ?Service $service = null): array
    {
        $data = $request->validate([
            'code' => 'required|string|max:20|unique:services,code,'.($service?->id ?? 'NULL'),
            'name' => 'required|string|max:100',
            'scope' => 'required|in:general,specific',
            'description' => 'nullable|string',
            'base_price' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        return [
            'code' => $data['code'],
            'name' => $data['name'],
            'scope' => $data['scope'],
            'description' => $data['description'] ?? null,
            'base_price' => $data['base_price'],
            'is_active' => $data['is_active'] ?? true,
        ];
    }
}
