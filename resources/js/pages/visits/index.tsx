import { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { Plus, Stethoscope } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import type { BreadcrumbItem } from '@/types';
import { VisitTable } from '@/modules/visits/components/visit-table';
import { VisitFormDialog } from '@/modules/visits/components/visit-form-dialog';
import { VisitPayDialog } from '@/modules/visits/components/visit-pay-dialog';
import { VisitDeleteDialog } from '@/modules/visits/components/visit-delete-dialog';
import { VisitFilters } from '@/modules/visits/components/visit-filters';
import type {
    DoctorOption,
    PatientOption,
    Visit,
    VisitFilterValues,
    VisitFormData,
} from '@/modules/visits/types';

interface Props extends Record<string, unknown> {
    visits: Visit[];
    patients: PatientOption[];
    doctors: DoctorOption[];
    filters: VisitFilterValues;
}

export default function VisitsIndex() {
    const { t } = useTranslation();
    const { visits, patients, doctors, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.visits'), href: '/visits' },
    ];

    const [formOpen, setFormOpen] = useState(false);
    const [payOpen, setPayOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
    const [payingVisit, setPayingVisit] = useState<Visit | null>(null);
    const [deletingVisit, setDeletingVisit] = useState<Visit | null>(null);

    const stats = useMemo(() => {
        let paidTotal = 0;
        let unpaidTotal = 0;
        for (const visit of visits) {
            if (visit.status === 'paid') {
                paidTotal += visit.fee;
            } else {
                unpaidTotal += visit.fee;
            }
        }
        return { total: visits.length, paidTotal, unpaidTotal };
    }, [visits]);

    const formatAmount = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    const handlePay = (visit: Visit) => {
        setPayingVisit(visit);
        setPayOpen(true);
    };

    const handleEdit = (visit: Visit) => {
        setEditingVisit(visit);
        setFormOpen(true);
    };

    const handleDelete = (visit: Visit) => {
        setDeletingVisit(visit);
        setDeleteOpen(true);
    };

    const handleAddNew = () => {
        setEditingVisit(null);
        setFormOpen(true);
    };

    const handleFormSubmit = (data: VisitFormData) => {
        if (editingVisit) {
            router.patch(`/visits/${editingVisit.id}`, { ...data }, {
                onSuccess: () => { setFormOpen(false); setEditingVisit(null); },
            });
        } else {
            router.post('/visits', { ...data }, {
                onSuccess: () => { setFormOpen(false); },
            });
        }
    };

    const handleDeleteConfirm = () => {
        if (!deletingVisit) return;
        router.delete(`/visits/${deletingVisit.id}`, {
            onSuccess: () => { setDeleteOpen(false); setDeletingVisit(null); },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('visits.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
                            <Stethoscope className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">{t('visits.title')}</h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {visits.length} {t('common.results')}
                            </p>
                        </div>
                    </div>

                    <Button
                        onClick={handleAddNew}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/20"
                    >
                        <Plus className="size-4 me-2" />
                        {t('visits.addVisit')}
                    </Button>
                </div>

                {/* Summary stat chips */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                        <p className="text-sm text-muted-foreground">{t('visits.totalVisits')}</p>
                        <p className="text-xl font-bold mt-1">{stats.total.toLocaleString()}</p>
                    </div>
                    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                        <p className="text-sm text-muted-foreground">{t('visits.paidTotal')}</p>
                        <p className="text-xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                            {formatAmount(stats.paidTotal)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                        <p className="text-sm text-muted-foreground">{t('visits.unpaidTotal')}</p>
                        <p className="text-xl font-bold mt-1 text-amber-600 dark:text-amber-400">
                            {formatAmount(stats.unpaidTotal)}
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <VisitFilters filters={filters} />

                {/* Table */}
                <VisitTable
                    visits={visits}
                    onPay={handlePay}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {visits.length > 0 && (
                    <div className="flex items-center justify-center text-sm text-muted-foreground">
                        {t('common.showing')} {visits.length} {t('common.results')}
                    </div>
                )}
            </div>

            <VisitFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingVisit(null);
                }}
                onSubmit={handleFormSubmit}
                visit={editingVisit}
                patients={patients}
                doctors={doctors}
            />

            <VisitPayDialog
                open={payOpen}
                onClose={() => {
                    setPayOpen(false);
                    setPayingVisit(null);
                }}
                visit={payingVisit}
            />

            <VisitDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingVisit(null);
                }}
                onConfirm={handleDeleteConfirm}
                visit={deletingVisit}
            />
        </AppLayout>
    );
}
