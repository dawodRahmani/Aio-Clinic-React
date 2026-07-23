<?php

namespace Tests\Feature;

use App\Models\ConsentTemplate;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FollowUp;
use App\Models\Laboratory;
use App\Models\LabOrder;
use App\Models\LabPayment;
use App\Models\LedgerEntry;
use App\Models\Patient;
use App\Models\PatientConsent;
use App\Models\Payment;
use App\Models\Payment_item;
use App\Models\Service;
use App\Models\SupplyItem;
use App\Models\Treatement_plan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase7FinanceOpsSmokeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // React pages for this phase arrive in the frontend phase; fake Vite.
        $this->withoutVite();
    }

    private function admin(): User
    {
        $this->seed();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    private function patient(array $attrs = []): Patient
    {
        return Patient::create(array_merge([
            'full_name' => 'Finance Patient',
            'surname' => 'Tester',
            'sex' => 'M',
            'age' => 30,
            'phone' => '0700777000',
            'patient_code' => 'P-FIN-'.uniqid(),
            'patient_number' => (string) rand(10000, 99999),
        ], $attrs));
    }

    private function doctor(): User
    {
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('doctor'));

        return $u;
    }

    /** Treatment plan + payment (total 1000, paid 400 → partial, 600 outstanding). */
    private function makePartialPayment(Patient $patient, User $doctor): Payment
    {
        $plan = Treatement_plan::create([
            'start_date' => now()->toDateString(),
            'end_date' => now()->addMonth()->toDateString(),
            'doctor_id' => $doctor->id,
            'patient_id' => $patient->id,
            'status' => 'in_progress',
            'description' => 'Phase 7 test plan',
        ]);

        $payment = Payment::create([
            'treatment_plan_id' => $plan->id,
            'total_amount' => 1000,
            'original_amount' => 1000,
            'paid_amount' => 400,
            'remaining_amount' => 600,
            'status' => 'partial',
        ]);

        Payment_item::create([
            'payment_id' => $payment->id,
            'amount' => 400,
            'reference_number' => 'RCPT-400',
        ]);

        return $payment;
    }

    /** Lab order + lab payment of 250 dated today. */
    private function makeLabPayment(User $admin, Patient $patient): LabPayment
    {
        $lab = Laboratory::create([
            'name' => 'Phase7 Lab',
            'payment_terms' => 30,
            'discount_percentage' => 0,
            'is_active' => true,
        ]);

        $order = LabOrder::create([
            'order_number' => 'LO-TEST-'.uniqid(),
            'patient_id' => $patient->id,
            'laboratory_id' => $lab->id,
            'order_date' => now()->toDateString(),
            'status' => 'pending',
            'subtotal' => 500,
            'total_amount' => 500,
            'paid_amount' => 0,
            'balance_due' => 500,
            'created_by' => $admin->id,
        ]);

        return LabPayment::create([
            'laboratory_id' => $lab->id,
            'lab_order_id' => $order->id,
            'payment_date' => now()->toDateString(),
            'amount' => 250,
            'payment_method' => 'Cash',
            'created_by' => $admin->id,
        ]);
    }

    // ── Expenses ───────────────────────────────────────────────

    public function test_expense_create_approve_reject_update_and_summary(): void
    {
        Storage::fake('public');
        $admin = $this->admin();

        // Create (files under the seeded "groceries" category tab).
        $this->actingAs($admin)->post('/expenses', [
            'title' => 'Office chairs',
            'description' => 'Two chairs for reception',
            'amount' => 1500.50,
            'type' => 'groceries',
            'expense_date' => '2026-07-10',
            'payment_method' => 'cash',
            'receipt' => UploadedFile::fake()->create('receipt.pdf', 100, 'application/pdf'),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $expense = Expense::firstOrFail();
        $this->assertSame('Office chairs', $expense->title);
        $this->assertSame(Expense::STATUS_PENDING, $expense->status);
        $this->assertSame($admin->id, $expense->created_by);
        $this->assertSame('groceries', $expense->type);
        $this->assertSame('2026-07-10', $expense->expense_date->toDateString());
        // Legacy FK stays in sync via the slug.
        $this->assertSame(ExpenseCategory::where('slug', 'groceries')->value('id'), $expense->expense_category_id);
        $this->assertNotNull($expense->receipt_path);
        Storage::disk('public')->assertExists($expense->receipt_path);

        // Creating the expense logs an outflow to the accounting ledger.
        $ledger = LedgerEntry::where('type', 'expense')->where('reference', 'EXP-'.$expense->id)->firstOrFail();
        $this->assertSame('out', $ledger->direction);
        $this->assertSame(1500.5, (float) $ledger->amount);
        $this->assertSame('2026-07-10', $ledger->date->toDateString());

        // Validation: DCMIS rules.
        $this->actingAs($admin)->post('/expenses', [
            'title' => 'ab', // min 3
            'amount' => -5,
            'type' => 'nope',
        ])->assertSessionHasErrors(['title', 'amount', 'type', 'expense_date', 'payment_method']);

        // Approve.
        $this->actingAs($admin)->post("/expenses/{$expense->id}/approve")->assertRedirect();
        $expense->refresh();
        $this->assertSame(Expense::STATUS_APPROVED, $expense->status);
        $this->assertSame($admin->id, $expense->approved_by);
        $this->assertNotNull($expense->approved_at);

        // Second, pending expense — then reject it.
        $this->actingAs($admin)->post('/expenses', [
            'title' => 'Broken kettle',
            'amount' => 200,
            'type' => 'groceries',
            'expense_date' => '2026-07-12',
            'payment_method' => 'bank_transfer',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $second = Expense::where('title', 'Broken kettle')->firstOrFail();
        // Pending expense is in the ledger…
        $this->assertTrue(LedgerEntry::where('reference', 'EXP-'.$second->id)->exists());

        $this->actingAs($admin)->post("/expenses/{$second->id}/reject")->assertRedirect();
        $this->assertSame(Expense::STATUS_REJECTED, $second->fresh()->status);
        // …and removed once rejected.
        $this->assertFalse(LedgerEntry::where('reference', 'EXP-'.$second->id)->exists());

        // Index props: filtered summary tiles + dynamic category tabs.
        $page = $this->actingAs($admin)->get('/expenses?tab=groceries')->assertOk()->viewData('page');
        $this->assertSame('expenses/index', $page['component']);
        $this->assertSame(1700.5, $page['props']['summary']['total_amount']);
        $this->assertSame(1500.5, $page['props']['summary']['approved_amount']);
        $this->assertSame(0.0, $page['props']['summary']['pending_amount']);
        $this->assertSame(2, $page['props']['summary']['count']);
        $this->assertSame('groceries', $page['props']['filters']['tab']);
        $this->assertContains('groceries', array_column($page['props']['categories'], 'slug'));
        $row = collect($page['props']['expenses']['data'])->firstWhere('title', 'Office chairs');
        $this->assertSame('approved', $row['status']);
        $this->assertSame($admin->name, $row['creator']['name']);
        $this->assertNotNull($row['receipt_url']);

        // Status filter narrows the list AND the tiles.
        $rejected = $this->actingAs($admin)->get('/expenses?tab=groceries&status=rejected')->viewData('page');
        $this->assertCount(1, $rejected['props']['expenses']['data']);
        $this->assertSame(200.0, $rejected['props']['summary']['total_amount']);

        // Update (POST for multipart) — type never changes.
        $this->actingAs($admin)->post("/expenses/{$expense->id}", [
            'title' => 'Office chairs (updated)',
            'amount' => 1600,
            'expense_date' => '2026-07-11',
            'payment_method' => 'credit_card',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $expense->refresh();
        $this->assertSame('Office chairs (updated)', $expense->title);
        $this->assertSame(1600.0, (float) $expense->amount);
        $this->assertSame('groceries', $expense->type);

        // Editing the expense syncs its ledger entry (amount + date + title).
        $ledger = LedgerEntry::where('reference', 'EXP-'.$expense->id)->firstOrFail();
        $this->assertSame(1600.0, (float) $ledger->amount);
        $this->assertSame('2026-07-11', $ledger->date->toDateString());
        $this->assertSame('Office chairs (updated)', $ledger->description);

        // Destroy soft-deletes and removes the ledger entry.
        $this->actingAs($admin)->delete("/expenses/{$expense->id}")->assertRedirect();
        $this->assertSoftDeleted('expenses', ['id' => $expense->id]);
        $this->assertFalse(LedgerEntry::where('reference', 'EXP-'.$expense->id)->exists());
    }

    public function test_expense_category_crud_and_in_use_guard(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/expenses/categories', ['name' => 'Marketing'])
            ->assertRedirect()->assertSessionHasNoErrors();

        $category = ExpenseCategory::where('slug', 'marketing')->firstOrFail();
        $this->assertTrue($category->is_active);

        // Rename keeps the slug stable so linked expenses stay attached.
        $this->actingAs($admin)->patch("/expenses/categories/{$category->id}", [
            'name' => 'Marketing & Ads',
            'is_active' => false,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $category->refresh();
        $this->assertSame('Marketing & Ads', $category->name);
        $this->assertSame('marketing', $category->slug);
        $this->assertFalse($category->is_active);

        // Non-latin names still get a usable, unique slug.
        $this->actingAs($admin)->post('/expenses/categories', ['name' => 'مصارف اداری'])->assertRedirect();
        $nonLatin = ExpenseCategory::where('name', 'مصارف اداری')->firstOrFail();
        $this->assertNotSame('', $nonLatin->slug);

        // In-use guard: an expense of this type blocks deletion.
        Expense::create([
            'title' => 'Ad campaign',
            'amount' => 50,
            'type' => 'marketing',
            'expense_date' => now()->toDateString(),
            'payment_method' => 'cash',
            'status' => 'pending',
            'created_by' => $admin->id,
        ]);
        $this->actingAs($admin)->delete("/expenses/categories/{$category->id}")
            ->assertSessionHasErrors('category');
        $this->assertDatabaseHas('expense_categories', ['id' => $category->id]);

        // An unused category deletes fine.
        $this->actingAs($admin)->delete("/expenses/categories/{$nonLatin->id}")->assertRedirect();
        $this->assertDatabaseMissing('expense_categories', ['id' => $nonLatin->id]);
    }

    public function test_expense_report_prints_with_range_and_total(): void
    {
        $admin = $this->admin();

        foreach ([['In range', '2026-07-05', 100], ['Also in', '2026-07-15', 250.25], ['Out of range', '2026-08-01', 999]] as [$title, $date, $amount]) {
            Expense::create([
                'title' => $title,
                'amount' => $amount,
                'type' => 'groceries',
                'expense_date' => $date,
                'payment_method' => 'cash',
                'status' => 'approved',
                'created_by' => $admin->id,
            ]);
        }

        $report = $this->actingAs($admin)
            ->get('/expenses/report?from=2026-07-01&to=2026-07-31&categories[]=groceries')
            ->assertOk();

        $report->assertSee('راپور مصارف');
        $report->assertSee('In range');
        $report->assertSee('Also in');
        $report->assertDontSee('Out of range');
        $report->assertSee(number_format(350.25, 2)); // total row
        $report->assertSee('window.print()', false);

        // Category filter excludes non-matching slugs entirely.
        $none = $this->actingAs($admin)->get('/expenses/report?categories[]=rent')->assertOk();
        $none->assertDontSee('In range');
    }

    // ── Financial report ───────────────────────────────────────

    public function test_financial_report_computes_income_from_payments_and_labs(): void
    {
        $admin = $this->admin();
        $doctor = $this->doctor();
        $patient = $this->patient();

        $this->makePartialPayment($patient, $doctor);   // 400 patient income, 600 outstanding
        $this->makeLabPayment($admin, $patient);        // 250 lab income

        Expense::create([
            'title' => 'Approved cost', 'amount' => 300, 'type' => 'groceries',
            'expense_date' => now()->toDateString(), 'payment_method' => 'cash',
            'status' => 'approved', 'created_by' => $admin->id,
        ]);
        Expense::create([
            'title' => 'Pending cost', 'amount' => 100, 'type' => 'rent',
            'expense_date' => now()->toDateString(), 'payment_method' => 'cash',
            'status' => 'pending', 'created_by' => $admin->id,
        ]);

        $page = $this->actingAs($admin)->get('/financial-report?preset=month')->assertOk()->viewData('page');
        $this->assertSame('financial-report/index', $page['component']);

        $summary = $page['props']['summary'];
        $this->assertSame(400.0, $summary['patient_income']);
        $this->assertSame(250.0, $summary['lab_income']);
        $this->assertSame(650.0, $summary['total_income']);
        $this->assertSame(300.0, $summary['total_expenses']); // approved only
        $this->assertSame(100.0, $summary['pending_expenses']);
        $this->assertSame(350.0, $summary['net_balance']);
        $this->assertSame(600.0, $summary['outstanding']);
        $this->assertSame(1, $summary['patient_tx_count']);
        $this->assertSame(1, $summary['lab_tx_count']);
        $this->assertSame(1, $summary['partial_payments']);

        // Breakdown by method (lab) and expense type.
        $this->assertSame('Cash', $page['props']['byMethod'][0]['method']);
        $this->assertSame(250.0, $page['props']['byMethod'][0]['total']);
        $this->assertSame('groceries', $page['props']['expenseByType'][0]['type']);

        // Recent transactions carry patient/lab context.
        $this->assertSame('Finance Patient', $page['props']['recentPatientPayments'][0]['patient']);
        $this->assertSame(400.0, $page['props']['recentPatientPayments'][0]['amount']);
        $this->assertSame('Phase7 Lab', $page['props']['recentLabPayments'][0]['lab']);

        // Monthly trend: 6 buckets, current month nets 650 − 300 = 350.
        $this->assertCount(6, $page['props']['monthlyTrend']);
        $current = $page['props']['monthlyTrend'][5];
        $this->assertSame(650.0, $current['income']);
        $this->assertSame(300.0, $current['expense']);
        $this->assertSame(350.0, $current['net']);

        // Outstanding + aging: fresh 600 debt lands in the 0–30 bucket.
        $this->assertSame('Finance Patient', $page['props']['outstandingBreakdown'][0]['patient']);
        $buckets = $page['props']['aging']['buckets'];
        $this->assertSame(600.0, $buckets[0]['total']);
        $this->assertSame(1, $buckets[0]['count']);
        $this->assertSame('Finance Patient', $page['props']['aging']['patients'][0]['patient']);

        // Today preset also covers today's records.
        $today = $this->actingAs($admin)->get('/financial-report?preset=today')->viewData('page');
        $this->assertSame(650.0, $today['props']['summary']['total_income']);
    }

    public function test_dashboard_income_sourced_from_payments_and_lab_payments(): void
    {
        $admin = $this->admin();
        $doctor = $this->doctor();
        $patient = $this->patient();

        $this->makePartialPayment($patient, $doctor); // 400 today
        $this->makeLabPayment($admin, $patient);      // 250 today

        $page = $this->actingAs($admin)->get('/dashboard')->assertOk()->viewData('page');
        $this->assertSame('dashboard', $page['component']);
        $this->assertSame(650.0, $page['props']['stats']['todayIncome']);
        $this->assertSame(650.0, $page['props']['stats']['monthIncome']);
        // Prop shape preserved for the existing dashboard page.
        $this->assertArrayHasKey('totalPatients', $page['props']['stats']);
        $this->assertArrayHasKey('todayAppointments', $page['props']['stats']);
        $this->assertArrayHasKey('todaysAppointments', $page['props']);
        $this->assertArrayHasKey('recentVisits', $page['props']);
    }

    // ── Consent forms ──────────────────────────────────────────

    public function test_consent_template_and_signed_consent_flow(): void
    {
        $admin = $this->admin();
        $patient = $this->patient(['full_name' => 'Consent Patient']);

        // Template CRUD.
        $this->actingAs($admin)->post('/consent-forms/templates', [
            'name' => 'Extraction Consent',
            'procedure_type' => 'extraction',
            'content' => 'I hereby consent to the extraction procedure.',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $template = ConsentTemplate::firstOrFail();
        $this->assertTrue($template->is_active);
        $this->assertSame($admin->id, $template->created_by);

        $this->actingAs($admin)->post('/consent-forms/templates', ['name' => 'X', 'content' => 'short'])
            ->assertSessionHasErrors(['name', 'content']);

        $this->actingAs($admin)->patch("/consent-forms/templates/{$template->id}", [
            'name' => 'Extraction Consent v2',
            'content' => 'Updated consent wording for extractions.',
            'is_active' => false,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $template->refresh();
        $this->assertSame('Extraction Consent v2', $template->name);
        $this->assertFalse($template->is_active);

        // Unsigned consent: no signature name → signed_at stays null.
        $this->actingAs($admin)->post('/consent-forms/consents', [
            'patient_id' => $patient->id,
            'consent_template_id' => $template->id,
            'notes' => 'Discussed risks',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $consent = PatientConsent::firstOrFail();
        $this->assertNull($consent->signed_at);
        $this->assertSame($admin->id, $consent->created_by);

        // Sign it: record_signature + patient_name_signed → signed_at set.
        $this->actingAs($admin)->patch("/consent-forms/consents/{$consent->id}", [
            'patient_id' => $patient->id,
            'consent_template_id' => $template->id,
            'patient_name_signed' => 'Consent Patient',
            'witnessed_by' => 'Nurse Zahra',
            'record_signature' => true,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $consent->refresh();
        $this->assertNotNull($consent->signed_at);
        $this->assertSame('Nurse Zahra', $consent->witnessed_by);

        // Index props: tabs + search + type-ahead.
        $page = $this->actingAs($admin)
            ->get('/consent-forms?consent_search=Consent&patient_search=Cons&patient_id='.$patient->id)
            ->assertOk()->viewData('page');
        $this->assertSame('consent-forms/index', $page['component']);
        $this->assertCount(1, $page['props']['templates']['data']);
        $this->assertCount(1, $page['props']['consents']['data']);
        $this->assertNotNull($page['props']['consents']['data'][0]['signed_at']);
        $this->assertSame('Consent Patient', $page['props']['consents']['data'][0]['patient']['full_name']);
        $this->assertSame('Consent Patient', $page['props']['patients'][0]['full_name']);
        // Inactive templates are excluded from the create-form dropdown.
        $this->assertCount(0, $page['props']['activeTemplates']);

        // Search that matches nothing.
        $none = $this->actingAs($admin)->get('/consent-forms?consent_search=Nobody')->viewData('page');
        $this->assertCount(0, $none['props']['consents']['data']);

        // Deletes.
        $this->actingAs($admin)->delete("/consent-forms/consents/{$consent->id}")->assertRedirect();
        $this->assertDatabaseMissing('patient_consents', ['id' => $consent->id]);
        $this->actingAs($admin)->delete("/consent-forms/templates/{$template->id}")->assertRedirect();
        $this->assertDatabaseMissing('consent_templates', ['id' => $template->id]);
    }

    // ── Supply inventory ───────────────────────────────────────

    public function test_supply_item_crud_and_stock_movements(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/supply-inventory/items', [
            'name' => 'Latex Gloves',
            'category' => 'disposable',
            'unit' => 'box',
            'min_stock_level' => 5,
            'current_stock' => 10,
            'unit_cost' => 3.5,
            'supplier' => 'MedSupplies Co',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $item = SupplyItem::firstOrFail();
        $this->assertSame(10, $item->current_stock);
        $this->assertTrue($item->is_active);

        // Stock in: +5 at 4.00 → 15 on hand, "in" transaction with total 20.
        $this->actingAs($admin)->post("/supply-inventory/items/{$item->id}/stock-in", [
            'quantity' => 5,
            'unit_cost' => 4,
            'notes' => 'Restock July',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $item->refresh();
        $this->assertSame(15, $item->current_stock);
        $this->assertDatabaseHas('supply_transactions', [
            'supply_item_id' => $item->id,
            'transaction_type' => 'in',
            'quantity' => 5,
            'unit_cost' => 4,
            'total_cost' => 20,
            'created_by' => $admin->id,
        ]);

        // Stock out: −3 → 12 on hand, "out" transaction at the item's unit cost.
        $this->actingAs($admin)->post("/supply-inventory/items/{$item->id}/stock-out", [
            'quantity' => 3,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $item->refresh();
        $this->assertSame(12, $item->current_stock);
        $this->assertDatabaseHas('supply_transactions', [
            'supply_item_id' => $item->id,
            'transaction_type' => 'out',
            'quantity' => 3,
        ]);

        // Cannot remove more than available.
        $this->actingAs($admin)->post("/supply-inventory/items/{$item->id}/stock-out", [
            'quantity' => 999,
        ])->assertSessionHasErrors('quantity');
        $this->assertSame(12, $item->fresh()->current_stock);

        // Index props: low-stock banner + transactions tab.
        SupplyItem::create(['name' => 'Anesthetic Vials', 'unit' => 'vial', 'min_stock_level' => 10, 'current_stock' => 2, 'unit_cost' => 12, 'is_active' => true]);
        $page = $this->actingAs($admin)->get('/supply-inventory')->assertOk()->viewData('page');
        $this->assertSame('supply-inventory/index', $page['component']);
        $this->assertSame(1, $page['props']['lowStockCount']);
        $this->assertCount(2, $page['props']['items']['data']);
        $this->assertCount(2, $page['props']['transactions']['data']);
        $this->assertSame('Latex Gloves', $page['props']['transactions']['data'][0]['item']['name']);

        // Low-stock filter.
        $low = $this->actingAs($admin)->get('/supply-inventory?low_stock=1')->viewData('page');
        $this->assertCount(1, $low['props']['items']['data']);
        $this->assertSame('Anesthetic Vials', $low['props']['items']['data'][0]['name']);

        // Update + delete (transactions cascade).
        $this->actingAs($admin)->patch("/supply-inventory/items/{$item->id}", [
            'name' => 'Nitrile Gloves',
            'unit' => 'box',
            'min_stock_level' => 4,
            'current_stock' => 12,
            'unit_cost' => 5,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('Nitrile Gloves', $item->fresh()->name);

        $this->actingAs($admin)->delete("/supply-inventory/items/{$item->id}")->assertRedirect();
        $this->assertDatabaseMissing('supply_items', ['id' => $item->id]);
        $this->assertDatabaseMissing('supply_transactions', ['supply_item_id' => $item->id]);
    }

    // ── Services ───────────────────────────────────────────────

    public function test_service_crud(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/services', [
            'code' => 'SVC-T1',
            'name' => 'Test Whitening',
            'description' => 'In-office whitening',
            'base_price' => 2500,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $service = Service::where('code', 'SVC-T1')->firstOrFail();
        $this->assertTrue((bool) $service->is_active);

        // Duplicate code rejected.
        $this->actingAs($admin)->post('/services', [
            'code' => 'SVC-T1', 'name' => 'Dup', 'base_price' => 1,
        ])->assertSessionHasErrors('code');

        // Update (same code allowed for itself).
        $this->actingAs($admin)->patch("/services/{$service->id}", [
            'code' => 'SVC-T1',
            'name' => 'Test Whitening Plus',
            'base_price' => 3000,
            'is_active' => false,
        ])->assertRedirect()->assertSessionHasNoErrors();
        $service->refresh();
        $this->assertSame('Test Whitening Plus', $service->name);
        $this->assertSame(3000.0, (float) $service->base_price);
        $this->assertFalse((bool) $service->is_active);

        // Index search by code.
        $page = $this->actingAs($admin)->get('/services?search=SVC-T1')->assertOk()->viewData('page');
        $this->assertSame('services/index', $page['component']);
        $this->assertCount(1, $page['props']['services']['data']);
        $this->assertSame('Test Whitening Plus', $page['props']['services']['data'][0]['name']);

        $this->actingAs($admin)->delete("/services/{$service->id}")->assertRedirect();
        $this->assertDatabaseMissing('services', ['id' => $service->id]);
    }

    // ── Follow-ups ─────────────────────────────────────────────

    public function test_follow_up_crud_and_patient_show_prop(): void
    {
        $admin = $this->admin();
        $doctor = $this->doctor();
        $patient = $this->patient(['full_name' => 'FollowUp Patient']);

        // Create — date defaults to today (DCMIS behavior).
        $this->actingAs($admin)->post("/patients/{$patient->id}/follow-ups", [
            'follow_up_time' => '10:30',
            'doctor_id' => $doctor->id,
            'status' => 'scheduled',
            'notes' => 'Check healing',
            'treatment_progress' => 'Crown placed',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $followUp = FollowUp::firstOrFail();
        $this->assertSame($patient->id, $followUp->patient_id);
        $this->assertSame(now()->toDateString(), $followUp->follow_up_date->toDateString());

        // Validation.
        $this->actingAs($admin)->post("/patients/{$patient->id}/follow-ups", [
            'status' => 'bogus',
        ])->assertSessionHasErrors(['follow_up_time', 'doctor_id', 'status']);

        // Full update with explicit date.
        $this->actingAs($admin)->patch("/follow-ups/{$followUp->id}", [
            'follow_up_date' => '2026-08-01',
            'follow_up_time' => '14:00',
            'doctor_id' => $doctor->id,
            'status' => 'scheduled',
            'notes' => 'Rescheduled',
            'treatment_progress' => 'Crown placed',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $followUp->refresh();
        $this->assertSame('2026-08-01', $followUp->follow_up_date->toDateString());
        $this->assertSame('Rescheduled', $followUp->notes);

        // Quick status change.
        $this->actingAs($admin)->patch("/follow-ups/{$followUp->id}/status", ['status' => 'completed'])
            ->assertRedirect()->assertSessionHasNoErrors();
        $this->assertSame('completed', $followUp->fresh()->status);

        // Patient show exposes the follow_ups tab data (latest first).
        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $this->assertSame('patients/show', $page['component']);
        $fu = $page['props']['patient']['follow_ups'][0];
        $this->assertSame($followUp->id, $fu['id']);
        $this->assertSame('2026-08-01', $fu['follow_up_date']);
        $this->assertSame('14:00', $fu['follow_up_time']);
        $this->assertSame($doctor->name, $fu['doctor']['name']);
        $this->assertSame('completed', $fu['status']);
        $this->assertSame('Rescheduled', $fu['notes']);
        $this->assertSame('Crown placed', $fu['treatment_progress']);
        $this->assertNull($fu['appointment_id']);

        $this->actingAs($admin)->delete("/follow-ups/{$followUp->id}")->assertRedirect();
        $this->assertDatabaseMissing('follow_ups', ['id' => $followUp->id]);
    }

    // ── Permissions ────────────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions
        $patient = $this->patient();

        $this->actingAs($user)->get('/expenses')->assertForbidden();
        $this->actingAs($user)->post('/expenses', [])->assertForbidden();
        $this->actingAs($user)->get('/expenses/report')->assertForbidden();
        $this->actingAs($user)->post('/expenses/categories', [])->assertForbidden();
        $this->actingAs($user)->get('/financial-report')->assertForbidden();
        $this->actingAs($user)->get('/consent-forms')->assertForbidden();
        $this->actingAs($user)->post('/consent-forms/templates', [])->assertForbidden();
        $this->actingAs($user)->post('/consent-forms/consents', [])->assertForbidden();
        $this->actingAs($user)->get('/supply-inventory')->assertForbidden();
        $this->actingAs($user)->post('/supply-inventory/items', [])->assertForbidden();
        $this->actingAs($user)->get('/services')->assertForbidden();
        $this->actingAs($user)->post('/services', [])->assertForbidden();
        $this->actingAs($user)->post("/patients/{$patient->id}/follow-ups", [])->assertForbidden();
    }
}
