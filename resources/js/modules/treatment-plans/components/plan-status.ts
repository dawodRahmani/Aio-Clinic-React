import type { PlanStatus } from '../types';

/** i18n sub-keys under `treatment.*` for the plan status. */
export const PLAN_STATUS_LABEL_KEYS: Record<PlanStatus, string> = {
    pending: 'status_pending',
    in_progress: 'status_in_progress',
    completed: 'status_completed',
    cancelled: 'status_cancelled',
};

/** Badge color classes per plan status (matches the appointment badges). */
export const PLAN_STATUS_BADGES: Record<PlanStatus, string> = {
    pending:
        'border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    in_progress:
        'border-blue-200 bg-blue-100 text-blue-800 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    cancelled:
        'border-red-200 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-900/30 dark:text-red-300',
};
