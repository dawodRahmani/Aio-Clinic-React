import { useForm } from '@inertiajs/react';
import { Paperclip } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { Expense, ExpenseCategory, ExpenseFormData } from '../types';

interface Props {
    open: boolean;
    onClose: () => void;
    expense?: Expense | null;
    categories: ExpenseCategory[];
    paymentMethods: string[];
    /** Active category tab — preselected when creating a new expense */
    currentTab: string;
}

function todayIso(): string {
    return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD (local)
}

export function ExpenseFormDialog({
    open,
    onClose,
    expense,
    categories,
    paymentMethods,
    currentTab,
}: Props) {
    const { t } = useTranslation();
    const isEditing = !!expense;
    const receiptInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<ExpenseFormData>({
        title: '',
        description: '',
        amount: '',
        type: '',
        expense_date: todayIso(),
        reference_number: '',
        payment_method: '',
        receipt: null,
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            expense
                ? {
                      title: expense.title,
                      description: expense.description ?? '',
                      amount: String(expense.amount),
                      type: expense.type,
                      expense_date: expense.expense_date
                          ? expense.expense_date.slice(0, 10)
                          : '',
                      reference_number: expense.reference_number ?? '',
                      payment_method: expense.payment_method,
                      receipt: null,
                  }
                : {
                      title: '',
                      description: '',
                      amount: '',
                      type: categories.some((c) => c.slug === currentTab)
                          ? currentTab
                          : (categories[0]?.slug ?? ''),
                      expense_date: todayIso(),
                      reference_number: '',
                      payment_method: '',
                      receipt: null,
                  },
        );

        if (receiptInputRef.current) {
            receiptInputRef.current.value = '';
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [expense, open]);

    const handleAmountChange = (value: string) => {
        setData('amount', toEnglishDigits(value).replace(/[^0-9.]/g, ''));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            forceFormData: true as const,
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    isEditing
                        ? t('expense.expense_updated')
                        : t('expense.expense_created'),
                );
                form.reset();
                onClose();
            },
        };

        if (isEditing && expense) {
            // Update route is POST /expenses/{id} (multipart-friendly)
            form.post(`/expenses/${expense.id}`, options);
        } else {
            form.post('/expenses', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('expense.edit_expense')
                            : t('expense.add_new_expense')}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {isEditing
                            ? t('expense.edit_expense')
                            : t('expense.add_new_expense')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Title */}
                        <div className="space-y-1.5">
                            <Label htmlFor="exp-title" className="font-medium">
                                {t('expense.title')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="exp-title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                required
                                className="h-10"
                            />
                            <InputError message={errors.title} />
                        </div>

                        {/* Amount */}
                        <div className="space-y-1.5">
                            <Label htmlFor="exp-amount" className="font-medium">
                                {t('expense.amount')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="exp-amount"
                                value={data.amount}
                                onChange={(e) =>
                                    handleAmountChange(e.target.value)
                                }
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                                required
                            />
                            <InputError message={errors.amount} />
                        </div>

                        {/* Date */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('expense.date')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <ShamsiDateInput
                                value={data.expense_date}
                                onChange={(val) =>
                                    setData('expense_date', val)
                                }
                                className="h-10 w-full"
                            />
                            <InputError message={errors.expense_date} />
                        </div>

                        {/* Payment method */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('expense.payment_method')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.payment_method}
                                onValueChange={(val) =>
                                    setData('payment_method', val)
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t(
                                            'expense.select_payment_method',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {paymentMethods.map((method) => (
                                        <SelectItem
                                            key={method}
                                            value={method}
                                        >
                                            {t(`expense.${method}`, {
                                                defaultValue: method,
                                            })}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.payment_method} />
                        </div>

                        {/* Category (create only — the update route keeps the type) */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('expense.category')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.type}
                                onValueChange={(val) => setData('type', val)}
                                disabled={isEditing}
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t(
                                            'expense.select_category',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((category) => (
                                        <SelectItem
                                            key={category.slug}
                                            value={category.slug}
                                        >
                                            {category.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.type} />
                        </div>

                        {/* Reference number */}
                        <div className="space-y-1.5">
                            <Label htmlFor="exp-ref" className="font-medium">
                                {t('expense.reference_number')}
                            </Label>
                            <Input
                                id="exp-ref"
                                value={data.reference_number}
                                onChange={(e) =>
                                    setData('reference_number', e.target.value)
                                }
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.reference_number} />
                        </div>

                        {/* Description */}
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="exp-desc" className="font-medium">
                                {t('expense.description')}
                            </Label>
                            <Textarea
                                id="exp-desc"
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                rows={3}
                            />
                            <InputError message={errors.description} />
                        </div>

                        {/* Receipt */}
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label htmlFor="exp-receipt" className="font-medium">
                                {t('expense.receipt')}
                            </Label>
                            {isEditing && expense?.receipt_url && (
                                <div className="mb-2 flex items-center gap-3 rounded-md border bg-muted/40 p-2">
                                    <Paperclip className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    <span className="flex-1 truncate text-xs text-muted-foreground">
                                        {expense.receipt_path
                                            ?.split('/')
                                            .pop()}
                                    </span>
                                    <a
                                        href={expense.receipt_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="shrink-0 text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                                    >
                                        {t('expense.view_receipt')}
                                    </a>
                                </div>
                            )}
                            <Input
                                id="exp-receipt"
                                ref={receiptInputRef}
                                type="file"
                                accept=".jpg,.jpeg,.png,.pdf"
                                onChange={(e) =>
                                    setData(
                                        'receipt',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                                className="h-10 pt-2"
                            />
                            <p className="text-xs text-muted-foreground">
                                {t('expense.receipt_hint')}
                            </p>
                            <InputError message={errors.receipt} />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('expense.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {isEditing
                                ? t('expense.update_expense')
                                : t('expense.add_expense')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
