import { Head, router, usePage } from '@inertiajs/react';
import { Pill, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { CatalogDeleteDialog } from '@/modules/prescriptions/components/catalogs/catalog-delete-dialog';
import { DrugFormDialog } from '@/modules/prescriptions/components/catalogs/drug-form-dialog';
import { DrugImportControl } from '@/modules/prescriptions/components/catalogs/drug-import-control';
import { DrugTable } from '@/modules/prescriptions/components/catalogs/drug-table';
import type { Drug, DrugForm, Paginated } from '@/modules/prescriptions/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    drugs: Paginated<Drug>;
    forms: DrugForm[];
    filters: { search?: string };
}

export default function DrugsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { drugs, forms, filters } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('drugs.title'), href: '/prescription/drugs' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [editingDrug, setEditingDrug] = useState<Drug | null>(null);
    const [deletingDrug, setDeletingDrug] = useState<Drug | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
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

    // Debounced live search (skip the initial render — server state is applied)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        router.get('/prescription/drugs', buildParams(), {
            preserveState: true,
            replace: true,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToPage(page: number) {
        router.get('/prescription/drugs', buildParams({ page: String(page) }), {
            preserveState: true,
            replace: true,
        });
    }

    const handleAddNew = () => {
        setEditingDrug(null);
        setFormOpen(true);
    };

    const handleEdit = (drug: Drug) => {
        setEditingDrug(drug);
        setFormOpen(true);
    };

    const handleDelete = (drug: Drug) => {
        setDeletingDrug(drug);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingDrug) {
            return;
        }

        setDeleting(true);
        router.delete(`/prescription/drugs/${deletingDrug.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingDrug(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('drugs.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <Pill className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('drugs.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {drugs.data.length}{' '}
                                {t('common.of')} {drugs.total ?? 0}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                        {can('drugs.import') && <DrugImportControl />}
                        {can('drugs.create') && (
                            <Button
                                onClick={handleAddNew}
                                className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                            >
                                <Plus className="me-2 size-4" />
                                {t('drugs.addDrug')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Search */}
                <div className="relative w-full md:max-w-md">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('drugs.searchPlaceholder')}
                        className="h-10 ps-9"
                    />
                </div>

                {/* Table */}
                <DrugTable
                    drugs={drugs.data}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={drugs.current_page ?? 1}
                    totalPages={drugs.last_page ?? 1}
                    onPageChange={goToPage}
                    totalItems={drugs.total}
                    perPage={drugs.per_page}
                />
            </div>

            <DrugFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingDrug(null);
                }}
                drug={editingDrug}
                forms={forms}
            />

            <CatalogDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingDrug(null);
                }}
                onConfirm={handleDeleteConfirm}
                title={t('drugs.deleteDrug')}
                description={t('drugs.deleteConfirm')}
                itemName={deletingDrug?.name}
                processing={deleting}
            />
        </AppLayout>
    );
}
