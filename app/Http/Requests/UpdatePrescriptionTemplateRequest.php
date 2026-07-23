<?php

namespace App\Http\Requests;

use App\Models\PrescriptionTemplate;
use Illuminate\Foundation\Http\FormRequest;

/**
 * DCMIS Prescription\Templates designer validation, ported to a FormRequest.
 * Image uploads arrive as multipart files; remove_* flags clear stored images.
 */
class UpdatePrescriptionTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->can('prescription_templates.manage');
    }

    public function rules(): array
    {
        return [
            'label' => 'required|string|max:255',
            'paper_size' => 'required|in:'.implode(',', PrescriptionTemplate::PAPER_SIZES),
            'show_default_header' => 'boolean',
            'show_default_footer' => 'boolean',
            'header_text' => 'nullable|string|max:255',
            'clinic_name' => 'nullable|string|max:255',
            'doctor_name' => 'nullable|string|max:255',
            'specialty_lines' => 'nullable|array',
            'specialty_lines.*' => 'nullable|string|max:255',
            'logo_position' => 'required|in:'.implode(',', PrescriptionTemplate::LOGO_POSITIONS),
            'phones' => 'nullable|array',
            'phones.*.number' => 'nullable|string|max:32',
            'phones.*.type' => 'nullable|in:phone,whatsapp,both',
            'address' => 'nullable|string|max:255',
            'footer_note' => 'nullable|string|max:500',
            'signature_label' => 'nullable|string|max:255',
            'accent_color' => 'required|string|max:32',
            'accent_light' => 'required|string|max:32',

            // Uploads (public disk)
            'logo' => 'nullable|image|max:2048',
            'sehat_logo' => 'nullable|image|max:2048',
            'header_image' => 'nullable|image|max:4096',
            'footer_image' => 'nullable|image|max:4096',

            // Clear stored images
            'remove_logo' => 'nullable|boolean',
            'remove_sehat_logo' => 'nullable|boolean',
            'remove_header_image' => 'nullable|boolean',
            'remove_footer_image' => 'nullable|boolean',
        ];
    }
}
