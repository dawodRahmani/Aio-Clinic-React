// Shared types for Treatment Plans & Billing (Phase 3).
// Mirrors the backend props contract from TreatmentPlanController / PaymentController
// and the treatment_plans/payments keys added to patients/show.

export type Quadrant = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type PlanStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type PaymentStatus = 'pending' | 'partial' | 'completed';

export type ServiceScope = 'general' | 'specific';

export interface ServiceOption {
    id: number;
    code: string;
    name: string;
    scope: ServiceScope;
    base_price: number;
}

export interface DoctorOption {
    id: number;
    name: string;
}

export interface PatientLite {
    id: number;
    full_name: string;
    patient_code: string | null;
}

/** A saved plan item (edit page). */
export interface PlanItem {
    id: number;
    service_id: number;
    service_name: string;
    services_price: number;
    quantity: number;
    quadrant: Quadrant | null;
    tooth_number: string | null;
    note: string | null;
}

export interface GeneralServiceItem {
    id: number;
    service_id: number;
    service_name: string;
    services_price: number;
    quantity: number;
    note: string | null;
}

export interface PlanSummary {
    id: number;
    status: PlanStatus;
    start_date: string | null;
    end_date: string | null;
    description: string | null;
    doctor: DoctorOption | null;
    total_amount: number;
    payment_id: number | null;
}

/** Read-only chart viewer: teethTreatments[quadrant][tooth] = TeethTreatment[] */
export interface TeethTreatment {
    service_name: string;
    price: number;
    final_price: number;
    status: string;
    note: string | null;
}

export type TeethTreatments = Record<string, Record<string, TeethTreatment[]>>;

/** A timestamped progress note on a plan (shown in the viewer). */
export interface TreatmentNote {
    id: number;
    note: string;
    author_name: string | null;
    created_at: string;
}

/** Plan header as returned to the edit page. */
export interface TreatmentPlanFull {
    id: number;
    start_date: string | null;
    end_date: string | null;
    doctor_id: number | null;
    status: PlanStatus;
    description: string | null;
}

/** Row shown in the patient-profile Treatment tab (patient.treatment_plans). */
export interface TreatmentPlanRow {
    id: number;
    status: PlanStatus;
    description: string | null;
    start_date: string | null;
    end_date: string | null;
    doctor: DoctorOption | null;
    total_amount: number;
    items_count: number;
}

export interface PaymentItemRow {
    id: number;
    amount: number;
    created_at: string;
}

/** Row shown in the patient-profile Payment tab (patient.payments). */
export interface PaymentRow {
    id: number;
    treatment_plan_id: number;
    total_amount: number;
    original_amount: number;
    discount_percentage: number;
    discount_amount: number;
    paid_amount: number;
    remaining_amount: number;
    status: PaymentStatus;
    created_at: string;
    items: PaymentItemRow[];
}

// ---- Builder form payloads (POST/PATCH) ----

export interface PlanFormItem {
    service_id: number;
    quadrant: Quadrant;
    tooth_number: string;
    note?: string;
}

export interface PlanGeneralServiceInput {
    id?: number;
    service_id: number;
    note?: string;
}

export const PLAN_STATUSES: PlanStatus[] = [
    'pending',
    'in_progress',
    'completed',
    'cancelled',
];

export const QUADRANTS: Quadrant[] = ['Q1', 'Q2', 'Q3', 'Q4'];
