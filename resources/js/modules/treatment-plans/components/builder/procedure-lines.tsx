import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ServiceOption, ServiceScope } from '../../types';
import { emptyLine } from './types';
import type { LineItem } from './types';

interface ProcedureLinesProps {
    services: ServiceOption[];
    value: LineItem[];
    onChange: (next: LineItem[]) => void;
    /** Only show services of this scope in the picker (specific / general). */
    scope?: ServiceScope;
    /** Compact mode drops the header row (used inside the tooth panel). */
    compact?: boolean;
}

/**
 * danfa-style procedure grid: Procedure · Qty · Price · Amount · remove, each
 * with its own note. Reused for a tooth's procedures and for general services;
 * the `scope` prop limits the picker to tooth-specific or general services.
 * Picking a service pre-fills the unit price from the catalog (still editable).
 */
export function ProcedureLines({
    services,
    value,
    onChange,
    scope,
    compact = false,
}: ProcedureLinesProps) {
    const { t } = useTranslation();

    const inScope = scope
        ? services.filter((s) => s.scope === scope)
        : services;

    const priceOf = (id: number) =>
        services.find((s) => s.id === id)?.base_price ?? 0;

    // Keep an already-selected service visible even if it's out of the current
    // scope (e.g. legacy rows) by merging it into that row's options.
    const optionsFor = (id: number | '') => {
        if (!id || inScope.some((s) => s.id === id)) {
            return inScope;
        }

        const selected = services.find((s) => s.id === id);

        return selected ? [...inScope, selected] : inScope;
    };

    const update = (index: number, patch: Partial<LineItem>) => {
        onChange(
            value.map((row, i) => (i === index ? { ...row, ...patch } : row)),
        );
    };

    const addRow = () => onChange([...value, emptyLine()]);
    const removeRow = (index: number) =>
        onChange(value.filter((_, i) => i !== index));

    return (
        <div className="space-y-3">
            {!compact && value.length > 0 && (
                <div className="grid grid-cols-[1fr_60px_96px_96px_32px] items-center gap-2 px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    <span>{t('treatment.procedure')}</span>
                    <span className="text-center">{t('treatment.qty')}</span>
                    <span className="text-center">{t('treatment.price')}</span>
                    <span className="text-center">{t('treatment.amount')}</span>
                    <span />
                </div>
            )}

            {value.map((row, index) => {
                const amount =
                    (Number(row.price) || 0) * (Number(row.quantity) || 0);

                return (
                    <div
                        key={index}
                        className="space-y-1.5 rounded-lg border border-border/50 p-2"
                    >
                        <div className="grid grid-cols-[1fr_60px_96px_96px_32px] items-center gap-2">
                            <Select
                                value={
                                    row.service_id ? String(row.service_id) : ''
                                }
                                onValueChange={(v) => {
                                    const id = Number(v);
                                    update(index, {
                                        service_id: id,
                                        // Fill price from catalog when empty.
                                        price:
                                            row.price > 0
                                                ? row.price
                                                : priceOf(id),
                                    });
                                }}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue
                                        placeholder={t(
                                            'treatment.selectService',
                                        )}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {optionsFor(row.service_id).map(
                                        (service) => (
                                            <SelectItem
                                                key={service.id}
                                                value={String(service.id)}
                                            >
                                                {service.name}
                                            </SelectItem>
                                        ),
                                    )}
                                </SelectContent>
                            </Select>

                            <Input
                                type="number"
                                dir="ltr"
                                min={1}
                                max={99}
                                value={row.quantity}
                                onChange={(e) =>
                                    update(index, {
                                        quantity: Math.max(
                                            1,
                                            Number(e.target.value) || 1,
                                        ),
                                    })
                                }
                                className="h-9 text-center"
                            />

                            <Input
                                type="number"
                                dir="ltr"
                                min={0}
                                value={row.price}
                                onChange={(e) =>
                                    update(index, {
                                        price: Math.max(
                                            0,
                                            Number(e.target.value) || 0,
                                        ),
                                    })
                                }
                                className="h-9 text-center"
                            />

                            <span
                                dir="ltr"
                                className="truncate text-center text-sm font-medium tabular-nums"
                            >
                                {amount.toLocaleString()}
                            </span>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeRow(index)}
                                className="size-8 text-red-500 hover:text-red-600"
                                title={t('common.delete')}
                            >
                                <X className="size-4" />
                            </Button>
                        </div>

                        {/* Per-procedure note */}
                        <Input
                            value={row.note ?? ''}
                            onChange={(e) =>
                                update(index, { note: e.target.value })
                            }
                            placeholder={t('treatment.notePlaceholder')}
                            className="h-8 text-sm"
                        />
                    </div>
                );
            })}

            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRow}
                className="w-full border-dashed"
            >
                <Plus className="me-1.5 size-4" />
                {t('treatment.addItem')}
            </Button>
        </div>
    );
}

export default ProcedureLines;
