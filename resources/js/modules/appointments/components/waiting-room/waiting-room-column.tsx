import type { LucideIcon } from 'lucide-react';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AppointmentRow } from '../../types';
import type { WaitingColumnKey } from './waiting-room-card';
import { WaitingRoomCard } from './waiting-room-card';

interface WaitingRoomColumnProps {
    column: WaitingColumnKey;
    titleKey: string;
    icon: LucideIcon;
    headerClass: string;
    countClass: string;
    appointments: AppointmentRow[];
    canEdit: boolean;
}

/** One kanban column of the waiting room board. */
export function WaitingRoomColumn({
    column,
    titleKey,
    icon: Icon,
    headerClass,
    countClass,
    appointments,
    canEdit,
}: WaitingRoomColumnProps) {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col gap-3">
            {/* Column header */}
            <div
                className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 shadow-sm',
                    headerClass,
                )}
            >
                <Icon className="size-4 shrink-0 text-white" />
                <span className="text-sm font-semibold text-white">
                    {t(titleKey)}
                </span>
                <span
                    className={cn(
                        'ms-auto rounded-full px-2 py-0.5 text-xs font-bold',
                        countClass,
                    )}
                >
                    {appointments.length}
                </span>
            </div>

            {/* Cards */}
            {appointments.length > 0 ? (
                appointments.map((appointment) => (
                    <WaitingRoomCard
                        key={appointment.id}
                        appointment={appointment}
                        column={column}
                        canEdit={canEdit}
                    />
                ))
            ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/60 bg-card px-4 py-8 text-center">
                    <CalendarDays className="mb-2 size-8 text-muted-foreground/40" />
                    <p className="text-xs text-muted-foreground">
                        {t('waiting_room.no_patients')}
                    </p>
                </div>
            )}
        </div>
    );
}
