<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePrescriptionTemplateRequest;
use App\Models\PrescriptionTemplate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Prescription paper template designer.
 * Ported from DCMIS Livewire\Prescription\Templates.
 */
class PrescriptionTemplateController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('prescription/templates', [
            'templates' => PrescriptionTemplate::orderBy('id')->get()
                ->map(fn (PrescriptionTemplate $t) => $this->transform($t))
                ->values(),
            'paperSizes' => PrescriptionTemplate::PAPER_SIZES,
            'logoPositions' => PrescriptionTemplate::LOGO_POSITIONS,
        ]);
    }

    /** Create a blank template with DCMIS designer defaults. */
    public function store(): RedirectResponse
    {
        PrescriptionTemplate::create([
            'key' => 'custom-'.Str::random(8),
            'label' => 'New template',
            'is_default' => false,
            'paper_size' => PrescriptionTemplate::PAPER_A5,
            'show_default_header' => true,
            'show_default_footer' => true,
            'logo_position' => PrescriptionTemplate::LOGO_POS_BOTH,
            'accent_color' => '#1e3a8a',
            'accent_light' => '#3b82f6',
        ]);

        return back();
    }

    public function update(UpdatePrescriptionTemplateRequest $request, PrescriptionTemplate $template): RedirectResponse
    {
        $data = $request->validated();

        // Drop empty specialty lines / phone rows (DCMIS save()).
        $data['specialty_lines'] = array_values(array_filter(
            $data['specialty_lines'] ?? [],
            fn ($l) => trim((string) $l) !== ''
        ));
        $data['phones'] = array_values(array_filter(
            $data['phones'] ?? [],
            fn ($p) => trim((string) ($p['number'] ?? '')) !== ''
        ));

        unset(
            $data['logo'], $data['sehat_logo'], $data['header_image'], $data['footer_image'],
            $data['remove_logo'], $data['remove_sehat_logo'],
            $data['remove_header_image'], $data['remove_footer_image'],
        );

        // Image uploads → public disk; remove_* flags clear stored images.
        $images = [
            'logo' => 'logo_path',
            'sehat_logo' => 'sehat_logo_path',
            'header_image' => 'header_image_path',
            'footer_image' => 'footer_image_path',
        ];

        foreach ($images as $input => $column) {
            if ($request->hasFile($input)) {
                if ($template->{$column}) {
                    Storage::disk('public')->delete($template->{$column});
                }
                $data[$column] = $request->file($input)->store('prescription-templates', 'public');
            } elseif ($request->boolean('remove_'.$input)) {
                if ($template->{$column}) {
                    Storage::disk('public')->delete($template->{$column});
                }
                $data[$column] = null;
            }
        }

        $template->update($data);

        return back();
    }

    /** Copy a template (never copies the default flag). */
    public function duplicate(PrescriptionTemplate $template): RedirectResponse
    {
        $copy = $template->replicate(['is_default']);
        $copy->key = $template->key.'-copy-'.Str::random(4);
        $copy->label = $template->label.' (copy)';
        $copy->is_default = false;
        $copy->save();

        return back();
    }

    /** Single default flag across all templates. */
    public function setDefault(PrescriptionTemplate $template): RedirectResponse
    {
        PrescriptionTemplate::query()->update(['is_default' => false]);
        PrescriptionTemplate::whereKey($template->id)->update(['is_default' => true]);

        return back();
    }

    public function destroy(PrescriptionTemplate $template): RedirectResponse
    {
        if ($template->is_default) {
            throw ValidationException::withMessages([
                'template' => 'The default template cannot be deleted.',
            ]);
        }

        $template->delete();

        return back();
    }

    private function transform(PrescriptionTemplate $t): array
    {
        return [
            'id' => $t->id,
            'key' => $t->key,
            'label' => $t->label,
            'is_default' => (bool) $t->is_default,
            'paper_size' => $t->paper_size,
            'show_default_header' => (bool) $t->show_default_header,
            'show_default_footer' => (bool) $t->show_default_footer,
            'logo_position' => $t->logo_position,
            'header_text' => $t->header_text,
            'clinic_name' => $t->clinic_name,
            'doctor_name' => $t->doctor_name,
            'specialty_lines' => $t->specialty_lines ?? [],
            'phones' => $t->phones ?? [],
            'address' => $t->address,
            'footer_note' => $t->footer_note,
            'signature_label' => $t->signature_label,
            'accent_color' => $t->accent_color,
            'accent_light' => $t->accent_light,
            'logo_url' => $t->logo_path ? Storage::url($t->logo_path) : null,
            'sehat_logo_url' => $t->sehat_logo_path ? Storage::url($t->sehat_logo_path) : null,
            'header_image_url' => $t->header_image_path ? Storage::url($t->header_image_path) : null,
            'footer_image_url' => $t->footer_image_path ? Storage::url($t->footer_image_path) : null,
            'created_at' => $t->created_at?->toISOString(),
        ];
    }
}
