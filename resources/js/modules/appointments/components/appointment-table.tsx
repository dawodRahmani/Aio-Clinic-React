import { CalendarDays, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatShamsiDate } from '@/lib/date';
import type { AppointmentRow } from '../types';
import { AppointmentRowActions } from './appointment-row-actions';
import { AppointmentStatusBadge } from './appointment-status-badge';

interface AppointmentTableProps {
    appointments: AppointmentRow[];
    onEdit: (appointment: AppointmentRow) => void;
    onDelete: (appointment: AppointmentRow) => void;
}

export function AppointmentTable({
    appointments,
    onEdit,
    onDelete,
}: AppointmentTableProps) {
    const { t } = useTranslation();

    if (appointments.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <CalendarDays className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">
                    {t('appointments.noAppointments')}
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('appointments.patient')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('appointments.doctor')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('appointments.date')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('appointments.status')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {appointments.map((appointment) => (
                        <TableRow key={appointment.id}>
                            {/* Patient */}
                            <TableCell>
                                {appointment.patient ? (
                                    <div className="flex items-center gap-3">
                                        <Avatar className="size-9 shadow-sm">
                                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white">
                                                {appointment.patient.full_name
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">
                                                {appointment.patient.full_name}
                                            </p>
                                            {appointment.patient
                                                .patient_code && (
                                                <p
                                                    className="truncate text-xs text-muted-foreground"
                                                    dir="ltr"
                                                >
                                                    {
                                                        appointment.patient
                                                            .patient_code
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <span className="text-muted-foreground">
                                        —
                                    </span>
                                )}
                            </TableCell>

                            {/* Dentist */}
                            <TableCell>
                                <span className="text-muted-foreground">
                                    {appointment.dentist?.name ?? '—'}
                                </span>
                            </TableCell>

                            {/* Date + time */}
                            <TableCell>
                                <div className="flex items-center gap-1.5 text-sm whitespace-nowrap text-muted-foreground">
                                    <CalendarDays className="size-4 shrink-0 opacity-60" />
                                    <span dir="ltr">
                                        {formatShamsiDate(
                                            appointment.appointment_date,
                                        )}
                                    </span>
                                    {appointment.appointment_time && (
                                        <>
                                            <span className="opacity-40">
                                                ·
                                            </span>
                                            <Clock className="size-3.5 shrink-0 opacity-60" />
                                            <span dir="ltr">
                                                {appointment.appointment_time}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </TableCell>

                            {/* Status */}
                            <TableCell>
                                <AppointmentStatusBadge
                                    status={appointment.status}
                                />
                            </TableCell>

                            {/* Actions */}
                            <TableCell>
                                <AppointmentRowActions
                                    appointment={appointment}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                />
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
