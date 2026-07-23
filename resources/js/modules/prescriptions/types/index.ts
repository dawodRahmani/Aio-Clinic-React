// Shared types for the Prescriptions mini-app (Phase 5).
// Mirrors the backend contract from PrescriptionController / Drug / DrugForm /
// ClinicalTerm / PrescriptionTemplate controllers and the patients/show prescriptions key.

export interface Drug {
    id: number;
    name: string;
    generic_name: string | null;
    form: string | null;
    strength: string | null;
}

export interface DrugForm {
    id: number;
    name: string;
    name_dari: string | null;
    sort_order: number;
}

export interface ClinicalTerm {
    id: number;
    category: 'symptom' | 'lab_finding' | 'diagnosis';
    name: string;
    sort_order: number;
}

export interface ClinicalTermsGrouped {
    symptom: string[];
    lab_finding: string[];
    diagnosis: string[];
}

export interface TemplatePhone {
    number: string;
    type: 'phone' | 'whatsapp' | 'both';
}

export interface PrescriptionTemplate {
    id: number;
    key: string;
    label: string;
    is_default: boolean;
    paper_size: 'A4' | 'A5';
    show_default_header: boolean;
    show_default_footer: boolean;
    logo_position: 'both' | 'left' | 'right' | 'none';
    header_text: string | null;
    clinic_name: string | null;
    doctor_name: string | null;
    specialty_lines: string[] | null;
    phones: TemplatePhone[] | null;
    address: string | null;
    footer_note: string | null;
    signature_label: string | null;
    accent_color: string;
    accent_light: string;
    logo_url: string | null;
    sehat_logo_url: string | null;
    header_image_url: string | null;
    footer_image_url: string | null;
    created_at?: string;
}

export interface ClinicInfo {
    clinic_name: string | null;
    clinic_name_dari: string | null;
    doctor_name_dari: string | null;
    header_text: string | null;
    specialty_lines: string[] | null;
    phones: TemplatePhone[] | null;
    clinic_address: string | null;
    footer_note: string | null;
    calendar_type: string;
    logo_url: string | null;
    sehat_logo_url: string | null;
}

export interface Vitals {
    bp: string;
    pr: string;
    rr: string;
    temp: string;
    weight: string;
    height: string;
    spo2: string;
}

export interface PrescriptionItemInput {
    medicine_name: string;
    strength: string;
    form: string;
    dosage: string;
    frequency: string;
    duration: string;
    note: string;
}

export type WriterMode = 'existing' | 'walkin';

export interface PreboundPatient {
    id: number;
    name: string;
    patient_code: string | null;
    age: number | null;
    sex: 'M' | 'F' | null;
    phone: string | null;
}

export interface PrescriptionPatientSearchResult {
    id: number;
    full_name: string;
    surname: string | null;
    patient_code: string | null;
    phone: string | null;
}

/** Row in the patient-profile Prescriptions tab (patient.prescriptions). */
export interface PrescriptionRow {
    id: number;
    prescription_number: string;
    date: string | null;
    doctor_name: string | null;
    diagnoses: string[];
    instructions: string | null;
    items_count: number;
    created_at: string;
}

export interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page?: number;
    last_page?: number;
    total?: number;
    per_page?: number;
    meta?: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        per_page: number;
    };
}
