import { Head, router, usePage } from '@inertiajs/react';
import { Plus, UsersRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { PatientFilters } from '@/modules/patients/components/patient-filters';
import { PatientFormDialog } from '@/modules/patients/components/patient-form-dialog';
import { PatientTable } from '@/modules/patients/components/patient-table';
import type {
    DoctorOption,
    Paginated,
    Patient,
    PatientListFilters,
} from '@/modules/patients/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    patients: Paginated<Patient>;
    doctors: DoctorOption[];
    filters: PatientListFilters;
}

export default function PatientsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { patients, doctors, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.patients'), href: '/patients' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [fromDate, setFromDate] = useState(filters.from_date ?? '');
    const [toDate, setToDate] = useState(filters.to_date ?? '');

    const [formOpen, setFormOpen] = useState(false);
    const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    function buildParams(
        extra: Record<string, string> = {},
    ): Record<string, string> {
        const params: Record<string, string> = { ...extra };

        if (search) {
            params.search = search;
        }

        if (fromDate) {
            params.from_date = fromDate;
        }

        if (toDate) {
            params.to_date = toDate;
        }

        return params;
    }

    function applyFilters() {
        router.get('/patients', buildParams(), {
            preserveState: true,
            replace: true,
        });
    }

    // Debounced live search (skip the initial render — server state is already applied)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        applyFilters();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function resetFilters() {
        setSearch('');
        setFromDate('');
        setToDate('');
        router.get('/patients', {}, { preserveState: true, replace: true });
    }

    function goToPage(page: number) {
        router.get('/patients', buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleEdit = (patient: Patient) => {
        setEditingPatient(patient);
        setFormOpen(true);
    };

    const handleAddNew = () => {
        setEditingPatient(null);
        setFormOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('patients.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <UsersRound className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('patients.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {patients.data.length}{' '}
                                {t('common.of')} {patients.total}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    {can('patient.create') && (
                        <Button
                            onClick={handleAddNew}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('patients.addPatient')}
                        </Button>
                    )}
                </div>

                {/* Filters */}
                <PatientFilters
                    search={search}
                    onSearchChange={setSearch}
                    fromDate={fromDate}
                    onFromDateChange={setFromDate}
                    toDate={toDate}
                    onToDateChange={setToDate}
                    onApply={applyFilters}
                    onReset={resetFilters}
                />

                {/* Table */}
                <PatientTable patients={patients.data} onEdit={handleEdit} />

                {/* Pagination */}
                <Pagination
                    currentPage={patients.current_page}
                    totalPages={patients.last_page}
                    onPageChange={goToPage}
                    totalItems={patients.total}
                    perPage={patients.per_page}
                />
            </div>

            <PatientFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingPatient(null);
                }}
                patient={editingPatient}
                doctors={doctors}
            />
        </AppLayout>
    );
}
