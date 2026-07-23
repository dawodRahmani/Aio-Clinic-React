import { router } from '@inertiajs/react';
import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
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
import { useDebounce } from '@/hooks/use-debounce';
import type { AppointmentFilters as AppointmentFilterValues } from '../types';

interface AppointmentFiltersProps {
    /** Server-echoed filter values (initial state). */
    filters: AppointmentFilterValues;
}

const STATUS_OPTIONS = [
    { value: 'all', labelKey: 'appointments.allStatuses' },
    { value: 'scheduled', labelKey: 'appointments.statusScheduled' },
    { value: 'completed', labelKey: 'appointments.statusCompleted' },
    { value: 'cancelled', labelKey: 'appointments.statusCancelled' },
] as const;

/**
 * Self-contained filter bar for the appointments list — pushes changes to
 * GET /appointments with preserveState.
 */
export function AppointmentFilters({ filters }: AppointmentFiltersProps) {
    const { t } = useTranslation();

    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState<string>(filters.status ?? 'all');
    const [date, setDate] = useState(filters.date ?? '');

    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        const params: Record<string, string> = {};

        if (debouncedSearch) {
            params.search = debouncedSearch;
        }

        if (status !== 'all') {
            params.status = status;
        }

        if (date) {
            params.date = date;
        }

        router.get('/appointments', params, {
            preserveState: true,
            replace: true,
        });
    }, [debouncedSearch, status, date]);

    const resetFilters = () => {
        setSearch('');
        setStatus('all');
        setDate('');
    };

    const hasActiveFilters = !!search || status !== 'all' || !!date;

    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
            {/* Search */}
            <div className="flex-1 space-y-1.5">
                <Label className="text-sm font-medium">
                    {t('common.search')}
                </Label>
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder={t('appointments.searchPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-10 ps-10"
                    />
                </div>
            </div>

            {/* Status */}
            <div className="space-y-1.5">
                <Label className="text-sm font-medium">
                    {t('appointments.status')}
                </Label>
                <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="h-10 w-full md:w-[170px]">
                        <SelectValue
                            placeholder={t('appointments.allStatuses')}
                        />
                    </SelectTrigger>
                    <SelectContent>
                        {STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                                {t(option.labelKey)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Date */}
            <div className="space-y-1.5">
                <Label className="text-sm font-medium">
                    {t('appointments.date')}
                </Label>
                <ShamsiDateInput
                    value={date}
                    onChange={setDate}
                    className="h-10 w-full md:w-[170px]"
                />
            </div>

            {hasActiveFilters && (
                <Button
                    type="button"
                    variant="outline"
                    onClick={resetFilters}
                    className="h-10"
                >
                    <RotateCcw className="me-2 size-4" />
                    {t('common.clear')}
                </Button>
            )}
        </div>
    );
}
