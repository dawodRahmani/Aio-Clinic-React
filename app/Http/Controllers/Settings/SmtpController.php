<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SmtpController extends Controller
{
    public function edit(): Response
    {
        $setting = Setting::first();

        return Inertia::render('settings/smtp', [
            'smtp' => [
                'smtp_host' => $setting?->smtp_host,
                'smtp_port' => $setting?->smtp_port,
                'smtp_username' => $setting?->smtp_username,
                'smtp_password' => $setting?->smtp_password,
                'smtp_encryption' => $setting?->smtp_encryption,
                'smtp_from_address' => $setting?->smtp_from_address,
                'smtp_from_name' => $setting?->smtp_from_name,
                'mail_enabled' => (bool) ($setting?->mail_enabled ?? false),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'smtp_host' => 'nullable|string|max:255',
            'smtp_port' => 'nullable|integer|min:1|max:65535',
            'smtp_username' => 'nullable|string|max:255',
            'smtp_password' => 'nullable|string|max:255',
            'smtp_encryption' => 'nullable|in:tls,ssl',
            'smtp_from_address' => 'nullable|email|max:255',
            'smtp_from_name' => 'nullable|string|max:255',
            'mail_enabled' => 'boolean',
        ]);

        $setting = Setting::first() ?? new Setting;
        $setting->fill($data)->save();

        return back()->with('success', 'SMTP settings saved.');
    }
}
