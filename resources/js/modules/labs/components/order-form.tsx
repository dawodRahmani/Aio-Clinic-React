import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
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
import type {
    LabOrder,
    LabOrderItem,
    LabOrderItemInput,
    LabOrderPatient,
    LabOrderStatus,
    LabServiceOption,
} from '../types';
import { OrderPatientSelect } from './order-patient-select';

export interface OrderFormLaboratory {
    id: number;
    name: string;
    discount_percentage: number;
}

interface OrderFormProps {
    laboratory: OrderFormLaboratory;
    services: LabServiceOption[];
    patients: LabOrderPatient[];
    statuses: LabOrderStatus[];
    /** When set the form edits this order (PATCH); otherwise it creates (POST). */
    order?: (LabOrder & { items: LabOrderItem[] }) | null;
    /** Server-driven patient type-ahead (orders index `?patient_search=` reload). */
    onPatientSearch?: (term: string) => void;
    onSuccess?: () => void;
    onCancel?: () => void;
}

type OrderFormData = {
    patient_id: number | '';
    order_date: string;
    due_date: string;
    status: string;
    notes: string;
    items: LabOrderItemInput[];
};

function todayIso(): string {
    return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD (local)
}

function emptyItem(): LabOrderItemInput {
    return { lab_service_id: '', tooth_numbers: '', quantity: 1, notes: '' };
}

function initialFormData(
    order?: (LabOrder & { items: LabOrderItem[] }) | null,
): OrderFormData {
    if (!order) {
        return {
            patient_id: '',
            order_date: todayIso(),
            due_date: '',
            status: '',
            notes: '',
            items: [emptyItem()],
        };
    }

    return {
        patient_id: order.patient_id ?? '',
        order_date: order.order_date ? order.order_date.slice(0, 10) : '',
        due_date: order.due_date ? order.due_date.slice(0, 10) : '',
        status: order.status,
        notes: order.notes ?? '',
        items: order.items.map((item) => ({
            lab_service_id: item.lab_service_id,
            tooth_numbers: item.tooth_numbers ?? '',
            quantity: item.quantity,
            notes: item.notes ?? '',
        })),
    };
}

/**
 * Shared lab-order form (create dialog + edit page): patient type-ahead,
 * Shamsi dates, items repeater and a client-side totals preview. Prices are
 * computed server-side — the preview mirrors the backend math only
 * (qty × service unit price, minus the lab's discount percentage).
 */
export function OrderForm({
    laboratory,
    services,
    patients,
    statuses,
    order,
    onPatientSearch,
    onSuccess,
    onCancel,
}: OrderFormProps) {
    const { t } = useTranslation();
    const isEditing = !!order;

    const form = useForm<OrderFormData>(initialFormData(order));
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    const [selectedPatient, setSelectedPatient] =
        useState<LabOrderPatient | null>(order?.patient ?? null);

    // Fallback labels/prices for services no longer in the active list
    // (e.g. deactivated after the order was created).
    const fallbackServices = useMemo(() => {
        const map = new Map<number, { label: string; unit_price: number }>();

        order?.items.forEach((item) => {
            map.set(item.lab_service_id, {
                label: item.service_name,
                unit_price: item.unit_price,
            });
        });

        return map;
    }, [order]);

    const serviceOptions = useMemo(() => {
        const options = services.map((service) => ({
            value: String(service.id),
            label: service.service_code
                ? `${service.service_name} (${service.service_code})`
                : service.service_name,
        }));

        fallbackServices.forEach((fallback, id) => {
            if (!services.some((service) => service.id === id)) {
                options.push({ value: String(id), label: fallback.label });
            }
        });

        return options;
    }, [services, fallbackServices]);

    const unitPriceOf = (serviceId: number | ''): number => {
        if (serviceId === '') {
            return 0;
        }

        const service = services.find((s) => s.id === serviceId);

        return (
            service?.unit_price ??
            fallbackServices.get(serviceId)?.unit_price ??
            0
        );
    };

    const lineTotal = (item: LabOrderItemInput): number =>
        item.quantity * unitPriceOf(item.lab_service_id);

    const subtotal = data.items.reduce((sum, item) => sum + lineTotal(item), 0);
    const discountAmount =
        Math.round(subtotal * laboratory.discount_percentage) / 100;
    const totalAmount = subtotal - discountAmount;

    const money = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    const setItem = (index: number, patch: Partial<LabOrderItemInput>) => {
        setData(
            'items',
            data.items.map((item, i) =>
                i === index ? { ...item, ...patch } : item,
            ),
        );
    };

    const addItem = () => setData('items', [...data.items, emptyItem()]);

    const removeItem = (index: number) =>
        setData(
            'items',
            data.items.filter((_, i) => i !== index),
        );

    const handleSelectPatient = (patient: LabOrderPatient | null) => {
        setSelectedPatient(patient);
        setData('patient_id', patient?.id ?? '');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('lab.orderSaved'));

                if (!isEditing) {
                    form.reset();
                    setSelectedPatient(null);
                }

                onSuccess?.();
            },
        };

        if (isEditing && order) {
            form.patch(
                `/laboratories/${laboratory.id}/orders/${order.id}`,
                options,
            );
        } else {
            form.post(`/laboratories/${laboratory.id}/orders`, options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            {/* Patient */}
            <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                <h3 className="mb-3 text-sm font-semibold">
                    {t('lab.patient')}
                </h3>
                <OrderPatientSelect
                    patients={patients}
                    selected={selectedPatient}
                    onSelect={handleSelectPatient}
                    onSearch={onPatientSearch}
                />
                <InputError message={errors.patient_id} className="mt-1" />
            </div>

            {/* Order info */}
            <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                <h3 className="mb-3 text-sm font-semibold">
                    {t('lab.orderInformation')}
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label className="font-medium">
                            {t('lab.orderDate')}{' '}
                            <span className="text-red-500">*</span>
                        </Label>
                        <ShamsiDateInput
                            value={data.order_date}
                            onChange={(val) => setData('order_date', val)}
                            className="h-10 w-full"
                        />
                        <InputError message={errors.order_date} />
                    </div>

                    <div className="space-y-1.5">
                        <Label className="font-medium">
                            {t('lab.dueDate')}
                        </Label>
                        <ShamsiDateInput
                            value={data.due_date}
                            onChange={(val) => setData('due_date', val)}
                            className="h-10 w-full"
                        />
                        <InputError message={errors.due_date} />
                    </div>

                    {isEditing && (
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('lab.status')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.status}
                                onValueChange={(val) => setData('status', val)}
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('lab.selectStatus')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {statuses.map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {t(`lab.statuses.${status}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.status} />
                        </div>
                    )}
                </div>
            </div>

            {/* Items repeater */}
            <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('lab.items')}</h3>
                    <Button
                        type="button"
                        size="sm"
                        onClick={addItem}
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Plus className="me-1 size-4" />
                        {t('lab.addItem')}
                    </Button>
                </div>

                <div className="space-y-3">
                    {data.items.map((item, index) => (
                        <div
                            key={index}
                            className="rounded-lg border border-border/60 bg-card p-3"
                        >
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                {/* Service */}
                                <div className="space-y-1.5 lg:col-span-2">
                                    <Label className="text-xs font-medium">
                                        {t('lab.service')}{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <SearchableSelect
                                        options={serviceOptions}
                                        value={
                                            item.lab_service_id === ''
                                                ? ''
                                                : String(item.lab_service_id)
                                        }
                                        onValueChange={(val) =>
                                            setItem(index, {
                                                lab_service_id:
                                                    val === ''
                                                        ? ''
                                                        : Number(val),
                                            })
                                        }
                                        placeholder={t('lab.selectService')}
                                        searchPlaceholder={t('common.search')}
                                        className="h-10"
                                    />
                                    <InputError
                                        message={
                                            errors[
                                                `items.${index}.lab_service_id`
                                            ]
                                        }
                                    />
                                </div>

                                {/* Tooth numbers */}
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-medium">
                                        {t('lab.toothNumbers')}
                                    </Label>
                                    <Input
                                        value={item.tooth_numbers ?? ''}
                                        onChange={(e) =>
                                            setItem(index, {
                                                tooth_numbers: toEnglishDigits(
                                                    e.target.value,
                                                ).replace(/[^0-9,]/g, ''),
                                            })
                                        }
                                        inputMode="numeric"
                                        dir="ltr"
                                        className="h-10 text-left"
                                        placeholder="1,2,3"
                                    />
                                    <InputError
                                        message={
                                            errors[
                                                `items.${index}.tooth_numbers`
                                            ]
                                        }
                                    />
                                </div>

                                {/* Quantity */}
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-medium">
                                        {t('lab.quantity')}{' '}
                                        <span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        value={
                                            item.quantity === 0
                                                ? ''
                                                : String(item.quantity)
                                        }
                                        onChange={(e) => {
                                            const digits = toEnglishDigits(
                                                e.target.value,
                                            ).replace(/[^0-9]/g, '');
                                            setItem(index, {
                                                quantity:
                                                    digits === ''
                                                        ? 0
                                                        : parseInt(digits, 10),
                                            });
                                        }}
                                        inputMode="numeric"
                                        dir="ltr"
                                        className="h-10 text-left"
                                        placeholder="1"
                                    />
                                    <InputError
                                        message={
                                            errors[`items.${index}.quantity`]
                                        }
                                    />
                                </div>
                            </div>

                            {/* Item notes */}
                            <div className="mt-3 space-y-1.5">
                                <Label className="text-xs font-medium">
                                    {t('lab.itemNotes')}
                                </Label>
                                <Input
                                    value={item.notes ?? ''}
                                    onChange={(e) =>
                                        setItem(index, {
                                            notes: e.target.value,
                                        })
                                    }
                                    className="h-10"
                                />
                            </div>

                            <div className="mt-3 flex items-center justify-between">
                                <span className="text-sm font-medium">
                                    {t('lab.lineTotal')}:{' '}
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                        {money(lineTotal(item))}
                                    </span>
                                </span>
                                {data.items.length > 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => removeItem(index)}
                                        className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/20"
                                    >
                                        <Trash2 className="me-1 size-4" />
                                        {t('lab.removeItem')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
                <InputError message={errors.items} className="mt-2" />
            </div>

            {/* Totals preview */}
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                <div className="space-y-1 text-sm">
                    <p className="text-muted-foreground">
                        {t('lab.subtotal')}:{' '}
                        <span className="font-medium text-foreground">
                            {money(subtotal)}
                        </span>
                    </p>
                    <p className="text-muted-foreground">
                        {t('lab.discount')} ({laboratory.discount_percentage}
                        %):{' '}
                        <span className="font-medium text-foreground">
                            {money(discountAmount)}
                        </span>
                    </p>
                    <p className="text-base font-semibold">
                        {t('lab.totalAmount')}:{' '}
                        <span className="text-blue-600 dark:text-blue-400">
                            {money(totalAmount)}
                        </span>
                    </p>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                    {t('lab.estimateNote')}
                </p>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
                <Label htmlFor="order-notes" className="font-medium">
                    {t('lab.notes')}
                </Label>
                <Textarea
                    id="order-notes"
                    value={data.notes}
                    onChange={(e) => setData('notes', e.target.value)}
                    rows={3}
                />
                <InputError message={errors.notes} />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-2">
                {onCancel && (
                    <Button type="button" variant="outline" onClick={onCancel}>
                        {t('common.cancel')}
                    </Button>
                )}
                <Button
                    type="submit"
                    disabled={form.processing}
                    className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                >
                    {isEditing ? t('common.update') : t('common.save')}
                </Button>
            </div>
        </form>
    );
}
