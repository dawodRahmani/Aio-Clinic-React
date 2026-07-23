import { Head, router, usePage } from '@inertiajs/react';
import { CalendarClock, ListChecks } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Pagination } from '@/components/ui/pagination';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { AppointmentBookingForm } from '@/modules/appointments/components/appointment-booking-form';
import { AppointmentDeleteDialog } from '@/modules/appointments/components/appointment-delete-dialog';
import { AppointmentFilters } from '@/modules/appointments/components/appointment-filters';
import { AppointmentFormDialog } from '@/modules/appointments/components/appointment-form-dialog';
import { AppointmentTable } from '@/modules/appointments/components/appointment-table';
import type {
    AppointmentFilters as AppointmentFilterValues,
    AppointmentRow,
    DoctorOption,
    Paginated,
} from '@/modules/appointments/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    appointments: Paginated<AppointmentRow>;
    doctors: DoctorOption[];
    filters: AppointmentFilterValues;
}

export default function AppointmentsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { appointments, doctors, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.appointments'), href: '/appointments' },
    ];

    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingAppointment, setEditingAppointment] =
        useState<AppointmentRow | null>(null);
    const [deletingAppointment, setDeletingAppointment] =
        useState<AppointmentRow | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Laravel's default paginator flattens meta onto the root; keep the
    // meta-wrapped shape as a fallback.
    const currentPage =
        appointments.current_page ?? appointments.meta?.current_page ?? 1;
    const lastPage =
        appointments.last_page ?? appointments.meta?.last_page ?? 1;
    const total = appointments.total ?? appointments.meta?.total ?? 0;
    const perPage = appointments.per_page ?? appointments.meta?.per_page ?? 10;

    function goToPage(page: number) {
        const params: Record<string, string> = { page: String(page) };

        if (filters.search) {
            params.search = filters.search;
        }

        if (filters.status && filters.status !== 'all') {
            params.status = filters.status;
        }

        if (filters.date) {
            params.date = filters.date;
        }

        router.get('/appointments', params, {
            preserveState: true,
            replace: true,
        });
    }

    const handleEdit = (appointment: AppointmentRow) => {
        setEditingAppointment(appointment);
        setFormOpen(true);
    };

    const handleDelete = (appointment: AppointmentRow) => {
        setDeletingAppointment(appointment);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingAppointment) {
            return;
        }

        setDeleting(true);
        router.delete(`/appointments/${deletingAppointment.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingAppointment(null);
                toast.success(t('appointments.deleteSuccess'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('appointments.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
                        <CalendarClock className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('appointments.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('common.showing')} {appointments.data.length}{' '}
                            {t('common.of')} {total} {t('common.results')}
                        </p>
                    </div>
                </div>

                {/* Booking form */}
                {can('appointment.create') && (
                    <AppointmentBookingForm doctors={doctors} />
                )}

                {/* List card: filters + table + pagination */}
                <div className="flex flex-col gap-4 rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-6">
                    <div className="flex items-center gap-2">
                        <ListChecks className="size-5 text-blue-600" />
                        <h2 className="text-base font-semibold">
                            {t('appointments.title')}
                        </h2>
                    </div>

                    <AppointmentFilters filters={filters} />

                    <AppointmentTable
                        appointments={appointments.data}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                    />

                    <Pagination
                        currentPage={currentPage}
                        totalPages={lastPage}
                        onPageChange={goToPage}
                        totalItems={total}
                        perPage={perPage}
                    />
                </div>
            </div>

            <AppointmentFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingAppointment(null);
                }}
                appointment={editingAppointment}
                doctors={doctors}
            />

            <AppointmentDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingAppointment(null);
                }}
                onConfirm={handleDeleteConfirm}
                appointment={deletingAppointment}
                processing={deleting}
            />
        </AppLayout>
    );
}
