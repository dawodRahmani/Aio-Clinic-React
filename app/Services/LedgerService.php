<?php

namespace App\Services;

use App\Models\LedgerEntry;

class LedgerService
{
    /**
     * Record a financial transaction in the ledger.
     */
    public static function record(
        string $type,
        string $reference,
        string $description,
        float $amount,
        string $direction,
        ?string $category = null,
        ?string $date = null,
    ): LedgerEntry {
        return LedgerEntry::create([
            'date' => $date ?? now()->toDateString(),
            'type' => $type,
            'reference' => $reference,
            'description' => $description,
            'amount' => $amount,
            'direction' => $direction,
            'category' => $category,
        ]);
    }
}
