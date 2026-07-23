<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Expense;
use App\Models\Patient;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Phase8AdminSmokeTest extends TestCase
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

    // ── Doctors ────────────────────────────────────────────────

    public function test_doctor_create_with_login_assigns_doctor_role(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/doctors', [
            'name' => 'Dr. Test Login',
            'email' => 'dr.login@example.com',
            'password' => 'secret6',
            'phone' => '0700123456',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $doctor = User::where('email', 'dr.login@example.com')->firstOrFail();
        $this->assertTrue($doctor->hasRole('doctor'));
        $this->assertTrue(Hash::check('secret6', $doctor->password));
        $this->assertSame('0700123456', $doctor->phone);
        $this->assertNotNull($doctor->email_verified_at);
        $this->assertTrue((bool) $doctor->is_active);
    }

    public function test_doctor_create_name_only_gets_placeholder_login(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/doctors', [
            'name' => 'داکتر بدون ایمیل',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $doctor = User::role('doctor')->where('name', 'داکتر بدون ایمیل')->firstOrFail();
        // Synthesized unique placeholder email — DCMIS convention.
        $this->assertStringEndsWith('@clinic.local', $doctor->email);
        $this->assertTrue($doctor->hasRole('doctor'));

        // Index hides the placeholder email and flags the row as no-login.
        $page = $this->actingAs($admin)->get('/doctors')->assertOk()->viewData('page');
        $this->assertSame('doctors/index', $page['component']);
        $row = collect($page['props']['doctors']['data'])->firstWhere('name', 'داکتر بدون ایمیل');
        $this->assertNull($row['email']);
        $this->assertFalse($row['has_login']);

        // A doctor with a real email is flagged as having a login.
        $this->actingAs($admin)->post('/doctors', [
            'name' => 'Dr. Real Email', 'email' => 'real@example.com',
        ])->assertRedirect();
        $search = $this->actingAs($admin)->get('/doctors?search=Real')->viewData('page');
        $this->assertCount(1, $search['props']['doctors']['data']);
        $this->assertTrue($search['props']['doctors']['data'][0]['has_login']);
        $this->assertSame('Real', $search['props']['filters']['search']);
    }

    public function test_doctor_update_and_destroy(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/doctors', ['name' => 'Dr. Update Me'])->assertRedirect();
        $doctor = User::role('doctor')->where('name', 'Dr. Update Me')->firstOrFail();
        $placeholder = $doctor->email;

        // Blank email keeps the placeholder login (DCMIS behavior).
        $this->actingAs($admin)->patch("/doctors/{$doctor->id}", [
            'name' => 'Dr. Updated',
            'phone' => '0700999888',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $doctor->refresh();
        $this->assertSame('Dr. Updated', $doctor->name);
        $this->assertSame('0700999888', $doctor->phone);
        $this->assertSame($placeholder, $doctor->email);

        // Adding an email + password upgrades the record to a real login.
        $this->actingAs($admin)->patch("/doctors/{$doctor->id}", [
            'name' => 'Dr. Updated',
            'email' => 'upgraded@example.com',
            'password' => 'newpass',
        ])->assertRedirect()->assertSessionHasNoErrors();
        $doctor->refresh();
        $this->assertSame('upgraded@example.com', $doctor->email);
        $this->assertTrue(Hash::check('newpass', $doctor->password));

        // Destroy soft-deletes so history keeps its reference.
        $this->actingAs($admin)->delete("/doctors/{$doctor->id}")->assertRedirect();
        $this->assertSoftDeleted('users', ['id' => $doctor->id]);

        // A non-doctor user 404s on the doctors endpoints.
        $plain = User::factory()->create();
        $this->actingAs($admin)->patch("/doctors/{$plain->id}", ['name' => 'X'])->assertNotFound();
        $this->actingAs($admin)->delete("/doctors/{$plain->id}")->assertNotFound();
    }

    public function test_doctor_validation_rules(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/doctors', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
        ])->assertSessionHasErrors(['name', 'email', 'password']);

        // Duplicate email rejected.
        User::factory()->create(['email' => 'taken@example.com']);
        $this->actingAs($admin)->post('/doctors', [
            'name' => 'Dr. Dup', 'email' => 'taken@example.com',
        ])->assertSessionHasErrors('email');
    }

    // ── Roles: grouped permissions + sync ──────────────────────

    public function test_roles_index_exposes_grouped_permissions(): void
    {
        $admin = $this->admin();

        $page = $this->actingAs($admin)->get('/roles')->assertOk()->viewData('page');
        $this->assertSame('roles/index', $page['component']);

        $grouped = collect($page['props']['groupedPermissions']);
        $this->assertNotEmpty($grouped);

        // Every seeded permission appears exactly once across the sections.
        $flat = $grouped->flatMap(fn ($g) => array_column($g['permissions'], 'name'));
        $this->assertSame(Permission::count(), $flat->count());
        $this->assertSame(Permission::count(), $flat->unique()->count());

        // Section = substring before the first dot; multi-dot names keep the
        // remainder in "action".
        $patientGroup = $grouped->firstWhere('section', 'patient');
        $this->assertNotNull($patientGroup);
        $files = collect($patientGroup['permissions'])->firstWhere('name', 'patient.files.view');
        $this->assertSame('files.view', $files['action']);

        // Flat list kept for the existing frontend.
        $this->assertSame(Permission::count(), count($page['props']['allPermissions']));
    }

    public function test_role_permission_sync(): void
    {
        $admin = $this->admin();

        $role = Role::create(['name' => 'phase8_test_role', 'guard_name' => 'web']);
        $ids = Permission::whereIn('name', ['patient.view', 'patient.create', 'dashboard.view'])
            ->pluck('id')->all();

        $this->actingAs($admin)->patch("/roles/{$role->id}/permissions", [
            'permissions' => $ids,
        ])->assertRedirect()->assertSessionHasNoErrors();

        $role->refresh();
        $this->assertEqualsCanonicalizing(
            ['patient.view', 'patient.create', 'dashboard.view'],
            $role->permissions->pluck('name')->all(),
        );

        // Re-sync narrows the set (true sync, not attach).
        $this->actingAs($admin)->patch("/roles/{$role->id}/permissions", [
            'permissions' => [Permission::findByName('dashboard.view')->id],
        ])->assertRedirect();
        $this->assertSame(['dashboard.view'], $role->fresh()->permissions->pluck('name')->all());
    }

    // ── Settings: clinic + storage stats + system info ─────────

    public function test_clinic_settings_render_storage_and_system_info(): void
    {
        $admin = $this->admin();

        $page = $this->actingAs($admin)->get('/settings/clinic')->assertOk()->viewData('page');
        $this->assertSame('settings/clinic', $page['component']);

        // Clinic identity (seeded by SettingsSeeder) + calendar type.
        $this->assertArrayHasKey('clinic', $page['props']);
        $this->assertSame('shamsi', $page['props']['clinic']['calendar_type']);

        // Storage stats by bucket.
        $storage = $page['props']['storageStats'];
        foreach (['total_size', 'total_files', 'logos_size', 'logos_count', 'patient_files_size',
            'patient_files_count', 'backups_size', 'backups_count', 'storage_link_exists'] as $key) {
            $this->assertArrayHasKey($key, $storage);
        }

        // System info.
        $info = $page['props']['systemInfo'];
        $this->assertSame(PHP_VERSION, $info['php_version']);
        $this->assertSame(app()->version(), $info['laravel_version']);
        $this->assertSame('testing', $info['environment']);
        $this->assertIsBool($info['debug_mode']);
        $this->assertArrayHasKey('timezone', $info);
        $this->assertArrayHasKey('locale', $info);
    }

    public function test_clinic_settings_update_including_calendar_type(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->patch('/settings/clinic', [
            'clinic_name' => 'کلینیک آزمایشی',
            'clinic_address' => 'Kabul, Afghanistan',
            'phone_number' => '0700000000',
            'email' => 'clinic@example.com',
            'calendar_type' => 'AD',
        ])->assertRedirect()->assertSessionHasNoErrors();

        $setting = Setting::firstOrFail();
        $this->assertSame('کلینیک آزمایشی', $setting->clinic_name);
        $this->assertSame('AD', $setting->calendar_type);

        // The single name field is mirrored to the Dari column so the saved
        // name is what shows everywhere (app shell + printed documents).
        $this->assertSame('کلینیک آزمایشی', $setting->clinic_name_dari);

        // The shared prop the sidebar reads reflects the saved name, and the
        // Settings form pre-fills with it (no stale mismatch).
        $dashboard = $this->actingAs($admin)->get('/dashboard')->viewData('page')['props'];
        $this->assertSame('کلینیک آزمایشی', $dashboard['clinicName']);
        $clinicPage = $this->actingAs($admin)->get('/settings/clinic')->viewData('page')['props'];
        $this->assertSame('کلینیک آزمایشی', $clinicPage['clinic']['clinic_name']);

        // Invalid calendar type rejected.
        $this->actingAs($admin)->patch('/settings/clinic', [
            'clinic_name' => 'X',
            'calendar_type' => 'lunar',
        ])->assertSessionHasErrors('calendar_type');
    }

    // ── Dashboard ──────────────────────────────────────────────

    public function test_dashboard_renders_dcmis_stats_and_charts(): void
    {
        $admin = $this->admin();

        $patient = Patient::create([
            'full_name' => 'Dash Patient',
            'surname' => 'Tester',
            'sex' => 'M',
            'age' => 30,
            'phone' => '0700888000',
            'patient_code' => 'P-DASH-'.uniqid(),
            'patient_number' => (string) rand(10000, 99999),
        ]);

        $doctor = User::factory()->create();
        $doctor->assignRole('doctor');

        Appointment::create([
            'patient_id' => $patient->id,
            'dentist_id' => $doctor->id,
            'appointment_date' => now()->toDateString(),
            'appointment_time' => now()->setTime(10, 30),
            'status' => 'scheduled',
        ]);

        Expense::create([
            'title' => 'Dashboard rent', 'amount' => 500, 'type' => 'rent',
            'expense_date' => now()->toDateString(), 'payment_method' => 'cash',
            'status' => 'approved', 'created_by' => $admin->id,
        ]);
        Expense::create([
            'title' => 'Rejected cost', 'amount' => 999, 'type' => 'rent',
            'expense_date' => now()->toDateString(), 'payment_method' => 'cash',
            'status' => 'rejected', 'created_by' => $admin->id,
        ]);

        $page = $this->actingAs($admin)->get('/dashboard')->assertOk()->viewData('page');
        $this->assertSame('dashboard', $page['component']);

        $stats = $page['props']['stats'];

        // Existing keys preserved.
        foreach (['totalPatients', 'todayAppointments', 'todayVisits', 'unpaidVisits', 'todayIncome', 'monthIncome'] as $key) {
            $this->assertArrayHasKey($key, $stats);
        }

        // DCMIS stat set.
        $this->assertSame(1, $stats['patientsThisMonth']);
        $this->assertSame(1, $stats['activeAppointments']);
        $this->assertSame(1, $stats['appointmentsToday']);
        $this->assertSame(1, $stats['appointmentsThisWeek']);
        $this->assertSame(1, $stats['appointmentsThisMonth']);
        $this->assertSame(0.0, $stats['totalCollected']);
        $this->assertSame(0.0, $stats['totalRemaining']);
        $this->assertSame(0.0, $stats['labPaid']);
        $this->assertSame(0.0, $stats['pendingLabPayments']);
        // Rejected expenses excluded from the monthly figure.
        $this->assertSame(500.0, $stats['monthlyExpenses']);

        // Expense donut covers the rent category only.
        $chart = $page['props']['expenseChartData'];
        $this->assertCount(1, $chart['labels']);
        $this->assertSame([500.0], $chart['series']);

        // 6-month patient trend includes this month's registration.
        $trend = $page['props']['patientsTrendData'];
        $this->assertNotEmpty($trend['labels']);
        $this->assertContains(1, $trend['data']);
        // Seeded calendar is shamsi → labels use the YYYY/MM Shamsi format.
        $this->assertMatchesRegularExpression('#^\d{4}/\d{2}$#', $trend['labels'][0]);

        // Recent activity lists.
        $this->assertSame('Dash Patient', $page['props']['recentPatients'][0]['full_name']);
        $this->assertMatchesRegularExpression('#^\d{4}/\d{2}/\d{2}$#', $page['props']['recentPatients'][0]['formatted_date']);
        $this->assertSame('Dash Patient', $page['props']['recentAppointments'][0]['patient_name']);
        $this->assertSame('10:30', $page['props']['recentAppointments'][0]['time']);
        $this->assertMatchesRegularExpression('#^\d{4}/\d{2}/\d{2}$#', $page['props']['recentAppointments'][0]['formatted_date']);

        // Calendar context.
        $this->assertSame('shamsi', $page['props']['calendarType']);
        $this->assertMatchesRegularExpression('#^\d{4}/\d{2}/\d{2}$#', $page['props']['currentDate']);

        // Existing top-level props preserved.
        $this->assertArrayHasKey('todaysAppointments', $page['props']);
        $this->assertArrayHasKey('recentVisits', $page['props']);
    }

    // ── Permission gating ──────────────────────────────────────

    public function test_permissions_block_unauthorized_users(): void
    {
        $this->seed();
        $user = User::factory()->create(); // no roles/permissions

        $this->actingAs($user)->get('/doctors')->assertForbidden();
        $this->actingAs($user)->post('/doctors', [])->assertForbidden();
        $this->actingAs($user)->get('/roles')->assertForbidden();
        $this->actingAs($user)->patch('/settings/clinic', [])->assertForbidden();
        $this->actingAs($user)->post('/settings/storage-link')->assertForbidden();
    }
}
