/**
 * Financial Report module types — mirror FinancialReportController@index exactly.
 */

export type ReportPreset =
    | 'today'
    | 'week'
    | 'month'
    | 'last_month'
    | 'year'
    | 'custom';

export interface ReportFilters {
    preset: ReportPreset | string;
    /** Gregorian ISO date */
    from: string;
    /** Gregorian ISO date */
    to: string;
}

export interface ReportSummary {
    patient_income: number;
    lab_income: number;
    total_income: number;
    total_expenses: number;
    net_balance: number;
    patient_tx_count: number;
    lab_tx_count: number;
    expense_count: number;
}

export interface PatientPaymentRow {
    date: string | null;
    patient: string;
    ref: string;
    amount: number;
}

export interface LabPaymentRow {
    date: string | null;
    lab: string;
    patient: string;
    method: string;
    amount: number;
    ref: string;
}

export interface ExpenseRow {
    date: string | null;
    title: string;
    type: string;
    method: string;
    amount: number;
}

/** Full Inertia page props for `financial-report/index`. */
export interface FinancialReportPageProps extends Record<string, unknown> {
    filters: ReportFilters;
    summary: ReportSummary;
    patientPayments: PatientPaymentRow[];
    labPayments: LabPaymentRow[];
    expenses: ExpenseRow[];
}
