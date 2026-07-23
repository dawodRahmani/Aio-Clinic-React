/**
 * Expenses module types — mirror the ExpenseController@index contract exactly
 * (DCMIS-ported expenses with category tabs, approval workflow and receipts).
 */

export type ExpenseStatus = 'pending' | 'approved' | 'rejected';

export interface ExpenseUser {
    id: number;
    name: string;
}

export interface ExpenseCategory {
    id: number;
    name: string;
    slug: string;
    label: string;
    is_active: boolean;
    sort_order: number;
    /** Present only on `allCategories` — blocks deletion when true */
    in_use?: boolean;
}

export interface Expense {
    id: number;
    title: string;
    description: string | null;
    amount: number;
    /** Category slug */
    type: string;
    category_label: string;
    /** ISO date string */
    expense_date: string | null;
    reference_number: string | null;
    payment_method: string;
    receipt_path: string | null;
    receipt_url: string | null;
    status: ExpenseStatus;
    creator: ExpenseUser | null;
    approver: ExpenseUser | null;
    approved_at: string | null;
    created_at: string | null;
}

export interface ExpenseSummary {
    total_amount: number;
    approved_amount: number;
    pending_amount: number;
    pending_count: number;
    count: number;
}

export interface ExpenseListFilters {
    tab: string;
    search: string;
    from: string;
    to: string;
    status: string;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export type ExpenseFormData = {
    title: string;
    description: string;
    amount: string;
    /** Category slug */
    type: string;
    expense_date: string;
    reference_number: string;
    payment_method: string;
    receipt: File | null;
};
