import { useTranslation } from 'react-i18next';
import { TrendingUp, Receipt, Users, PlusCircle, FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { LedgerEntryType } from '@/modules/accounting/types';

const config: Record<LedgerEntryType, { labelKey: string; className: string; Icon: React.ElementType }> = {
    income:             { labelKey: 'accounting.income',           className: 'bg-emerald-100 text-emerald-700 border-emerald-200', Icon: TrendingUp },
    expense:            { labelKey: 'accounting.expense',          className: 'bg-red-100 text-red-700 border-red-200',             Icon: Receipt },
    salary:             { labelKey: 'accounting.salary',           className: 'bg-orange-100 text-orange-700 border-orange-200',    Icon: Users },
    fund:               { labelKey: 'accounting.fund',             className: 'bg-purple-100 text-purple-700 border-purple-200',    Icon: PlusCircle },
    lab_payment:        { labelKey: 'accounting.labPayment',       className: 'bg-cyan-100 text-cyan-700 border-cyan-200',          Icon: FlaskConical },
};

export function LedgerEntryBadge({ type }: { type: LedgerEntryType }) {
    const { t } = useTranslation();
    const { labelKey, className, Icon } = config[type];
    return (
        <Badge variant="outline" className={`inline-flex items-center gap-1 ${className}`}>
            <Icon className="h-3 w-3" />
            {t(labelKey)}
        </Badge>
    );
}
