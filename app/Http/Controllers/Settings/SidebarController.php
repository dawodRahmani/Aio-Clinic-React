<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Settings → Sidebar: reorder or hide sidebar links. Stored globally on the
 * single settings row as {order: [...keys], hidden: [...keys]}. The list of
 * links (labels, icons, permission gating) lives in the frontend registry
 * (resources/js/components/sidebar-nav.ts); this only persists the preference.
 */
class SidebarController extends Controller
{
    /**
     * Every sidebar item key (mirrors SIDEBAR_ENTRIES in sidebar-nav.ts).
     * Used to reject unknown keys so a stale/tampered payload can't poison
     * the saved order.
     */
    private const KEYS = [
        'dashboard', 'patients', 'appointments', 'appointment_calendar', 'waiting_room',
        'visits', 'labs', 'consent_forms', 'supply_inventory', 'services',
        'new_prescription', 'drugs', 'drug_forms', 'clinical_data', 'templates',
        'accounting', 'financial_report', 'expenses',
        'employees', 'salaries', 'attendance',
        'users', 'doctors', 'roles', 'permissions', 'settings',
    ];

    public function edit(): Response
    {
        $prefs = Setting::current()->sidebar_preferences ?? [];

        return Inertia::render('settings/sidebar', [
            'preferences' => [
                'order' => $prefs['order'] ?? [],
                'hidden' => $prefs['hidden'] ?? [],
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'order' => 'array',
            'order.*' => 'string',
            'hidden' => 'array',
            'hidden.*' => 'string',
        ]);

        // Keep only recognized keys.
        $order = array_values(array_intersect($data['order'] ?? [], self::KEYS));
        $hidden = array_values(array_intersect($data['hidden'] ?? [], self::KEYS));

        // "dashboard" and "settings" are the escape hatches — never hide them,
        // or an admin could lock themselves out of the settings screen.
        $hidden = array_values(array_diff($hidden, ['dashboard', 'settings']));

        $setting = Setting::current();
        $setting->sidebar_preferences = ['order' => $order, 'hidden' => $hidden];
        $setting->save();

        return back()->with('success', 'Sidebar updated.');
    }
}
