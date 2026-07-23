import { Head, router, usePage } from '@inertiajs/react';
import { Plus, Search, Wrench } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { ServiceDeleteDialog } from '@/modules/services/components/service-delete-dialog';
import { ServiceFormDialog } from '@/modules/services/components/service-form-dialog';
import { ServiceTable } from '@/modules/services/components/service-table';
import type {
    Paginated,
    Service,
    ServiceFilters,
} from '@/modules/services/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    services: Paginated<Service>;
    filters: ServiceFilters;
}

export default function ServicesIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { services, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.services'), href: '/services' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');

    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [deletingService, setDeletingService] = useState<Service | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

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

    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        router.get('/services', buildParams(), {
            preserveState: true,
            replace: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToPage(page: number) {
        router.get('/services', buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleEdit = (service: Service) => {
        setEditingService(service);
        setFormOpen(true);
    };

    const handleDelete = (service: Service) => {
        setDeletingService(service);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingService) {
            return;
        }

        setDeleting(true);
        router.delete(`/services/${deletingService.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingService(null);
                toast.success(t('service.delete_success'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    const handleAddNew = () => {
        setEditingService(null);
        setFormOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('service.services_management')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <Wrench className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('service.services_management')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {services.data.length}{' '}
                                {t('common.of')} {services.total}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    {can('service.create') && (
                        <Button
                            onClick={handleAddNew}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('service.add_service')}
                        </Button>
                    )}
                </div>

                {/* Search */}
                <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                    <div className="space-y-1.5">
                        <Label className="text-sm font-medium">
                            {t('common.search')}
                        </Label>
                        <div className="relative max-w-md">
                            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder={t('service.search_services')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-10 ps-10"
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <ServiceTable
                    services={services.data}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={services.current_page}
                    totalPages={services.last_page}
                    onPageChange={goToPage}
                    totalItems={services.total}
                    perPage={services.per_page}
                />
            </div>

            <ServiceFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingService(null);
                }}
                service={editingService}
            />

            <ServiceDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingService(null);
                }}
                onConfirm={handleDeleteConfirm}
                service={deletingService}
                processing={deleting}
            />
        </AppLayout>
    );
}
