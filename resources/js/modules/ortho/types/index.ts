/**
 * Orthodontics module types (patient profile → Orthodontics tab).
 * Mirrors the OrthoController / `patients/show` resource contract
 * (`patient.ortho_records`) — a full VIVAN-style case report + per-visit grid.
 */

export type OrthoRecordStatus = 'active' | 'completed' | 'discontinued';

/** Known bracket types — stored in English, displayed via `ortho.*` keys */
export const BRACKET_TYPES = [
    'Metal',
    'Ceramic',
    'Lingual',
    'Invisalign',
] as const;

export type BracketType = (typeof BRACKET_TYPES)[number];

/** Keyed exam values — free-form maps validated against the shared vocab. */
export type ExtraoralExam = Record<string, string | null>;
export type IntraoralExam = Record<string, string | null>;
export type FlagMap = Record<string, boolean>;
/** FDI tooth number → arbitrary mark/note string. */
export type DentitionMarks = Record<string, string>;

/** One arch's procedure row (MAX or MAND) inside a visit. */
export type ArchProcedures = Record<string, string | null>;

/** One adjustment visit — the page-4 procedure grid (MAX / MAND). */
export interface OrthoVisit {
    id: number;
    visit_date: string;
    upper: ArchProcedures | null;
    lower: ArchProcedures | null;
    complications: string | null;
    comments: string | null;
    next_visit_date: string | null;
    created_at: string | null;
}

/** One orthodontic case: financials + full clinical case report + visits. */
export interface OrthoRecord {
    id: number;
    doctor: { id: number; name: string } | null;
    file_no: string | null;
    bracket_type: string | null;
    start_date: string | null;
    estimated_end_date: string | null;
    total_fee: number;
    paid_amount: number;
    remaining_amount: number;
    progress_percentage: number | null;
    status: OrthoRecordStatus;
    notes: string | null;

    // Case report — page 1 history
    chief_complaint: string | null;
    medical_history: string | null;
    dental_history: string | null;

    // Exam sections
    extraoral: ExtraoralExam | null;
    intraoral: IntraoralExam | null;
    malocclusion: FlagMap | null;
    dentition: DentitionMarks | null;
    diagnostic_aids: FlagMap | null;

    // Diagnosis narrative
    diagnosis: string | null;
    treatment_objective: string | null;
    treatment_plan: string | null;

    // Consent + proof of acceptance
    consented: boolean;
    consent_date: string | null;
    patient_signature: string | null;
    doctor_signature: string | null;

    created_at: string | null;
    visits: OrthoVisit[];
}
