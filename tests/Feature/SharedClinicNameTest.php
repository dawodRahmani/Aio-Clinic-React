<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SharedClinicNameTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $this->seed();
        $this->withoutVite();
        $u = User::factory()->create();
        $u->assignRole(Role::findByName('super_admin'));

        return $u;
    }

    /** The shared `clinicName` prop (used by the sidebar) prefers clinic_name_dari. */
    public function test_shared_clinic_name_prefers_dari_then_english_then_app_name(): void
    {
        $admin = $this->admin();

        // Dari name wins.
        Setting::current()->update([
            'clinic_name' => 'Better Clinic',
            'clinic_name_dari' => 'کلینیک بهتر',
        ]);
        $props = $this->actingAs($admin)->get('/dashboard')->viewData('page')['props'];
        $this->assertSame('کلینیک بهتر', $props['clinicName']);

        // No Dari → English name.
        Setting::current()->update(['clinic_name_dari' => null]);
        $props = $this->actingAs($admin)->get('/dashboard')->viewData('page')['props'];
        $this->assertSame('Better Clinic', $props['clinicName']);

        // Neither → app name fallback.
        Setting::current()->update(['clinic_name' => null]);
        $props = $this->actingAs($admin)->get('/dashboard')->viewData('page')['props'];
        $this->assertSame(config('app.name'), $props['clinicName']);
    }
}
