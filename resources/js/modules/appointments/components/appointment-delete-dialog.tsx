import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatShamsiDate } from '@/lib/date';
import type { AppointmentRow } from '../types';

interface AppointmentDeleteDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    appointment: AppointmentRow | null;
    processing?: boolean;
}

export function AppointmentDeleteDialog({
    open,
    onClose,
    onConfirm,
    appointment,
    processing = false,
}: AppointmentDeleteDialogProps) {
    const { t } = useTranslation();

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                    <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                        <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                    </div>
                    <DialogTitle className="text-center">
                        {t('appointments.deleteAppointment')}
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        {t('appointments.deleteConfirm')}
                        {appointment && (
                            <span className="mt-2 block font-semibold text-foreground">
                                {appointment.patient?.full_name ?? '—'}
                                <span
                                    className="ms-2 text-sm font-normal text-muted-foreground"
                                    dir="ltr"
                                >
                                    {formatShamsiDate(
                                        appointment.appointment_date,
                                    )}
                                    {appointment.appointment_time
                                        ? ` · ${appointment.appointment_time}`
                                        : ''}
                                </span>
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="gap-2 pt-4 sm:justify-center">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={processing}
                    >
                        {t('common.cancel')}
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={processing}
                        className="bg-red-600 shadow-sm hover:bg-red-700"
                    >
                        {t('common.delete')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
