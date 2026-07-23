/** Builder-only state types for the unified treatment flow. */

/** One procedure line — danfa's Procedure · Qty · Price row. */
export interface LineItem {
    service_id: number | '';
    quantity: number;
    /** Unit price; defaults to the service base price, editable. */
    price: number;
    note?: string;
}

/** FDI tooth number → its procedure line-items. */
export type ToothSelection = Record<string, LineItem[]>;

/** A whole-mouth / general service line (may carry an existing row id on edit). */
export interface GeneralLine extends LineItem {
    id?: number;
}

export function emptyLine(): LineItem {
    return { service_id: '', quantity: 1, price: 0, note: '' };
}
