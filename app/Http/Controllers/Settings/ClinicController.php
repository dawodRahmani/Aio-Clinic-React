<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;
use Inertia\Response;

class ClinicController extends Controller
{
    private string $logoPath;

    public function __construct()
    {
        $this->logoPath = public_path('images/logo.png');
    }

    public function edit(): Response
    {
        $setting = Setting::first();

        return Inertia::render('settings/clinic', [
            'logoUrl' => $this->currentLogoUrl(),
            // DCMIS Settings screen: clinic identity + calendar preference.
            // update() mirrors the single name field into both columns, so this
            // shows the saved name (fall back to the Dari column for old rows).
            'clinic' => [
                'clinic_name' => $setting?->clinic_name ?: $setting?->clinic_name_dari,
                'clinic_address' => $setting?->clinic_address,
                'phone_number' => $setting?->phone_number,
                'email' => $setting?->email,
                'calendar_type' => $setting?->calendar_type ?? 'shamsi',
            ],
            'storageStats' => $this->storageStats(),
            'systemInfo' => $this->systemInfo(),
        ]);
    }

    /** DCMIS Settings::save() — clinic identity fields + calendar type. */
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'clinic_name' => 'required|string|max:255',
            'clinic_address' => 'nullable|string|max:255',
            'phone_number' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'calendar_type' => 'required|in:AD,shamsi',
        ]);

        $setting = Setting::first() ?? new Setting;

        // The Settings form has a single "clinic name" field, but the app and
        // the printed documents display clinic_name_dari (preferred) → clinic_name.
        // Mirror the one field into both columns so what you save is exactly
        // what shows everywhere (and the stale imported Dari name is replaced).
        $data['clinic_name_dari'] = $data['clinic_name'];

        $setting->fill($data)->save();

        return back()->with('success', 'Clinic settings saved.');
    }

    public function uploadLogo(Request $request): RedirectResponse
    {
        $request->validate([
            'logo' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048',
        ]);

        $dir = public_path('images');
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $request->file('logo')->move($dir, 'logo.png');

        return back()->with('logoUploaded', true);
    }

    public function removeLogo(): RedirectResponse
    {
        if (file_exists($this->logoPath)) {
            unlink($this->logoPath);
        }

        return back();
    }

    /** DCMIS Settings::createStorageLink() — artisan storage:link. */
    public function createStorageLink(): RedirectResponse
    {
        try {
            Artisan::call('storage:link');

            return back()->with('success', 'Storage link created.');
        } catch (\Throwable $e) {
            return back()->withErrors(['storage' => 'Failed to create storage link: '.$e->getMessage()]);
        }
    }

    /** DCMIS Settings::deleteStorageLink() — remove public/storage. */
    public function deleteStorageLink(): RedirectResponse
    {
        $linkPath = public_path('storage');

        if (! file_exists($linkPath)) {
            return back()->with('success', 'Storage link does not exist.');
        }

        try {
            if (is_link($linkPath)) {
                unlink($linkPath);
            } elseif (is_dir($linkPath)) {
                // Windows junctions report is_dir(); rmdir removes the
                // junction itself without touching the target.
                if (! @rmdir($linkPath)) {
                    File::deleteDirectory($linkPath);
                }
            } else {
                unlink($linkPath);
            }
        } catch (\Throwable $e) {
            return back()->withErrors(['storage' => 'Failed to delete storage link: '.$e->getMessage()]);
        }

        if (file_exists($linkPath)) {
            return back()->withErrors(['storage' => 'Storage link could not be removed.']);
        }

        return back()->with('success', 'Storage link deleted.');
    }

    private function currentLogoUrl(): ?string
    {
        return file_exists($this->logoPath)
            ? asset('images/logo.png').'?v='.filemtime($this->logoPath)
            : null;
    }

    /**
     * DCMIS Settings::loadStorageStats() — disk usage by bucket.
     *
     * @return array<string, mixed>
     */
    private function storageStats(): array
    {
        try {
            $publicDisk = storage_path('app/public');

            return [
                'total_size' => $this->formatBytes($this->directorySize($publicDisk)),
                'total_files' => $this->countFiles($publicDisk),
                'logos_size' => $this->formatBytes($this->directorySize($publicDisk.DIRECTORY_SEPARATOR.'logos')),
                'logos_count' => $this->countFiles($publicDisk.DIRECTORY_SEPARATOR.'logos'),
                'patient_files_size' => $this->formatBytes($this->directorySize($publicDisk.DIRECTORY_SEPARATOR.'patient-files')),
                'patient_files_count' => $this->countFiles($publicDisk.DIRECTORY_SEPARATOR.'patient-files'),
                'backups_size' => $this->formatBytes($this->directorySize(storage_path('app/backups'))),
                'backups_count' => $this->countFiles(storage_path('app/backups')),
                'storage_link_exists' => file_exists(public_path('storage')),
            ];
        } catch (\Throwable) {
            return ['error' => 'Unable to load storage statistics'];
        }
    }

    /**
     * DCMIS Settings::loadSystemInfo().
     *
     * @return array<string, mixed>
     */
    private function systemInfo(): array
    {
        try {
            return [
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'environment' => app()->environment(),
                'debug_mode' => (bool) config('app.debug'),
                'timezone' => config('app.timezone'),
                'locale' => app()->getLocale(),
                'maintenance_mode' => app()->isDownForMaintenance(),
            ];
        } catch (\Throwable) {
            return ['error' => 'Unable to load system information'];
        }
    }

    private function directorySize(string $path): int
    {
        if (! is_dir($path)) {
            return 0;
        }

        $size = 0;
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($path, \RecursiveDirectoryIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->isFile()) {
                $size += $file->getSize();
            }
        }

        return $size;
    }

    private function countFiles(string $path): int
    {
        if (! is_dir($path)) {
            return 0;
        }

        $count = 0;
        $iterator = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($path, \RecursiveDirectoryIterator::SKIP_DOTS)
        );

        foreach ($iterator as $file) {
            if ($file->isFile()) {
                $count++;
            }
        }

        return $count;
    }

    private function formatBytes(int $bytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB', 'TB'];
        $power = $bytes > 0 ? (int) floor(log($bytes, 1024)) : 0;

        return number_format($bytes / pow(1024, $power), 2).' '.$units[$power];
    }
}
