import { Head, router, usePage } from '@inertiajs/react';
import { Plus, Search, UserPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { DoctorDeleteDialog } from '@/modules/doctors/components/doctor-delete-dialog';
import { DoctorFormDialog } from '@/modules/doctors/components/doctor-form-dialog';
import { DoctorTable } from '@/modules/doctors/components/doctor-table';
import type {
    Doctor,
    DoctorFormData,
    DoctorListFilters,
    Paginated,
} from '@/modules/doctors/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    doctors: Paginated<Doctor>;
    filters: DoctorListFilters;
}

export default function DoctorsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { doctors, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.doctors'), href: '/doctors' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
    const [deletingDoctor, setDeletingDoctor] = useState<Doctor | null>(null);
    const [processing, setProcessing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    function buildParams(
        extra: Record<string, string> = {},
    ): Record<string, string> {
        const params: Record<string, string> = { ...extra };

        if (search) {
            params.search = search;
        }

        return params;
    }

    // Debounced live search (skip the initial render — server state is already applied)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        router.get('/doctors', buildParams(), {
            preserveState: true,
            replace: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToPage(page: number) {
        router.get('/doctors', buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleAddNew = () => {
        setEditingDoctor(null);
        setErrors({});
        setFormOpen(true);
    };

    const handleEdit = (doctor: Doctor) => {
        setEditingDoctor(doctor);
        setErrors({});
        setFormOpen(true);
    };

    const handleDelete = (doctor: Doctor) => {
        setDeletingDoctor(doctor);
        setDeleteOpen(true);
    };

    const handleFormSubmit = (data: DoctorFormData) => {
        setProcessing(true);

        if (editingDoctor) {
            router.patch(
                `/doctors/${editingDoctor.id}`,
                { ...data },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setFormOpen(false);
                        setEditingDoctor(null);
                        setErrors({});
                        toast.success(t('doctors.updateSuccess'));
                    },
                    onError: (errs) => setErrors(errs),
                    onFinish: () => setProcessing(false),
                },
            );
        } else {
            router.post(
                '/doctors',
                { ...data },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setFormOpen(false);
                        setErrors({});
                        toast.success(t('doctors.createSuccess'));
                    },
                    onError: (errs) => setErrors(errs),
                    onFinish: () => setProcessing(false),
                },
            );
        }
    };

    const handleDeleteConfirm = () => {
        if (!deletingDoctor) {
            return;
        }

        setDeleting(true);
        router.delete(`/doctors/${deletingDoctor.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingDoctor(null);
                toast.success(t('doctors.deleteSuccess'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('doctors.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md">
                            <UserPlus className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('doctors.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {doctors.data.length}{' '}
                                {t('common.of')} {doctors.total}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    {can('user.create') && (
                        <Button
                            onClick={handleAddNew}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('doctors.addDoctor')}
                        </Button>
                    )}
                </div>

                {/* Search */}
                <div className="relative max-w-sm">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder={t('doctors.searchPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-10 bg-card ps-10"
                    />
                </div>

                {/* Table */}
                <DoctorTable
                    doctors={doctors.data}
                    canEdit={can('user.edit')}
                    canDelete={can('user.delete')}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={doctors.current_page}
                    totalPages={doctors.last_page}
                    onPageChange={goToPage}
                    totalItems={doctors.total}
                    perPage={doctors.per_page}
                />
            </div>

            {/* Form Dialog */}
            <DoctorFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingDoctor(null);
                    setErrors({});
                }}
                onSubmit={handleFormSubmit}
                doctor={editingDoctor}
                processing={processing}
                errors={errors}
            />

            {/* Delete Dialog */}
            <DoctorDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingDoctor(null);
                }}
                onConfirm={handleDeleteConfirm}
                doctor={deletingDoctor}
                processing={deleting}
            />
        </AppLayout>
    );
}
