import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
import type { ExpenseStatus } from '../types';

interface Props {
    search: string;
    onSearchChange: (value: string) => void;
    from: string;
    onFromChange: (value: string) => void;
    to: string;
    onToChange: (value: string) => void;
    status: string;
    onStatusChange: (value: string) => void;
    statuses: ExpenseStatus[];
}

const ALL = '__all__';

export function ExpenseFilters({
    search,
    onSearchChange,
    from,
    onFromChange,
    to,
    onToChange,
    status,
    onStatusChange,
    statuses,
}: Props) {
    const { t } = useTranslation();

    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
                {/* Search */}
                <div className="space-y-1.5">
                    <Label className="text-xs">
                        {t('expense.search_expenses')}
                    </Label>
                    <div className="relative">
                        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={t('expense.search_expenses')}
                            className="h-10 ps-9"
                        />
                    </div>
                </div>

                {/* From date */}
                <div className="space-y-1.5">
                    <Label className="text-xs">{t('expense.from_date')}</Label>
                    <ShamsiDateInput
                        value={from}
                        onChange={onFromChange}
                        placeholder={t('expense.select_from_date')}
                        className="h-10 w-full"
                    />
                </div>

                {/* To date */}
                <div className="space-y-1.5">
                    <Label className="text-xs">{t('expense.to_date')}</Label>
                    <ShamsiDateInput
                        value={to}
                        onChange={onToChange}
                        placeholder={t('expense.select_to_date')}
                        className="h-10 w-full"
                    />
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                    <Label className="text-xs">{t('expense.status')}</Label>
                    <Select
                        value={status || ALL}
                        onValueChange={(val) =>
                            onStatusChange(val === ALL ? '' : val)
                        }
                    >
                        <SelectTrigger className="h-10 w-full">
                            <SelectValue
                                placeholder={t('expense.all_status')}
                            />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>
                                {t('expense.all_status')}
                            </SelectItem>
                            {statuses.map((s) => (
                                <SelectItem key={s} value={s}>
                                    {t(`expense.status_options.${s}`)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    );
}
