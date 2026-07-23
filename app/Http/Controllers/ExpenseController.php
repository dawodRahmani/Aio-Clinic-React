<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreExpenseRequest;
use App\Http\Requests\UpdateExpenseRequest;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\LedgerEntry;
use App\Models\Setting;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * DCMIS expenses module (ported from Livewire\Expenses): dynamic category
 * tabs, approval workflow (pending → approved/rejected), receipt uploads,
 * category management and a printable date-range report.
 *
 * NOTE: Phase 7 retires the ledger — expenses no longer write LedgerEntry
 * rows; the financial report reads approved expenses directly.
 */
class ExpenseController extends Controller
{
    public function index(Request $request): Response
    {
        $categories = ExpenseCategory::query()->active()->ordered()->get();
        $allCategories = ExpenseCategory::query()->ordered()->get();

        // Active tab: requested category slug, 'all', or the first active one.
        $tab = $request->input('tab') ?: ($categories->first()->slug ?? 'general');
        if ($tab !== 'all' && ! $categories->firstWhere('slug', $tab)) {
            $tab = $categories->first()->slug ?? 'general';
        }

        $filters = [
            'tab' => $tab,
            'search' => $request->input('search', ''),
            'from' => $request->input('from', ''),
            'to' => $request->input('to', ''),
            'status' => $request->input('status', ''),
        ];

        // Base query shared by the paginated list and the summary tiles so
        // the totals always reflect the current tab/search/date/status filters.
        $filtered = Expense::query()
            ->when($tab !== 'all', fn ($q) => $q->where('type', $tab))
            ->when($filters['search'], function ($q) use ($filters) {
                $q->where(function ($inner) use ($filters) {
                    $inner->where('title', 'like', '%'.$filters['search'].'%')
                        ->orWhere('description', 'like', '%'.$filters['search'].'%');
                });
            })
            ->when($filters['from'], fn ($q) => $q->whereDate('expense_date', '>=', $filters['from']))
            ->when($filters['to'], fn ($q) => $q->whereDate('expense_date', '<=', $filters['to']))
            ->when($filters['status'], fn ($q) => $q->where('status', $filters['status']));

        $summary = [
            'total_amount' => (float) (clone $filtered)->sum('amount'),
            'approved_amount' => (float) (clone $filtered)->where('status', Expense::STATUS_APPROVED)->sum('amount'),
            'pending_amount' => (float) (clone $filtered)->where('status', Expense::STATUS_PENDING)->sum('amount'),
            'pending_count' => (clone $filtered)->where('status', Expense::STATUS_PENDING)->count(),
            'count' => (clone $filtered)->count(),
        ];

        $expenses = (clone $filtered)
            ->with(['creator:id,name', 'approver:id,name', 'category'])
            ->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Expense $e) => $this->format($e));

        // Slugs currently in use, so the UI can disable deletion of used categories.
        $usedSlugs = Expense::query()->distinct()->pluck('type')->filter()->values();

        return Inertia::render('expenses/index', [
            'expenses' => $expenses,
            'summary' => $summary,
            'categories' => $categories->map(fn ($c) => $this->formatCategory($c))->values()->all(),
            'allCategories' => $allCategories->map(fn ($c) => $this->formatCategory($c, $usedSlugs))->values()->all(),
            'filters' => $filters,
            'paymentMethods' => ['cash', 'credit_card', 'bank_transfer'],
            'statuses' => [Expense::STATUS_PENDING, Expense::STATUS_APPROVED, Expense::STATUS_REJECTED],
        ]);
    }

    public function store(StoreExpenseRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $receiptPath = null;
        if ($request->hasFile('receipt')) {
            $receiptPath = $request->file('receipt')->store('expense-receipts', 'public');
        }

        $expense = Expense::create([
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'amount' => $data['amount'],
            'type' => $data['type'],
            'expense_date' => $data['expense_date'],
            'reference_number' => $data['reference_number'] ?? null,
            'payment_method' => $data['payment_method'],
            'receipt_path' => $receiptPath,
            'created_by' => Auth::id(),
            'status' => Expense::STATUS_PENDING,
            // Legacy columns kept in sync.
            'expense_category_id' => ExpenseCategory::where('slug', $data['type'])->value('id'),
            'date' => $data['expense_date'],
        ]);

        // Money spent → outflow in the single ledger, so it shows in Accounting.
        $this->syncLedger($expense);

        return back();
    }

    public function update(UpdateExpenseRequest $request, Expense $expense): RedirectResponse
    {
        $data = $request->validated();

        $updateData = [
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'amount' => $data['amount'],
            'expense_date' => $data['expense_date'],
            'reference_number' => $data['reference_number'] ?? null,
            'payment_method' => $data['payment_method'],
            'date' => $data['expense_date'],
        ];

        if ($request->hasFile('receipt')) {
            if ($expense->receipt_path) {
                Storage::disk('public')->delete($expense->receipt_path);
            }
            $updateData['receipt_path'] = $request->file('receipt')->store('expense-receipts', 'public');
        }

        $expense->update($updateData);

        // Keep the ledger amount/date in sync with the edited expense.
        $this->syncLedger($expense);

        return back();
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        if ($expense->receipt_path) {
            Storage::disk('public')->delete($expense->receipt_path);
        }
        $expense->delete(); // soft delete

        // A deleted expense is no longer an outflow.
        LedgerEntry::where('type', 'expense')->where('reference', 'EXP-'.$expense->id)->delete();

        return back();
    }

    public function approve(Expense $expense): RedirectResponse
    {
        $expense->update([
            'status' => Expense::STATUS_APPROVED,
            'approved_by' => Auth::id(),
            'approved_at' => now(),
        ]);

        $this->syncLedger($expense);

        return back();
    }

    public function reject(Expense $expense): RedirectResponse
    {
        $expense->update([
            'status' => Expense::STATUS_REJECTED,
            'approved_by' => Auth::id(),
            'approved_at' => now(),
        ]);

        // Rejected expenses are removed from the ledger (see syncLedger).
        $this->syncLedger($expense);

        return back();
    }

    /**
     * Mirror an expense into the accounting ledger as an outflow. A rejected
     * expense is removed instead. Idempotent (keyed by "EXP-{id}" reference),
     * so it is safe to call on every create/update/approve/reject.
     */
    private function syncLedger(Expense $expense): void
    {
        $reference = 'EXP-'.$expense->id;

        if ($expense->status === Expense::STATUS_REJECTED) {
            LedgerEntry::where('type', 'expense')->where('reference', $reference)->delete();

            return;
        }

        LedgerEntry::updateOrCreate(
            ['type' => 'expense', 'reference' => $reference],
            [
                'date' => ($expense->expense_date ?? now())->toDateString(),
                'description' => $expense->title,
                'amount' => (float) $expense->amount,
                'direction' => 'out',
                'category' => $expense->type,
            ],
        );
    }

    // ── Dynamic category management ────────────────────────────

    public function storeCategory(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|min:2|max:50',
            'is_active' => 'nullable|boolean',
        ]);

        ExpenseCategory::create([
            'name' => $data['name'],
            'slug' => $this->makeCategorySlug($data['name']),
            'is_active' => $data['is_active'] ?? true,
            'sort_order' => (int) ExpenseCategory::max('sort_order') + 1,
        ]);

        return back();
    }

    public function updateCategory(Request $request, ExpenseCategory $category): RedirectResponse
    {
        $data = $request->validate([
            'name' => 'required|string|min:2|max:50',
            'is_active' => 'nullable|boolean',
        ]);

        // Keep the slug stable on rename so existing expenses stay linked.
        $category->update([
            'name' => $data['name'],
            'is_active' => $data['is_active'] ?? $category->is_active,
        ]);

        return back();
    }

    public function destroyCategory(ExpenseCategory $category): RedirectResponse
    {
        // Never orphan existing expenses — block deletion when the category is in use.
        if (Expense::where('type', $category->slug)->exists()) {
            throw ValidationException::withMessages([
                'category' => __('This category is in use by existing expenses and cannot be deleted.'),
            ]);
        }

        $category->delete();

        return back();
    }

    /**
     * Build a unique slug from a category name. Handles non-latin names
     * (e.g. Dari/Pashto) by falling back to a generic base.
     */
    private function makeCategorySlug(string $name): string
    {
        $base = Str::slug($name);
        if ($base === '') {
            $base = 'category';
        }

        $slug = $base;
        $i = 1;
        while (ExpenseCategory::where('slug', $slug)->exists()) {
            $i++;
            $slug = $base.'-'.$i;
        }

        return $slug;
    }

    // ── Printable report ───────────────────────────────────────

    /** Date-range + category filtered expense report — standalone printable HTML page. */
    public function report(Request $request): View
    {
        $data = $request->validate([
            'from' => 'nullable|date',
            'to' => 'nullable|date',
            'categories' => 'nullable|array',
            'categories.*' => 'string',
        ]);

        $expenses = Expense::query()
            ->with('category')
            ->when(! empty($data['categories'] ?? []), fn ($q) => $q->whereIn('type', $data['categories']))
            ->when($data['from'] ?? null, fn ($q, $from) => $q->whereDate('expense_date', '>=', $from))
            ->when($data['to'] ?? null, fn ($q, $to) => $q->whereDate('expense_date', '<=', $to))
            ->orderBy('expense_date')
            ->orderBy('id')
            ->get();

        return view('print.expense-report', [
            'expenses' => $expenses,
            'dateFrom' => $data['from'] ?? null,
            'dateTo' => $data['to'] ?? null,
            'clinic' => Setting::first(),
        ]);
    }

    // ── Serializers ────────────────────────────────────────────

    private function format(Expense $e): array
    {
        return [
            'id' => $e->id,
            'title' => $e->title,
            'description' => $e->description,
            'amount' => (float) $e->amount,
            'type' => $e->type,
            'category_label' => $e->category?->label ?? $e->type,
            'expense_date' => $e->expense_date?->toDateString(),
            'reference_number' => $e->reference_number,
            'payment_method' => $e->payment_method,
            'receipt_path' => $e->receipt_path,
            'receipt_url' => $e->receipt_path ? Storage::url($e->receipt_path) : null,
            'status' => $e->status,
            'creator' => $e->creator ? ['id' => $e->creator->id, 'name' => $e->creator->name] : null,
            'approver' => $e->approver ? ['id' => $e->approver->id, 'name' => $e->approver->name] : null,
            'approved_at' => $e->approved_at?->toISOString(),
            'created_at' => $e->created_at?->toISOString(),
        ];
    }

    private function formatCategory(ExpenseCategory $c, $usedSlugs = null): array
    {
        $row = [
            'id' => $c->id,
            'name' => $c->name,
            'slug' => $c->slug,
            'label' => $c->label,
            'is_active' => (bool) $c->is_active,
            'sort_order' => (int) $c->sort_order,
        ];

        if ($usedSlugs !== null) {
            $row['in_use'] = $usedSlugs->contains($c->slug);
        }

        return $row;
    }
}
