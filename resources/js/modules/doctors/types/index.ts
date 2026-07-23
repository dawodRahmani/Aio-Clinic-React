/**
 * Doctors module types — mirrors the DoctorController resource contract.
 * Doctors are Users with the fixed "doctor" role; a doctor without a real
 * login has `has_login = false` (placeholder email hidden by the backend).
 */

/** Clinical specialties (users.specialty) — mirrors config/ortho.php. */
export const DOCTOR_SPECIALTIES = [
    'general',
    'orthodontist',
    'periodontist',
    'endodontist',
    'oral_surgeon',
    'other',
] as const;

export type DoctorSpecialty = (typeof DOCTOR_SPECIALTIES)[number];

export interface Doctor {
    id: number;
    name: string;
    /** Null when the doctor is a name-only record (placeholder login). */
    email: string | null;
    phone: string | null;
    specialty: string | null;
    has_login: boolean;
    is_active: boolean;
    /** ISO datetime string. */
    created_at: string | null;
}

export interface DoctorFormData {
    name: string;
    email: string;
    password: string;
    phone: string;
    specialty: string;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface DoctorListFilters {
    search?: string;
}
