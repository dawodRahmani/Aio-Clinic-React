<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = [
        'clinic_name',
        'header_text',
        'clinic_name_dari',
        'doctor_name_dari',
        'specialty_lines',
        'logo_path',
        'sehat_logo_path',
        'clinic_address',
        'phone_number',
        'phones', // [{number,type}] type=phone|whatsapp|both
        'email',
        'footer_note',
        'calendar_type',
        'weekly_off_days',
        'sidebar_preferences',

        // SMTP / reminder-email settings (smtp_password stored as-is for now
        // — should be encrypted later).
        'smtp_host',
        'smtp_port',
        'smtp_username',
        'smtp_password',
        'smtp_encryption',
        'smtp_from_address',
        'smtp_from_name',
        'mail_enabled',
    ];

    protected $casts = [
        'specialty_lines' => 'array',
        'phones' => 'array',
        'mail_enabled' => 'boolean',
        'weekly_off_days' => 'array',
        'sidebar_preferences' => 'array',
    ];

    protected $attributes = [
        'calendar_type' => 'shamsi',
    ];

    /** Canonical weekday keys (lowercase English), Saturday-first (Afghan week). */
    public const WEEKDAY_KEYS = [
        'saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday',
    ];

    /** The single settings row, created on first access. */
    public static function current(): self
    {
        return static::firstOrCreate(['id' => 1]);
    }

    /**
     * Weekly off days (lowercase English day names, e.g. "friday") normalized
     * against the known weekday keys. Defaults to Friday when unset.
     *
     * @return array<int, string>
     */
    public function weeklyOffDays(): array
    {
        $saved = is_array($this->weekly_off_days) ? $this->weekly_off_days : null;

        if ($saved === null) {
            return ['friday'];
        }

        return array_values(array_intersect(self::WEEKDAY_KEYS, array_map(
            fn ($d) => strtolower((string) $d),
            $saved,
        )));
    }
}
