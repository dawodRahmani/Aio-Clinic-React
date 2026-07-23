import { Head, router, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import Heading from '@/components/heading';
import {
    SIDEBAR_ENTRIES,
    SIDEBAR_SECTIONS,
    orderBySaved,
} from '@/components/sidebar-nav';
import type {
    SidebarPreferences,
    SidebarSection,
} from '@/components/sidebar-nav';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    preferences: SidebarPreferences;
}

/** Links that must never be hidden (escape hatches). */
const LOCKED = new Set(['dashboard', 'settings']);

export default function SidebarSettings() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { preferences } = usePage<Props>().props;

    // Only entries the current user is allowed to see.
    const allowed = SIDEBAR_ENTRIES.filter(
        (e) => e.permission === null || can(e.permission),
    );

    // Working state: keys per section (ordered) + the hidden set.
    const [sections, setSections] = useState<Record<SidebarSection, string[]>>(
        () => {
            const grouped = {} as Record<SidebarSection, string[]>;

            for (const { section } of SIDEBAR_SECTIONS) {
                grouped[section] = orderBySaved(
                    allowed.filter((e) => e.section === section),
                    preferences.order,
                ).map((e) => e.key);
            }

            return grouped;
        },
    );
    const [hidden, setHidden] = useState<Set<string>>(
        () => new Set(preferences.hidden),
    );
    const [saving, setSaving] = useState(false);

    const entryByKey = (key: string) => allowed.find((e) => e.key === key)!;

    const move = (section: SidebarSection, index: number, delta: number) => {
        setSections((prev) => {
            const keys = [...prev[section]];
            const target = index + delta;

            if (target < 0 || target >= keys.length) {
                return prev;
            }

            [keys[index], keys[target]] = [keys[target], keys[index]];

            return { ...prev, [section]: keys };
        });
    };

    const toggleHidden = (key: string) => {
        if (LOCKED.has(key)) {
            return;
        }

        setHidden((prev) => {
            const next = new Set(prev);

            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }

            return next;
        });
    };

    const save = () => {
        // Full order = every visible key, section by section, in shown order.
        const order = SIDEBAR_SECTIONS.flatMap(
            ({ section }) => sections[section],
        );

        setSaving(true);
        router.post(
            '/settings/sidebar',
            { order, hidden: [...hidden] },
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t('sidebar_settings.saved')),
                onError: () => toast.error(t('sidebar_settings.saveFailed')),
                onFinish: () => setSaving(false),
            },
        );
    };

    const resetDefaults = () => {
        const grouped = {} as Record<SidebarSection, string[]>;

        for (const { section } of SIDEBAR_SECTIONS) {
            grouped[section] = allowed
                .filter((e) => e.section === section)
                .map((e) => e.key);
        }

        setSections(grouped);
        setHidden(new Set());
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('settings.title'), href: '/settings/profile' },
        { title: t('sidebar_settings.nav'), href: '/settings/sidebar' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('sidebar_settings.title')} />
            <h1 className="sr-only">{t('sidebar_settings.title')}</h1>

            <SettingsLayout>
                <div className="space-y-6">
                    <div className="flex items-start justify-between gap-3">
                        <Heading
                            variant="small"
                            title={t('sidebar_settings.title')}
                            description={t('sidebar_settings.description')}
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={resetDefaults}
                            className="shrink-0"
                        >
                            <RotateCcw className="me-2 size-4" />
                            {t('sidebar_settings.reset')}
                        </Button>
                    </div>

                    <div className="space-y-6">
                        {SIDEBAR_SECTIONS.map(({ section, labelKey }) => {
                            const keys = sections[section];

                            if (!keys || keys.length === 0) {
                                return null;
                            }

                            return (
                                <div key={section} className="space-y-2">
                                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                        {t(labelKey)}
                                    </p>
                                    <div className="overflow-hidden rounded-xl border border-border/60">
                                        {keys.map((key, index) => {
                                            const entry = entryByKey(key);
                                            const Icon = entry.icon;
                                            const isHidden = hidden.has(key);
                                            const locked = LOCKED.has(key);

                                            return (
                                                <div
                                                    key={key}
                                                    className={cn(
                                                        'flex items-center gap-3 border-b border-border/60 bg-card px-3 py-2.5 last:border-b-0',
                                                        isHidden &&
                                                            'opacity-50',
                                                    )}
                                                >
                                                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                                                    <span className="flex-1 truncate text-sm font-medium">
                                                        {t(entry.titleKey)}
                                                    </span>

                                                    {/* Reorder */}
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-7"
                                                        disabled={index === 0}
                                                        onClick={() =>
                                                            move(
                                                                section,
                                                                index,
                                                                -1,
                                                            )
                                                        }
                                                        aria-label={t(
                                                            'sidebar_settings.moveUp',
                                                        )}
                                                    >
                                                        <ArrowUp className="size-4" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-7"
                                                        disabled={
                                                            index ===
                                                            keys.length - 1
                                                        }
                                                        onClick={() =>
                                                            move(
                                                                section,
                                                                index,
                                                                1,
                                                            )
                                                        }
                                                        aria-label={t(
                                                            'sidebar_settings.moveDown',
                                                        )}
                                                    >
                                                        <ArrowDown className="size-4" />
                                                    </Button>

                                                    {/* Show / hide */}
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className={cn(
                                                            'size-7',
                                                            !isHidden &&
                                                                'text-emerald-600 dark:text-emerald-400',
                                                        )}
                                                        disabled={locked}
                                                        onClick={() =>
                                                            toggleHidden(key)
                                                        }
                                                        aria-label={
                                                            isHidden
                                                                ? t(
                                                                      'sidebar_settings.show',
                                                                  )
                                                                : t(
                                                                      'sidebar_settings.hide',
                                                                  )
                                                        }
                                                        title={
                                                            locked
                                                                ? t(
                                                                      'sidebar_settings.cannotHide',
                                                                  )
                                                                : undefined
                                                        }
                                                    >
                                                        {isHidden ? (
                                                            <EyeOff className="size-4" />
                                                        ) : (
                                                            <Eye className="size-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <Separator />

                    <Button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        {t('common.save')}
                    </Button>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
