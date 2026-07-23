import { Head, router, usePage } from '@inertiajs/react';
import { FlaskConical, Plus, Search } from 'lucide-react';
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
import { LabDeleteDialog } from '@/modules/labs/components/lab-delete-dialog';
import { LabFormDialog } from '@/modules/labs/components/lab-form-dialog';
import { LabTable } from '@/modules/labs/components/lab-table';
import type { Laboratory, Paginated } from '@/modules/labs/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    labs: Paginated<Laboratory>;
    filters: { search?: string };
}

export default function LaboratoriesIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { labs, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('lab.laboratories'), href: '/laboratories' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');

    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [editingLab, setEditingLab] = useState<Laboratory | null>(null);
    const [deletingLab, setDeletingLab] = useState<Laboratory | null>(null);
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

    // Debounced live search (skip the initial render — server state applied)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        router.get('/laboratories', buildParams(), {
            preserveState: true,
            replace: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToPage(page: number) {
        router.get('/laboratories', buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleEdit = (lab: Laboratory) => {
        setEditingLab(lab);
        setFormOpen(true);
    };

    const handleDelete = (lab: Laboratory) => {
        setDeletingLab(lab);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingLab) {
            return;
        }

        setDeleting(true);
        router.delete(`/laboratories/${deletingLab.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingLab(null);
                toast.success(t('lab.deleteSuccess'));
            },
            onError: (errors) => {
                setDeleteOpen(false);
                setDeletingLab(null);
                toast.error(errors.laboratory ?? t('lab.deleteFailed'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    const handleAddNew = () => {
        setEditingLab(null);
        setFormOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('lab.laboratories')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <FlaskConical className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('lab.laboratories')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {labs.data.length}{' '}
                                {t('common.of')} {labs.total ?? labs.data.length}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    {can('lab.create') && (
                        <Button
                            onClick={handleAddNew}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('lab.addLaboratory')}
                        </Button>
                    )}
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
                                placeholder={t('lab.searchLabs')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-10 ps-10"
                            />
                        </div>
                    </div>
                </div>

                {/* Table */}
                <LabTable
                    labs={labs.data}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={labs.current_page ?? 1}
                    totalPages={labs.last_page ?? 1}
                    onPageChange={goToPage}
                    totalItems={labs.total}
                    perPage={labs.per_page}
                />
            </div>

            <LabFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingLab(null);
                }}
                laboratory={editingLab}
            />

            <LabDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingLab(null);
                }}
                onConfirm={handleDeleteConfirm}
                title={t('lab.deleteLaboratory')}
                description={t('lab.deleteLabConfirm')}
                name={deletingLab?.name}
                processing={deleting}
            />
        </AppLayout>
    );
}
