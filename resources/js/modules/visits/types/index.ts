export type { Visit, VisitStatus } from '@/types/models';

export interface PatientOption {
    id: number;
    name: string;
    code: string;
    phone: string;
}

export interface DoctorOption {
    id: number;
    name: string;
    role: string;
}

export interface VisitFilterValues {
    status?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
}

export type VisitFormData = {
    patient_id: number | '';
    doctor_id: number | null;
    visit_date: string;
    complaint: string;
    diagnosis: string;
    prescription: string;
    fee: number | '';
    notes: string;
};
