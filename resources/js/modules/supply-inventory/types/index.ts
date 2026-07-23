/**
 * Supply inventory module types — mirrors SupplyInventoryController's
 * Inertia contract (items + stock transactions).
 */

export interface SupplyItem {
    id: number;
    name: string;
    category: string | null;
    unit: string;
    min_stock_level: number;
    current_stock: number;
    unit_cost: number;
    supplier: string | null;
    notes: string | null;
    is_active: boolean;
    is_low_stock: boolean;
    created_at: string | null;
}

export interface SupplyTransaction {
    id: number;
    item: { id: number; name: string; unit: string } | null;
    transaction_type: 'in' | 'out';
    quantity: number;
    unit_cost: number;
    total_cost: number;
    reference_number: string | null;
    notes: string | null;
    creator: { id: number; name: string } | null;
    created_at: string | null;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface SupplyFilters {
    search?: string;
    low_stock?: boolean;
    per_page?: number;
}

/** DCMIS item category options (translated via `supply.cat_*`). */
export const SUPPLY_CATEGORIES = [
    'anesthetic',
    'composite',
    'disposable',
    'instrument',
    'medication',
    'other',
] as const;

/** DCMIS unit options (translated via `supply.unit_*`). */
export const SUPPLY_UNITS = [
    'unit',
    'box',
    'vial',
    'piece',
    'pack',
    'bottle',
    'tube',
] as const;
