/**
 * Condition → colour for the realistic odontogram (inline hex so Tailwind's JIT
 * never purges it). Mirrors the standalone dental chart's palette/priority.
 */
import { CONDITION_PRIORITY } from '@/modules/dental-chart/types';
import type { ToothCondition } from '@/modules/dental-chart/types';

export const CONDITION_HEX: Record<ToothCondition, string> = {
    caries: '#facc15',
    filled: '#3b82f6',
    missing: '#9ca3af',
    crown: '#a855f7',
    implant: '#f97316',
    bridge: '#14b8a6',
    root_canal: '#dc2626',
    extraction_needed: '#dc2626',
    fracture: '#b45309',
    mobility: '#ec4899',
    healthy: '#10b981',
};

/** The dominant condition (by priority) that decides a tooth's status colour. */
export function dominantCondition(
    conditions: readonly string[] | undefined,
): ToothCondition | null {
    if (!conditions || conditions.length === 0) {
        return null;
    }

    for (const condition of CONDITION_PRIORITY) {
        if (conditions.includes(condition)) {
            return condition;
        }
    }

    return null;
}
