import { Link, usePage } from '@inertiajs/react';
import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface SharedReminderProps extends Record<string, unknown> {
    upcoming_appointments_count?: number;
}

/**
 * Top-bar reminders clock fed by the shared `upcoming_appointments_count`
 * Inertia prop. Links to the /appointment-reminders page.
 */
export function RemindersBell() {
    const { t } = useTranslation();
    const { upcoming_appointments_count } =
        usePage<SharedReminderProps>().props;

    const count = upcoming_appointments_count ?? 0;

    return (
        <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative h-8 w-8 shrink-0"
        >
            <Link
                href="/appointment-reminders"
                aria-label={t('appointment_reminders.title')}
            >
                <Clock className="size-4" />
                {count > 0 && (
                    <span className="absolute -end-0.5 -top-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-semibold text-white ring-2 ring-background">
                        {count > 99 ? '99+' : count}
                    </span>
                )}
            </Link>
        </Button>
    );
}
