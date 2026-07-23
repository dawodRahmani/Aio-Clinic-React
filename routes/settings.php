<?php

use App\Http\Controllers\Settings\BackupController;
use App\Http\Controllers\Settings\ClinicController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Controllers\Settings\SidebarController;
use App\Http\Controllers\Settings\SmtpController;
use App\Http\Controllers\Settings\SyncController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::redirect('settings', '/settings/profile');

    Route::get('settings/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('settings/profile', [ProfileController::class, 'update'])->name('profile.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::delete('settings/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('settings/security', [SecurityController::class, 'edit'])->name('security.edit');

    Route::put('settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('user-password.update');

    Route::inertia('settings/appearance', 'settings/appearance')->name('appearance.edit');
    Route::get('settings/clinic', [ClinicController::class, 'edit'])->name('clinic.edit');
    Route::patch('settings/clinic', [ClinicController::class, 'update'])->middleware('permission:setting.edit')->name('clinic.update');
    Route::post('settings/logo', [ClinicController::class, 'uploadLogo'])->name('clinic.logo');
    Route::delete('settings/logo', [ClinicController::class, 'removeLogo'])->name('clinic.logo.remove');

    // Storage link management (DCMIS Settings screen)
    Route::post('settings/storage-link', [ClinicController::class, 'createStorageLink'])->middleware('permission:setting.edit')->name('clinic.storage-link.create');
    Route::delete('settings/storage-link', [ClinicController::class, 'deleteStorageLink'])->middleware('permission:setting.edit')->name('clinic.storage-link.delete');

    // SMTP settings for appointment reminder emails
    Route::get('settings/smtp', [SmtpController::class, 'edit'])->middleware('permission:setting.edit')->name('smtp.edit');
    Route::post('settings/smtp', [SmtpController::class, 'update'])->middleware('permission:setting.edit')->name('smtp.update');

    // Sidebar customization (reorder / hide links)
    Route::get('settings/sidebar', [SidebarController::class, 'edit'])->middleware('permission:setting.edit')->name('sidebar.edit');
    Route::post('settings/sidebar', [SidebarController::class, 'update'])->middleware('permission:setting.edit')->name('sidebar.update');

    // ── Backup: database + uploaded-files exports (DCMIS BackupRestore) ──
    Route::middleware('permission:backup.view')->group(function () {
        Route::get('settings/backup', [BackupController::class, 'edit'])->name('backup.edit');
        Route::get('settings/backup/database', [BackupController::class, 'downloadDatabase'])->middleware('permission:backup.download')->name('backup.download-database');
        Route::get('settings/backup/files', [BackupController::class, 'downloadFiles'])->middleware('permission:backup.download')->name('backup.download-files');
    });

    // ── Offline Sync settings (Phase 9, ported from app/Sync Livewire UI) ──
    Route::middleware('permission:setting.view')->group(function () {
        Route::get('settings/sync', [SyncController::class, 'edit'])->name('sync.edit');
        Route::post('settings/sync', [SyncController::class, 'update'])->middleware('permission:setting.edit')->name('sync.update');
        Route::post('settings/sync/test', [SyncController::class, 'testConnection'])->middleware('permission:setting.edit')->name('sync.test');
        Route::post('settings/sync/run', [SyncController::class, 'syncNow'])->middleware('permission:setting.edit')->name('sync.run');
    });
});
