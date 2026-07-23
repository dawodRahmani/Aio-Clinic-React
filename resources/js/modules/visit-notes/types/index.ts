/**
 * Visit Notes (SOAP) module types (patient profile → Visit Notes tab).
 * Mirrors the VisitNoteController / `patients/show` resource contract
 * (`patient.visit_notes`).
 */

/** One clinical visit note (SOAP structure) */
export interface VisitNote {
    id: number;
    appointment_id: number | null;
    doctor_id: number | null;
    doctor_name: string | null;
    chief_complaint: string | null;
    clinical_findings: string | null;
    procedures_performed: string | null;
    anesthesia_type: string | null;
    anesthesia_dose: string | null;
    anesthesia_teeth: string | null;
    patient_instructions: string | null;
    next_visit_plan: string | null;
    notes: string | null;
    created_at: string | null;
}

/** Minimal appointment shape used for the linked-appointment select */
export interface VisitNoteAppointmentOption {
    id: number;
    appointment_date: string | null;
}
