import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { formatShamsiDate, formatShamsiDateLong } from '@/lib/date';
import { cn } from '@/lib/utils';
import { addDays, todayIso } from './calendar-utils';

interface CalendarToolbarProps {
    view: 'day' | 'week';
    date: string;
    range: { start: string; end: string };
    canCreate: boolean;
    onBook: () => void;
}

function navigate(view: 'day' | 'week', date: string) {
    router.get(
        '/appointments/calendar',
        { view, date },
        { preserveState: true, preserveScroll: true },
    );
}

export function CalendarToolbar({
    view,
    date,
    range,
    canCreate,
    onBook,
}: CalendarToolbarProps) {
    const { t } = useTranslation();
    const today = todayIso();
    const step = view === 'day' ? 1 : 7;
    const isToday =
        view === 'day'
            ? date === today
            : today >= range.start && today <= range.end;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/40 px-4 py-3">
            {/* Navigation */}
            <div className="flex items-center gap-1">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(view, addDays(date, -step))}
                >
                    <ChevronRight className="size-4 rtl:hidden" />
                    <ChevronLeft className="hidden size-4 rtl:block" />
                    <span className="hidden sm:inline">
                        {t('appointment_calendar.prev')}
                    </span>
                </Button>
                <Button
                    variant={isToday ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => navigate(view, today)}
                >
                    {t('appointment_calendar.today')}
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(view, addDays(date, step))}
                >
                    <span className="hidden sm:inline">
                        {t('appointment_calendar.next')}
                    </span>
                    <ChevronLeft className="size-4 rtl:hidden" />
                    <ChevronRight className="hidden size-4 rtl:block" />
                </Button>
            </div>

            {/* Shamsi date label */}
            <div className="order-first w-full text-center text-sm font-semibold sm:order-none sm:w-auto">
                {view === 'day' ? (
                    <>
                        {formatShamsiDateLong(`${date}T00:00:00`)}
                        {isToday && (
                            <span className="ms-2 text-xs font-normal text-primary">
                                {t('appointment_calendar.today_label')}
                            </span>
                        )}
                    </>
                ) : (
                    <span dir="rtl">
                        {formatShamsiDate(`${range.start}T00:00:00`)}
                        {' — '}
                        {formatShamsiDate(`${range.end}T00:00:00`)}
                    </span>
                )}
            </div>

            {/* View toggle + Book */}
            <div className="flex items-center gap-2">
                {canCreate && (
                    <Button
                        size="sm"
                        onClick={onBook}
                        className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    >
                        <Plus className="me-1 size-4" />
                        <span className="hidden sm:inline">
                            {t('appointment_calendar.book_appointment')}
                        </span>
                    </Button>
                )}

                <div className="flex items-center overflow-hidden rounded-lg border border-border">
                    {(['day', 'week'] as const).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => navigate(mode, date)}
                            className={cn(
                                'px-3 py-1.5 text-sm font-medium transition-colors',
                                view === mode
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-background text-muted-foreground hover:bg-accent',
                            )}
                        >
                            {t(`appointment_calendar.${mode}`)}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
