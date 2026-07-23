/**
 * Fixed clinical vocabulary for the Orthodontic Case Report (VIVAN form).
 * Mirrors config/ortho.php on the backend. Labels are resolved through i18n
 * keys `ortho.opt.<value>` / `ortho.field.<key>` so the same value renders in
 * Dari or English.
 */

/** Extra-oral / functional exam — each row is a single-choice segmented control. */
export const EXTRAORAL_FIELDS: { key: string; options: string[] }[] = [
    { key: 'profile', options: ['convex', 'concave', 'straight'] },
    {
        key: 'facial_divergence',
        options: ['anterior', 'posterior', 'straight'],
    },
    { key: 'facial_symmetry', options: ['symmetrical', 'asymmetrical'] },
    { key: 'nasolabial_angle', options: ['normal', 'acute', 'obtuse'] },
    { key: 'tongue_size', options: ['normal', 'small', 'large'] },
    { key: 'tmj', options: ['normal', 'pain', 'clicking'] },
    {
        key: 'path_of_closure',
        options: ['normal', 'deviated_left', 'deviated_right'],
    },
    {
        key: 'shape_of_head',
        options: ['mesocephalic', 'dolicocephalic', 'brachycephalic'],
    },
    { key: 'shape_of_face', options: ['round', 'oval', 'square'] },
    { key: 'lips', options: ['competent', 'incompetent', 'everted'] },
    { key: 'mentolabial_sulcus', options: ['normal', 'deep', 'shallow'] },
    { key: 'tongue_activity', options: ['normal', 'tongue_thrusting'] },
    { key: 'frenum', options: ['normal', 'abnormal'] },
    { key: 'breathing', options: ['oral', 'nasal', 'oronasal'] },
];

/** Intra-oral fill-in fields (free text, blank lines on the paper form). */
export const INTRAORAL_FIELDS: string[] = [
    'gums',
    'palate',
    'frenum',
    'overjet',
    'overbite',
    'molar_relationship',
    'canine_relationship',
];

/** Malocclusion detail — boolean checklist. */
export const MALOCCLUSION_FLAGS: string[] = [
    'crowding',
    'spacing',
    'open_bite',
    'deep_bite',
    'rotation',
    'proclination',
    'anterior_cross_bite',
    'posterior_cross_bite',
];

/** Diagnostic aids — boolean checklist. */
export const DIAGNOSTIC_AIDS: string[] = [
    'study_models',
    'photographs',
    'opg',
    'lateral_cephalogram',
    'bitewing',
    'occlusal',
];

/** Per-visit procedure grid columns (each captured for MAX and MAND). */
export const VISIT_PROCEDURES: string[] = [
    'bracket',
    'wire',
    'e_chain',
    'o_ring',
    'ligature_wire',
    'band',
    'open_coil_spring',
    'closed_coil_spring',
    'bite_plane',
    'retainer_fix',
    'retainer_removable',
];

/** FDI tooth numbering for the dentition chart. */
export const PERMANENT_UPPER = [
    18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28,
];
export const PERMANENT_LOWER = [
    48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
];
export const PRIMARY_UPPER = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const PRIMARY_LOWER = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export const SPECIALTIES = [
    'general',
    'orthodontist',
    'periodontist',
    'endodontist',
    'oral_surgeon',
    'other',
] as const;

export type Specialty = (typeof SPECIALTIES)[number];
