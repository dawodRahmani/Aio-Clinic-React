/**
 * Patient profile page types (`pages/patients/show.tsx`).
 * Mirrors the PatientController@show resource contract.
 * `Patient` itself lives in `./index` — never redefine it here.
 */

import type { DentalChartData } from '@/modules/dental-chart/types';
import type { OrthoRecord } from '@/modules/ortho/types';
import type { PerioChartSummary } from '@/modules/perio-chart/types';
import type { PrescriptionRow } from '@/modules/prescriptions/types';
import type { PaymentRow, TreatmentPlanRow } from '@/modules/treatment-plans/types';
import type { FollowUp } from './follow-up';
import type { VisitNote } from '@/modules/visit-notes/types';
import type { PainHistory, Patient } from './index';

export interface MedicalHistory {
    id: number;
    condition: string;
    description: string | null;
    diagnosis_date: string | null;
    treatment: string | null;
    status: 'active' | 'resolved' | 'chronic';
    notes: string | null;
    created_at: string | null;
}

export interface PatientFile {
    id: number;
    title: string;
    file_type: 'xray' | 'lab_result' | 'other';
    file_path: string | null;
    file_url: string | null;
    file_name: string | null;
    description: string | null;
    date: string | null;
    created_at: string | null;
}

/** One row of the patient's appointment history (Appointments tab). */
export interface PatientAppointment {
    id: number;
    appointment_date: string | null;
    appointment_time: string | null;
    status: 'scheduled' | 'completed' | 'cancelled';
    check_in_status: 'scheduled' | 'arrived' | 'in_chair' | 'done' | 'no_show';
    room: string | null;
    duration_minutes: number;
    dentist: { id: number; name: string } | null;
}

/** Full payload the profile page receives as the `patient` prop */
export interface PatientProfile extends Patient {
    medical_conditions: string[];
    treatments: string[];
    habits: string[];
    pain_history: PainHistory | null;
    medical_histories: MedicalHistory[];
    files: PatientFile[];
    appointments: PatientAppointment[];
    treatment_plans: TreatmentPlanRow[];
    payments: PaymentRow[];
    dental_chart: DentalChartData;
    perio_charts: PerioChartSummary[];
    ortho_records: OrthoRecord[];
    visit_notes: VisitNote[];
    prescriptions: PrescriptionRow[];
    follow_ups: FollowUp[];
}
