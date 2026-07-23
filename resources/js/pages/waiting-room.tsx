import { Head, router, usePage } from '@inertiajs/react';
import {
    ArrowLeftCircle,
    BadgeCheck,
    Clock,
    ListChecks,
    Sparkles,
    UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { WaitingRoomColumn } from '@/modules/appointments/components/waiting-room/waiting-room-column';
import { WalkInDialog } from '@/modules/appointments/components/waiting-room/walk-in-dialog';
import type {
    DoctorOption,
    PatientSearchResult,
    WaitingRoomGroups,
} from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    groups: WaitingRoomGroups;
    doctors: DoctorOption[];
    filters: { doctor?: string; q?: string };
    searchResults: PatientSearchResult[];
}

const ALL_DOCTORS = 'all';

export default function WaitingRoom() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { groups, doctors, filters } = usePage<Props>().props;

    const canEdit = can('appointment.edit');
    const [walkInOpen, setWalkInOpen] = useState(false);

    // Live board: refresh the groups every 30 seconds.
    useEffect(() => {
        const timer = setInterval(() => {
            router.reload({ only: ['groups'] });
        }, 30_000);

        return () => clearInterval(timer);
    }, []);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('waiting_room.title'), href: '/waiting-room' },
    ];

    function handleDoctorFilter(value: string) {
        router.get(
            '/waiting-room',
            value === ALL_DOCTORS ? {} : { doctor: value },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    }

    const tiles = [
        {
            labelKey: 'waiting_room.expected',
            count: groups.expected.length,
            className:
                'bg-blue-50 ring-blue-100 dark:bg-blue-900/20 dark:ring-blue-800',
            textClass: 'text-blue-600 dark:text-blue-400',
            countClass: 'text-blue-700 dark:text-blue-300',
        },
        {
            labelKey: 'waiting_room.waiting',
            count: groups.arrived.length,
            className:
                'bg-amber-50 ring-amber-100 dark:bg-amber-900/20 dark:ring-amber-800',
            textClass: 'text-amber-600 dark:text-amber-400',
            countClass: 'text-amber-700 dark:text-amber-300',
        },
        {
            labelKey: 'waiting_room.in_chair',
            count: groups.in_chair.length,
            className:
                'bg-emerald-50 ring-emerald-100 dark:bg-emerald-900/20 dark:ring-emerald-800',
            textClass: 'text-emerald-600 dark:text-emerald-400',
            countClass: 'text-emerald-700 dark:text-emerald-300',
        },
        {
            labelKey: 'waiting_room.completed',
            count: groups.completed.length,
            className:
                'bg-slate-50 ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700',
            textClass: 'text-slate-500 dark:text-slate-400',
            countClass: 'text-slate-700 dark:text-slate-300',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('waiting_room.title')} />

            <div className="flex h-full flex-1 flex-col gap-5 p-4 md:p-6">
                {/* Page header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md">
                            <ListChecks className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('waiting_room.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('waiting_room.subtitle')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {canEdit && (
                            <Button
                                onClick={() => setWalkInOpen(true)}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                <UserPlus className="me-2 size-4" />
                                {t('waiting_room.add_patient')}
                            </Button>
                        )}

                        {/* Doctor filter */}
                        <Select
                            value={filters.doctor ?? ALL_DOCTORS}
                            onValueChange={handleDoctorFilter}
                        >
                            <SelectTrigger className="h-9 w-44">
                                <SelectValue
                                    placeholder={t('waiting_room.all_doctors')}
                                />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={ALL_DOCTORS}>
                                    {t('waiting_room.all_doctors')}
                                </SelectItem>
                                {doctors.map((doctor) => (
                                    <SelectItem
                                        key={doctor.id}
                                        value={String(doctor.id)}
                                    >
                                        {doctor.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Summary count tiles */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {tiles.map((tile) => (
                        <div
                            key={tile.labelKey}
                            className={cn(
                                'rounded-xl px-4 py-3 ring-1',
                                tile.className,
                            )}
                        >
                            <p
                                className={cn(
                                    'text-xs font-medium tracking-wide uppercase',
                                    tile.textClass,
                                )}
                            >
                                {t(tile.labelKey)}
                            </p>
                            <p
                                className={cn(
                                    'mt-1 text-2xl font-bold',
                                    tile.countClass,
                                )}
                            >
                                {tile.count}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Kanban board */}
                <div className="grid grid-cols-2 items-start gap-4 lg:grid-cols-4">
                    <WaitingRoomColumn
                        column="expected"
                        titleKey="waiting_room.expected"
                        icon={Clock}
                        headerClass="bg-blue-600 dark:bg-blue-700"
                        countClass="bg-blue-500/40 text-blue-100"
                        appointments={groups.expected}
                        canEdit={canEdit}
                    />
                    <WaitingRoomColumn
                        column="arrived"
                        titleKey="waiting_room.arrived_waiting"
                        icon={ArrowLeftCircle}
                        headerClass="bg-amber-500 dark:bg-amber-600"
                        countClass="bg-amber-400/40 text-amber-100"
                        appointments={groups.arrived}
                        canEdit={canEdit}
                    />
                    <WaitingRoomColumn
                        column="in_chair"
                        titleKey="waiting_room.in_chair"
                        icon={Sparkles}
                        headerClass="bg-emerald-600 dark:bg-emerald-700"
                        countClass="bg-emerald-500/40 text-emerald-100"
                        appointments={groups.in_chair}
                        canEdit={canEdit}
                    />
                    <WaitingRoomColumn
                        column="completed"
                        titleKey="waiting_room.completed"
                        icon={BadgeCheck}
                        headerClass="bg-slate-400 dark:bg-slate-600"
                        countClass="bg-slate-300/40 text-slate-100"
                        appointments={groups.completed}
                        canEdit={canEdit}
                    />
                </div>
            </div>

            <WalkInDialog
                open={walkInOpen}
                onClose={() => setWalkInOpen(false)}
                doctors={doctors}
            />
        </AppLayout>
    );
}
