import { useForm } from '@inertiajs/react';
import { MinusCircle, PlusCircle } from 'lucide-react';
import { useEffect } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { SupplyItem } from '../types';

interface StockMovementDialogProps {
    open: boolean;
    onClose: () => void;
    mode: 'in' | 'out';
    item: SupplyItem | null;
}

type StockFormData = {
    quantity: string;
    unit_cost: string;
    notes: string;
};

/**
 * Stock-in / stock-out modal. Stock-out guards over-draw client-side
 * (the backend enforces it too).
 */
export function StockMovementDialog({
    open,
    onClose,
    mode,
    item,
}: StockMovementDialogProps) {
    const { t } = useTranslation();
    const isStockIn = mode === 'in';

    const form = useForm<StockFormData>({
        quantity: '',
        unit_cost: '',
        notes: '',
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData({
            quantity: '',
            unit_cost: item ? String(item.unit_cost) : '',
            notes: '',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, item, mode]);

    const integer = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');
    const decimal = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9.]/g, '');

    const quantity = Number(data.quantity || 0);
    const overdraw = !isStockIn && item !== null && quantity > item.current_stock;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!item || quantity < 1 || overdraw) {
            return;
        }

        const url = `/supply-inventory/items/${item.id}/stock-${mode}`;
        const payload = isStockIn
            ? {
                  quantity: data.quantity,
                  unit_cost: data.unit_cost,
                  notes: data.notes,
              }
            : { quantity: data.quantity, notes: data.notes };

        form.transform(() => payload);
        form.post(url, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(
                    isStockIn
                        ? t('supply.stock_in_success')
                        : t('supply.stock_out_success'),
                );
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg">
                        {isStockIn ? (
                            <PlusCircle className="size-5 text-emerald-600" />
                        ) : (
                            <MinusCircle className="size-5 text-orange-600" />
                        )}
                        {isStockIn
                            ? t('supply.modal_stock_in_title')
                            : t('supply.modal_stock_out_title')}
                        {item && (
                            <span className="font-normal text-muted-foreground">
                                — {item.name}
                            </span>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {isStockIn
                            ? t('supply.stock_in_description')
                            : t('supply.stock_out_description')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    {item && (
                        <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
                            {isStockIn
                                ? t('supply.label_current_stock_info')
                                : t('supply.label_available_stock')}{' '}
                            <span className="font-semibold text-foreground">
                                {item.current_stock.toLocaleString()}{' '}
                                {t(`supply.unit_${item.unit}`, {
                                    defaultValue: item.unit,
                                })}
                            </span>
                        </div>
                    )}

                    {/* Quantity */}
                    <div className="space-y-1.5">
                        <Label htmlFor="stock-qty" className="font-medium">
                            {isStockIn
                                ? t('supply.label_qty_add')
                                : t('supply.label_qty_remove')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="stock-qty"
                            value={data.quantity}
                            onChange={(e) =>
                                setData('quantity', integer(e.target.value))
                            }
                            inputMode="numeric"
                            autoComplete="off"
                            dir="ltr"
                            className="h-10 text-left"
                        />
                        <InputError message={errors.quantity} />
                        {overdraw && (
                            <p className="text-xs text-red-500">
                                {t('supply.overdraw_error')}
                            </p>
                        )}
                    </div>

                    {/* Unit cost (stock-in only) */}
                    {isStockIn && (
                        <div className="space-y-1.5">
                            <Label htmlFor="stock-cost" className="font-medium">
                                {t('supply.label_unit_cost')} (
                                {t('common.currency')}){' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="stock-cost"
                                value={data.unit_cost}
                                onChange={(e) =>
                                    setData(
                                        'unit_cost',
                                        decimal(e.target.value),
                                    )
                                }
                                inputMode="decimal"
                                autoComplete="off"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.unit_cost} />
                        </div>
                    )}

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="stock-notes" className="font-medium">
                            {t('supply.label_notes')}
                        </Label>
                        <Textarea
                            id="stock-notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            rows={2}
                        />
                        <InputError message={errors.notes} />
                    </div>

                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                form.processing || quantity < 1 || overdraw
                            }
                            className={
                                isStockIn
                                    ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                                    : 'bg-orange-600 text-white shadow-sm hover:bg-orange-700'
                            }
                        >
                            {isStockIn
                                ? t('supply.btn_confirm_stock_in')
                                : t('supply.btn_confirm_stock_out')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
