export type PayrollStatus = 'paid' | 'pending' | 'partial';

export interface PayrollRow {
    id: number;
    employee_id: number;
    employee_name: string;
    employee_role: string;
    month: string;
    base_amount: number;
    bonuses: number;
    deductions: number;
    advance_deductions: number;
    leave_deductions: number;
    absence_deductions: number;
    amount: number;
    paid_amount: number;
    status: PayrollStatus;
    payment_date?: string | null;
    notes?: string | null;
}

export interface PayrollSummary {
    total_gross: number;
    total_deductions: number;
    total_advances: number;
    total_leave_deductions: number;
    total_absence_deductions: number;
    total_net: number;
    total_paid: number;
    pending_count: number;
    paid_count: number;
    partial_count: number;
    active_employees: number;
    generated_count: number;
}
