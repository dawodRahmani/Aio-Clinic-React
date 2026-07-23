import { Link, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLogo from '@/components/app-logo';
import { NavGroup } from '@/components/nav-group';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    SIDEBAR_ENTRIES,
    SIDEBAR_SECTIONS,
    orderBySaved,
} from '@/components/sidebar-nav';
import type {
    SidebarEntry,
    SidebarPreferences,
    SidebarSection,
} from '@/components/sidebar-nav';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

interface SidebarPrefsProp extends Record<string, unknown> {
    sidebarPreferences?: SidebarPreferences;
}

export function AppSidebar() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { sidebarPreferences } = usePage<SidebarPrefsProp>().props;

    const order = sidebarPreferences?.order ?? [];
    const hidden = new Set(sidebarPreferences?.hidden ?? []);

    // Entries the current user may see, minus the ones they've hidden.
    const visible = SIDEBAR_ENTRIES.filter(
        (e) =>
            (e.permission === null || can(e.permission)) && !hidden.has(e.key),
    );

    // Section → ordered NavItems (respecting the saved order).
    const itemsFor = (section: SidebarSection): NavItem[] =>
        orderBySaved(
            visible.filter((e) => e.section === section),
            order,
        ).map((e: SidebarEntry) => ({
            title: t(e.titleKey),
            href: e.href,
            icon: e.icon,
        }));

    const coreNavItems = itemsFor('main');

    const meta = (section: SidebarSection) =>
        SIDEBAR_SECTIONS.find((s) => s.section === section)!;

    const buildGroup = (section: SidebarSection) => {
        const items = itemsFor(section);

        if (items.length === 0) {
            return null;
        }

        const m = meta(section);

        return { title: t(m.labelKey), icon: m.icon, items };
    };

    const prescriptionGroup = buildGroup('prescription');
    const financeGroup = buildGroup('finance');
    const hrGroup = buildGroup('hr');
    const settingsGroup = buildGroup('settings');

    const financeGroups = [financeGroup, hrGroup].filter(
        (g): g is NonNullable<typeof g> => g !== null,
    );

    return (
        <Sidebar collapsible="icon" variant="inset" side="right">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {coreNavItems.length > 0 && <NavMain items={coreNavItems} />}
                {prescriptionGroup && <NavGroup groups={[prescriptionGroup]} />}
                {financeGroups.length > 0 && (
                    <NavGroup
                        groups={financeGroups}
                        label={t('sidebar.financeSection')}
                    />
                )}
                {settingsGroup && <NavGroup groups={[settingsGroup]} />}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
