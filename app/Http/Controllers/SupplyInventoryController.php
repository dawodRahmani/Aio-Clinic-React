<?php

namespace App\Http\Controllers;

use App\Models\SupplyItem;
use App\Models\SupplyTransaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Supply inventory module (ported from DCMIS Livewire\SupplyInventory).
 * Items + stock in/out transactions with a low-stock banner.
 */
class SupplyInventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'search' => $request->input('search', ''),
            'low_stock' => $request->boolean('low_stock'),
            'per_page' => (int) $request->input('per_page', 10),
        ];

        $items = SupplyItem::query()
            ->when($filters['search'], fn ($q) => $q->where(function ($inner) use ($filters) {
                $inner->where('name', 'like', '%'.$filters['search'].'%')
                    ->orWhere('supplier', 'like', '%'.$filters['search'].'%');
            }))
            ->when($filters['low_stock'], fn ($q) => $q->lowStock())
            ->latest()
            ->paginate($filters['per_page'], ['*'], 'items_page')
            ->withQueryString()
            ->through(fn (SupplyItem $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'category' => $item->category,
                'unit' => $item->unit,
                'min_stock_level' => (int) $item->min_stock_level,
                'current_stock' => (int) $item->current_stock,
                'unit_cost' => (float) $item->unit_cost,
                'supplier' => $item->supplier,
                'notes' => $item->notes,
                'is_active' => (bool) $item->is_active,
                'is_low_stock' => $item->is_active && $item->current_stock <= $item->min_stock_level,
                'created_at' => $item->created_at?->toISOString(),
            ]);

        $transactions = SupplyTransaction::query()
            ->with(['supplyItem:id,name,unit', 'creator:id,name'])
            ->latest()
            ->paginate($filters['per_page'], ['*'], 'transactions_page')
            ->withQueryString()
            ->through(fn (SupplyTransaction $t) => [
                'id' => $t->id,
                'item' => $t->supplyItem ? [
                    'id' => $t->supplyItem->id,
                    'name' => $t->supplyItem->name,
                    'unit' => $t->supplyItem->unit,
                ] : null,
                'transaction_type' => $t->transaction_type,
                'quantity' => (int) $t->quantity,
                'unit_cost' => (float) $t->unit_cost,
                'total_cost' => (float) $t->total_cost,
                'reference_number' => $t->reference_number,
                'notes' => $t->notes,
                'creator' => $t->creator ? ['id' => $t->creator->id, 'name' => $t->creator->name] : null,
                'created_at' => $t->created_at?->toISOString(),
            ]);

        $lowStockCount = SupplyItem::lowStock()->count();

        return Inertia::render('supply-inventory/index', [
            'items' => $items,
            'transactions' => $transactions,
            'lowStockCount' => $lowStockCount,
            'filters' => $filters,
        ]);
    }

    // ── Item CRUD ──────────────────────────────────────────────

    public function storeItem(Request $request): RedirectResponse
    {
        SupplyItem::create($this->validateItem($request));

        return back();
    }

    public function updateItem(Request $request, SupplyItem $item): RedirectResponse
    {
        $item->update($this->validateItem($request));

        return back();
    }

    public function destroyItem(SupplyItem $item): RedirectResponse
    {
        $item->delete(); // transactions cascade via FK

        return back();
    }

    // ── Stock movements ────────────────────────────────────────

    public function stockIn(Request $request, SupplyItem $item): RedirectResponse
    {
        $data = $request->validate([
            'quantity' => 'required|integer|min:1',
            'unit_cost' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $item->addStock((int) $data['quantity'], (float) $data['unit_cost'], $data['notes'] ?? null, Auth::id());

        return back();
    }

    public function stockOut(Request $request, SupplyItem $item): RedirectResponse
    {
        $data = $request->validate([
            'quantity' => 'required|integer|min:1',
            'notes' => 'nullable|string',
        ]);

        if ($data['quantity'] > $item->current_stock) {
            throw ValidationException::withMessages([
                'quantity' => __('Cannot remove more than available stock (:stock :unit).', [
                    'stock' => $item->current_stock,
                    'unit' => $item->unit,
                ]),
            ]);
        }

        $item->removeStock((int) $data['quantity'], $data['notes'] ?? null, Auth::id());

        return back();
    }

    // ── Validation (DCMIS itemRules) ───────────────────────────

    private function validateItem(Request $request): array
    {
        $data = $request->validate([
            'name' => 'required|string|min:2|max:255',
            'category' => 'nullable|string|max:100',
            'unit' => 'required|string|max:50',
            'min_stock_level' => 'required|integer|min:0',
            'current_stock' => 'required|integer|min:0',
            'unit_cost' => 'required|numeric|min:0',
            'supplier' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        return [
            'name' => $data['name'],
            'category' => ($data['category'] ?? null) ?: null,
            'unit' => $data['unit'],
            'min_stock_level' => $data['min_stock_level'],
            'current_stock' => $data['current_stock'],
            'unit_cost' => $data['unit_cost'],
            'supplier' => ($data['supplier'] ?? null) ?: null,
            'notes' => ($data['notes'] ?? null) ?: null,
            'is_active' => $data['is_active'] ?? true,
        ];
    }
}
