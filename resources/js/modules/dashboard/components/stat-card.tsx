import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface StatCardProps {
    label: string;
    value: string;
    sub?: string;
    icon: React.ElementType;
    iconBg: string;
    iconColor: string;
    valueColor?: string;
}

/** DCMIS-style dashboard stat card: label, big value, optional sub line, icon chip. */
export function StatCard({
    label,
    value,
    sub,
    icon: Icon,
    iconBg,
    iconColor,
    valueColor,
}: StatCardProps) {
    return (
        <Card className="overflow-hidden py-0">
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {label}
                        </p>
                        <p
                            className={cn(
                                'mt-1 truncate text-2xl font-bold',
                                valueColor,
                            )}
                        >
                            {value}
                        </p>
                        {sub && (
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                                {sub}
                            </p>
                        )}
                    </div>
                    <div className={cn('shrink-0 rounded-lg p-2.5', iconBg)}>
                        <Icon className={cn('size-5', iconColor)} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
