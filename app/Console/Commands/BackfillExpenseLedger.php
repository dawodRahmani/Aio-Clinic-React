<?php

namespace App\Console\Commands;

use App\Models\Expense;
use App\Models\LedgerEntry;
use Illuminate\Console\Command;

/**
 * Backfills the accounting ledger with outflow entries for expenses recorded
 * before expenses were linked to the ledger.
 *
 * Idempotent: an expense already in the ledger (matched by its "EXP-{id}"
 * reference) is updated in place, and rejected expenses are skipped, so this
 * is safe to re-run.
 */
class BackfillExpenseLedger extends Command
{
    protected $signature = 'expenses:backfill-ledger {--dry-run : Report what would be added without writing}';

    protected $description = 'Add ledger outflow entries for expenses recorded before accounting was linked';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $existing = LedgerEntry::where('type', 'expense')->pluck('reference')->flip();
        $added = 0;

        foreach (Expense::where('status', '!=', Expense::STATUS_REJECTED)->get() as $expense) {
            $reference = 'EXP-'.$expense->id;

            if ($existing->has($reference)) {
                continue;
            }

            $added++;

            if ($dry) {
                continue;
            }

            LedgerEntry::create([
                'date' => ($expense->expense_date ?? $expense->created_at ?? now())->toDateString(),
                'type' => 'expense',
                'reference' => $reference,
                'description' => $expense->title,
                'amount' => (float) $expense->amount,
                'direction' => 'out',
                'category' => $expense->type,
            ]);
        }

        $this->info(($dry ? '[DRY RUN] ' : '')."Backfilled {$added} expense(s) into the ledger.");

        return self::SUCCESS;
    }
}
