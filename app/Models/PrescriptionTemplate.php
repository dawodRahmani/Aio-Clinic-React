<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PrescriptionTemplate extends Model
{
    public const KEY_CLINIC_BLUE = 'clinic-blue';

    public const KEY_CLINIC_COMPACT = 'clinic-compact';

    public const LOGO_POS_LEFT = 'left';

    public const LOGO_POS_RIGHT = 'right';

    public const LOGO_POS_BOTH = 'both';

    public const LOGO_POS_NONE = 'none';

    public const LOGO_POSITIONS = [
        self::LOGO_POS_BOTH, self::LOGO_POS_LEFT, self::LOGO_POS_RIGHT, self::LOGO_POS_NONE,
    ];

    public const PAPER_A4 = 'A4';

    public const PAPER_A5 = 'A5';

    public const PAPER_SIZES = [self::PAPER_A4, self::PAPER_A5];

    protected $fillable = [
        'key',
        'label',
        'is_default',
        'paper_size',
        'show_default_header',
        'show_default_footer',
        'header_image_path',
        'footer_image_path',
        'logo_position',
        'header_text',
        'clinic_name',
        'doctor_name',
        'specialty_lines',
        'phones',
        'address',
        'footer_note',
        'accent_color',
        'accent_light',
        'logo_path',
        'sehat_logo_path',
        'signature_label',
    ];

    protected $casts = [
        'is_default' => 'boolean',
        'show_default_header' => 'boolean',
        'show_default_footer' => 'boolean',
        'specialty_lines' => 'array',
        'phones' => 'array',
    ];

    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'template_id');
    }

    public static function default(): self
    {
        return static::query()->where('is_default', true)->firstOrFail();
    }
}
