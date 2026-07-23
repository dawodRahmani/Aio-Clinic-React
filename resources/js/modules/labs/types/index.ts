// Shared types for the Laboratory module (Phase 6).
// Mirrors the backend contract from Laboratory / LabService / LabOrder / LabOrderPayment controllers.

export type LabOrderStatus =
    | 'pending'
    | 'sent_for_confirmation'
    | 'in_progress'
    | 'completed'
    | 'delivered'
    | 'cancelled';

export interface Laboratory {
    id: number;
    name: string;
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    payment_terms: number;
    discount_percentage: number;
    is_active: boolean;
    notes: string | null;
    services_count?: number;
    orders_count?: number;
}

export interface LabService {
    id: number;
    laboratory_id: number;
    service_name: string;
    service_code: string | null;
    description: string | null;
    unit_price: number;
    estimated_days: number;
    is_active: boolean;
}

/** Active-service option for the order item repeater. */
export interface LabServiceOption {
    id: number;
    service_name: string;
    service_code: string | null;
    unit_price: number;
    estimated_days: number;
}

export interface LabOrderPatient {
    id: number;
    full_name: string;
    surname: string | null;
    patient_code: string | null;
}

export interface LabOrder {
    id: number;
    order_number: string;
    patient_id: number | null;
    patient: LabOrderPatient | null;
    order_date: string;
    due_date: string | null;
    delivery_date: string | null;
    status: LabOrderStatus;
    subtotal: number;
    discount_amount: number;
    total_amount: number;
    paid_amount: number;
    balance_due: number;
    notes: string | null;
}

export interface LabOrderItem {
    id: number;
    lab_service_id: number;
    service_name: string;
    tooth_numbers: string | null;
    quantity: number;
    unit_price: number;
    total_price: number;
    notes: string | null;
}

export interface LabPayment {
    id: number;
    payment_date: string;
    amount: number;
    payment_method: string | null;
    reference_number: string | null;
    notes: string | null;
    created_by_name: string | null;
}

export interface LabOrderDetail extends LabOrder {
    items: LabOrderItem[];
    payments: LabPayment[];
    created_by_name: string | null;
    created_at: string;
}

/** Form input for an order item (prices are computed server-side). */
export interface LabOrderItemInput {
    lab_service_id: number | '';
    tooth_numbers?: string;
    quantity: number;
    notes?: string;
}

export interface Paginated<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page?: number;
    last_page?: number;
    total?: number;
    per_page?: number;
    meta?: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        per_page: number;
    };
}

export const LAB_ORDER_STATUSES: LabOrderStatus[] = [
    'pending',
    'sent_for_confirmation',
    'in_progress',
    'completed',
    'delivered',
    'cancelled',
];
