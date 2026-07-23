<?php

namespace Tests\Feature;

use App\Models\ClinicalTerm;
use App\Models\Drug;
use App\Models\DrugForm;
use App\Models\Patient;
use App\Models\Prescription;
use App\Models\PrescriptionTemplate;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase5PrescriptionSmokeTest extends TestCase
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
            'full_name' => 'Rx Patient',
            'surname' => 'Tester',
            'sex' => 'M',
            'age' => 30,
            'phone' => '0700555000',
            'patient_code' => 'P-RX-1',
            'patient_number' => '9201',
        ]);
    }

    private function items(): array
    {
        return [
            [
                'medicine_name' => 'Amoxicillin',
                'strength' => '500mg',
                'form' => 'Capsule',
                'dosage' => '1',
                'frequency' => 'Three times daily',
                'duration' => '7 days',
                'note' => 'After meals',
            ],
        ];
    }

    // ── Write / store ──────────────────────────────────────────

    public function test_write_page_renders_with_reference_props(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $page = $this->actingAs($admin)
            ->get("/prescription/new?patient={$patient->id}")
            ->assertOk()
            ->viewData('page');

        $props = $page['props'];
        $this->assertSame('prescriptions/write', $page['component']);
        $this->assertSame($patient->id, $props['preboundPatient']['id']);
        $this->assertSame('Rx Patient Tester', $props['preboundPatient']['name']);
        $this->assertCount(Drug::count(), $props['drugs']);          // full seeded catalog
        $this->assertCount(DrugForm::count(), $props['drugForms']);  // seeded forms
        $this->assertNotEmpty($props['clinicalTerms']['symptom']);
        $this->assertNotEmpty($props['clinicalTerms']['lab_finding']);
        $this->assertNotEmpty($props['clinicalTerms']['diagnosis']);
        $this->assertCount(2, $props['templates']);
        $this->assertSame(
            PrescriptionTemplate::where('is_default', true)->value('id'),
            $props['defaultTemplateId'],
        );
        $this->assertNotEmpty($props['frequencies']);
        $this->assertNotEmpty($props['durations']);
    }

    public function test_store_for_existing_patient_generates_rx_number_and_redirects_to_print(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();
        $template = PrescriptionTemplate::where('is_default', true)->firstOrFail();

        $response = $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'existing',
            'patient_id' => $patient->id,
            'template_id' => $template->id,
            'instructions' => 'Plenty of fluids.',
            'vitals' => ['bp' => '120/80', 'pr' => '', 'temp' => '37.0'],
            'symptoms' => ['Fever', 'Headache'],
            'lab_findings' => ['CBC: WBC high'],
            'diagnoses' => ['Acute pharyngitis'],
            'items' => $this->items(),
        ]);

        $rx = Prescription::firstOrFail();
        $response->assertRedirect(route('prescription.print', $rx));

        $this->assertSame('RX-'.str_pad($rx->id, 6, '0', STR_PAD_LEFT), $rx->prescription_number);
        $this->assertSame($patient->id, $rx->patient_id);
        $this->assertSame($admin->id, $rx->doctor_id);
        $this->assertFalse($rx->isWalkIn());
        // Empty vitals are filtered out.
        $this->assertSame(['bp' => '120/80', 'temp' => '37.0'], $rx->vitals);
        $this->assertSame(['Acute pharyngitis'], $rx->diagnoses);
        $this->assertSame(1, $rx->items()->count());
        $this->assertSame('Amoxicillin', $rx->items->first()->medicine_name);
    }

    public function test_store_walk_in_prescription(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'walk_in_name' => 'Ahmad Walker',
            'walk_in_age' => 45,
            'walk_in_sex' => 'M',
            'walk_in_phone' => '0700999888',
            'walk_in_address' => 'Kabul',
            'items' => $this->items(),
        ])->assertRedirect();

        $rx = Prescription::firstOrFail();
        $this->assertNull($rx->patient_id);
        $this->assertTrue($rx->isWalkIn());
        $this->assertSame('Ahmad Walker', $rx->person->name);
        $this->assertSame(45, $rx->person->age);
        $this->assertTrue($rx->person->is_walk_in);
    }

    public function test_store_validation_requires_items_and_mode_dependent_fields(): void
    {
        $admin = $this->admin();

        // No items.
        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'walk_in_name' => 'X',
            'items' => [],
        ])->assertSessionHasErrors('items');

        // Existing mode without a patient.
        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'existing',
            'items' => $this->items(),
        ])->assertSessionHasErrors('patient_id');

        // Walk-in without a name.
        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'items' => $this->items(),
        ])->assertSessionHasErrors('walk_in_name');

        // Per-item required fields.
        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'walk_in_name' => 'X',
            'items' => [['medicine_name' => 'Drug only']],
        ])->assertSessionHasErrors(['items.0.dosage', 'items.0.frequency', 'items.0.duration']);

        $this->assertSame(0, Prescription::count());
    }

    public function test_destroy_prescription_cascades_items(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'walk_in_name' => 'To Delete',
            'items' => $this->items(),
        ]);

        $rx = Prescription::firstOrFail();
        $this->actingAs($admin)->delete("/prescriptions/{$rx->id}")->assertRedirect();
        $this->assertDatabaseMissing('prescriptions', ['id' => $rx->id]);
        $this->assertDatabaseCount('prescription_items', 0);
    }

    public function test_patient_search_returns_json_matches(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $json = $this->actingAs($admin)
            ->get('/prescription/search-patients?q=Rx')
            ->assertOk()
            ->json();

        $this->assertCount(1, $json);
        $this->assertSame($patient->id, $json[0]['id']);
        $this->assertSame('Rx Patient', $json[0]['full_name']);
        $this->assertSame('P-RX-1', $json[0]['patient_code']);

        // Empty query → empty result.
        $this->assertSame([], $this->actingAs($admin)->get('/prescription/search-patients')->json());
    }

    // ── Print ──────────────────────────────────────────────────

    public function test_print_page_renders_clinic_blue_for_default_template(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'existing',
            'patient_id' => $patient->id,
            'template_id' => PrescriptionTemplate::where('key', 'clinic-blue')->value('id'),
            'diagnoses' => ['Test Dx'],
            'items' => $this->items(),
        ]);

        $rx = Prescription::firstOrFail();

        $response = $this->actingAs($admin)->get("/prescriptions/{$rx->id}/print")->assertOk();
        $response->assertSee($rx->prescription_number);
        $response->assertSee('Rx Patient Tester');
        $response->assertSee('Amoxicillin');
        // Default clinic-blue template is A5 → two halves on A4 landscape.
        $response->assertSee('size: A4 landscape', false);
        $response->assertSee('rx-wrapper', false);
        $response->assertSee('window.print()', false);
    }

    public function test_print_page_uses_compact_template_by_key(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'walkin',
            'walk_in_name' => 'Compact Person',
            'template_id' => PrescriptionTemplate::where('key', 'clinic-compact')->value('id'),
            'items' => $this->items(),
        ]);

        $rx = Prescription::firstOrFail();

        $response = $this->actingAs($admin)->get("/prescriptions/{$rx->id}/print")->assertOk();
        $response->assertSee('cc-wrap', false);
        // Walk-in label shown instead of a patient code.
        $response->assertSee('بیمار مراجعه‌ای');
    }

    // ── Drugs ──────────────────────────────────────────────────

    public function test_drug_crud_and_search(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescription/drugs', [
            'name' => 'Testomycin',
            'generic_name' => 'Testomycinum',
            'form' => 'Tablet',
            'strength' => '250mg',
        ])->assertRedirect();

        $drug = Drug::where('name', 'Testomycin')->firstOrFail();

        $this->actingAs($admin)->patch("/prescription/drugs/{$drug->id}", [
            'name' => 'Testomycin Forte',
            'strength' => '500mg',
        ])->assertRedirect();
        $this->assertSame('Testomycin Forte', $drug->refresh()->name);

        // Index filters by search.
        $page = $this->actingAs($admin)
            ->get('/prescription/drugs?search=Testomycin')
            ->assertOk()
            ->viewData('page');
        $this->assertSame('prescription/drugs', $page['component']);
        $this->assertCount(1, $page['props']['drugs']['data']);
        $this->assertSame('Testomycin Forte', $page['props']['drugs']['data'][0]['name']);
        $this->assertCount(DrugForm::count(), $page['props']['forms']);

        $this->actingAs($admin)->delete("/prescription/drugs/{$drug->id}")->assertRedirect();
        $this->assertDatabaseMissing('drugs', ['id' => $drug->id]);
    }

    public function test_drug_csv_import(): void
    {
        $admin = $this->admin();
        $before = Drug::count();

        $csv = "name,generic_name,form,strength\n"
            ."Importol,Importolum,Tablet,100mg\n"
            ."Csvex,,Syrup,5ml\n"
            .",skipped-no-name,,\n";

        $file = UploadedFile::fake()->createWithContent('drugs.csv', $csv);

        $this->actingAs($admin)
            ->post('/prescription/drugs/import', ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('importedCount', 2);

        $this->assertSame($before + 2, Drug::count());
        $this->assertDatabaseHas('drugs', ['name' => 'Importol', 'generic_name' => 'Importolum', 'strength' => '100mg']);
        $this->assertDatabaseHas('drugs', ['name' => 'Csvex', 'form' => 'Syrup']);

        // Missing "name" header column is rejected.
        $bad = UploadedFile::fake()->createWithContent('bad.csv', "title,form\nX,Tablet\n");
        $this->actingAs($admin)
            ->post('/prescription/drugs/import', ['file' => $bad])
            ->assertSessionHasErrors('file');
    }

    // ── Drug forms ─────────────────────────────────────────────

    public function test_drug_form_crud_and_reorder(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescription/drug-forms', [
            'name' => 'Patch',
            'name_dari' => 'پچ',
        ])->assertRedirect();

        $patch = DrugForm::where('name', 'Patch')->firstOrFail();
        $this->assertSame((int) DrugForm::max('sort_order'), $patch->sort_order);

        // Move up swaps with the neighbour above.
        $neighbor = DrugForm::where('sort_order', '<', $patch->sort_order)->orderByDesc('sort_order')->firstOrFail();
        $patchOrder = $patch->sort_order;
        $neighborOrder = $neighbor->sort_order;

        $this->actingAs($admin)
            ->post("/prescription/drug-forms/{$patch->id}/move", ['direction' => 'up'])
            ->assertRedirect();
        $this->assertSame($neighborOrder, $patch->refresh()->sort_order);
        $this->assertSame($patchOrder, $neighbor->refresh()->sort_order);

        // Move back down.
        $this->actingAs($admin)
            ->post("/prescription/drug-forms/{$patch->id}/move", ['direction' => 'down'])
            ->assertRedirect();
        $this->assertSame($patchOrder, $patch->refresh()->sort_order);

        // Moving the top item further up is a no-op.
        $top = DrugForm::orderBy('sort_order')->firstOrFail();
        $topOrder = $top->sort_order;
        $this->actingAs($admin)
            ->post("/prescription/drug-forms/{$top->id}/move", ['direction' => 'up'])
            ->assertRedirect();
        $this->assertSame($topOrder, $top->refresh()->sort_order);

        // Update + delete.
        $this->actingAs($admin)->patch("/prescription/drug-forms/{$patch->id}", [
            'name' => 'Transdermal Patch',
        ])->assertRedirect();
        $this->assertSame('Transdermal Patch', $patch->refresh()->name);

        $this->actingAs($admin)->delete("/prescription/drug-forms/{$patch->id}")->assertRedirect();
        $this->assertDatabaseMissing('drug_forms', ['id' => $patch->id]);
    }

    // ── Clinical terms ─────────────────────────────────────────

    public function test_clinical_term_crud_and_grouped_index(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/prescription/clinical-data', [
            'category' => 'symptom',
            'name' => 'Custom Symptom',
        ])->assertRedirect();

        $term = ClinicalTerm::where('name', 'Custom Symptom')->firstOrFail();
        $this->assertSame('symptom', $term->category);
        $this->assertSame(
            (int) ClinicalTerm::category('symptom')->max('sort_order'),
            $term->sort_order,
        );

        // Invalid category rejected.
        $this->actingAs($admin)->post('/prescription/clinical-data', [
            'category' => 'not-a-category',
            'name' => 'X',
        ])->assertSessionHasErrors('category');

        $this->actingAs($admin)->patch("/prescription/clinical-data/{$term->id}", [
            'name' => 'Renamed Symptom',
        ])->assertRedirect();
        $this->assertSame('Renamed Symptom', $term->refresh()->name);

        // Index groups by category.
        $page = $this->actingAs($admin)->get('/prescription/clinical-data')->assertOk()->viewData('page');
        $this->assertSame('prescription/clinical-data', $page['component']);
        $names = array_column($page['props']['terms']['symptom'], 'name');
        $this->assertContains('Renamed Symptom', $names);
        $this->assertNotEmpty($page['props']['terms']['lab_finding']);
        $this->assertNotEmpty($page['props']['terms']['diagnosis']);

        $this->actingAs($admin)->delete("/prescription/clinical-data/{$term->id}")->assertRedirect();
        $this->assertDatabaseMissing('clinical_terms', ['id' => $term->id]);
    }

    // ── Templates ──────────────────────────────────────────────

    public function test_template_duplicate_set_default_and_update(): void
    {
        $admin = $this->admin();
        $blue = PrescriptionTemplate::where('key', 'clinic-blue')->firstOrFail();
        $compact = PrescriptionTemplate::where('key', 'clinic-compact')->firstOrFail();

        // Duplicate never copies the default flag.
        $this->actingAs($admin)
            ->post("/prescription/templates/{$blue->id}/duplicate")
            ->assertRedirect();

        $copy = PrescriptionTemplate::where('label', $blue->label.' (copy)')->firstOrFail();
        $this->assertFalse($copy->is_default);
        $this->assertStringStartsWith('clinic-blue-copy-', $copy->key);
        $this->assertSame($blue->accent_color, $copy->accent_color);

        // Single default flag.
        $this->actingAs($admin)
            ->post("/prescription/templates/{$compact->id}/set-default")
            ->assertRedirect();
        $this->assertTrue($compact->refresh()->is_default);
        $this->assertFalse($blue->refresh()->is_default);
        $this->assertSame(1, PrescriptionTemplate::where('is_default', true)->count());

        // Designer update.
        $this->actingAs($admin)->post("/prescription/templates/{$copy->id}", [
            'label' => 'My Custom Paper',
            'paper_size' => 'A4',
            'show_default_header' => true,
            'show_default_footer' => true,
            'logo_position' => 'left',
            'header_text' => 'هوالشافی',
            'clinic_name' => 'کلینیک آیو',
            'doctor_name' => 'داکتر تست',
            'specialty_lines' => ['جراح دندان', ''],
            'phones' => [
                ['number' => '0700123456', 'type' => 'whatsapp'],
                ['number' => '', 'type' => 'phone'],
            ],
            'address' => 'کابل، افغانستان',
            'footer_note' => 'این نسخه فقط برای یک بار اعتبار دارد',
            'signature_label' => 'امضاء داکتر:',
            'accent_color' => '#0f766e',
            'accent_light' => '#14b8a6',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $copy->refresh();
        $this->assertSame('My Custom Paper', $copy->label);
        $this->assertSame('A4', $copy->paper_size);
        // Empty specialty lines / phone rows are dropped.
        $this->assertSame(['جراح دندان'], $copy->specialty_lines);
        $this->assertCount(1, $copy->phones);
        $this->assertSame('0700123456', $copy->phones[0]['number']);

        // Default template cannot be deleted; non-default can.
        $this->actingAs($admin)
            ->delete("/prescription/templates/{$compact->id}")
            ->assertSessionHasErrors('template');
        $this->actingAs($admin)->delete("/prescription/templates/{$copy->id}")->assertRedirect();
        $this->assertDatabaseMissing('prescription_templates', ['id' => $copy->id]);

        // Store creates a blank designer template.
        $this->actingAs($admin)->post('/prescription/templates')->assertRedirect();
        $this->assertDatabaseHas('prescription_templates', ['label' => 'New template']);

        // Index page renders with the designer props.
        $page = $this->actingAs($admin)->get('/prescription/templates')->assertOk()->viewData('page');
        $this->assertSame('prescription/templates', $page['component']);
        $this->assertSame(['A4', 'A5'], $page['props']['paperSizes']);
    }

    // ── Patient profile tab ────────────────────────────────────

    public function test_patient_show_exposes_prescriptions_latest_first(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'existing',
            'patient_id' => $patient->id,
            'diagnoses' => ['First Dx'],
            'items' => $this->items(),
        ]);
        $this->actingAs($admin)->post('/prescriptions', [
            'mode' => 'existing',
            'patient_id' => $patient->id,
            'instructions' => 'Second advice',
            'items' => [
                $this->items()[0],
                ['medicine_name' => 'Paracetamol', 'dosage' => '1', 'frequency' => 'Twice daily', 'duration' => '3 days'],
            ],
        ]);

        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $prescriptions = $page['props']['patient']['prescriptions'];

        $this->assertCount(2, $prescriptions);
        // Latest first.
        $this->assertSame('Second advice', $prescriptions[0]['instructions']);
        $this->assertSame(2, $prescriptions[0]['items_count']);
        $this->assertSame($admin->name, $prescriptions[0]['doctor_name']);
        $this->assertSame(['First Dx'], $prescriptions[1]['diagnoses']);
        $this->assertSame(1, $prescriptions[1]['items_count']);
        $this->assertMatchesRegularExpression('/^RX-\d{6}$/', $prescriptions[0]['prescription_number']);
    }

    // ── Permissions ────────────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions
        $template = PrescriptionTemplate::firstOrFail();

        $this->actingAs($user)->get('/prescription/new')->assertForbidden();
        $this->actingAs($user)->post('/prescriptions', [])->assertForbidden();
        $this->actingAs($user)->get('/prescription/drugs')->assertForbidden();
        $this->actingAs($user)->post('/prescription/drugs', [])->assertForbidden();
        $this->actingAs($user)->post('/prescription/drugs/import', [])->assertForbidden();
        $this->actingAs($user)->get('/prescription/drug-forms')->assertForbidden();
        $this->actingAs($user)->get('/prescription/clinical-data')->assertForbidden();
        $this->actingAs($user)->get('/prescription/templates')->assertForbidden();
        $this->actingAs($user)->post("/prescription/templates/{$template->id}/set-default")->assertForbidden();
    }
}
