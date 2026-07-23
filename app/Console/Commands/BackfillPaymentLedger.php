<?php

namespace App\Console\Commands;

use App\Models\LedgerEntry;
use App\Models\Payment_item;
use Illuminate\Console\Command;

/**
 * Backfills the accounting ledger with income entries for patient payment
 * installments that were recorded before payments were linked to the ledger.
 *
 * Idempotent: an installment already in the ledger (matched by its
 * "PAY-{payment}-{item}" reference) is skipped, so this is safe to re-run.
 */
class BackfillPaymentLedger extends Command
{
    protected $signature = 'payments:backfill-ledger {--dry-run : Report what would be added without writing}';

    protected $description = 'Add ledger income entries for patient payments made before accounting was linked';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $existing = LedgerEntry::where('type', 'income')
            ->where('category', 'patient_payment')
            ->pluck('reference')
            ->flip();

        $items = Payment_item::with('payment.treatmentPlan.patient')->get();
        $added = 0;

        foreach ($items as $item) {
            $reference = 'PAY-'.$item->payment_id.'-'.$item->id;

            if ($existing->has($reference)) {
                continue;
            }

            $added++;

            if ($dry) {
                continue;
            }

            $patientName = $item->payment?->treatmentPlan?->patient?->full_name;

            LedgerEntry::create([
                'date' => ($item->created_at ?? now())->toDateString(),
                'type' => 'income',
                'reference' => $reference,
                'description' => 'دریافت از بیمار'.($patientName ? ' — '.$patientName : ''),
                'amount' => (float) $item->amount,
                'direction' => 'in',
                'category' => 'patient_payment',
            ]);
        }

        $this->info(($dry ? '[DRY RUN] ' : '')."Backfilled {$added} patient payment(s) into the ledger.");

        return self::SUCCESS;
    }
}
