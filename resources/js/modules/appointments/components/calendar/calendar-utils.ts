import jalaali from 'jalaali-js';
import type { AppointmentRow } from '../../types';

const pad = (n: number) => String(n).padStart(2, '0');

/** 30-minute grid rows from 08:00 to 19:00 (last slot starts 18:30). */
export const TIME_SLOTS: string[] = (() => {
    const slots: string[] = [];

    for (let h = 8; h < 19; h++) {
        slots.push(`${pad(h)}:00`, `${pad(h)}:30`);
    }

    return slots;
})();

/** Floor an "HH:mm" time to its 30-minute grid slot, clamped to the grid. */
export function slotForTime(time: string | null): string {
    if (!time) {
        return TIME_SLOTS[0];
    }

    const [h, m] = time.split(':').map(Number);

    if (Number.isNaN(h)) {
        return TIME_SLOTS[0];
    }

    const key = `${pad(h)}:${m >= 30 ? '30' : '00'}`;

    if (key < TIME_SLOTS[0]) {
        return TIME_SLOTS[0];
    }

    if (key > TIME_SLOTS[TIME_SLOTS.length - 1]) {
        return TIME_SLOTS[TIME_SLOTS.length - 1];
    }

    return key;
}

export interface StatusMeta {
    labelKey: string;
    badge: string;
    card: string;
}

/**
 * Effective visual status per DCMIS: a cancelled appointment always shows
 * as cancelled, otherwise the check-in status wins.
 */
export function effectiveStatus(a: AppointmentRow): string {
    return a.status === 'cancelled'
        ? 'cancelled'
        : (a.check_in_status ?? 'scheduled');
}

export const STATUS_META: Record<string, StatusMeta> = {
    scheduled: {
        labelKey: 'appointment_calendar.status_scheduled',
        badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
        card: 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/20',
    },
    arrived: {
        labelKey: 'appointment_calendar.status_arrived',
        badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
        card: 'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-900/20',
    },
    in_chair: {
        labelKey: 'appointment_calendar.status_in_chair',
        badge: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300',
        card: 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20',
    },
    done: {
        labelKey: 'appointment_calendar.status_done',
        badge: 'bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
        card: 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/30',
    },
    completed: {
        labelKey: 'appointment_calendar.status_completed',
        badge: 'bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300',
        card: 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/30',
    },
    no_show: {
        labelKey: 'appointment_calendar.status_no_show',
        badge: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
        card: 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20',
    },
    cancelled: {
        labelKey: 'appointment_calendar.status_cancelled',
        badge: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
        card: 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20',
    },
};

export function statusMeta(a: AppointmentRow): StatusMeta {
    return STATUS_META[effectiveStatus(a)] ?? STATUS_META.scheduled;
}

/** Add days to a "Y-m-d" ISO date string (local time). */
export function addDays(iso: string, days: number): string {
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + days);

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today's local date as "Y-m-d". */
export function todayIso(): string {
    const d = new Date();

    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 7 consecutive "Y-m-d" days starting at the given range start (Saturday). */
export function weekDays(startIso: string): string[] {
    return Array.from({ length: 7 }, (_, i) => addDays(startIso, i));
}

/** Localized short weekday name for a "Y-m-d" date. */
export function weekdayName(iso: string, lang: string): string {
    const locale = lang === 'en' ? 'en' : lang === 'pa' ? 'ps-AF' : 'fa-AF';

    return new Date(`${iso}T00:00:00`).toLocaleDateString(locale, {
        weekday: 'short',
    });
}

/** Shamsi day-of-month number for a "Y-m-d" Gregorian date. */
export function shamsiDayOfMonth(iso: string): number {
    const d = new Date(`${iso}T00:00:00`);

    return jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate()).jd;
}

/** Group a day's appointments by grid slot. */
export function groupBySlot(
    appointments: AppointmentRow[],
): Record<string, AppointmentRow[]> {
    const map: Record<string, AppointmentRow[]> = {};

    for (const a of appointments) {
        const slot = slotForTime(a.appointment_time);
        (map[slot] ??= []).push(a);
    }

    return map;
}

/** Group week appointments by day then by grid slot. */
export function groupByDayAndSlot(
    appointments: AppointmentRow[],
): Record<string, Record<string, AppointmentRow[]>> {
    const map: Record<string, Record<string, AppointmentRow[]>> = {};

    for (const a of appointments) {
        const slot = slotForTime(a.appointment_time);
        const day = (map[a.appointment_date] ??= {});
        (day[slot] ??= []).push(a);
    }

    return map;
}
