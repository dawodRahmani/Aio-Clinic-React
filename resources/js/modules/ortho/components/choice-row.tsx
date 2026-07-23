import { useTranslation } from 'react-i18next';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

interface ChoiceRowProps {
    /** Field key — label resolved via `ortho.field.<fieldKey>`. */
    fieldKey: string;
    /** Allowed values — each label resolved via `ortho.opt.<value>`. */
    options: string[];
    value: string | null | undefined;
    onChange: (value: string | null) => void;
    disabled?: boolean;
    className?: string;
}

/**
 * One labeled single-choice exam row (e.g. Profile → Convex / Concave / Straight),
 * rendered as segmented pills. Reselecting the active value clears it.
 */
export function ChoiceRow({
    fieldKey,
    options,
    value,
    onChange,
    disabled,
    className,
}: ChoiceRowProps) {
    const { t } = useTranslation();

    return (
        <div
            className={cn(
                'flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-card px-3 py-2',
                className,
            )}
        >
            <span className="text-sm font-medium">
                {t(`ortho.field.${fieldKey}`)}
            </span>
            <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={value ?? ''}
                onValueChange={(val) => onChange(val || null)}
                disabled={disabled}
                className="flex-wrap justify-end"
            >
                {options.map((opt) => (
                    <ToggleGroupItem
                        key={opt}
                        value={opt}
                        className="px-2.5 text-xs data-[state=on]:bg-emerald-100 data-[state=on]:text-emerald-800 dark:data-[state=on]:bg-emerald-900/30 dark:data-[state=on]:text-emerald-300"
                    >
                        {t(`ortho.opt.${opt}`)}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </div>
    );
}

export default ChoiceRow;
