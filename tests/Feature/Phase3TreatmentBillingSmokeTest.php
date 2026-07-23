<?php

namespace Tests\Feature;

use App\Models\LedgerEntry;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\Payment_item;
use App\Models\Service;
use App\Models\Treatement_plan;
use App\Models\Treatement_plan_item;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase3TreatmentBillingSmokeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // The React pages for this phase are built in the frontend phase; the
        // Vite manifest doesn't contain them yet, so fake Vite when rendering.
        $this->withoutVite();
    }

    private function admin(): User
    {
        $this->seed();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    private function doctor(): User
    {
        return User::role('doctor')->firstOrFail();
    }

    private function patient(): Patient
    {
        return Patient::create([
            'full_name' => 'Plan Patient',
            'sex' => 'M',
            'phone' => '0700555000',
            'patient_code' => 'P-TP-1',
            'patient_number' => '9001',
        ]);
    }

    /** Create a plan through the endpoint and return [plan, payment]. */
    private function makePlan(User $admin, Patient $patient): array
    {
        $services = Service::where('is_active', true)->orderBy('id')->take(2)->get();

        $payload = [
            'start_date' => now()->toDateString(),
            'end_date' => now()->addMonth()->toDateString(),
            'doctor_id' => $this->doctor()->id,
            'status' => 'pending',
            'description' => 'Full mouth rehabilitation plan.',
            'items' => [
                ['service_id' => $services[0]->id, 'quadrant' => 'Q1', 'tooth_number' => '6', 'quantity' => 1, 'note' => ''],
                ['service_id' => $services[1]->id, 'quadrant' => 'Q3', 'tooth_number' => 'A', 'quantity' => 1, 'note' => 'primary tooth'],
            ],
            'general_services' => [
                ['service_id' => $services[0]->id, 'quantity' => 1, 'note' => 'external lab work'],
            ],
        ];

        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/treatment-plans", $payload)
            ->assertRedirect();

        $plan = Treatement_plan::latest('id')->firstOrFail();

        return [$plan, $plan->payment];
    }

    public function test_create_page_renders(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)->get("/patients/{$patient->id}/treatment-plans/create")->assertOk();
    }

    public function test_store_creates_items_and_auto_creates_payment(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [$plan, $payment] = $this->makePlan($admin, $patient);

        $this->assertSame(3, $plan->treatement_plan_items()->count());
        $this->assertSame(1, $plan->treatement_plan_items()->where('is_general_service', true)->count());

        $expectedTotal = (float) $plan->treatement_plan_items()->sum('final_price');
        $this->assertNotNull($payment);
        $this->assertSame($expectedTotal, (float) $payment->total_amount);
        $this->assertSame($expectedTotal, (float) $payment->original_amount);
        $this->assertSame($expectedTotal, (float) $payment->remaining_amount);
        $this->assertSame(0.0, (float) $payment->paid_amount);
        $this->assertSame('pending', $payment->status);

        // Items snapshot the service base_price into services_price/final_price.
        $item = $plan->treatement_plan_items()->where('quadrant', 'Q1')->first();
        $this->assertSame((float) $item->service->base_price, (float) $item->services_price);
        $this->assertSame((float) $item->services_price, (float) $item->final_price);
    }

    public function test_validation_rejects_bad_payloads(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)
            ->from("/patients/{$patient->id}/treatment-plans/create")
            ->post("/patients/{$patient->id}/treatment-plans", [
                'start_date' => now()->toDateString(),
                'end_date' => now()->subDay()->toDateString(), // before start
                'status' => 'pending',
                'description' => 'short', // < 10 chars
            ])
            ->assertSessionHasErrors(['end_date', 'doctor_id', 'description']);
    }

    public function test_pay_records_installment_and_guards_overpayment(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [, $payment] = $this->makePlan($admin, $patient);
        $total = (float) $payment->total_amount;

        // Persian digits are normalized ("۲۰" → 20).
        $this->actingAs($admin)->post("/payments/{$payment->id}/pay", ['amount' => '۲۰'])->assertRedirect();

        $payment->refresh();
        $this->assertSame(20.0, (float) $payment->paid_amount);
        $this->assertSame($total - 20, (float) $payment->remaining_amount);
        $this->assertSame('partial', $payment->status);
        $this->assertSame(1, Payment_item::where('payment_id', $payment->id)->count());
        $this->assertSame(20.0, (float) Payment_item::where('payment_id', $payment->id)->first()->amount);

        // The installment is logged to the accounting ledger as income.
        $this->assertSame(1, LedgerEntry::where('type', 'income')->where('direction', 'in')->count());
        $this->assertSame(20.0, (float) LedgerEntry::where('type', 'income')->sum('amount'));

        // Overpayment is rejected and changes nothing — no stray ledger entry.
        $this->actingAs($admin)
            ->post("/payments/{$payment->id}/pay", ['amount' => $total])
            ->assertSessionHasErrors('amount');
        $this->assertSame(20.0, (float) $payment->refresh()->paid_amount);
        $this->assertSame(1, LedgerEntry::where('type', 'income')->count());

        // Paying the exact remaining completes the payment and logs a 2nd entry.
        $this->actingAs($admin)->post("/payments/{$payment->id}/pay", ['amount' => $total - 20])->assertRedirect();
        $payment->refresh();
        $this->assertSame('completed', $payment->status);
        $this->assertSame(0.0, (float) $payment->remaining_amount);

        // Ledger income now equals everything taken from the patient.
        $this->assertSame(2, LedgerEntry::where('type', 'income')->count());
        $this->assertSame($total, (float) LedgerEntry::where('type', 'income')->sum('amount'));
    }

    public function test_discount_semantics_match_dcmis(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [, $payment] = $this->makePlan($admin, $patient);
        $original = (float) $payment->total_amount; // 20 + 50 + 20 = 90 (seeded prices)

        $this->actingAs($admin)->post("/payments/{$payment->id}/pay", ['amount' => 10])->assertRedirect();

        // 10% + flat 5 → total discount = 5 + 10% of original.
        $this->actingAs($admin)
            ->post("/payments/{$payment->id}/discount", [
                'discount_percentage' => '10',
                'discount_amount' => '5',
            ])
            ->assertRedirect();

        $payment->refresh();
        $expectedDiscount = 5 + ($original * 0.10);
        $expectedTotal = max($original - $expectedDiscount, 0);

        $this->assertSame($original, (float) $payment->original_amount);
        $this->assertSame(10.0, (float) $payment->discount_percentage);
        $this->assertSame($expectedDiscount, (float) $payment->discount_amount); // stores the TOTAL discount
        $this->assertSame($expectedTotal, (float) $payment->total_amount);
        $this->assertSame(max($expectedTotal - 10, 0), (float) $payment->remaining_amount); // paid preserved
        $this->assertSame('partial', $payment->status);
    }

    public function test_update_rewrites_items_and_recalculates_payment_preserving_paid(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [$plan, $payment] = $this->makePlan($admin, $patient);
        $this->actingAs($admin)->post("/payments/{$payment->id}/pay", ['amount' => 15])->assertRedirect();

        $service = Service::where('is_active', true)->orderBy('id')->first();
        $generalItem = $plan->treatement_plan_items()->where('is_general_service', true)->first();

        $this->actingAs($admin)
            ->patch("/treatment-plans/{$plan->id}", [
                'start_date' => now()->toDateString(),
                'end_date' => now()->addMonths(2)->toDateString(),
                'doctor_id' => $this->doctor()->id,
                'status' => 'in_progress',
                'description' => 'Updated plan',
                // Only one tooth item remains.
                'items' => [
                    ['service_id' => $service->id, 'quadrant' => 'Q2', 'tooth_number' => '4', 'quantity' => 1, 'note' => ''],
                ],
                // Keep the existing general service (by id).
                'general_services' => [
                    ['id' => $generalItem->id, 'service_id' => $generalItem->service_id, 'quantity' => 1, 'note' => 'kept'],
                ],
            ])
            ->assertRedirect(route('patients.show', $patient->id));

        $plan->refresh();
        $payment->refresh();

        $this->assertSame('in_progress', $plan->status);
        $this->assertSame(2, $plan->treatement_plan_items()->count());
        $this->assertSame('kept', $plan->treatement_plan_items()->where('is_general_service', true)->first()->note);

        // Payment recalculated from the new items total; paid_amount preserved.
        $newTotal = (float) $plan->treatement_plan_items()->sum('final_price');
        $this->assertSame($newTotal, (float) $payment->total_amount);
        $this->assertSame($newTotal, (float) $payment->original_amount);
        $this->assertSame(15.0, (float) $payment->paid_amount);
        $this->assertSame(max($newTotal - 15, 0), (float) $payment->remaining_amount);
    }

    public function test_show_viewer_and_patient_profile_props(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [$plan] = $this->makePlan($admin, $patient);

        $this->actingAs($admin)
            ->get("/patients/{$patient->id}/treatment-show/{$plan->id}")
            ->assertOk();

        // A plan belonging to another patient 404s.
        $other = Patient::create([
            'full_name' => 'Other Patient',
            'sex' => 'F',
            'patient_code' => 'P-TP-2',
            'patient_number' => '9002',
        ]);
        $this->actingAs($admin)->get("/patients/{$other->id}/treatment-show/{$plan->id}")->assertNotFound();

        // Patient profile passes treatment_plans + payments props.
        $response = $this->actingAs($admin)->get("/patients/{$patient->id}");
        $response->assertOk();
        $page = $response->viewData('page');
        $this->assertCount(1, $page['props']['patient']['treatment_plans']);
        $this->assertCount(1, $page['props']['patient']['payments']);
        $this->assertSame(3, $page['props']['patient']['treatment_plans'][0]['items_count']);
        $this->assertArrayHasKey('remaining_amount', $page['props']['patient']['payments'][0]);
    }

    public function test_print_pages_render(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [$plan, $payment] = $this->makePlan($admin, $patient);

        $this->actingAs($admin)->get("/treatment-plans/{$plan->id}/print")->assertOk()->assertSee('Plan Patient');
        $this->actingAs($admin)->get("/payments/{$payment->id}/invoice")->assertOk()->assertSee('Plan Patient');
        $this->actingAs($admin)->get("/payments/{$payment->id}/thermal")->assertOk()->assertSee('Plan Patient');
    }

    public function test_destroy_soft_deletes_plan_items_payment_and_installments(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        [$plan, $payment] = $this->makePlan($admin, $patient);
        $this->actingAs($admin)->post("/payments/{$payment->id}/pay", ['amount' => 5])->assertRedirect();

        $this->actingAs($admin)->delete("/treatment-plans/{$plan->id}")->assertRedirect();

        $this->assertSoftDeleted('treatement_plans', ['id' => $plan->id]);
        $this->assertSoftDeleted('payments', ['id' => $payment->id]);
        $this->assertSame(0, Treatement_plan_item::where('treatment_plan_id', $plan->id)->count());
        $this->assertSame(0, Payment_item::where('payment_id', $payment->id)->count());
    }

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions
        $patient = $this->patient();

        $this->actingAs($user)->get("/patients/{$patient->id}/treatment-plans/create")->assertForbidden();
        $this->actingAs($user)->post("/patients/{$patient->id}/treatment-plans", [])->assertForbidden();
    }
}
