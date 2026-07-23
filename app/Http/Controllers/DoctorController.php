<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Simplified staff screen for managing doctors only (ported from DCMIS
 * Livewire\Doctors). Unlike the full Users screen, the role is fixed to
 * "doctor", email/password are optional (a placeholder login is generated
 * when omitted) and password rules are relaxed — so front-desk staff can
 * add a doctor with just a name. These doctor users are what appointments,
 * treatment plans and prescriptions reference.
 */
class DoctorController extends Controller
{
    /** Placeholder-login domain (DCMIS convention). */
    private const PLACEHOLDER_DOMAIN = '@clinic.local';

    public function index(Request $request): Response
    {
        $search = $request->input('search', '');

        $doctors = User::role('doctor')
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%')
                        ->orWhere('phone', 'like', '%'.$search.'%');
                });
            })
            ->orderBy('name')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                // Placeholder logins are an internal detail — show as "no login".
                'email' => $this->isPlaceholderEmail($u->email) ? null : $u->email,
                'phone' => $u->phone,
                'specialty' => $u->specialty,
                'has_login' => ! $this->isPlaceholderEmail($u->email),
                'is_active' => (bool) $u->is_active,
                'created_at' => $u->created_at?->toISOString(),
            ]);

        return Inertia::render('doctors/index', [
            'doctors' => $doctors,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', 'unique:users,email'],
            // Relaxed on purpose (DCMIS): internal staff account, not a public login.
            'password' => ['nullable', 'string', 'min:6'],
            'phone' => ['nullable', 'string', 'max:50'],
            'specialty' => ['nullable', 'string', Rule::in(config('ortho.specialties'))],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'specialty' => $data['specialty'] ?? null,
            'email' => filled($data['email'] ?? null)
                ? $data['email']
                : $this->generatePlaceholderEmail($data['name']),
            // Name-only doctors get a random, unusable password.
            'password' => Hash::make(filled($data['password'] ?? null) ? $data['password'] : Str::random(16)),
            'is_active' => true,
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();
        $user->assignRole('doctor');

        return back();
    }

    public function update(Request $request, User $doctor): RedirectResponse
    {
        abort_unless($doctor->hasRole('doctor'), 404);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', "unique:users,email,{$doctor->id}"],
            'password' => ['nullable', 'string', 'min:6'],
            'phone' => ['nullable', 'string', 'max:50'],
            'specialty' => ['nullable', 'string', Rule::in(config('ortho.specialties'))],
        ]);

        $update = [
            'name' => $data['name'],
            'phone' => $data['phone'] ?? null,
            'specialty' => $data['specialty'] ?? null,
        ];

        // DCMIS behavior: a blank email keeps the existing (placeholder) login.
        if (filled($data['email'] ?? null)) {
            $update['email'] = $data['email'];
        }
        if (filled($data['password'] ?? null)) {
            $update['password'] = Hash::make($data['password']);
        }

        $doctor->update($update);

        if (! $doctor->hasRole('doctor')) {
            $doctor->assignRole('doctor');
        }

        return back();
    }

    public function destroy(User $doctor): RedirectResponse
    {
        abort_unless($doctor->hasRole('doctor'), 404);

        // Soft delete (DCMIS parity) — appointment/treatment/prescription
        // history keeps pointing at the row.
        $doctor->delete();

        return back();
    }

    private function isPlaceholderEmail(?string $email): bool
    {
        return str_ends_with((string) $email, self::PLACEHOLDER_DOMAIN);
    }

    private function generatePlaceholderEmail(string $name): string
    {
        $base = Str::slug($name, '.') ?: 'doctor';

        do {
            $email = $base.'.'.Str::lower(Str::random(5)).self::PLACEHOLDER_DOMAIN;
        } while (User::withTrashed()->where('email', $email)->exists());

        return $email;
    }
}
