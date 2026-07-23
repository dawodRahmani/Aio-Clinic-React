import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { LedgerEntryType } from '@/modules/accounting/types';

type Filter = LedgerEntryType | 'all';

const FILTERS: Filter[] = [
    'all',
    'income',
    'expense',
    'salary',
    'fund',
    'lab_payment',
];

interface Props {
    activeFilter: Filter;
    onFilterChange: (filter: Filter) => void;
    search: string;
    onSearchChange: (val: string) => void;
}

export function LedgerFilters({
    activeFilter,
    onFilterChange,
    search,
    onSearchChange,
}: Props) {
    const { t } = useTranslation();

    const filterLabels: Record<Filter, string> = {
        all: t('common.all'),
        income: t('accounting.income'),
        expense: t('accounting.expense'),
        salary: t('accounting.salary'),
        fund: t('accounting.fund'),
        lab_payment: t('accounting.labPayment'),
    };

    const filterColors: Record<Filter, string> = {
        all: 'border-gray-300 bg-white text-gray-700',
        income: 'border-emerald-300 bg-emerald-50 text-emerald-700',
        expense: 'border-red-300 bg-red-50 text-red-700',
        salary: 'border-orange-300 bg-orange-50 text-orange-700',
        fund: 'border-purple-300 bg-purple-50 text-purple-700',
        lab_payment: 'border-teal-300 bg-teal-50 text-teal-700',
    };

    return (
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1" style={{ minWidth: '200px' }}>
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    className="ps-9"
                    placeholder={t('accounting.searchPlaceholder')}
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                />
            </div>
            <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                    <Button
                        key={f}
                        size="sm"
                        variant="outline"
                        className={`${filterColors[f]} ${activeFilter === f ? 'ring-2 ring-offset-1' : ''}`}
                        onClick={() => onFilterChange(f)}
                    >
                        {filterLabels[f]}
                    </Button>
                ))}
            </div>
        </div>
    );
}
