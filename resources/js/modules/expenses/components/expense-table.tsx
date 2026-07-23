import {
    Banknote,
    CalendarDays,
    CheckCircle2,
    Paperclip,
    SquarePen,
    Trash2,
    XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { Expense, ExpenseStatus } from '../types';

interface Props {
    expenses: Expense[];
    onEdit: (expense: Expense) => void;
    onDelete: (expense: Expense) => void;
    onApprove: (expense: Expense) => void;
    onReject: (expense: Expense) => void;
}

const STATUS_BADGE: Record<ExpenseStatus, string> = {
    approved:
        'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    rejected: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    pending:
        'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
};

export function ExpenseTable({
    expenses,
    onEdit,
    onDelete,
    onApprove,
    onReject,
}: Props) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const currency = t('common.currency');

    const canEdit = can('expense.edit');
    const canDelete = can('expense.delete');

    const paymentLabel = (method: string) =>
        t(`expense.${method}`, { defaultValue: method });

    const statusBadge = (status: ExpenseStatus) => (
        <Badge className={STATUS_BADGE[status]}>
            {t(`expense.status_options.${status}`)}
        </Badge>
    );

    const actions = (expense: Expense, compact: boolean) => (
        <div
            className={
                compact
                    ? 'mt-3 flex items-center gap-1 border-t pt-3'
                    : 'inline-flex items-center gap-1'
            }
        >
            {canEdit && (
                <button
                    type="button"
                    onClick={() => onEdit(expense)}
                    aria-label={t('expense.edit')}
                    title={t('expense.edit')}
                    className="rounded-md p-1.5 text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
                >
                    <SquarePen className="size-4" />
                </button>
            )}
            {canEdit && expense.status === 'pending' && (
                <>
                    <button
                        type="button"
                        onClick={() => onApprove(expense)}
                        aria-label={t('expense.approve')}
                        title={t('expense.approve')}
                        className="rounded-md p-1.5 text-green-600 transition hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/30"
                    >
                        <CheckCircle2 className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => onReject(expense)}
                        aria-label={t('expense.reject')}
                        title={t('expense.reject')}
                        className="rounded-md p-1.5 text-orange-600 transition hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/30"
                    >
                        <XCircle className="size-4" />
                    </button>
                </>
            )}
            {canDelete && (
                <button
                    type="button"
                    onClick={() => onDelete(expense)}
                    aria-label={t('expense.delete')}
                    title={t('expense.delete')}
                    className={`rounded-md p-1.5 text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30 ${compact ? 'ms-auto' : ''}`}
                >
                    <Trash2 className="size-4" />
                </button>
            )}
        </div>
    );

    if (expenses.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card py-14 text-muted-foreground shadow-sm">
                <Banknote className="size-10 opacity-40" />
                <p className="text-sm">{t('expense.no_expenses')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-border">
                    <thead className="bg-muted/50">
                        <tr>
                            <th className="px-6 py-3 text-start text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.title')}
                            </th>
                            <th className="px-6 py-3 text-start text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.amount')}
                            </th>
                            <th className="px-6 py-3 text-start text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.category')}
                            </th>
                            <th className="px-6 py-3 text-start text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.date')}
                            </th>
                            <th className="px-6 py-3 text-start text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.status')}
                            </th>
                            <th className="px-6 py-3 text-center text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.receipt')}
                            </th>
                            <th className="px-6 py-3 text-end text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                {t('expense.actions')}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                        {expenses.map((expense) => (
                            <tr
                                key={expense.id}
                                className="transition-colors hover:bg-muted/40"
                            >
                                <td className="px-6 py-3">
                                    <div className="text-sm font-medium">
                                        {expense.title}
                                    </div>
                                    {expense.description && (
                                        <div className="mt-0.5 max-w-52 truncate text-xs text-muted-foreground">
                                            {expense.description}
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-3">
                                    <div className="text-sm font-semibold">
                                        {expense.amount.toLocaleString()}{' '}
                                        {currency}
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        {paymentLabel(expense.payment_method)}
                                    </div>
                                </td>
                                <td className="px-6 py-3 text-sm text-muted-foreground">
                                    {expense.category_label}
                                </td>
                                <td className="px-6 py-3 text-sm text-muted-foreground">
                                    {formatShamsiDate(expense.expense_date)}
                                </td>
                                <td className="px-6 py-3">
                                    {statusBadge(expense.status)}
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {expense.receipt_url ? (
                                        <a
                                            href={expense.receipt_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            title={t('expense.view_receipt')}
                                            className="inline-flex size-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
                                        >
                                            <Paperclip className="size-4" />
                                        </a>
                                    ) : (
                                        <span className="text-muted-foreground/40">
                                            —
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-3 text-end">
                                    {actions(expense, false)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-border/60 md:hidden">
                {expenses.map((expense) => (
                    <li key={expense.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="truncate text-sm font-semibold">
                                        {expense.title}
                                    </p>
                                    {statusBadge(expense.status)}
                                </div>
                                {expense.description && (
                                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                        {expense.description}
                                    </p>
                                )}
                                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1">
                                        <CalendarDays className="size-3.5" />
                                        {formatShamsiDate(
                                            expense.expense_date,
                                        )}
                                    </span>
                                    <span>·</span>
                                    <span>
                                        {paymentLabel(expense.payment_method)}
                                    </span>
                                    <span>·</span>
                                    <span>{expense.category_label}</span>
                                    {expense.receipt_url && (
                                        <a
                                            href={expense.receipt_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
                                        >
                                            <Paperclip className="size-3.5" />
                                            {t('expense.receipt')}
                                        </a>
                                    )}
                                </div>
                            </div>
                            <p className="shrink-0 text-sm font-bold">
                                {expense.amount.toLocaleString()} {currency}
                            </p>
                        </div>
                        {(canEdit || canDelete) && actions(expense, true)}
                    </li>
                ))}
            </ul>
        </div>
    );
}
