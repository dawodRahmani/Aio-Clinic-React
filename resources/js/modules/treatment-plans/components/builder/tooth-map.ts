/**
 * FDI tooth mapping for the unified treatment builder.
 *
 * The odontogram works in full FDI numbers ("16", "52"…) for display and for
 * the shared dental-chart conditions, while the backend plan items store a
 * `quadrant` (Q1–Q4) + a `tooth_number` token (adult "1"–"8" / primary "A"–"E").
 * These helpers convert between the two and resolve the realistic tooth SVG +
 * orientation for each position.
 */

import incisorSvg from '../../assets/teeth/11.svg';
import canineSvg from '../../assets/teeth/13.svg';
import premolarSvg from '../../assets/teeth/14.svg';
import molarSvg from '../../assets/teeth/16.svg';
import type { Quadrant } from '../../types';

export type Dentition = 'adult' | 'primary';
export type Arch = 'upper' | 'lower';

export interface ArchRow {
    right: string[];
    left: string[];
}

export interface DentitionLayout {
    upper: ArchRow;
    lower: ArchRow;
}

/** FDI layouts — identical anatomy to the standalone dental chart. */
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

/** First FDI digit → quadrant (adult 1–4, primary 5–8). */
const QUADRANT_BY_FIRST_DIGIT: Record<string, Quadrant> = {
    '1': 'Q1',
    '2': 'Q2',
    '3': 'Q3',
    '4': 'Q4',
    '5': 'Q1',
    '6': 'Q2',
    '7': 'Q3',
    '8': 'Q4',
};

const A_CHAR = 'A'.charCodeAt(0);

/** Full FDI ("16", "52") → { quadrant, tooth_number token } for the backend. */
export function fdiToPlanKey(fdi: string): {
    quadrant: Quadrant;
    tooth_number: string;
} {
    const first = fdi[0];
    const second = fdi[1];
    const quadrant = QUADRANT_BY_FIRST_DIGIT[first] ?? 'Q1';
    const isPrimary = ['5', '6', '7', '8'].includes(first);

    // Adult keeps the position digit; primary maps 1–5 → A–E.
    const tooth_number = isPrimary
        ? String.fromCharCode(A_CHAR + (Number(second) - 1))
        : second;

    return { quadrant, tooth_number };
}

const FIRST_DIGIT_ADULT: Record<Quadrant, string> = {
    Q1: '1',
    Q2: '2',
    Q3: '3',
    Q4: '4',
};

const FIRST_DIGIT_PRIMARY: Record<Quadrant, string> = {
    Q1: '5',
    Q2: '6',
    Q3: '7',
    Q4: '8',
};

/** Reverse of {@link fdiToPlanKey} — rebuild the FDI key for edit prefill. */
export function planKeyToFdi(quadrant: Quadrant, token: string): string {
    const isPrimary = /^[A-E]$/i.test(token);

    if (isPrimary) {
        const pos = token.toUpperCase().charCodeAt(0) - A_CHAR + 1; // A→1

        return `${FIRST_DIGIT_PRIMARY[quadrant]}${pos}`;
    }

    return `${FIRST_DIGIT_ADULT[quadrant]}${token}`;
}

/** The realistic SVG template for a tooth, by its position within the quadrant. */
export function toothSvg(fdi: string): string {
    const pos = Number(fdi[1]);
    const isPrimary = ['5', '6', '7', '8'].includes(fdi[0]);

    if (isPrimary) {
        // Primary: 1–2 incisor, 3 canine, 4–5 molar.
        if (pos <= 2) {
            return incisorSvg;
        }

        if (pos === 3) {
            return canineSvg;
        }

        return molarSvg;
    }

    // Adult: 1–2 incisor, 3 canine, 4–5 premolar, 6–8 molar.
    if (pos <= 2) {
        return incisorSvg;
    }

    if (pos === 3) {
        return canineSvg;
    }

    if (pos <= 5) {
        return premolarSvg;
    }

    return molarSvg;
}

/**
 * CSS transform to orient a tooth. The source SVG is drawn for the upper-right
 * quadrant (crown pointing down toward the bite). Following the template's own
 * rule, the lower jaw is rotated 180° and the patient's left side is mirrored
 * horizontally — so crowns face the midline in both arches, like a printed
 * odontogram. Flip a sign here if the anatomy ever looks inverted.
 */
export function toothTransform(fdi: string): string {
    const quadrant = QUADRANT_BY_FIRST_DIGIT[fdi[0]] ?? 'Q1';
    const isLower = quadrant === 'Q3' || quadrant === 'Q4';
    const isLeft = quadrant === 'Q2' || quadrant === 'Q3';

    let sx = 1;
    let sy = 1;

    if (isLower) {
        // Rotate 180° for the lower jaw.
        sx = -1;
        sy = -1;
    }

    if (isLeft) {
        // Mirror the patient's left side horizontally.
        sx = -sx;
    }

    return `scale(${sx}, ${sy})`;
}
