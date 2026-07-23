/**
 * Consent forms module types — mirrors ConsentFormController's
 * Inertia contract (templates + signed patient consents).
 */

export interface ConsentTemplate {
    id: number;
    name: string;
    procedure_type: string | null;
    content: string;
    is_active: boolean;
    creator: { id: number; name: string } | null;
    created_at: string | null;
}

/** Slim template option used by the consent form (active templates only). */
export interface ActiveTemplateOption {
    id: number;
    name: string;
    procedure_type: string | null;
    content: string;
}

export interface ConsentPatient {
    id: number;
    full_name: string;
    surname: string | null;
    patient_code: string;
}

export interface PatientConsent {
    id: number;
    patient: ConsentPatient | null;
    template: { id: number; name: string } | null;
    treatment_plan_id: number | null;
    patient_name_signed: string | null;
    signed_at: string | null;
    witnessed_by: string | null;
    notes: string | null;
    creator: { id: number; name: string } | null;
    created_at: string | null;
}

export interface TreatmentPlanOption {
    id: number;
    status: string | null;
    description: string | null;
    start_date: string | null;
    created_at: string | null;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface ConsentFilters {
    consent_search?: string;
    patient_search?: string;
    patient_id?: number | string | null;
}

/** DCMIS procedure-type options (translated via `consent.procedure_*`). */
export const PROCEDURE_TYPES = [
    'extraction',
    'implant',
    'root_canal',
    'orthodontics',
    'surgery',
    'general',
] as const;

export type ProcedureType = (typeof PROCEDURE_TYPES)[number];

/** Inertia props for `consent-forms/index`. */
export interface ConsentPageProps extends Record<string, unknown> {
    templates: Paginated<ConsentTemplate>;
    consents: Paginated<PatientConsent>;
    activeTemplates: ActiveTemplateOption[];
    patients: ConsentPatient[];
    treatmentPlans: TreatmentPlanOption[];
    filters: ConsentFilters;
}
