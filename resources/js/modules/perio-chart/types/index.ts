/**
 * Periodontal chart module types + shared constants.
 * Mirrors the PerioChartController contract:
 *  - summaries arrive on the profile page as `patient.perio_charts`
 *  - full teeth data is fetched on demand from GET /patients/{id}/perio-charts/{chartId}
 */

/** One row of the chart selector / history (summaries, latest first). */
export interface PerioChartSummary {
    id: number;
    chart_date: string | null;
    doctor: { id: number; name: string } | null;
    notes: string | null;
    avg_pocket_depth: number | null;
}

/** 6-point measurements of a single tooth (3 buccal + 3 lingual sites). */
export interface PerioToothData {
    pocket_depths_buccal: number[];
    pocket_depths_lingual: number[];
    bleeding_buccal: boolean[];
    bleeding_lingual: boolean[];
    recession_buccal: number[];
    recession_lingual: number[];
    mobility: number;
    furcation: number;
}

/** Full chart payload returned by the JSON show endpoint. */
export interface PerioChartFull {
    id: number;
    chart_date: string | null;
    notes: string | null;
    teeth: Record<string, PerioToothData>;
}

/** FDI upper arch, left-to-right as displayed (patient's right → left). */
export const UPPER_TEETH: string[] = [
    '18',
    '17',
    '16',
    '15',
    '14',
    '13',
    '12',
    '11',
    '21',
    '22',
    '23',
    '24',
    '25',
    '26',
    '27',
    '28',
];

/** FDI lower arch, left-to-right as displayed. */
export const LOWER_TEETH: string[] = [
    '48',
    '47',
    '46',
    '45',
    '44',
    '43',
    '42',
    '41',
    '31',
    '32',
    '33',
    '34',
    '35',
    '36',
    '37',
    '38',
];

/** Teeth that start the second quadrant of each arch (midline separator). */
export const MIDLINE_TEETH = ['21', '31'];

/** Default blank tooth data (matches the backend defaults). */
export function blankToothData(): PerioToothData {
    return {
        pocket_depths_buccal: [0, 0, 0],
        pocket_depths_lingual: [0, 0, 0],
        bleeding_buccal: [false, false, false],
        bleeding_lingual: [false, false, false],
        recession_buccal: [0, 0, 0],
        recession_lingual: [0, 0, 0],
        mobility: 0,
        furcation: 0,
    };
}

/**
 * Pocket-depth severity color coding:
 * 1–3 mm healthy (green), 4–5 mm at risk (yellow), ≥6 mm pathologic (red).
 * 0 / empty renders neutral.
 */
export function pocketDepthClass(value: number): string {
    if (value >= 6) {
        return 'bg-red-500 text-white';
    }

    if (value >= 4) {
        return 'bg-yellow-400 text-gray-900';
    }

    if (value >= 1) {
        return 'bg-green-500 text-white';
    }

    return 'bg-muted text-muted-foreground';
}

/** Checked bleeding sites are highlighted red. */
export const BLEEDING_ACCENT_CLASS = 'accent-red-500';

/**
 * Shared row heights — the labels column (perio-grid) and every tooth column
 * (perio-tooth-column) must stay perfectly aligned, so both import these.
 */
export const PERIO_ROW = {
    pd: 'h-7',
    bleed: 'h-6',
    recession: 'h-9',
    tooth: 'h-12',
    mobility: 'h-7',
    furcation: 'h-7',
} as const;
