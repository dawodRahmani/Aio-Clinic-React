<?php

namespace Tests\Feature;

use App\Models\Laboratory;
use App\Models\LabOrder;
use App\Models\LabPayment;
use App\Models\LabService;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase6LabSmokeTest extends TestCase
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

    private function patient(): Patient
    {
        return Patient::create([
            'full_name' => 'Lab Patient',
            'surname' => 'Tester',
            'sex' => 'M',
            'age' => 30,
            'phone' => '0700555000',
            'patient_code' => 'P-LAB-1',
            'patient_number' => '9301',
        ]);
    }

    private function lab(array $attrs = []): Laboratory
    {
        return Laboratory::create(array_merge([
            'name' => 'Smile Dental Lab',
            'contact_person' => 'Karim',
            'phone' => '0700111222',
            'payment_terms' => 30,
            'discount_percentage' => 0,
            'is_active' => true,
        ], $attrs));
    }

    private function service(Laboratory $lab, array $attrs = []): LabService
    {
        return LabService::create(array_merge([
            'laboratory_id' => $lab->id,
            'service_name' => 'Zirconia Crown',
            'service_code' => 'ZC-1',
            'unit_price' => 1000,
            'estimated_days' => 7,
            'is_active' => true,
        ], $attrs));
    }

    /** Create an order via HTTP and return it. */
    private function makeOrder(User $admin, Laboratory $lab, LabService $service, int $quantity = 2): LabOrder
    {
        $patient = $this->patient();

        $this->actingAs($admin)->post("/laboratories/{$lab->id}/orders", [
            'patient_id' => $patient->id,
            'order_date' => '2026-07-20',
            'due_date' => '2026-07-27',
            'items' => [
                [
                    'lab_service_id' => $service->id,
                    'tooth_numbers' => '11,12',
                    'quantity' => $quantity,
                    'notes' => 'shade A2',
                ],
            ],
        ])->assertRedirect()->assertSessionHasNoErrors();

        return LabOrder::latest('id')->firstOrFail();
    }

    // ── Laboratories ───────────────────────────────────────────

    public function test_laboratory_crud_and_search(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/laboratories', [
            'name' => 'Pearl Lab',
            'contact_person' => 'Ahmad',
            'email' => 'pearl@example.com',
            'phone' => '0700123123',
            'address' => 'Kabul',
            'notes' => 'Crown specialist',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $lab = Laboratory::where('name', 'Pearl Lab')->firstOrFail();
        // DCMIS defaults applied when omitted.
        $this->assertSame(30, (int) $lab->payment_terms);
        $this->assertSame(0.0, (float) $lab->discount_percentage);
        $this->assertTrue((bool) $lab->is_active);

        $this->actingAs($admin)->patch("/laboratories/{$lab->id}", [
            'name' => 'Pearl Dental Lab',
            'payment_terms' => 45,
            'discount_percentage' => 12.5,
            'is_active' => false,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $lab->refresh();
        $this->assertSame('Pearl Dental Lab', $lab->name);
        $this->assertSame(45, (int) $lab->payment_terms);
        $this->assertSame(12.5, (float) $lab->discount_percentage);
        $this->assertFalse((bool) $lab->is_active);

        // Index filters by name.
        $this->lab(['name' => 'Other Lab']);
        $page = $this->actingAs($admin)->get('/laboratories?search=Pearl')->assertOk()->viewData('page');
        $this->assertSame('laboratories/index', $page['component']);
        $this->assertCount(1, $page['props']['labs']['data']);
        $this->assertSame('Pearl Dental Lab', $page['props']['labs']['data'][0]['name']);
        $this->assertSame(12.5, $page['props']['labs']['data'][0]['discount_percentage']);

        // Validation: name required, email must be valid.
        $this->actingAs($admin)->post('/laboratories', ['email' => 'nope'])
            ->assertSessionHasErrors(['name', 'email']);

        $this->actingAs($admin)->delete("/laboratories/{$lab->id}")->assertRedirect();
        $this->assertDatabaseMissing('laboratories', ['id' => $lab->id]);
    }

    public function test_laboratory_with_orders_cannot_be_deleted(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab);
        $this->makeOrder($admin, $lab, $service);

        $this->actingAs($admin)->delete("/laboratories/{$lab->id}")
            ->assertSessionHasErrors('laboratory');
        $this->assertDatabaseHas('laboratories', ['id' => $lab->id]);
    }

    // ── Lab services ───────────────────────────────────────────

    public function test_lab_service_crud_and_search(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();

        $this->actingAs($admin)->post("/laboratories/{$lab->id}/services", [
            'service_name' => 'PFM Crown',
            'service_code' => 'PFM-1',
            'description' => 'Porcelain fused to metal',
            'unit_price' => 800,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $service = LabService::where('service_name', 'PFM Crown')->firstOrFail();
        $this->assertSame($lab->id, $service->laboratory_id);
        $this->assertSame(7, (int) $service->estimated_days); // default
        $this->assertTrue((bool) $service->is_active);

        $this->actingAs($admin)->patch("/laboratories/{$lab->id}/services/{$service->id}", [
            'service_name' => 'PFM Crown Premium',
            'unit_price' => 950,
            'estimated_days' => 10,
            'is_active' => false,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $service->refresh();
        $this->assertSame('PFM Crown Premium', $service->service_name);
        $this->assertSame(950.0, (float) $service->unit_price);
        $this->assertSame(10, (int) $service->estimated_days);
        $this->assertFalse((bool) $service->is_active);

        // Index renders with lab context + search by code.
        $this->service($lab, ['service_name' => 'Night Guard', 'service_code' => 'NG-1']);
        $page = $this->actingAs($admin)->get("/laboratories/{$lab->id}/services?search=NG-1")->assertOk()->viewData('page');
        $this->assertSame('laboratories/services', $page['component']);
        $this->assertSame($lab->id, $page['props']['laboratory']['id']);
        $this->assertCount(1, $page['props']['services']['data']);
        $this->assertSame('Night Guard', $page['props']['services']['data'][0]['service_name']);

        // A service of another lab is not reachable through this lab (scoped binding).
        $otherLab = $this->lab(['name' => 'Other Lab']);
        $this->actingAs($admin)
            ->patch("/laboratories/{$otherLab->id}/services/{$service->id}", ['service_name' => 'X'])
            ->assertNotFound();

        $this->actingAs($admin)->delete("/laboratories/{$lab->id}/services/{$service->id}")->assertRedirect();
        $this->assertDatabaseMissing('lab_services', ['id' => $service->id]);
    }

    // ── Lab orders ─────────────────────────────────────────────

    public function test_order_create_computes_totals_with_lab_discount(): void
    {
        $admin = $this->admin();
        $lab = $this->lab(['discount_percentage' => 10]);
        $crown = $this->service($lab, ['unit_price' => 1000]);
        $veneer = $this->service($lab, ['service_name' => 'Veneer', 'service_code' => 'VN-1', 'unit_price' => 500]);
        $patient = $this->patient();

        $this->actingAs($admin)->post("/laboratories/{$lab->id}/orders", [
            'patient_id' => $patient->id,
            'order_date' => '2026-07-20',
            'due_date' => '2026-07-27',
            'notes' => 'urgent',
            'items' => [
                // Client-sent prices are ignored — the service price rules.
                ['lab_service_id' => $crown->id, 'tooth_numbers' => '11', 'quantity' => 2, 'unit_price' => 1],
                ['lab_service_id' => $veneer->id, 'tooth_numbers' => '21', 'quantity' => 1],
            ],
        ])->assertRedirect()->assertSessionHasNoErrors();

        $order = LabOrder::with('items')->firstOrFail();
        $this->assertMatchesRegularExpression('/^LO-\d{14}$/', $order->order_number);
        $this->assertSame(LabOrder::STATUS_PENDING, $order->status);
        $this->assertSame($admin->id, $order->created_by);
        $this->assertSame('2026-07-20', $order->order_date->toDateString());

        // 2×1000 + 1×500 = 2500, minus 10% lab discount = 2250.
        $this->assertSame(2500.0, (float) $order->subtotal);
        $this->assertSame(250.0, (float) $order->discount_amount);
        $this->assertSame(2250.0, (float) $order->total_amount);
        $this->assertSame(0.0, (float) $order->paid_amount);
        $this->assertSame(2250.0, (float) $order->balance_due);

        $this->assertCount(2, $order->items);
        $crownItem = $order->items->firstWhere('lab_service_id', $crown->id);
        $this->assertSame(1000.0, (float) $crownItem->unit_price);
        $this->assertSame(2000.0, (float) $crownItem->total_price);
        $this->assertSame('11', $crownItem->tooth_numbers);

        // Validation: items are required.
        $this->actingAs($admin)->post("/laboratories/{$lab->id}/orders", [
            'patient_id' => $patient->id,
            'order_date' => '2026-07-20',
            'items' => [],
        ])->assertSessionHasErrors('items');
    }

    public function test_orders_index_props_and_patient_typeahead(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab);
        $inactive = $this->service($lab, ['service_name' => 'Old Service', 'service_code' => 'OLD', 'is_active' => false]);
        $order = $this->makeOrder($admin, $lab, $service);

        $page = $this->actingAs($admin)
            ->get("/laboratories/{$lab->id}/orders?patient_search=Lab")
            ->assertOk()
            ->viewData('page');

        $this->assertSame('laboratories/orders', $page['component']);
        $this->assertSame($lab->id, $page['props']['laboratory']['id']);

        $row = $page['props']['orders']['data'][0];
        $this->assertSame($order->order_number, $row['order_number']);
        $this->assertSame('Lab Patient', $row['patient']['full_name']);
        $this->assertSame(2000.0, $row['total_amount']);
        $this->assertSame(2000.0, $row['balance_due']);
        $this->assertSame('pending', $row['status']);

        // Only active services are offered.
        $serviceIds = array_column(collect($page['props']['services'])->toArray(), 'id');
        $this->assertContains($service->id, $serviceIds);
        $this->assertNotContains($inactive->id, $serviceIds);

        // Type-ahead found the patient.
        $this->assertSame('Lab Patient', $page['props']['patients'][0]['full_name']);
        $this->assertContains('cancelled', $page['props']['statuses']);

        // Search by order number filters.
        $none = $this->actingAs($admin)->get("/laboratories/{$lab->id}/orders?search=NOPE")->viewData('page');
        $this->assertCount(0, $none['props']['orders']['data']);

        // Without typing, no patients are loaded.
        $empty = $this->actingAs($admin)->get("/laboratories/{$lab->id}/orders")->viewData('page');
        $this->assertCount(0, $empty['props']['patients']);
    }

    public function test_order_show_and_edit_pages(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab);
        $order = $this->makeOrder($admin, $lab, $service);

        $show = $this->actingAs($admin)
            ->get("/laboratories/{$lab->id}/orders/{$order->id}")
            ->assertOk()
            ->viewData('page');
        $this->assertSame('laboratories/order-show', $show['component']);
        $this->assertSame($order->order_number, $show['props']['order']['order_number']);
        $this->assertCount(1, $show['props']['order']['items']);
        $this->assertSame('Zirconia Crown', $show['props']['order']['items'][0]['service_name']);
        $this->assertEmpty($show['props']['order']['payments']);
        $this->assertSame(LabOrder::statuses(), $show['props']['statuses']);

        $edit = $this->actingAs($admin)
            ->get("/laboratories/{$lab->id}/orders/{$order->id}/edit")
            ->assertOk()
            ->viewData('page');
        $this->assertSame('laboratories/order-edit', $edit['component']);
        $this->assertSame($order->patient_id, $edit['props']['order']['patient_id']);
        $this->assertNotEmpty($edit['props']['patients']);
        $this->assertNotEmpty($edit['props']['services']);

        // An order of another lab is not reachable through this lab.
        $otherLab = $this->lab(['name' => 'Other Lab']);
        $this->actingAs($admin)->get("/laboratories/{$otherLab->id}/orders/{$order->id}")->assertNotFound();
    }

    public function test_order_update_rewrites_items_and_auto_progresses_pending(): void
    {
        $admin = $this->admin();
        $lab = $this->lab(['discount_percentage' => 10]);
        $crown = $this->service($lab, ['unit_price' => 1000]);
        $veneer = $this->service($lab, ['service_name' => 'Veneer', 'service_code' => 'VN-1', 'unit_price' => 500]);
        $order = $this->makeOrder($admin, $lab, $crown, quantity: 2); // 2000 − 10% = 1800

        // Re-submitting "pending" unchanged auto-progresses to in_progress (DCMIS).
        $this->actingAs($admin)->patch("/laboratories/{$lab->id}/orders/{$order->id}", [
            'patient_id' => $order->patient_id,
            'order_date' => '2026-07-21',
            'due_date' => '2026-07-30',
            'status' => 'pending',
            'items' => [
                ['lab_service_id' => $veneer->id, 'tooth_numbers' => '31', 'quantity' => 3],
            ],
        ])->assertRedirect(route('lab-orders.show', [$lab, $order]))->assertSessionHasNoErrors();

        $order->refresh()->load('items');
        $this->assertSame(LabOrder::STATUS_IN_PROGRESS, $order->status);
        $this->assertCount(1, $order->items); // old item rewritten
        $this->assertSame($veneer->id, $order->items[0]->lab_service_id);
        $this->assertSame(1500.0, (float) $order->subtotal);
        $this->assertSame(150.0, (float) $order->discount_amount);
        $this->assertSame(1350.0, (float) $order->total_amount);
        $this->assertSame(1350.0, (float) $order->balance_due);

        // Invalid status rejected.
        $this->actingAs($admin)->patch("/laboratories/{$lab->id}/orders/{$order->id}", [
            'patient_id' => $order->patient_id,
            'order_date' => '2026-07-21',
            'status' => 'bogus',
            'items' => [['lab_service_id' => $veneer->id, 'quantity' => 1]],
        ])->assertSessionHasErrors('status');
    }

    public function test_order_destroy_removes_children(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab);
        $order = $this->makeOrder($admin, $lab, $service);

        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", ['amount' => 100])->assertRedirect();
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/deliver")->assertRedirect();

        $this->actingAs($admin)->delete("/lab-orders/{$order->id}")->assertRedirect();
        $this->assertDatabaseMissing('lab_orders', ['id' => $order->id]);
        $this->assertDatabaseCount('lab_order_items', 0);
        $this->assertDatabaseCount('lab_payments', 0);
        $this->assertDatabaseCount('lab_invoices', 0);
        $this->assertDatabaseCount('lab_invoice_items', 0);
    }

    // ── Payments ───────────────────────────────────────────────

    public function test_payment_reduces_balance_and_auto_completes_at_zero(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab, ['unit_price' => 1000]);
        $order = $this->makeOrder($admin, $lab, $service, quantity: 2); // total 2000

        // Partial payment — model event rolls up to the order.
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", [
            'amount' => 500,
            'notes' => 'advance',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame(500.0, (float) $order->paid_amount);
        $this->assertSame(1500.0, (float) $order->balance_due);
        $this->assertSame(LabOrder::STATUS_PENDING, $order->status);

        $payment = LabPayment::firstOrFail();
        $this->assertSame($lab->id, $payment->laboratory_id);
        $this->assertSame('Cash', $payment->payment_method);
        $this->assertSame(now()->toDateString(), $payment->payment_date->toDateString());
        $this->assertSame($admin->id, $payment->created_by);

        // Overpayment is rejected against the remaining balance.
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", [
            'amount' => 1500.01,
        ])->assertSessionHasErrors('amount');

        // Paying off the balance auto-completes the order (model event).
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", [
            'amount' => 1500,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame(2000.0, (float) $order->paid_amount);
        $this->assertSame(0.0, (float) $order->balance_due);
        $this->assertSame(LabOrder::STATUS_COMPLETED, $order->status);

        // A fully paid order accepts no more payments.
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", [
            'amount' => 1,
        ])->assertSessionHasErrors('amount');
        $this->assertSame(2, LabPayment::count());
    }

    // ── Deliver + invoice ──────────────────────────────────────

    public function test_mark_delivered_generates_invoice_once(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab, ['unit_price' => 1000]);
        $order = $this->makeOrder($admin, $lab, $service, quantity: 2);

        $this->actingAs($admin)->post("/lab-orders/{$order->id}/deliver")->assertRedirect();

        $order->refresh();
        $this->assertSame(LabOrder::STATUS_DELIVERED, $order->status);
        $this->assertNotNull($order->delivery_date);

        $invoice = $order->invoices()->with('items')->firstOrFail();
        $this->assertMatchesRegularExpression('/^LI-\d{14}$/', $invoice->invoice_number);
        $this->assertSame('unpaid', $invoice->status);
        $this->assertSame(2000.0, (float) $invoice->total_amount);
        $this->assertCount(1, $invoice->items);
        $this->assertSame('Zirconia Crown', $invoice->items[0]->description);

        // Delivering again never duplicates the invoice.
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/deliver")->assertRedirect();
        $this->assertSame(1, $order->invoices()->count());
    }

    public function test_update_to_delivered_status_also_generates_invoice(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab);
        $order = $this->makeOrder($admin, $lab, $service);

        $this->actingAs($admin)->patch("/laboratories/{$lab->id}/orders/{$order->id}", [
            'patient_id' => $order->patient_id,
            'order_date' => '2026-07-20',
            'status' => 'delivered',
            'items' => [['lab_service_id' => $service->id, 'quantity' => 2]],
        ])->assertRedirect()->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame(LabOrder::STATUS_DELIVERED, $order->status);
        $this->assertSame(1, $order->invoices()->count());
    }

    // ── Print pages ────────────────────────────────────────────

    public function test_print_pages_render(): void
    {
        $admin = $this->admin();
        $lab = $this->lab();
        $service = $this->service($lab, ['unit_price' => 1000]);
        $order = $this->makeOrder($admin, $lab, $service, quantity: 2);

        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", ['amount' => 750]);
        $payment = LabPayment::firstOrFail();

        $invoice = $this->actingAs($admin)->get("/lab-payments/{$payment->id}/invoice")->assertOk();
        $invoice->assertSee('رسید پرداخت لابراتوار');
        $invoice->assertSee('Smile Dental Lab');
        $invoice->assertSee($order->order_number);
        $invoice->assertSee('Lab Patient');
        $invoice->assertSee(number_format(750, 2));
        $invoice->assertSee('window.print()', false);

        $report = $this->actingAs($admin)->get("/lab-orders/{$order->id}/payments-report")->assertOk();
        $report->assertSee('راپور پرداخت‌های سفارش');
        $report->assertSee($order->order_number);
        $report->assertSee(number_format(750, 2));   // paid
        $report->assertSee(number_format(1250, 2));  // balance
        $report->assertSee('window.print()', false);
    }

    // ── Permissions ────────────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions
        $lab = $this->lab();
        $service = $this->service($lab);
        $admin = User::factory()->create();
        $admin->assignRole(Role::findByName('super_admin'));
        $order = $this->makeOrder($admin, $lab, $service);
        $this->actingAs($admin)->post("/lab-orders/{$order->id}/payments", ['amount' => 10]);
        $payment = LabPayment::firstOrFail();

        $this->actingAs($user)->get('/laboratories')->assertForbidden();
        $this->actingAs($user)->post('/laboratories', [])->assertForbidden();
        $this->actingAs($user)->get("/laboratories/{$lab->id}/services")->assertForbidden();
        $this->actingAs($user)->get("/laboratories/{$lab->id}/orders")->assertForbidden();
        $this->actingAs($user)->post("/laboratories/{$lab->id}/orders", [])->assertForbidden();
        $this->actingAs($user)->get("/laboratories/{$lab->id}/orders/{$order->id}")->assertForbidden();
        $this->actingAs($user)->get("/laboratories/{$lab->id}/orders/{$order->id}/edit")->assertForbidden();
        $this->actingAs($user)->post("/lab-orders/{$order->id}/deliver")->assertForbidden();
        $this->actingAs($user)->delete("/lab-orders/{$order->id}")->assertForbidden();
        $this->actingAs($user)->post("/lab-orders/{$order->id}/payments", [])->assertForbidden();
        $this->actingAs($user)->get("/lab-payments/{$payment->id}/invoice")->assertForbidden();
        $this->actingAs($user)->get("/lab-orders/{$order->id}/payments-report")->assertForbidden();
    }
}
