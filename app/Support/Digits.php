<?php

namespace App\Support;

/**
 * Digit normalization helper (ported from DCMIS PatientPayments::convertPersianNumbers).
 * Users often type amounts with Persian/Arabic keyboard layouts — numeric inputs
 * must be normalized to English digits before validation/arithmetic.
 */
class Digits
{
    /**
     * Convert Persian (۰-۹) and Arabic (٠-٩) digits in a value to English (0-9).
     * Non-string / empty values are returned untouched.
     */
    public static function toEnglishDigits($input)
    {
        if ($input === null || $input === '' || ! is_string($input)) {
            return $input;
        }

        $persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        $arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
        $englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        $converted = str_replace($persianNumbers, $englishNumbers, $input);

        return str_replace($arabicNumbers, $englishNumbers, $converted);
    }
}
