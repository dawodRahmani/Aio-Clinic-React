import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import type { VisitFilterValues } from '../types';

interface VisitFiltersProps {
    filters: VisitFilterValues;
}

function reload(filters: VisitFilterValues) {
    const params: Record<string, string> = {};
    if (filters.status && filters.status !== 'all') params.status = filters.status;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.search) params.search = filters.search;
    router.get('/visits', params, { preserveState: true, replace: true });
}

export function VisitFilters({ filters }: VisitFiltersProps) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search ?? '');
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timeout = setTimeout(() => {
            reload({ ...filters, search });
        }, 400);
        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    return (
        <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                    placeholder={t('visits.searchPlaceholder')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="ps-10 h-10 bg-card"
                />
            </div>

            <Select
                value={filters.status ?? 'all'}
                onValueChange={(val) => reload({ ...filters, search, status: val })}
            >
                <SelectTrigger className="h-10 w-full sm:w-[160px] bg-card">
                    <SelectValue placeholder={t('visits.allStatuses')} />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">{t('visits.allStatuses')}</SelectItem>
                    <SelectItem value="paid">{t('visits.statusPaid')}</SelectItem>
                    <SelectItem value="unpaid">{t('visits.statusUnpaid')}</SelectItem>
                </SelectContent>
            </Select>

            <ShamsiDateInput
                value={filters.date_from ?? ''}
                onChange={(val) => reload({ ...filters, search, date_from: val })}
                placeholder={t('visits.dateFrom')}
                className="w-full sm:w-[180px]"
            />

            <ShamsiDateInput
                value={filters.date_to ?? ''}
                onChange={(val) => reload({ ...filters, search, date_to: val })}
                placeholder={t('visits.dateTo')}
                className="w-full sm:w-[180px]"
            />
        </div>
    );
}
