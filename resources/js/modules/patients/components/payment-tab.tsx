import { router } from '@inertiajs/react';
import {
    BadgePercent,
    Banknote,
    CalendarDays,
    FileDown,
    History,
    Printer,
    ReceiptText,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import { toEnglishDigits } from '@/lib/persian-digits';
import type {
    PaymentRow,
    PaymentStatus,
} from '@/modules/treatment-plans/types';

const STATUS_BADGES: Record<PaymentStatus, string> = {
    completed:
        'border-green-200 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300',
    partial:
        'border-yellow-200 bg-yellow-100 text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    pending:
        'border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

/** The base amount a discount applies to (original if present, else total). */
function baseAmount(payment: PaymentRow): number {
    return payment.original_amount > 0
        ? payment.original_amount
        : payment.total_amount;
}

function hasDiscount(payment: PaymentRow): boolean {
    return payment.discount_percentage > 0 || payment.discount_amount > 0;
}

/** Parse a user-typed number, normalizing Persian/Arabic-Indic digits. */
function parseAmount(input: string): number {
    const value = Number(toEnglishDigits(input).trim());

    return Number.isFinite(value) ? value : NaN;
}

interface PaymentTabProps {
    patient: { id: number; full_name: string };
    payments: PaymentRow[];
}

/**
 * Patient-profile Payment tab: summary tiles, per-payment rows with
 * record-payment / manage-discount dialogs and invoice / thermal printing.
 */
export function PaymentTab({ patient, payments }: PaymentTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const money = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    // ── Record-payment dialog state ─────────────────────────────
    const [payFor, setPayFor] = useState<PaymentRow | null>(null);
    const [amount, setAmount] = useState('');
    const [amountError, setAmountError] = useState<string | null>(null);
    const [paying, setPaying] = useState(false);

    // ── Discount dialog state ───────────────────────────────────
    const [discountFor, setDiscountFor] = useState<PaymentRow | null>(null);
    const [discountPct, setDiscountPct] = useState('');
    const [discountFlat, setDiscountFlat] = useState('');
    const [discounting, setDiscounting] = useState(false);

    // ── Payment-history dialog ──────────────────────────────────
    // Every installment across all of this patient's payments, each on its
    // own date, oldest first (e.g. paid some on the 3rd, more on the 7th).
    const [historyOpen, setHistoryOpen] = useState(false);
    const installments = payments
        .flatMap((payment) =>
            payment.items.map((item) => ({
                ...item,
                paymentId: payment.id,
                planId: payment.treatment_plan_id,
            })),
        )
        .sort(
            (a, b) =>
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime(),
        );
    const totalPaid = installments.reduce((sum, i) => sum + i.amount, 0);

    const totals = payments.reduce(
        (acc, payment) => ({
            total: acc.total + payment.total_amount,
            paid: acc.paid + payment.paid_amount,
            remaining: acc.remaining + payment.remaining_amount,
        }),
        { total: 0, paid: 0, remaining: 0 },
    );

    // ── Record payment ──────────────────────────────────────────
    const openPay = (payment: PaymentRow) => {
        setAmount('');
        setAmountError(null);
        setPayFor(payment);
    };

    const submitPay = (e: React.FormEvent) => {
        e.preventDefault();

        if (!payFor) {
            return;
        }

        const value = parseAmount(amount);

        if (!amount.trim() || isNaN(value) || value <= 0) {
            setAmountError(t('payment.amount_invalid'));

            return;
        }

        if (value > payFor.remaining_amount) {
            setAmountError(t('payment.amount_exceeds_remaining'));

            return;
        }

        setPaying(true);
        router.post(
            `/payments/${payFor.id}/pay`,
            { amount: value },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t('payment.pay_success'));
                    setPayFor(null);
                },
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    setAmountError(
                        typeof first === 'string'
                            ? first
                            : t('payment.pay_error'),
                    );
                },
                onFinish: () => setPaying(false),
            },
        );
    };

    // ── Manage discount ─────────────────────────────────────────
    const openDiscount = (payment: PaymentRow) => {
        setDiscountPct(
            payment.discount_percentage > 0
                ? String(payment.discount_percentage)
                : '',
        );
        setDiscountFlat(
            payment.discount_amount > 0 ? String(payment.discount_amount) : '',
        );
        setDiscountFor(payment);
    };

    // Live preview: final = max(original − (flat + pct% × original), 0)
    const previewOriginal = discountFor ? baseAmount(discountFor) : 0;
    const previewPct = (() => {
        const v = parseAmount(discountPct);

        return isNaN(v) || v < 0 ? 0 : v;
    })();
    const previewFlat = (() => {
        const v = parseAmount(discountFlat);

        return isNaN(v) || v < 0 ? 0 : v;
    })();
    const previewDiscount = previewFlat + (previewPct * previewOriginal) / 100;
    const previewFinal = Math.max(previewOriginal - previewDiscount, 0);
    const previewRemaining = discountFor
        ? Math.max(previewFinal - discountFor.paid_amount, 0)
        : 0;

    const submitDiscount = (e: React.FormEvent) => {
        e.preventDefault();

        if (!discountFor) {
            return;
        }

        setDiscounting(true);
        router.post(
            `/payments/${discountFor.id}/discount`,
            {
                discount_percentage: previewPct,
                discount_amount: previewFlat,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(t('payment.discount_success'));
                    setDiscountFor(null);
                },
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    toast.error(
                        typeof first === 'string'
                            ? first
                            : t('payment.discount_error'),
                    );
                },
                onFinish: () => setDiscounting(false),
            },
        );
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{t('payment.title')}</h3>
                {installments.length > 0 && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setHistoryOpen(true)}
                    >
                        <History className="me-1.5 size-4" />
                        {t('payment.history')}
                    </Button>
                )}
            </div>

            {/* Summary tiles */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-900/20">
                    <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                        {t('payment.total_amount')}
                    </h4>
                    <p className="mt-1 text-2xl font-semibold text-blue-900 dark:text-blue-100">
                        {money(totals.total)}
                    </p>
                </div>
                <div className="rounded-xl bg-green-50 p-4 dark:bg-green-900/20">
                    <h4 className="text-sm font-medium text-green-800 dark:text-green-200">
                        {t('payment.paid_amount')}
                    </h4>
                    <p className="mt-1 text-2xl font-semibold text-green-900 dark:text-green-100">
                        {money(totals.paid)}
                    </p>
                </div>
                <div className="rounded-xl bg-yellow-50 p-4 dark:bg-yellow-900/20">
                    <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                        {t('payment.remaining_amount')}
                    </h4>
                    <p className="mt-1 text-2xl font-semibold text-yellow-900 dark:text-yellow-100">
                        {money(totals.remaining)}
                    </p>
                </div>
            </div>

            {/* Payment rows */}
            {payments.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <ReceiptText className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('payment.no_payments')}</p>
                </div>
            ) : (
                <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm">
                    {payments.map((payment) => (
                        <div
                            key={payment.id}
                            className="p-4 transition-colors hover:bg-muted/30"
                        >
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                                {/* Identity + meta */}
                                <div>
                                    <h4 className="text-lg font-medium">
                                        {t('payment.payment_number', {
                                            id: payment.id,
                                        })}
                                    </h4>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {t('payment.for_plan', {
                                            id: payment.treatment_plan_id,
                                        })}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <CalendarDays className="size-4" />
                                            {formatShamsiDate(
                                                payment.created_at,
                                            )}
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className={`text-xs font-semibold ${STATUS_BADGES[payment.status] ?? STATUS_BADGES.pending}`}
                                        >
                                            {t(
                                                `payment.status_${payment.status}`,
                                            )}
                                        </Badge>
                                    </div>
                                </div>

                                {/* Amounts + actions */}
                                <div className="space-y-2">
                                    {hasDiscount(payment) && (
                                        <div className="rounded-lg bg-green-50 p-2 text-xs dark:bg-green-900/20">
                                            <div className="flex justify-between gap-4">
                                                <span className="text-muted-foreground">
                                                    {t('payment.original')}:
                                                </span>
                                                <span className="line-through">
                                                    {money(baseAmount(payment))}
                                                </span>
                                            </div>
                                            <div className="flex justify-between gap-4 text-green-600 dark:text-green-400">
                                                <span>
                                                    {t('payment.discount')}:
                                                </span>
                                                <span dir="ltr">
                                                    {
                                                        payment.discount_percentage
                                                    }
                                                    % +{' '}
                                                    {money(
                                                        payment.discount_amount,
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-3 gap-x-6 gap-y-2">
                                        <div>
                                            <p className="text-sm text-muted-foreground">
                                                {t('payment.total_amount')}
                                            </p>
                                            <p className="text-base font-semibold">
                                                {money(payment.total_amount)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-muted-foreground">
                                                {t('payment.paid_amount')}
                                            </p>
                                            <p className="text-base font-semibold text-green-600 dark:text-green-400">
                                                {money(payment.paid_amount)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-muted-foreground">
                                                {t('payment.remaining')}
                                            </p>
                                            <p className="text-base font-semibold text-yellow-600 dark:text-yellow-400">
                                                {money(
                                                    payment.remaining_amount,
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {can('payment.create') && (
                                            <Button
                                                size="sm"
                                                onClick={() => openPay(payment)}
                                                disabled={
                                                    payment.remaining_amount <=
                                                    0
                                                }
                                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                            >
                                                <Banknote className="me-1.5 size-4" />
                                                {t('payment.record_payment')}
                                            </Button>
                                        )}
                                        {can('payment.edit') && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    openDiscount(payment)
                                                }
                                            >
                                                <BadgePercent className="me-1.5 size-4" />
                                                {t('payment.manage_discount')}
                                            </Button>
                                        )}
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                window.open(
                                                    `/payments/${payment.id}/invoice`,
                                                    '_blank',
                                                )
                                            }
                                        >
                                            <FileDown className="me-1.5 size-4" />
                                            {t('payment.download_invoice')}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                window.open(
                                                    `/payments/${payment.id}/thermal`,
                                                    '_blank',
                                                )
                                            }
                                        >
                                            <Printer className="me-1.5 size-4" />
                                            {t('payment.print_thermal')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Record-payment dialog */}
            <Dialog
                open={payFor !== null}
                onOpenChange={(o) => !o && setPayFor(null)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle>{t('payment.add_payment')}</DialogTitle>
                        <DialogDescription>
                            {payFor &&
                                t('payment.payment_number', {
                                    id: payFor.id,
                                })}{' '}
                            —{' '}
                            <span className="font-semibold text-foreground">
                                {patient.full_name}
                            </span>
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitPay} className="mt-2 space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="pt-amount" className="font-medium">
                                {t('payment.amount')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="pt-amount"
                                value={amount}
                                onChange={(e) => {
                                    setAmount(toEnglishDigits(e.target.value));
                                    setAmountError(null);
                                }}
                                placeholder={t('payment.amount_placeholder')}
                                inputMode="decimal"
                                autoComplete="off"
                                dir="ltr"
                                className="h-10 text-start"
                            />
                            <InputError message={amountError ?? undefined} />
                            {payFor && (
                                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Wallet className="size-3.5" />
                                    {t('payment.remaining')}:{' '}
                                    {money(payFor.remaining_amount)}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setPayFor(null)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={paying || !amount.trim()}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Manage-discount dialog */}
            <Dialog
                open={discountFor !== null}
                onOpenChange={(o) => !o && setDiscountFor(null)}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>
                            {t('payment.apply_payment_discount')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('payment.apply_discount_description')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitDiscount} className="mt-2 space-y-4">
                        {discountFor && (
                            <div className="rounded-lg bg-muted/50 p-3">
                                <h4 className="mb-2 text-sm font-medium">
                                    {t('payment.payment_summary')}
                                </h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div className="text-muted-foreground">
                                        {t('payment.original_amount')}:
                                    </div>
                                    <div className="font-medium">
                                        {money(baseAmount(discountFor))}
                                    </div>
                                    <div className="text-muted-foreground">
                                        {t('payment.current_total')}:
                                    </div>
                                    <div className="font-medium">
                                        {money(discountFor.total_amount)}
                                    </div>
                                    {hasDiscount(discountFor) && (
                                        <>
                                            <div className="text-muted-foreground">
                                                {t('payment.current_discount')}:
                                            </div>
                                            <div
                                                className="font-medium text-green-600 dark:text-green-400"
                                                dir="ltr"
                                            >
                                                {
                                                    discountFor.discount_percentage
                                                }
                                                % +{' '}
                                                {money(
                                                    discountFor.discount_amount,
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pt-disc-pct"
                                className="font-medium"
                            >
                                {t('payment.discount_percentage')}
                            </Label>
                            <Input
                                id="pt-disc-pct"
                                value={discountPct}
                                onChange={(e) =>
                                    setDiscountPct(
                                        toEnglishDigits(e.target.value),
                                    )
                                }
                                placeholder="0.00"
                                inputMode="decimal"
                                autoComplete="off"
                                dir="ltr"
                                className="h-10 text-start"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pt-disc-flat"
                                className="font-medium"
                            >
                                {t('payment.fixed_discount_amount')} (
                                {t('common.currency')})
                            </Label>
                            <Input
                                id="pt-disc-flat"
                                value={discountFlat}
                                onChange={(e) =>
                                    setDiscountFlat(
                                        toEnglishDigits(e.target.value),
                                    )
                                }
                                placeholder="0.00"
                                inputMode="decimal"
                                autoComplete="off"
                                dir="ltr"
                                className="h-10 text-start"
                            />
                        </div>

                        {/* Live preview */}
                        {discountFor && (previewPct > 0 || previewFlat > 0) && (
                            <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                                <h5 className="mb-2 text-sm font-medium text-blue-900 dark:text-blue-100">
                                    {t('payment.preview')}
                                </h5>
                                <div className="space-y-1 text-sm">
                                    <div className="flex justify-between">
                                        <span>
                                            {t('payment.original_amount')}:
                                        </span>
                                        <span>{money(previewOriginal)}</span>
                                    </div>
                                    <div className="flex justify-between text-red-600 dark:text-red-400">
                                        <span>
                                            {t('payment.total_discount')}:
                                        </span>
                                        <span>-{money(previewDiscount)}</span>
                                    </div>
                                    <div className="flex justify-between border-t border-blue-200 pt-1 font-medium dark:border-blue-800">
                                        <span>
                                            {t('payment.final_amount')}:
                                        </span>
                                        <span>{money(previewFinal)}</span>
                                    </div>
                                    <div className="flex justify-between text-yellow-700 dark:text-yellow-400">
                                        <span>{t('payment.remaining')}:</span>
                                        <span>{money(previewRemaining)}</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">
                                {t('payment.note')}:
                            </span>{' '}
                            {t('payment.discount_note')}
                        </p>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDiscountFor(null)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={discounting}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('payment.apply_discount')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Payment-history dialog: every installment by date */}
            <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
                <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-[520px]">
                    <DialogHeader>
                        <DialogTitle>{t('payment.history_title')}</DialogTitle>
                        <DialogDescription>
                            <span className="font-semibold text-foreground">
                                {patient.full_name}
                            </span>{' '}
                            — {installments.length}{' '}
                            {t('payment.installments_count')}
                        </DialogDescription>
                    </DialogHeader>

                    {installments.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            {t('payment.no_installments')}
                        </p>
                    ) : (
                        <div className="-mx-1 flex-1 overflow-y-auto px-1">
                            <div className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/60">
                                {installments.map((inst, index) => (
                                    <div
                                        key={inst.id}
                                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="flex items-center gap-1.5 text-sm font-medium">
                                                    <CalendarDays className="size-3.5 shrink-0 text-muted-foreground" />
                                                    {formatShamsiDateTime(
                                                        inst.created_at,
                                                    )}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {t(
                                                        'payment.payment_number',
                                                        { id: inst.paymentId },
                                                    )}{' '}
                                                    ·{' '}
                                                    {t('payment.for_plan', {
                                                        id: inst.planId,
                                                    })}
                                                </p>
                                            </div>
                                        </div>
                                        <span
                                            className="shrink-0 text-sm font-semibold text-emerald-600 dark:text-emerald-400"
                                            dir="ltr"
                                        >
                                            {money(inst.amount)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {installments.length > 0 && (
                        <div className="flex items-center justify-between border-t border-border/60 pt-3 text-sm font-semibold">
                            <span>{t('payment.total_paid')}</span>
                            <span dir="ltr">{money(totalPaid)}</span>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default PaymentTab;
