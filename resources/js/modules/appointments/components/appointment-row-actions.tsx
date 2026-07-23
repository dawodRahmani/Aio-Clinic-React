import { router } from '@inertiajs/react';
import { Check, Edit, Mail, MessageCircle, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import type { AppointmentRow, AppointmentStatus } from '../types';

interface AppointmentRowActionsProps {
    appointment: AppointmentRow;
    onEdit: (appointment: AppointmentRow) => void;
    onDelete: (appointment: AppointmentRow) => void;
}

/**
 * Normalize an Afghan phone number to international digits for wa.me:
 * strip non-digits, replace a leading 0 with the 93 country code.
 */
function whatsappNumber(phone: string): string {
    let digits = phone.replace(/\D/g, '');

    if (digits.startsWith('0')) {
        digits = `93${digits.slice(1)}`;
    }

    return digits;
}

export function AppointmentRowActions({
    appointment,
    onEdit,
    onDelete,
}: AppointmentRowActionsProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [sendingEmail, setSendingEmail] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const phone = appointment.patient?.phone ?? null;
    const email = appointment.patient?.email ?? null;
    const canEdit = can('appointment.edit');

    const openWhatsApp = () => {
        if (!phone) {
            return;
        }

        const name = appointment.patient?.full_name ?? '';
        const doctor = appointment.dentist?.name
            ? `Dr. ${appointment.dentist.name}`
            : '';
        const time = appointment.appointment_time ?? '';

        const message = t('appointments.whatsappMessage', {
            name,
            date: appointment.appointment_date,
            time,
            doctor,
        });

        window.open(
            `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(message)}`,
            '_blank',
            'noopener,noreferrer',
        );
    };

    const sendEmail = () => {
        router.post(
            `/appointments/${appointment.id}/send-email`,
            {},
            {
                preserveScroll: true,
                onStart: () => setSendingEmail(true),
                onFinish: () => setSendingEmail(false),
                onSuccess: () => toast.success(t('appointments.emailSent')),
                onError: (errors) =>
                    toast.error(
                        errors?.email ?? t('appointments.emailFailed'),
                    ),
            },
        );
    };

    const setStatus = (status: AppointmentStatus) => {
        router.patch(
            `/appointments/${appointment.id}/status`,
            { status },
            {
                preserveScroll: true,
                onStart: () => setUpdatingStatus(true),
                onFinish: () => setUpdatingStatus(false),
                onSuccess: () => toast.success(t('appointments.statusUpdated')),
            },
        );
    };

    return (
        <div className="flex items-center justify-center gap-1">
            {canEdit && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(appointment)}
                    className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20"
                    aria-label={t('appointments.editAppointment')}
                    title={t('appointments.editAppointment')}
                >
                    <Edit className="size-4" />
                </Button>
            )}

            {/* WhatsApp */}
            <Button
                variant="ghost"
                size="sm"
                onClick={openWhatsApp}
                disabled={!phone}
                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 dark:hover:bg-emerald-900/20"
                aria-label={t('appointments.whatsapp')}
                title={t('appointments.whatsapp')}
            >
                <MessageCircle className="size-4" />
            </Button>

            {/* Reminder email */}
            <Button
                variant="ghost"
                size="sm"
                onClick={sendEmail}
                disabled={!email || sendingEmail}
                className="h-8 w-8 p-0 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40 dark:hover:bg-indigo-900/20"
                aria-label={t('appointments.sendEmail')}
                title={t('appointments.sendEmail')}
            >
                <Mail className="size-4" />
            </Button>

            {canEdit && (
                <>
                    {/* Mark completed */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setStatus('completed')}
                        disabled={
                            appointment.status === 'completed' || updatingStatus
                        }
                        className="h-8 w-8 p-0 text-green-600 hover:bg-green-50 hover:text-green-700 disabled:opacity-40 dark:hover:bg-green-900/20"
                        aria-label={t('appointments.markCompleted')}
                        title={t('appointments.markCompleted')}
                    >
                        <Check className="size-4" />
                    </Button>

                    {/* Cancel */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setStatus('cancelled')}
                        disabled={
                            appointment.status === 'cancelled' || updatingStatus
                        }
                        className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-900/20"
                        aria-label={t('appointments.markCancelled')}
                        title={t('appointments.markCancelled')}
                    >
                        <X className="size-4" />
                    </Button>
                </>
            )}

            {can('appointment.delete') && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(appointment)}
                    className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                    aria-label={t('appointments.deleteAppointment')}
                    title={t('appointments.deleteAppointment')}
                >
                    <Trash2 className="size-4" />
                </Button>
            )}
        </div>
    );
}
