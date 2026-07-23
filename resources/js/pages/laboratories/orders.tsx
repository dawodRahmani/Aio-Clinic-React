import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, ClipboardList, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { OrderFormDialog } from '@/modules/labs/components/order-form-dialog';
import { OrderTable } from '@/modules/labs/components/order-table';
import type {
    LabOrder,
    LabOrderPatient,
    LabOrderStatus,
    LabServiceOption,
    Paginated,
} from '@/modules/labs/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    laboratory: {
        id: number;
        name: string;
        discount_percentage: number;
        payment_terms: number;
        is_active: boolean;
    };
    orders: Paginated<LabOrder>;
    services: LabServiceOption[];
    patients: LabOrderPatient[];
    statuses: LabOrderStatus[];
    filters: { search?: string; patient_search?: string };
}

export default function LabOrdersPage() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { laboratory, orders, services, patients, statuses, filters } =
        usePage<Props>().props;

    const basePath = `/laboratories/${laboratory.id}/orders`;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('lab.laboratories'), href: '/laboratories' },
        { title: laboratory.name, href: basePath },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [createOpen, setCreateOpen] = useState(false);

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

    // Server-driven patient type-ahead: partial reload fills `patients`.
    const handlePatientSearch = (term: string) => {
        router.reload({
            data: { patient_search: term },
            only: ['patients'],
        });
    };

    // Status filter over the current page (backend paginates by search only).
    const visibleOrders =
        statusFilter === 'all'
            ? orders.data
            : orders.data.filter((order) => order.status === statusFilter);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${laboratory.name} — ${t('lab.orders')}`} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md">
                            <ClipboardList className="size-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold">
                                    {laboratory.name} — {t('lab.orders')}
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
                                {t('common.showing')} {visibleOrders.length}{' '}
                                {t('common.of')}{' '}
                                {orders.total ?? orders.data.length}{' '}
                                {t('common.results')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild>
                            <Link href="/laboratories">
                                <ArrowRight className="me-2 size-4 ltr:rotate-180" />
                                {t('common.back')}
                            </Link>
                        </Button>
                        {can('lab.orders.create') && (
                            <Button
                                onClick={() => setCreateOpen(true)}
                                className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                            >
                                <Plus className="me-2 size-4" />
                                {t('lab.addOrder')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filters */}
                <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="flex-1 space-y-1.5">
                            <Label className="text-sm font-medium">
                                {t('common.search')}
                            </Label>
                            <div className="relative">
                                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder={t('lab.searchOrders')}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="h-10 ps-10"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-sm font-medium">
                                {t('lab.status')}
                            </Label>
                            <Select
                                value={statusFilter}
                                onValueChange={setStatusFilter}
                            >
                                <SelectTrigger className="h-10 w-full md:w-[200px]">
                                    <SelectValue
                                        placeholder={t('common.all')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        {t('common.all')}
                                    </SelectItem>
                                    {statuses.map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {t(`lab.statuses.${status}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <OrderTable
                    laboratoryId={laboratory.id}
                    orders={visibleOrders}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={orders.current_page ?? 1}
                    totalPages={orders.last_page ?? 1}
                    onPageChange={goToPage}
                    totalItems={orders.total}
                    perPage={orders.per_page}
                />
            </div>

            <OrderFormDialog
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                laboratory={laboratory}
                services={services}
                patients={patients}
                statuses={statuses}
                onPatientSearch={handlePatientSearch}
            />
        </AppLayout>
    );
}
