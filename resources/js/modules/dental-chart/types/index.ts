/**
 * Dental chart (odontogram) types + condition metadata.
 * Mirrors the `patient.dental_chart` prop contract of PatientController@show:
 * `{ id, notes, teeth: { [tooth_number]: { conditions, surface_notes } } }`.
 */

/** The 11 tooth conditions — keys match the backend exactly. */
export const TOOTH_CONDITIONS = [
    'caries',
    'filled',
    'missing',
    'crown',
    'implant',
    'bridge',
    'root_canal',
    'extraction_needed',
    'fracture',
    'mobility',
    'healthy',
] as const;

export type ToothCondition = (typeof TOOTH_CONDITIONS)[number];

/** Per-tooth record stored on the chart. */
export interface DentalToothData {
    conditions: ToothCondition[];
    surface_notes: string | null;
}

/** The `patient.dental_chart` payload (teeth may be an empty object). */
export interface DentalChartData {
    id: number;
    notes: string | null;
    teeth: Record<string, DentalToothData>;
}

/**
 * Dominant-condition priority — the first condition of a tooth found in this
 * list decides the tooth's fill colour on the odontogram.
 */
export const CONDITION_PRIORITY: readonly ToothCondition[] = [
    'missing',
    'crown',
    'implant',
    'bridge',
    'root_canal',
    'extraction_needed',
    'caries',
    'filled',
    'fracture',
    'mobility',
    'healthy',
];

/**
 * Full fill classes per condition (bg + text). Complete class names so
 * Tailwind's JIT never purges them.
 */
export const CONDITION_FILL_CLASSES: Record<ToothCondition, string> = {
    caries: 'bg-yellow-400 text-yellow-900',
    filled: 'bg-blue-500 text-white',
    missing:
        'bg-gray-300 text-gray-500 line-through dark:bg-gray-600 dark:text-gray-400',
    crown: 'bg-purple-500 text-white',
    implant: 'bg-orange-500 text-white',
    bridge: 'bg-teal-500 text-white',
    root_canal: 'bg-red-600 text-white',
    extraction_needed:
        'border-2 border-red-600 bg-white text-red-600 dark:bg-gray-800',
    fracture: 'bg-amber-700 text-white',
    mobility: 'bg-pink-500 text-white',
    healthy: 'bg-emerald-500 text-white',
};

/** Small colour swatches for the legend / checkbox rows. */
export const CONDITION_SWATCH_CLASSES: Record<ToothCondition, string> = {
    caries: 'bg-yellow-400',
    filled: 'bg-blue-500',
    missing: 'bg-gray-300 dark:bg-gray-600',
    crown: 'bg-purple-500',
    implant: 'bg-orange-500',
    bridge: 'bg-teal-500',
    root_canal: 'bg-red-600',
    extraction_needed: 'border-2 border-red-600 bg-white dark:bg-gray-800',
    fracture: 'bg-amber-700',
    mobility: 'bg-pink-500',
    healthy: 'bg-emerald-500',
};

/** Fill for a tooth with no recorded conditions. */
export const EMPTY_TOOTH_CLASSES =
    'border border-border bg-background text-muted-foreground';

/** Resolve the odontogram fill classes for a tooth's condition list. */
export function getToothFillClasses(
    conditions: readonly string[] | undefined,
): string {
    if (!conditions || conditions.length === 0) {
        return EMPTY_TOOTH_CLASSES;
    }

    for (const condition of CONDITION_PRIORITY) {
        if (conditions.includes(condition)) {
            return CONDITION_FILL_CLASSES[condition];
        }
    }

    return EMPTY_TOOTH_CLASSES;
}

/* ----------------------------------------------------------------------------
 | FDI numbering layouts
 |----------------------------------------------------------------------------
 | Adult:   Upper 18-11 | 21-28   Lower 48-41 | 31-38
 | Primary: Upper 55-51 | 61-65   Lower 85-81 | 71-75
 | "right"/"left" are the patient's quadrants, rendered LTR (patient's right
 | appears on the viewer's left — the chart is always dir="ltr").
 */

export type Dentition = 'adult' | 'primary';

export interface ArchLayout {
    right: string[];
    left: string[];
}

export interface DentitionLayout {
    upper: ArchLayout;
    lower: ArchLayout;
}

export const FDI_LAYOUTS: Record<Dentition, DentitionLayout> = {
    adult: {
        upper: {
            right: ['18', '17', '16', '15', '14', '13', '12', '11'],
            left: ['21', '22', '23', '24', '25', '26', '27', '28'],
        },
        lower: {
            right: ['48', '47', '46', '45', '44', '43', '42', '41'],
            left: ['31', '32', '33', '34', '35', '36', '37', '38'],
        },
    },
    primary: {
        upper: {
            right: ['55', '54', '53', '52', '51'],
            left: ['61', '62', '63', '64', '65'],
        },
        lower: {
            right: ['85', '84', '83', '82', '81'],
            left: ['71', '72', '73', '74', '75'],
        },
    },
};
