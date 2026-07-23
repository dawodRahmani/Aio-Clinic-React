/**
 * Services module types — mirrors ServiceController's Inertia contract.
 */

/** Whether a service is applied to a single tooth or to the whole mouth. */
export type ServiceScope = 'general' | 'specific';

export interface Service {
    id: number;
    code: string;
    name: string;
    scope: ServiceScope;
    description: string | null;
    base_price: number;
    is_active: boolean;
    created_at: string | null;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface ServiceFilters {
    search?: string;
}
