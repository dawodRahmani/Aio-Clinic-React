import type { LucideIcon } from 'lucide-react';
import {
    Archive,
    BookOpen,
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    ClipboardList,
    CreditCard,
    FilePlus2,
    FileSignature,
    FileText,
    FlaskConical,
    KeyRound,
    Landmark,
    LayoutGrid,
    ListOrdered,
    Pill,
    ReceiptText,
    ScrollText,
    Settings,
    Shapes,
    Shield,
    ShieldCheck,
    Stethoscope,
    Tags,
    UserPlus,
    Users,
    UsersRound,
    Wallet,
    Wrench,
} from 'lucide-react';

/**
 * Sidebar sections, in their fixed top-to-bottom order. Items can be
 * reordered and hidden *within* a section from Settings → Sidebar, but a
 * section's items always stay together (e.g. "Drugs" stays under Prescription).
 */
export type SidebarSection =
    | 'main'
    | 'prescription'
    | 'finance'
    | 'hr'
    | 'settings';

export interface SidebarEntry {
    /** Stable identifier used by saved preferences (never translated). */
    key: string;
    /** i18n key under `sidebar.*` for the label. */
    titleKey: string;
    href: string;
    icon: LucideIcon;
    /** Permission required to see it (null = always visible). */
    permission: string | null;
    section: SidebarSection;
}

/** Saved per-clinic sidebar customization. */
export interface SidebarPreferences {
    /** Item keys in the desired order (within their section). */
    order: string[];
    /** Item keys the user chose to hide. */
    hidden: string[];
}

/** Section header metadata (label + collapsible group icon). */
export const SIDEBAR_SECTIONS: {
    section: SidebarSection;
    labelKey: string;
    icon: LucideIcon;
    /** true → rendered as a collapsible group; false → flat top-level list. */
    grouped: boolean;
}[] = [
    {
        section: 'main',
        labelKey: 'sidebar.platform',
        icon: LayoutGrid,
        grouped: false,
    },
    {
        section: 'prescription',
        labelKey: 'sidebar.prescription',
        icon: ClipboardList,
        grouped: true,
    },
    {
        section: 'finance',
        labelKey: 'sidebar.financeGroup',
        icon: Landmark,
        grouped: true,
    },
    { section: 'hr', labelKey: 'sidebar.hrGroup', icon: Users, grouped: true },
    {
        section: 'settings',
        labelKey: 'sidebar.settingsGroup',
        icon: Settings,
        grouped: true,
    },
];

/**
 * Every sidebar entry, in DEFAULT order. Permission gating mirrors the
 * original AppSidebar. `settings` has no permission — always available.
 */
export const SIDEBAR_ENTRIES: SidebarEntry[] = [
    // ── main (flat, top-level) ───────────────────────────────
    {
        key: 'dashboard',
        titleKey: 'sidebar.dashboard',
        href: '/dashboard',
        icon: LayoutGrid,
        permission: null,
        section: 'main',
    },
    {
        key: 'patients',
        titleKey: 'sidebar.patients',
        href: '/patients',
        icon: UsersRound,
        permission: 'patients.view',
        section: 'main',
    },
    {
        key: 'appointments',
        titleKey: 'sidebar.appointments',
        href: '/appointments',
        icon: CalendarClock,
        permission: 'appointments.view',
        section: 'main',
    },
    {
        key: 'appointment_calendar',
        titleKey: 'sidebar.appointment_calendar',
        href: '/appointments/calendar',
        icon: CalendarDays,
        permission: 'appointment.view',
        section: 'main',
    },
    {
        key: 'waiting_room',
        titleKey: 'sidebar.waiting_room',
        href: '/waiting-room',
        icon: ListOrdered,
        permission: 'appointment.view',
        section: 'main',
    },
    {
        key: 'visits',
        titleKey: 'sidebar.visits',
        href: '/visits',
        icon: Stethoscope,
        permission: 'visits.view',
        section: 'main',
    },
    {
        key: 'labs',
        titleKey: 'sidebar.labs',
        href: '/laboratories',
        icon: FlaskConical,
        permission: 'lab.view',
        section: 'main',
    },
    {
        key: 'consent_forms',
        titleKey: 'sidebar.consent_forms',
        href: '/consent-forms',
        icon: FileSignature,
        permission: 'consent_forms.view',
        section: 'main',
    },
    {
        key: 'supply_inventory',
        titleKey: 'sidebar.supply_inventory',
        href: '/supply-inventory',
        icon: Archive,
        permission: 'supply_inventory.view',
        section: 'main',
    },
    {
        key: 'services',
        titleKey: 'sidebar.services',
        href: '/services',
        icon: Wrench,
        permission: 'service.view',
        section: 'main',
    },

    // ── prescription ─────────────────────────────────────────
    {
        key: 'new_prescription',
        titleKey: 'sidebar.new_prescription',
        href: '/prescription/new',
        icon: FilePlus2,
        permission: 'prescription.create',
        section: 'prescription',
    },
    {
        key: 'drugs',
        titleKey: 'sidebar.drugs',
        href: '/prescription/drugs',
        icon: Pill,
        permission: 'drugs.view',
        section: 'prescription',
    },
    {
        key: 'drug_forms',
        titleKey: 'sidebar.drug_forms',
        href: '/prescription/drug-forms',
        icon: Shapes,
        permission: 'drug_forms.view',
        section: 'prescription',
    },
    {
        key: 'clinical_data',
        titleKey: 'sidebar.clinical_data',
        href: '/prescription/clinical-data',
        icon: Tags,
        permission: 'clinical_terms.view',
        section: 'prescription',
    },
    {
        key: 'templates',
        titleKey: 'sidebar.templates',
        href: '/prescription/templates',
        icon: FileText,
        permission: 'prescription_templates.view',
        section: 'prescription',
    },

    // ── finance ──────────────────────────────────────────────
    {
        key: 'accounting',
        titleKey: 'sidebar.accounting',
        href: '/accounting',
        icon: BookOpen,
        permission: 'finance.view',
        section: 'finance',
    },
    {
        key: 'financial_report',
        titleKey: 'sidebar.financial_report',
        href: '/financial-report',
        icon: ScrollText,
        permission: 'expense.view',
        section: 'finance',
    },
    {
        key: 'expenses',
        titleKey: 'sidebar.expenses',
        href: '/expenses',
        icon: CreditCard,
        permission: 'expense.view',
        section: 'finance',
    },

    // ── hr ───────────────────────────────────────────────────
    {
        key: 'employees',
        titleKey: 'sidebar.employees',
        href: '/employees',
        icon: Users,
        permission: 'employees.view',
        section: 'hr',
    },
    {
        key: 'salaries',
        titleKey: 'sidebar.salaries',
        href: '/salaries',
        icon: Wallet,
        permission: 'salaries.view',
        section: 'hr',
    },
    {
        key: 'payroll',
        titleKey: 'sidebar.payroll',
        href: '/payroll',
        icon: ReceiptText,
        permission: 'salaries.view',
        section: 'hr',
    },
    {
        key: 'attendance',
        titleKey: 'sidebar.attendance',
        href: '/attendance',
        icon: CalendarCheck,
        permission: 'attendance.view',
        section: 'hr',
    },

    // ── settings ─────────────────────────────────────────────
    {
        key: 'users',
        titleKey: 'sidebar.users',
        href: '/users',
        icon: ShieldCheck,
        permission: 'users.view',
        section: 'settings',
    },
    {
        key: 'doctors',
        titleKey: 'sidebar.doctors',
        href: '/doctors',
        icon: UserPlus,
        permission: 'user.view',
        section: 'settings',
    },
    {
        key: 'roles',
        titleKey: 'sidebar.roles',
        href: '/roles',
        icon: Shield,
        permission: 'settings.manage',
        section: 'settings',
    },
    {
        key: 'permissions',
        titleKey: 'sidebar.permissions',
        href: '/permissions',
        icon: KeyRound,
        permission: 'settings.manage',
        section: 'settings',
    },
    {
        key: 'settings',
        titleKey: 'sidebar.settings',
        href: '/settings/profile',
        icon: Settings,
        permission: null,
        section: 'settings',
    },
];

/** Order entries within a section by the saved `order` (unknown keys keep their default position). */
export function orderBySaved<T extends { key: string }>(
    items: T[],
    order: string[],
): T[] {
    const rank = new Map(order.map((k, i) => [k, i]));

    return items
        .map((item, index) => ({ item, index }))
        .sort((a, b) => {
            const ra = rank.get(a.item.key) ?? Number.POSITIVE_INFINITY;
            const rb = rank.get(b.item.key) ?? Number.POSITIVE_INFINITY;

            // Fall back to original index so unknown/tied keys stay stable.
            return ra - rb || a.index - b.index;
        })
        .map(({ item }) => item);
}
