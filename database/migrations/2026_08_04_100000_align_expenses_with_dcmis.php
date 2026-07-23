<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 7 — align the expenses / expense_categories schema with DCMIS.
 *
 * Additive alter (the tables are NOT dropped):
 *  - expenses gains: title, type (slug → expense_categories.slug),
 *    expense_date, reference_number, payment_method, receipt_path,
 *    status (pending/approved/rejected), approved_by, approved_at,
 *    soft deletes.
 *  - the old enum "category" column is renamed to "legacy_category" so the
 *    DCMIS Expense::category() belongsTo relation (type → slug) can exist
 *    without clashing with an attribute of the same name.
 *  - "description" and "date" become nullable (DCMIS stores the main text in
 *    "title" and the date in "expense_date"); "amount" becomes decimal(10,2).
 *  - expense_categories gains: translation_key, is_active, sort_order.
 */
return new class extends Migration
{
    public function up(): void
    {
        // ── expense_categories: DCMIS columns ───────────────────
        Schema::table('expense_categories', function (Blueprint $table) {
            $table->string('translation_key')->nullable();
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
        });

        // Stable ordering for the pre-seeded categories.
        DB::statement('UPDATE expense_categories SET sort_order = id WHERE sort_order = 0');

        // ── expenses: free the "category" attribute name ────────
        Schema::table('expenses', function (Blueprint $table) {
            $table->renameColumn('category', 'legacy_category');
        });

        // ── expenses: DCMIS columns ─────────────────────────────
        Schema::table('expenses', function (Blueprint $table) {
            $table->string('title')->nullable()->after('id');
            $table->string('type')->nullable()->after('description'); // expense_categories.slug
            $table->date('expense_date')->nullable()->after('type');
            $table->string('reference_number')->nullable()->after('expense_date');
            $table->string('payment_method')->nullable()->after('reference_number');
            $table->string('receipt_path')->nullable()->after('payment_method');
            $table->string('status')->default('pending')->after('receipt_path');
            $table->foreignId('approved_by')->nullable()->after('created_by')->constrained('users');
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->softDeletes();
        });

        // ── Backfill any pre-existing rows ──────────────────────
        DB::statement('UPDATE expenses SET title = description WHERE title IS NULL');
        DB::statement('UPDATE expenses SET expense_date = date WHERE expense_date IS NULL');
        DB::statement('UPDATE expenses SET type = legacy_category WHERE type IS NULL');
        // Rows created before the approval workflow existed count as approved
        // so historical totals keep matching the old reports.
        DB::statement("UPDATE expenses SET status = 'approved'");

        // ── Relax legacy NOT NULL constraints ───────────────────
        Schema::table('expenses', function (Blueprint $table) {
            $table->string('description')->nullable()->change();
            $table->date('date')->nullable()->change();
            $table->decimal('amount', 10, 2)->change();
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('approved_by');
            $table->dropColumn([
                'title', 'type', 'expense_date', 'reference_number',
                'payment_method', 'receipt_path', 'status', 'approved_at', 'deleted_at',
            ]);
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->renameColumn('legacy_category', 'category');
        });

        Schema::table('expense_categories', function (Blueprint $table) {
            $table->dropColumn(['translation_key', 'is_active', 'sort_order']);
        });
    }
};
