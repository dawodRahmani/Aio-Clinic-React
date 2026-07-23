import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Plus, Search, Wrench } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { LabDeleteDialog } from '@/modules/labs/components/lab-delete-dialog';
import { LabServiceFormDialog } from '@/modules/labs/components/lab-service-form-dialog';
import { LabServiceTable } from '@/modules/labs/components/lab-service-table';
import type { LabService, Paginated } from '@/modules/labs/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    laboratory: { id: number; name: string; is_active: boolean };
    services: Paginated<LabService>;
    filters: { search?: string };
}

export default function LabServicesPage() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { laboratory, services, filters } = usePage<Props>().props;

    const basePath = `/laboratories/${laboratory.id}/services`;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('lab.laboratories'), href: '/laboratories' },
        { title: laboratory.name, href: basePath },
    ];

    const [search, setSearch] = useState(filters.search ?? '');

    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingService, setEditingService] = useState<LabService | null>(
        null,
    );
    const [deletingService, setDeletingService] = useState<LabService | null>(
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

        router.get(basePath, buildParams(), {
            preserveState: true,
            replace: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToPage(page: number) {
        router.get(basePath, buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleEdit = (service: LabService) => {
        setEditingService(service);
        setFormOpen(true);
    };

    const handleDelete = (service: LabService) => {
        setDeletingService(service);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingService) {
            return;
        }

        setDeleting(true);
        router.delete(`${basePath}/${deletingService.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingService(null);
                toast.success(t('lab.deleteSuccess'));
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
            <Head title={`${laboratory.name} — ${t('lab.services')}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md">
                            <Wrench className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold">
                                    {laboratory.name} — {t('lab.services')}
                                </h1>
                                {!laboratory.is_active && (
                                    <Badge
                                        variant="outline"
                                        className="border-gray-200 bg-gray-100 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                                    >
                                        {t('lab.inactive')}
                                    </Badge>
                                )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {services.data.length}{' '}
                                {t('common.of')}{' '}
                                {services.total ?? services.data.length}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/laboratories">
                                <ArrowRight className="me-2 size-4 rtl:rotate-0 ltr:rotate-180" />
                                {t('common.back')}
                            </Link>
                        </Button>
                        {can('lab.services.create') && (
                            <Button
                                onClick={handleAddNew}
                                className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                            >
                                <Plus className="me-2 size-4" />
                                {t('lab.addService')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Search */}
                <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                    <div className="space-y-1.5">
                        <Label className="text-sm font-medium">
                            {t('common.search')}
                        </Label>
                        <div className="relative">
                            <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder={t('lab.searchServices')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-10 ps-10"
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <LabServiceTable
                    services={services.data}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={services.current_page ?? 1}
                    totalPages={services.last_page ?? 1}
                    onPageChange={goToPage}
                    totalItems={services.total}
                    perPage={services.per_page}
                />
            </div>

            <LabServiceFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingService(null);
                }}
                laboratoryId={laboratory.id}
                service={editingService}
            />

            <LabDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingService(null);
                }}
                onConfirm={handleDeleteConfirm}
                title={t('lab.deleteService')}
                description={t('lab.deleteServiceConfirm')}
                name={deletingService?.service_name}
                processing={deleting}
            />
        </AppLayout>
    );
}
