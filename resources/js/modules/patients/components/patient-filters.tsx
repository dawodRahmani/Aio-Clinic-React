import { Filter, RotateCcw, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';

interface PatientFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    fromDate: string;
    onFromDateChange: (value: string) => void;
    toDate: string;
    onToDateChange: (value: string) => void;
    onApply: () => void;
    onReset: () => void;
}

export function PatientFilters({
    search,
    onSearchChange,
    fromDate,
    onFromDateChange,
    toDate,
    onToDateChange,
    onApply,
    onReset,
}: PatientFiltersProps) {
    const { t } = useTranslation();

    return (
        <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
                {/* Search */}
                <div className="flex-1 space-y-1.5">
                    <Label className="text-sm font-medium">
                        {t('common.search')}
                    </Label>
                    <div className="relative">
                        <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder={t('patients.searchPlaceholder')}
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="h-10 ps-10"
                        />
                    </div>
                </div>

                {/* From date */}
                <div className="space-y-1.5">
                    <Label className="text-sm font-medium">
                        {t('patients.fromDate')}
                    </Label>
                    <ShamsiDateInput
                        value={fromDate}
                        onChange={onFromDateChange}
                        className="h-10 w-full md:w-[170px]"
                    />
                </div>

                {/* To date */}
                <div className="space-y-1.5">
                    <Label className="text-sm font-medium">
                        {t('patients.toDate')}
                    </Label>
                    <ShamsiDateInput
                        value={toDate}
                        onChange={onToDateChange}
                        className="h-10 w-full md:w-[170px]"
                    />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                    <Button
                        type="button"
                        onClick={onApply}
                        className="h-10 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Filter className="me-2 size-4" />
                        {t('patients.filter')}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onReset}
                        className="h-10"
                    >
                        <RotateCcw className="me-2 size-4" />
                        {t('patients.reset')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
