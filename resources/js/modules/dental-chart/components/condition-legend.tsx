import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { CONDITION_SWATCH_CLASSES, TOOTH_CONDITIONS } from '../types';

/** Legend card mapping each of the 11 tooth conditions to its colour. */
export function ConditionLegend() {
    const { t } = useTranslation();

    return (
        <div className="rounded-xl border border-border/50 bg-card p-3 shadow-sm">
            <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {t('dental_chart.legend')}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-2">
                {TOOTH_CONDITIONS.map((condition) => (
                    <div key={condition} className="flex items-center gap-1.5">
                        <span
                            className={cn(
                                'inline-block size-4 flex-shrink-0 rounded',
                                CONDITION_SWATCH_CLASSES[condition],
                            )}
                        />
                        <span className="text-xs text-muted-foreground">
                            {t(`dental_chart.${condition}`)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default ConditionLegend;
