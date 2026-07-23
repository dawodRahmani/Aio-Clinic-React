export interface Patient {
    id: number;
    code: string | null;
    name: string;
    father_name: string | null;
    gender: 'male' | 'female';
    birth_date: string | null;
    phone: string;
    address: string | null;
    blood_group: string | null;
    notes: string | null;
    is_active: boolean;
}

export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export interface Appointment {
    id: number;
    patient_id: number;
    patient_name: string;
    doctor_id: number | null;
    doctor_name: string | null;
    date: string;
    time: string | null;
    status: AppointmentStatus;
    reason: string | null;
    notes: string | null;
}

export type VisitStatus = 'unpaid' | 'paid';

export interface Visit {
    id: number;
    patient_id: number;
    patient_name: string;
    patient_code?: string | null;
    appointment_id: number | null;
    doctor_id: number | null;
    doctor_name: string | null;
    visit_date: string;
    complaint: string | null;
    diagnosis: string | null;
    prescription: string | null;
    fee: number;
    status: VisitStatus;
    paid_at: string | null;
    notes: string | null;
}

export interface Employee {
    id: number;
    name: string;
    role: string;
    phone: string;
    hire_date: string | null;
    is_active: boolean;
    base_salary: number | null;
}

export type SalaryStatus = 'paid' | 'pending' | 'partial';

export interface Salary {
    id: number;
    employee_id: number;
    month: string;
    base_amount: number;
    bonuses: number;
    deductions: number;
    leave_deductions?: number;
    absence_deductions?: number;
    amount: number;
    status: SalaryStatus;
    payment_date: string | null;
    notes: string | null;
}

export interface Expense {
    id: number;
    description: string;
    amount: number;
    category: string;
    date: string;
    notes: string | null;
}
