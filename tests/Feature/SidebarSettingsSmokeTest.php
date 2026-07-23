<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SidebarSettingsSmokeTest extends TestCase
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

    public function test_page_renders_with_saved_preferences(): void
    {
        $admin = $this->admin();
        Setting::current()->update([
            'sidebar_preferences' => ['order' => ['patients', 'dashboard'], 'hidden' => ['visits']],
        ]);

        $page = $this->actingAs($admin)->get('/settings/sidebar')->assertOk()->viewData('page');
        $this->assertSame('settings/sidebar', $page['component']);
        $this->assertSame(['patients', 'dashboard'], $page['props']['preferences']['order']);
        $this->assertSame(['visits'], $page['props']['preferences']['hidden']);
    }

    public function test_update_persists_order_and_hidden_and_shares_them(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/sidebar', [
            'order' => ['patients', 'dashboard', 'appointments'],
            'hidden' => ['visits', 'labs'],
        ])->assertRedirect()->assertSessionHasNoErrors();

        $saved = Setting::current()->fresh()->sidebar_preferences;
        $this->assertSame(['patients', 'dashboard', 'appointments'], $saved['order']);
        $this->assertSame(['visits', 'labs'], $saved['hidden']);

        // The shared Inertia prop reflects it on the next request (the sidebar reads this).
        $page = $this->actingAs($admin)->get('/dashboard')->viewData('page');
        $this->assertSame(['visits', 'labs'], $page['props']['sidebarPreferences']['hidden']);
    }

    public function test_dashboard_and_settings_can_never_be_hidden(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/sidebar', [
            'order' => [],
            'hidden' => ['dashboard', 'settings', 'expenses'],
        ])->assertRedirect();

        $saved = Setting::current()->fresh()->sidebar_preferences;
        $this->assertSame(['expenses'], $saved['hidden']); // dashboard + settings stripped
    }

    public function test_unknown_keys_are_rejected(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/settings/sidebar', [
            'order' => ['patients', 'not_a_real_link'],
            'hidden' => ['../../etc/passwd'],
        ])->assertRedirect();

        $saved = Setting::current()->fresh()->sidebar_preferences;
        $this->assertSame(['patients'], $saved['order']);
        $this->assertSame([], $saved['hidden']);
    }

    public function test_requires_setting_edit_permission(): void
    {
        $this->seed();
        $this->withoutVite();
        $user = User::factory()->create(); // no roles

        $this->actingAs($user)->get('/settings/sidebar')->assertForbidden();
        $this->actingAs($user)->post('/settings/sidebar', ['order' => [], 'hidden' => []])->assertForbidden();
    }
}
