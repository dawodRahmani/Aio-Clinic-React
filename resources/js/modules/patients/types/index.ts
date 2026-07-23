/**
 * Canonical Patients module types.
 * `Patient` mirrors the backend PatientController resource contract exactly —
 * the profile page (`pages/patients/show.tsx`) imports it from here too.
 */

export interface DoctorOption {
    id: number;
    name: string;
    specialty?: string | null;
}

export interface PainHistory {
    has_pain: boolean;
    onset: string | null;
    duration: string | null;
    nature: string | null;
    character: string | null;
    aggravating: string | null;
    relieving: string | null;
    remarks: string | null;
}

export interface Patient {
    id: number;
    patient_number: string | null;
    patient_code: string;
    full_name: string;
    surname: string | null;
    father_name: string | null;
    photo: string | null;
    photo_url: string | null;
    age: number | null;
    sex: 'M' | 'F';
    marital_status: string | null;
    phone: string | null;
    occupation: string | null;
    relative_phone: string | null;
    email: string | null;
    blood_type: string | null;
    address: string | null;
    /** ISO date string */
    reg_date: string | null;
    assigned_doctor_id: number | null;
    assigned_doctor: DoctorOption | null;
    notes: string | null;
    created_at: string;
    /** Optional extras the backend may include (edit prefill / profile page) */
    medical_conditions?: string[] | null;
    treatments?: string[] | null;
    habits?: string[] | null;
    pain_history?: PainHistory | null;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface PatientListFilters {
    search?: string;
    from_date?: string;
    to_date?: string;
}

export type PatientFormData = {
    patient_number: string;
    reg_date: string;
    full_name: string;
    father_name: string;
    age: string;
    sex: 'M' | 'F' | '';
    marital_status: string;
    occupation: string;
    phone: string;
    relative_phone: string;
    email: string;
    assigned_doctor_id: string;
    address: string;
    photo: File | null;
    remove_photo: boolean;
    medical_conditions: string[];
    treatments: string[];
    habits: string[];
    pain: {
        has_pain: boolean;
        onset: string;
        duration: string;
        nature: string;
        character: string;
        aggravating: string;
        relieving: string;
        remarks: string;
    };
    notes: string;
};
