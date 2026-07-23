<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase2AppointmentSmokeTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $this->seed();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    private function dentist(): User
    {
        return User::role('doctor')->firstOrFail();
    }

    private function patient(): Patient
    {
        return Patient::create([
            'full_name' => 'Appt Patient',
            'sex' => 'M',
            'phone' => '0700123123',
            'patient_code' => 'P-APT-1',
            'patient_number' => '8001',
        ]);
    }

    public function test_booking_pages_render(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin)->get('/appointments')->assertOk();
        $this->actingAs($admin)->get('/appointments/calendar')->assertOk();
        $this->actingAs($admin)->get('/waiting-room')->assertOk();
        $this->actingAs($admin)->get('/appointment-reminders')->assertOk();
    }

    public function test_shared_store_creates_appointment_and_detects_slot_collision(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();
        $dentist = $this->dentist();

        $payload = [
            'patient_id' => $patient->id,
            'dentist_id' => $dentist->id,
            'appointment_date' => now()->addDay()->toDateString(),
            'appointment_time' => '10:00',
            'status' => 'scheduled',
        ];

        // The booking page, calendar, and profile tab all POST here.
        $this->actingAs($admin)->post('/appointments', $payload)->assertRedirect();
        $this->assertSame(1, Appointment::count());

        // Same dentist + date + time → slot collision.
        $this->actingAs($admin)
            ->from('/appointments')
            ->post('/appointments', $payload)
            ->assertSessionHasErrors('appointment_time');
        $this->assertSame(1, Appointment::count());
    }

    public function test_status_update(): void
    {
        $admin = $this->admin();
        $appt = Appointment::create([
            'patient_id' => $this->patient()->id,
            'dentist_id' => $this->dentist()->id,
            'appointment_date' => now()->addDay()->toDateString(),
            'appointment_time' => '11:00',
            'status' => 'scheduled',
        ]);

        $this->actingAs($admin)
            ->patch("/appointments/{$appt->id}/status", ['status' => 'completed'])
            ->assertRedirect();

        $this->assertSame('completed', $appt->fresh()->status);
    }

    public function test_reminder_count_and_header_badge_agree_and_clear_when_completed(): void
    {
        $admin = $this->admin();
        // ~2 hours ahead: always inside the 24h reminder window, whatever the
        // time of day the test runs.
        $when = now()->addHours(2);
        $appt = Appointment::create([
            'patient_id' => $this->patient()->id,
            'dentist_id' => $this->dentist()->id,
            'appointment_date' => $when->toDateString(),
            'appointment_time' => $when->format('H:i'),
            'status' => 'scheduled',
        ]);

        // Scheduled + upcoming → reminders page and the shared header badge
        // must BOTH count it (they must never disagree).
        $page = $this->actingAs($admin)->get('/appointment-reminders')->assertOk()->viewData('page');
        $this->assertSame(1, $page['props']['reminder_count']);
        $this->assertSame(1, $page['props']['upcoming_appointments_count']);

        // Finish it → both must drop to 0 (regression: a completed appointment
        // used to keep the header badge lit while the page showed nothing).
        $this->actingAs($admin)->patch("/appointments/{$appt->id}/status", ['status' => 'completed'])->assertRedirect();

        $page = $this->actingAs($admin)->get('/appointment-reminders')->assertOk()->viewData('page');
        $this->assertSame(0, $page['props']['reminder_count']);
        $this->assertSame(0, $page['props']['upcoming_appointments_count']);
    }

    public function test_walk_in_and_check_in_flow(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)
            ->post('/waiting-room/walk-in', ['patient_id' => $patient->id])
            ->assertRedirect();

        $appt = Appointment::where('patient_id', $patient->id)->firstOrFail();
        $this->assertSame('arrived', $appt->check_in_status);
        $this->assertNotNull($appt->arrived_at);

        // Advance to done → also completes the appointment.
        $this->actingAs($admin)
            ->patch("/waiting-room/{$appt->id}/status", ['check_in_status' => 'done'])
            ->assertRedirect();

        $appt->refresh();
        $this->assertSame('done', $appt->check_in_status);
        $this->assertSame('completed', $appt->status);
    }

    public function test_can_mark_absent_from_any_stage(): void
    {
        $admin = $this->admin();
        $appt = Appointment::create([
            'patient_id' => $this->patient()->id,
            'dentist_id' => $this->dentist()->id,
            'appointment_date' => today(),
            'appointment_time' => '09:00',
            'status' => 'scheduled',
            'check_in_status' => 'in_chair',
            'in_chair_at' => now(),
        ]);

        // A patient already in the chair can still be marked absent (no-show)
        // — and it records the absence on the appointment itself, not just the
        // check-in board.
        $this->actingAs($admin)
            ->patch("/waiting-room/{$appt->id}/status", ['check_in_status' => 'no_show'])
            ->assertRedirect();

        $appt->refresh();
        $this->assertSame('no_show', $appt->check_in_status);
        $this->assertSame('no_show', $appt->status);
    }

    public function test_patient_context_endpoint(): void
    {
        $admin = $this->admin();
        $patient = $this->patient();

        $this->actingAs($admin)
            ->getJson("/appointments/{$patient->id}/context")
            ->assertOk()
            ->assertJsonStructure(['id', 'full_name', 'outstanding_balance', 'active_plans_count', 'medical_alerts']);
    }
}
