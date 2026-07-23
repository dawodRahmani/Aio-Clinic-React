import { Head, router, usePage } from '@inertiajs/react';
import {
    Archive,
    ArrowRightLeft,
    Plus,
    Search,
    TriangleAlert,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { StockMovementDialog } from '@/modules/supply-inventory/components/stock-movement-dialog';
import { SupplyItemDeleteDialog } from '@/modules/supply-inventory/components/supply-item-delete-dialog';
import { SupplyItemFormDialog } from '@/modules/supply-inventory/components/supply-item-form-dialog';
import { SupplyItemTable } from '@/modules/supply-inventory/components/supply-item-table';
import { SupplyTransactionTable } from '@/modules/supply-inventory/components/supply-transaction-table';
import type {
    Paginated,
    SupplyFilters,
    SupplyItem,
    SupplyTransaction,
} from '@/modules/supply-inventory/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    items: Paginated<SupplyItem>;
    transactions: Paginated<SupplyTransaction>;
    lowStockCount: number;
    filters: SupplyFilters;
}

export default function SupplyInventoryIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { items, transactions, lowStockCount, filters } =
        usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('supply.title'), href: '/supply-inventory' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [lowStockOnly, setLowStockOnly] = useState(!!filters.low_stock);

    const [itemFormOpen, setItemFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<SupplyItem | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingItem, setDeletingItem] = useState<SupplyItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [stockOpen, setStockOpen] = useState(false);
    const [stockMode, setStockMode] = useState<'in' | 'out'>('in');
    const [stockItem, setStockItem] = useState<SupplyItem | null>(null);

    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    function buildParams(
        extra: Record<string, string> = {},
    ): Record<string, string> {
        const params: Record<string, string> = { ...extra };

        if (search) {
            params.search = search;
        }

        if (lowStockOnly) {
            params.low_stock = '1';
        }

        return params;
    }

    function applyFilters(extra: Record<string, string> = {}) {
        router.get('/supply-inventory', buildParams(extra), {
            preserveState: true,
            replace: true,
        });
    }

    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        applyFilters();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch, lowStockOnly]);

    function goToItemsPage(page: number) {
        applyFilters({ items_page: String(page) });
    }

    function goToTransactionsPage(page: number) {
        applyFilters({ transactions_page: String(page) });
    }

    const openStock = (item: SupplyItem, mode: 'in' | 'out') => {
        setStockItem(item);
        setStockMode(mode);
        setStockOpen(true);
    };

    const handleEdit = (item: SupplyItem) => {
        setEditingItem(item);
        setItemFormOpen(true);
    };

    const handleDelete = (item: SupplyItem) => {
        setDeletingItem(item);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingItem) {
            return;
        }

        setDeleting(true);
        router.delete(`/supply-inventory/items/${deletingItem.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                setDeletingItem(null);
                toast.success(t('supply.delete_success'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    const handleAddNew = () => {
        setEditingItem(null);
        setItemFormOpen(true);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('supply.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <Archive className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('supply.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('common.showing')} {items.data.length}{' '}
                                {t('common.of')} {items.total}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    {can('supply_inventory.create') && (
                        <Button
                            onClick={handleAddNew}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('supply.add_item')}
                        </Button>
                    )}
                </div>

                {/* Low-stock banner */}
                {lowStockCount > 0 && (
                    <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-3 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
                        <TriangleAlert className="size-5 shrink-0" />
                        <span className="text-sm font-medium">
                            {t('supply.low_stock_banner', {
                                count: lowStockCount,
                            })}
                        </span>
                    </div>
                )}

                <Tabs defaultValue="items" className="gap-6">
                    <TabsList>
                        <TabsTrigger value="items">
                            <Archive className="size-4" />
                            {t('supply.items_tab')}
                        </TabsTrigger>
                        <TabsTrigger value="transactions">
                            <ArrowRightLeft className="size-4" />
                            {t('supply.transactions_tab')}
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Items tab ─────────────────────────────── */}
                    <TabsContent value="items" className="space-y-6">
                        {/* Filters */}
                        <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="relative min-w-0 flex-1">
                                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        placeholder={t(
                                            'supply.search_placeholder',
                                        )}
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        className="h-10 ps-10"
                                    />
                                </div>
                                <Label className="flex cursor-pointer items-center gap-2 whitespace-nowrap select-none">
                                    <Checkbox
                                        checked={lowStockOnly}
                                        onCheckedChange={(checked) =>
                                            setLowStockOnly(checked === true)
                                        }
                                    />
                                    <span className="text-sm">
                                        {t('supply.low_stock_only')}
                                    </span>
                                </Label>
                            </div>
                        </div>

                        {/* Items table */}
                        <SupplyItemTable
                            items={items.data}
                            onStockIn={(item) => openStock(item, 'in')}
                            onStockOut={(item) => openStock(item, 'out')}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                        />

                        <Pagination
                            currentPage={items.current_page}
                            totalPages={items.last_page}
                            onPageChange={goToItemsPage}
                            totalItems={items.total}
                            perPage={items.per_page}
                        />
                    </TabsContent>

                    {/* ── Transactions tab ──────────────────────── */}
                    <TabsContent value="transactions" className="space-y-6">
                        <SupplyTransactionTable
                            transactions={transactions.data}
                        />

                        <Pagination
                            currentPage={transactions.current_page}
                            totalPages={transactions.last_page}
                            onPageChange={goToTransactionsPage}
                            totalItems={transactions.total}
                            perPage={transactions.per_page}
                        />
                    </TabsContent>
                </Tabs>
            </div>

            <SupplyItemFormDialog
                open={itemFormOpen}
                onClose={() => {
                    setItemFormOpen(false);
                    setEditingItem(null);
                }}
                item={editingItem}
            />

            <StockMovementDialog
                open={stockOpen}
                onClose={() => {
                    setStockOpen(false);
                    setStockItem(null);
                }}
                mode={stockMode}
                item={stockItem}
            />

            <SupplyItemDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingItem(null);
                }}
                onConfirm={handleDeleteConfirm}
                item={deletingItem}
                processing={deleting}
            />
        </AppLayout>
    );
}
