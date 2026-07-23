import { useForm } from '@inertiajs/react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import { SUPPLY_CATEGORIES, SUPPLY_UNITS  } from '../types';
import type {SupplyItem} from '../types';

interface SupplyItemFormDialogProps {
    open: boolean;
    onClose: () => void;
    item?: SupplyItem | null;
}

type SupplyItemFormData = {
    name: string;
    category: string;
    unit: string;
    min_stock_level: string;
    current_stock: string;
    unit_cost: string;
    supplier: string;
    notes: string;
    is_active: boolean;
};

function defaultFormData(): SupplyItemFormData {
    return {
        name: '',
        category: '',
        unit: 'unit',
        min_stock_level: '0',
        current_stock: '0',
        unit_cost: '0',
        supplier: '',
        notes: '',
        is_active: true,
    };
}

function formDataFromItem(item: SupplyItem): SupplyItemFormData {
    return {
        name: item.name,
        category: item.category ?? '',
        unit: item.unit,
        min_stock_level: String(item.min_stock_level),
        current_stock: String(item.current_stock),
        unit_cost: String(item.unit_cost),
        supplier: item.supplier ?? '',
        notes: item.notes ?? '',
        is_active: item.is_active,
    };
}

/** Add/edit dialog for a supply item (DCMIS SupplyInventory parity). */
export function SupplyItemFormDialog({
    open,
    onClose,
    item,
}: SupplyItemFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!item;

    const form = useForm<SupplyItemFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(item ? formDataFromItem(item) : defaultFormData());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item, open]);

    const integer = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');
    const decimal = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9.]/g, '');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
                toast.success(t('supply.save_success'));
            },
        };

        if (isEditing && item) {
            form.patch(`/supply-inventory/items/${item.id}`, options);
        } else {
            form.post('/supply-inventory/items', options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('supply.modal_edit_title')
                            : t('supply.modal_add_title')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('supply.form_description')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                    {/* Name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="supply-name" className="font-medium">
                            {t('supply.label_item_name')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="supply-name"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            required
                            className="h-10"
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Category */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('supply.label_category')}
                            </Label>
                            <Select
                                value={data.category || undefined}
                                onValueChange={(value) =>
                                    setData('category', value)
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t(
                                            'supply.select_category',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {SUPPLY_CATEGORIES.map((category) => (
                                        <SelectItem
                                            key={category}
                                            value={category}
                                        >
                                            {t(`supply.cat_${category}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.category} />
                        </div>

                        {/* Unit */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('supply.label_unit')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.unit}
                                onValueChange={(value) =>
                                    setData('unit', value)
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {SUPPLY_UNITS.map((unit) => (
                                        <SelectItem key={unit} value={unit}>
                                            {t(`supply.unit_${unit}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.unit} />
                        </div>

                        {/* Min stock level */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="supply-min-stock"
                                className="font-medium"
                            >
                                {t('supply.label_min_stock')}
                            </Label>
                            <Input
                                id="supply-min-stock"
                                value={data.min_stock_level}
                                onChange={(e) =>
                                    setData(
                                        'min_stock_level',
                                        integer(e.target.value),
                                    )
                                }
                                inputMode="numeric"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.min_stock_level} />
                        </div>

                        {/* Current stock */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="supply-stock"
                                className="font-medium"
                            >
                                {t('supply.label_current_stock')}
                            </Label>
                            <Input
                                id="supply-stock"
                                value={data.current_stock}
                                onChange={(e) =>
                                    setData(
                                        'current_stock',
                                        integer(e.target.value),
                                    )
                                }
                                inputMode="numeric"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.current_stock} />
                        </div>

                        {/* Unit cost */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="supply-cost"
                                className="font-medium"
                            >
                                {t('supply.label_unit_cost')} (
                                {t('common.currency')})
                            </Label>
                            <Input
                                id="supply-cost"
                                value={data.unit_cost}
                                onChange={(e) =>
                                    setData(
                                        'unit_cost',
                                        decimal(e.target.value),
                                    )
                                }
                                inputMode="decimal"
                                dir="ltr"
                                className="h-10 text-left"
                            />
                            <InputError message={errors.unit_cost} />
                        </div>

                        {/* Supplier */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="supply-supplier"
                                className="font-medium"
                            >
                                {t('supply.label_supplier')}
                            </Label>
                            <Input
                                id="supply-supplier"
                                value={data.supplier}
                                onChange={(e) =>
                                    setData('supplier', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.supplier} />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1.5">
                        <Label htmlFor="supply-notes" className="font-medium">
                            {t('supply.label_notes')}
                        </Label>
                        <Textarea
                            id="supply-notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            rows={2}
                        />
                        <InputError message={errors.notes} />
                    </div>

                    {/* Active switch */}
                    <div className="flex items-center gap-3">
                        <Label
                            htmlFor="supply-active"
                            className="cursor-pointer"
                        >
                            {t('supply.label_active_item')}
                        </Label>
                        <Switch
                            id="supply-active"
                            checked={data.is_active}
                            onCheckedChange={(checked) =>
                                setData('is_active', checked)
                            }
                        />
                        <span className="text-sm text-muted-foreground">
                            {data.is_active
                                ? t('supply.active')
                                : t('supply.inactive')}
                        </span>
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
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
