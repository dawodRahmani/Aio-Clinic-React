export type { Employee } from '@/types/models';

export type EmployeeLeave = {
    id: number;
    employee_id: number;
    leave_type: 'paid' | 'unpaid';
    start_date: string;
    end_date: string;
    days: number;
    reason: string | null;
    notes: string | null;
};

export type AdvanceStatus = 'outstanding' | 'deducted' | 'cancelled';

export type EmployeeAdvance = {
    id: number;
    employee_id: number;
    amount: number;
    repaid_amount?: number;
    remaining?: number;
    advance_date: string;
    reason: string | null;
    status: AdvanceStatus;
    deducted_in_month: string | null;
    notes: string | null;
};

export type EmployeeFormData = {
    name: string;
    role: string;
    phone: string;
    hire_date: string;
    is_active: boolean;
    base_salary: number | '';
};
