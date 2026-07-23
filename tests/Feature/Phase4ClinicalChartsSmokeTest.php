<?php

namespace Tests\Feature;

use App\Models\DentalChart;
use App\Models\OrthoRecord;
use App\Models\OrthoVisit;
use App\Models\Patient;
use App\Models\PerioChart;
use App\Models\User;
use App\Models\VisitNote;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase4ClinicalChartsSmokeTest extends TestCase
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
            'full_name' => 'Chart Patient',
            'sex' => 'M',
            'phone' => '0700444000',
            'patient_code' => 'P-CC-1',
            'patient_number' => '9101',
        ]);
    }

    // ── Dental Chart ───────────────────────────────────────────

    public function test_save_dental_tooth_and_chart_notes(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/dental-chart/tooth", [
                'tooth_number' => '16',
                'conditions' => ['caries', 'root_canal'],
                'surface_notes' => 'MO surface',
            ])
            ->assertRedirect();

        $chart = DentalChart::where('patient_id', $patient->id)->firstOrFail();
        $this->assertSame($admin->id, $chart->last_updated_by);
        $tooth = $chart->teeth()->where('tooth_number', '16')->firstOrFail();
        $this->assertSame(['caries', 'root_canal'], $tooth->conditions);
        $this->assertSame('MO surface', $tooth->surface_notes);

        // Re-saving the same tooth upserts (no duplicate row) and can clear conditions.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/dental-chart/tooth", [
                'tooth_number' => '16',
                'conditions' => ['filled'],
            ])
            ->assertRedirect();
        $this->assertSame(1, $chart->teeth()->where('tooth_number', '16')->count());
        $this->assertSame(['filled'], $tooth->refresh()->conditions);

        // Invalid condition rejected.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/dental-chart/tooth", [
                'tooth_number' => '11',
                'conditions' => ['not_a_condition'],
            ])
            ->assertSessionHasErrors('conditions.0');

        // Chart-level notes.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/dental-chart/notes", ['notes' => 'General oral hygiene poor.'])
            ->assertRedirect();
        $this->assertSame('General oral hygiene poor.', $chart->refresh()->notes);

        // Profile props expose the chart as a tooth_number-keyed map.
        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $dental = $page['props']['patient']['dental_chart'];
        $this->assertSame($chart->id, $dental['id']);
        $this->assertSame('General oral hygiene poor.', $dental['notes']);
        // teeth serializes as a JSON object keyed by tooth number.
        $teeth = (array) $dental['teeth'];
        $this->assertSame(['filled'], $teeth['16']['conditions']);
    }

    public function test_patient_without_chart_gets_empty_dental_shape(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $dental = $page['props']['patient']['dental_chart'];
        $this->assertNull($dental['id']);
        $this->assertNull($dental['notes']);
        $this->assertEmpty((array) $dental['teeth']);
    }

    // ── Visit Notes ────────────────────────────────────────────

    public function test_visit_note_crud_and_props(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();
        $doctor = $this->doctor();

        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/visit-notes", [
                'doctor_id' => $doctor->id,
                'chief_complaint' => 'Severe pain UL region',
                'clinical_findings' => 'Deep caries #26',
                'procedures_performed' => 'Emergency pulpotomy',
                'anesthesia_type' => 'Lidocaine 2%',
                'anesthesia_dose' => '1.8ml',
                'anesthesia_teeth' => '26',
                'patient_instructions' => 'Soft diet',
                'next_visit_plan' => 'RCT continuation',
                'notes' => 'Tolerated well',
            ])
            ->assertRedirect();

        $note = VisitNote::where('patient_id', $patient->id)->firstOrFail();
        $this->assertSame('Severe pain UL region', $note->chief_complaint);
        $this->assertSame($doctor->id, $note->doctor_id);

        // Update.
        $this->actingAs($admin)
            ->patch("/visit-notes/{$note->id}", [
                'doctor_id' => $doctor->id,
                'chief_complaint' => 'Updated complaint',
            ])
            ->assertRedirect();
        $note->refresh();
        $this->assertSame('Updated complaint', $note->chief_complaint);
        // Absent nullable fields are cleared (Livewire always sent all fields).
        $this->assertNull($note->clinical_findings);

        // Bad linkage rejected.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/visit-notes", ['appointment_id' => 999999])
            ->assertSessionHasErrors('appointment_id');

        // Props: latest first, with doctor_name.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/visit-notes", ['chief_complaint' => 'Second note'])
            ->assertRedirect();
        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $notes = $page['props']['patient']['visit_notes'];
        $this->assertCount(2, $notes);
        $this->assertSame('Second note', $notes[0]['chief_complaint']);
        $this->assertSame($doctor->name, $notes[1]['doctor_name']);

        // Delete.
        $this->actingAs($admin)->delete("/visit-notes/{$note->id}")->assertRedirect();
        $this->assertDatabaseMissing('visit_notes', ['id' => $note->id]);
    }

    // ── Orthodontics ───────────────────────────────────────────

    public function test_ortho_record_and_visit_lifecycle(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();
        $doctor = $this->doctor();

        // Freeze at midnight so progress_percentage (which uses now()) is exact.
        $this->travelTo(now()->startOfDay());

        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/ortho-records", [
                'doctor_id' => $doctor->id,
                'bracket_type' => 'Ceramic',
                'start_date' => now()->subDays(10)->toDateString(),
                'estimated_end_date' => now()->addDays(10)->toDateString(),
                'total_fee' => 1000,
                'paid_amount' => 400,
                'status' => 'active',
                'notes' => 'Class II div 1',
            ])
            ->assertRedirect();

        $record = OrthoRecord::where('patient_id', $patient->id)->firstOrFail();
        $this->assertSame(600.0, $record->remaining_amount);
        $this->assertSame(50, $record->progress_percentage);

        // end_date before start_date rejected.
        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/ortho-records", [
                'start_date' => now()->toDateString(),
                'estimated_end_date' => now()->subDay()->toDateString(),
                'total_fee' => 100,
                'paid_amount' => 0,
                'status' => 'active',
            ])
            ->assertSessionHasErrors('estimated_end_date');

        // Log a visit.
        $this->actingAs($admin)
            ->post("/ortho-records/{$record->id}/visits", [
                'visit_date' => now()->toDateString(),
                'upper_wire' => '016 NiTi',
                'lower_wire' => '014 NiTi',
                'teeth_adjusted' => '13-23',
                'next_interval_weeks' => 4,
                'doctor_notes' => 'Good progress',
            ])
            ->assertRedirect();

        $visit = OrthoVisit::where('ortho_record_id', $record->id)->firstOrFail();
        $this->assertSame($admin->id, $visit->created_by);

        // Interval bounds enforced.
        $this->actingAs($admin)
            ->post("/ortho-records/{$record->id}/visits", [
                'visit_date' => now()->toDateString(),
                'next_interval_weeks' => 60,
            ])
            ->assertSessionHasErrors('next_interval_weeks');

        // Update record and visit.
        $this->actingAs($admin)
            ->patch("/ortho-records/{$record->id}", [
                'doctor_id' => $doctor->id,
                'total_fee' => 1000,
                'paid_amount' => 1000,
                'status' => 'completed',
            ])
            ->assertRedirect();
        $record->refresh();
        $this->assertSame('completed', $record->status);
        $this->assertSame(0.0, $record->remaining_amount);

        $this->actingAs($admin)
            ->patch("/ortho-visits/{$visit->id}", [
                'visit_date' => now()->toDateString(),
                'upper_wire' => '018 SS',
            ])
            ->assertRedirect();
        $this->assertSame('018 SS', $visit->refresh()->upper_wire);

        // Props: record with nested visits + accessors.
        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $records = $page['props']['patient']['ortho_records'];
        $this->assertCount(1, $records);
        $this->assertSame(0.0, $records[0]['remaining_amount']);
        $this->assertSame($doctor->name, $records[0]['doctor']['name']);
        $this->assertCount(1, $records[0]['visits']);
        $this->assertSame('018 SS', $records[0]['visits'][0]['upper_wire']);

        // Deleting the record cascades its visits.
        $this->actingAs($admin)->delete("/ortho-records/{$record->id}")->assertRedirect();
        $this->assertDatabaseMissing('ortho_records', ['id' => $record->id]);
        $this->assertDatabaseMissing('ortho_visits', ['id' => $visit->id]);
    }

    // ── Perio Charts ───────────────────────────────────────────

    public function test_perio_chart_create_save_tooth_and_show_json(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();
        $doctor = $this->doctor();

        $this->actingAs($admin)
            ->post("/patients/{$patient->id}/perio-charts", [
                'chart_date' => now()->toDateString(),
                'doctor_id' => $doctor->id,
                'notes' => 'Baseline charting',
            ])
            ->assertRedirect();

        $chart = PerioChart::where('patient_id', $patient->id)->firstOrFail();

        // Save one tooth — values are sanitised (3 slots, mobility clamped 0-3).
        $this->actingAs($admin)
            ->post("/perio-charts/{$chart->id}/tooth", [
                'tooth_number' => '16',
                'pocket_depths_buccal' => [3, 4, 5],
                'pocket_depths_lingual' => [2, 3, 4],
                'bleeding_buccal' => [true, false, true],
                'bleeding_lingual' => [false, false, false],
                'recession_buccal' => [1, 0, 2],
                'recession_lingual' => [0, 0, 0],
                'mobility' => 9, // clamped to 3
                'furcation' => 2,
            ])
            ->assertRedirect();

        $tooth = $chart->teeth()->where('tooth_number', '16')->firstOrFail();
        $this->assertSame([3, 4, 5], $tooth->pocket_depths_buccal);
        $this->assertSame(3, $tooth->mobility);
        $this->assertSame(5, $tooth->maxPocketDepth());

        // Show endpoint returns the JSON teeth contract.
        $json = $this->actingAs($admin)
            ->get("/patients/{$patient->id}/perio-charts/{$chart->id}")
            ->assertOk()
            ->json();
        $this->assertSame($chart->id, $json['id']);
        $this->assertSame('Baseline charting', $json['notes']);
        $this->assertSame([3, 4, 5], $json['teeth']['16']['pocket_depths_buccal']);
        $this->assertSame([true, false, true], $json['teeth']['16']['bleeding_buccal']);
        $this->assertSame(3, $json['teeth']['16']['mobility']);
        $this->assertSame(2, $json['teeth']['16']['furcation']);

        // A chart belonging to another patient 404s (scoped binding).
        $other = Patient::create([
            'full_name' => 'Other Patient',
            'sex' => 'F',
            'patient_code' => 'P-CC-2',
            'patient_number' => '9102',
        ]);
        $this->actingAs($admin)->get("/patients/{$other->id}/perio-charts/{$chart->id}")->assertNotFound();

        // Profile props: summaries with average pocket depth (mean of 6 values = 3.5).
        $page = $this->actingAs($admin)->get("/patients/{$patient->id}")->assertOk()->viewData('page');
        $charts = $page['props']['patient']['perio_charts'];
        $this->assertCount(1, $charts);
        $this->assertSame(3.5, $charts[0]['avg_pocket_depth']);
        $this->assertSame($doctor->name, $charts[0]['doctor']['name']);
        $this->assertArrayNotHasKey('teeth', $charts[0]);

        // Delete cascades teeth.
        $this->actingAs($admin)->delete("/perio-charts/{$chart->id}")->assertRedirect();
        $this->assertDatabaseMissing('perio_charts', ['id' => $chart->id]);
        $this->assertDatabaseMissing('perio_chart_teeth', ['id' => $tooth->id]);
    }

    // ── Permissions ────────────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions
        $patient = $this->patient();

        $this->actingAs($user)->post("/patients/{$patient->id}/dental-chart/tooth", [])->assertForbidden();
        $this->actingAs($user)->post("/patients/{$patient->id}/visit-notes", [])->assertForbidden();
        $this->actingAs($user)->post("/patients/{$patient->id}/ortho-records", [])->assertForbidden();
        $this->actingAs($user)->post("/patients/{$patient->id}/perio-charts", [])->assertForbidden();

        // Route-model binding resolves before the permission middleware, so use a real chart.
        $chart = PerioChart::create(['patient_id' => $patient->id, 'chart_date' => now()->toDateString()]);
        $this->actingAs($user)->get("/patients/{$patient->id}/perio-charts/{$chart->id}")->assertForbidden();
    }
}
