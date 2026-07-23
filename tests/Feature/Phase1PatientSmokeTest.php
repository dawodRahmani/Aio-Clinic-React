<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase1PatientSmokeTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $this->seed();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    public function test_lists_patients(): void
    {
        $this->actingAs($this->admin())
            ->get('/patients')
            ->assertOk();
    }

    public function test_creates_patient_with_auto_code_and_sections(): void
    {
        $this->actingAs($this->admin())
            ->post('/patients', [
                'full_name' => 'Test Patient',
                'sex' => 'M',
                'age' => 30,
                'phone' => '0700000000',
                'medical_conditions' => ['Diabetes', 'Asthma'],
                'habits' => ['Cigarette'],
                'pain' => ['has_pain' => '1', 'onset' => 'sudden'],
            ])
            ->assertRedirect();

        $p = Patient::where('full_name', 'Test Patient')->firstOrFail();
        $this->assertNotEmpty($p->patient_code);
        $this->assertNotEmpty($p->patient_number);
        $this->assertSame(2, $p->medicalConditions()->count());
        $this->assertSame(1, $p->habits()->count());
        $this->assertTrue((bool) $p->painHistory?->has_pain);
    }

    public function test_shows_patient_profile(): void
    {
        $admin = $this->admin();
        $p = Patient::create([
            'full_name' => 'Show Me',
            'sex' => 'F',
            'patient_code' => 'P-TEST-1',
            'patient_number' => '9001',
        ]);
        $this->actingAs($admin)
            ->get("/patients/{$p->id}")
            ->assertOk();
    }

    public function test_adds_medical_history(): void
    {
        $admin = $this->admin();
        $p = Patient::create([
            'full_name' => 'History Guy',
            'sex' => 'M',
            'patient_code' => 'P-TEST-2',
            'patient_number' => '9002',
        ]);
        $this->actingAs($admin)
            ->post("/patients/{$p->id}/medical-histories", [
                'condition' => 'Hypertension',
                'status' => 'active',
            ])
            ->assertRedirect();

        $this->assertSame(1, $p->medicalHistories()->count());
    }
}
