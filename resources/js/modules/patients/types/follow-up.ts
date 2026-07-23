/**
 * Patient follow-up type — mirrors FollowUpController's Inertia contract.
 * (Ported from DCMIS Livewire\PatientFollowUps.)
 */

export type FollowUpStatus = 'scheduled' | 'completed' | 'cancelled';

export interface FollowUp {
    id: number;
    /** ISO date string "YYYY-MM-DD" */
    follow_up_date: string;
    /** "HH:mm" (24h) */
    follow_up_time: string;
    doctor: { id: number; name: string } | null;
    appointment_id: number | null;
    status: FollowUpStatus;
    notes: string | null;
    treatment_progress: string | null;
    created_at: string | null;
}
