import { Head, router, usePage } from '@inertiajs/react';
import { Banknote, Download, Plus, SlidersHorizontal, Tag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { CategoryManagerDialog } from '@/modules/expenses/components/category-manager-dialog';
import { ExpenseDeleteDialog } from '@/modules/expenses/components/expense-delete-dialog';
import { ExpenseFilters } from '@/modules/expenses/components/expense-filters';
import { ExpenseFormDialog } from '@/modules/expenses/components/expense-form-dialog';
import { ExpenseReportDialog } from '@/modules/expenses/components/expense-report-dialog';
import { ExpenseSummaryTiles } from '@/modules/expenses/components/expense-summary-tiles';
import { ExpenseTable } from '@/modules/expenses/components/expense-table';
import type {
    Expense,
    ExpenseCategory,
    ExpenseListFilters,
    ExpenseStatus,
    ExpenseSummary,
    Paginated,
} from '@/modules/expenses/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    expenses: Paginated<Expense>;
    summary: ExpenseSummary;
    categories: ExpenseCategory[];
    allCategories: ExpenseCategory[];
    filters: ExpenseListFilters;
    paymentMethods: string[];
    statuses: ExpenseStatus[];
}

export default function ExpensesIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const {
        expenses,
        summary,
        categories,
        allCategories,
        filters,
        paymentMethods,
        statuses,
    } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.expenses'), href: '/expenses' },
    ];

    const [search, setSearch] = useState(filters.search ?? '');
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const [formOpen, setFormOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [categoriesOpen, setCategoriesOpen] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [deletingExpense, setDeletingExpense] = useState<Expense | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    function buildParams(
        extra: Record<string, string> = {},
    ): Record<string, string> {
        const params: Record<string, string> = {
            tab: filters.tab,
            ...extra,
        };

        if (search) {
            params.search = search;
        }

        if (from) {
            params.from = from;
        }

        if (to) {
            params.to = to;
        }

        if (status) {
            params.status = status;
        }

        return params;
    }

    function reload(extra: Record<string, string> = {}) {
        router.get('/expenses', buildParams(extra), {
            preserveState: true,
            replace: true,
            preserveScroll: true,
        });
    }

    // Debounced live search (skip the first render — server state already applied)
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch, from, to, status]);

    function switchTab(slug: string) {
        router.get(
            '/expenses',
            {
                ...buildParams(),
                tab: slug,
            },
            { preserveState: true, replace: true, preserveScroll: true },
        );
    }

    function goToPage(page: number) {
        reload({ page: String(page) });
    }

    const handleApprove = (expense: Expense) => {
        router.post(
            `/expenses/${expense.id}/approve`,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(t('expense.expense_approved')),
            },
        );
    };

    const handleReject = (expense: Expense) => {
        router.post(
            `/expenses/${expense.id}/reject`,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(t('expense.expense_rejected')),
            },
        );
    };

    const handleDeleteConfirm = () => {
        if (!deletingExpense) {
            return;
        }

        setDeleting(true);
        router.delete(`/expenses/${deletingExpense.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('expense.expense_deleted'));
                setDeleteOpen(false);
                setDeletingExpense(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('expense.expenses_list')} />

            <div className="flex h-full flex-1 flex-col gap-5 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-500/25">
                        <Banknote className="size-6" />
                    </div>
                    <div>
                        <h1 className="text-xl leading-tight font-bold">
                            {t('expense.expenses_list')}
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            {t('expense.summary.records')}:{' '}
                            {summary.count.toLocaleString()}
                        </p>
                    </div>
                </div>

                {/* Summary tiles */}
                <ExpenseSummaryTiles summary={summary} />

                {/* Category tabs + action buttons */}
                <div className="flex flex-col items-start justify-between gap-2 border-b sm:flex-row sm:items-center">
                    <nav className="-mb-px flex flex-wrap">
                        {categories.length === 0 && (
                            <span className="px-4 py-2.5 text-sm text-muted-foreground">
                                {t('expense.no_categories')}
                            </span>
                        )}
                        {categories.map((category) => (
                            <button
                                key={category.slug}
                                type="button"
                                onClick={() => switchTab(category.slug)}
                                className={cn(
                                    'inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition',
                                    filters.tab === category.slug
                                        ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400'
                                        : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                                )}
                            >
                                <Tag className="size-4" />
                                {category.label}
                            </button>
                        ))}
                    </nav>
                    <div className="flex flex-wrap items-center gap-2 pb-2">
                        {can('expense.create') && (
                            <Button
                                onClick={() => {
                                    setEditingExpense(null);
                                    setFormOpen(true);
                                }}
                                className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                            >
                                <Plus className="me-1 size-4" />
                                {t('expense.add_expense')}
                            </Button>
                        )}
                        {(can('expense.create') || can('expense.edit')) && (
                            <Button
                                variant="outline"
                                onClick={() => setCategoriesOpen(true)}
                            >
                                <SlidersHorizontal className="me-1 size-4" />
                                {t('expense.manage_categories')}
                            </Button>
                        )}
                        {can('expense.reports.view') && (
                            <Button
                                onClick={() => setReportOpen(true)}
                                className="bg-green-600 text-white hover:bg-green-700"
                            >
                                <Download className="me-1 size-4" />
                                {t('expense.download_report')}
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filters */}
                <ExpenseFilters
                    search={search}
                    onSearchChange={setSearch}
                    from={from}
                    onFromChange={setFrom}
                    to={to}
                    onToChange={setTo}
                    status={status}
                    onStatusChange={setStatus}
                    statuses={statuses}
                />

                {/* Table */}
                <ExpenseTable
                    expenses={expenses.data}
                    onEdit={(expense) => {
                        setEditingExpense(expense);
                        setFormOpen(true);
                    }}
                    onDelete={(expense) => {
                        setDeletingExpense(expense);
                        setDeleteOpen(true);
                    }}
                    onApprove={handleApprove}
                    onReject={handleReject}
                />

                {/* Pagination */}
                <Pagination
                    currentPage={expenses.current_page}
                    totalPages={expenses.last_page}
                    onPageChange={goToPage}
                    totalItems={expenses.total}
                    perPage={expenses.per_page}
                />
            </div>

            <ExpenseFormDialog
                open={formOpen}
                onClose={() => {
                    setFormOpen(false);
                    setEditingExpense(null);
                }}
                expense={editingExpense}
                categories={categories}
                paymentMethods={paymentMethods}
                currentTab={filters.tab}
            />

            <ExpenseDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingExpense(null);
                }}
                onConfirm={handleDeleteConfirm}
                expense={deletingExpense}
                processing={deleting}
            />

            <CategoryManagerDialog
                open={categoriesOpen}
                onClose={() => setCategoriesOpen(false)}
                categories={allCategories}
            />

            <ExpenseReportDialog
                open={reportOpen}
                onClose={() => setReportOpen(false)}
                categories={categories}
            />
        </AppLayout>
    );
}
