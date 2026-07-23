<?php

/**
 * Fixed clinical vocabulary for the Orthodontic Case Report (VIVAN form).
 * Backend validation reads from here; the frontend mirrors it in
 * resources/js/modules/ortho/constants.ts. These are standard ortho terms —
 * they do not vary per clinic, so they live in config, not the database.
 */
return [
    // Page 1 — extra-oral / functional exam. key => allowed single-choice values.
    'extraoral' => [
        'profile' => ['convex', 'concave', 'straight'],
        'facial_divergence' => ['anterior', 'posterior', 'straight'],
        'facial_symmetry' => ['symmetrical', 'asymmetrical'],
        'nasolabial_angle' => ['normal', 'acute', 'obtuse'],
        'tongue_size' => ['normal', 'small', 'large'],
        'tmj' => ['normal', 'pain', 'clicking'],
        'path_of_closure' => ['normal', 'deviated_left', 'deviated_right'],
        'shape_of_head' => ['mesocephalic', 'dolicocephalic', 'brachycephalic'],
        'shape_of_face' => ['round', 'oval', 'square'],
        'lips' => ['competent', 'incompetent', 'everted'],
        'mentolabial_sulcus' => ['normal', 'deep', 'shallow'],
        'tongue_activity' => ['normal', 'tongue_thrusting'],
        'frenum' => ['normal', 'abnormal'],
        'breathing' => ['oral', 'nasal', 'oronasal'],
    ],

    // Page 2 — intra-oral fill-in fields (free text, as blank lines on the form).
    'intraoral' => [
        'gums',
        'palate',
        'frenum',
        'overjet',
        'overbite',
        'molar_relationship',
        'canine_relationship',
    ],

    // Page 2 — malocclusion detail checklist (boolean flags present/absent).
    'malocclusion' => [
        'crowding',
        'spacing',
        'open_bite',
        'deep_bite',
        'rotation',
        'proclination',
        'anterior_cross_bite',
        'posterior_cross_bite',
    ],

    // Page 3 — diagnostic aids checklist (boolean flags).
    'diagnostic_aids' => [
        'study_models',
        'photographs',
        'opg',
        'lateral_cephalogram',
        'bitewing',
        'occlusal',
    ],

    // Page 4 — per-visit procedure grid fields (per arch: MAX / MAND).
    'visit_procedures' => [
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
    ],

    // Doctor specialties (users.specialty).
    'specialties' => [
        'general',
        'orthodontist',
        'periodontist',
        'endodontist',
        'oral_surgeon',
        'other',
    ],
];
