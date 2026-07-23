<?php

namespace App\Http\Middleware;

use App\Models\Appointment;
use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $logoPath = public_path('images/logo.png');
        $logoUrl = file_exists($logoPath)
            ? asset('images/logo.png').'?v='.filemtime($logoPath)
            : null;

        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'roles' => $user ? $user->getRoleNames()->toArray() : [],
                'permissions' => $user ? $user->getAllPermissions()->pluck('name')->toArray() : [],
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'logoUrl' => $logoUrl,

            // Single source of truth for the clinic name (Settings → Clinic),
            // shown identically in the app shell and every printed document.
            'clinicName' => function () {
                $setting = Setting::current();

                return $setting->clinic_name_dari ?: ($setting->clinic_name ?: config('app.name'));
            },

            // Sidebar customization (order + hidden links) from Settings → Sidebar.
            'sidebarPreferences' => fn () => $user
                ? (Setting::current()->sidebar_preferences ?? ['order' => [], 'hidden' => []])
                : ['order' => [], 'hidden' => []],

            // Redirect flash messages (`back()->with('success'|'error', ...)`).
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],

            // Header bell: DB notifications for the authenticated user.
            'notifications' => fn () => $user ? [
                'unread_count' => $user->unreadNotifications()->count(),
                'recent' => $user->notifications()->latest()->take(5)->get()
                    ->map(fn ($n) => [
                        'id' => $n->id,
                        'data' => $n->data, // {appointment_id, message, date, time}
                        'read_at' => $n->read_at?->toISOString(),
                        'created_at' => $n->created_at?->toISOString(),
                    ])->values(),
            ] : ['unread_count' => 0, 'recent' => []],

            // Header reminders badge: non-cancelled appointments in the next 24h.
            'upcoming_appointments_count' => fn () => $user
                ? $this->upcomingAppointmentsCount()
                : 0,
        ];
    }

    /**
     * Count for the header reminders badge. Must match the /appointment-reminders
     * page exactly (see AppointmentReminderController): only *scheduled*
     * appointments in the next 24h — a completed/cancelled appointment must not
     * keep the badge lit.
     */
    private function upcomingAppointmentsCount(): int
    {
        $now = now();
        $cutoff = $now->copy()->addHours(24);

        return Appointment::where('status', 'scheduled')
            ->whereBetween('appointment_date', [$now->copy()->startOfDay(), $cutoff->copy()->endOfDay()])
            ->get(['id', 'appointment_date', 'appointment_time'])
            ->filter(function (Appointment $a) use ($now, $cutoff) {
                $dateTime = Carbon::parse(
                    $a->appointment_date->toDateString().' '.($a->appointment_time?->format('H:i:s') ?? '00:00:00')
                );

                return $dateTime->greaterThan($now) && $dateTime->lessThanOrEqualTo($cutoff);
            })
            ->count();
    }
}
