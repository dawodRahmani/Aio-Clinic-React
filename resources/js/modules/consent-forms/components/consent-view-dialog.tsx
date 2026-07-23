import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import type { PatientConsent } from '../types';

interface ConsentViewDialogProps {
    open: boolean;
    onClose: () => void;
    consent: PatientConsent | null;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5 border-b border-border/50 py-2 last:border-0 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs font-medium text-muted-foreground">
                {label}
            </span>
            <span className="text-sm">{value}</span>
        </div>
    );
}

/** Read-only detail view of a patient consent record. */
export function ConsentViewDialog({
    open,
    onClose,
    consent,
}: ConsentViewDialogProps) {
    const { t } = useTranslation();

    if (!consent) {
        return null;
    }

    const signed = !!consent.signed_at;

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('consent.consent_details')}</DialogTitle>
                    <DialogDescription>
                        {consent.patient?.full_name} {consent.patient?.surname}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2">
                    <Row
                        label={t('consent.patient')}
                        value={`${consent.patient?.full_name ?? ''} ${consent.patient?.surname ?? ''}`.trim()}
                    />
                    <Row
                        label={t('consent.patient_code')}
                        value={
                            <span dir="ltr">
                                {consent.patient?.patient_code ?? '—'}
                            </span>
                        }
                    />
                    <Row
                        label={t('consent.template_used')}
                        value={consent.template?.name ?? t('consent.no_template')}
                    />
                    <Row
                        label={t('consent.status')}
                        value={
                            signed ? (
                                <Badge
                                    variant="outline"
                                    className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                >
                                    {t('consent.signed')}
                                </Badge>
                            ) : (
                                <Badge
                                    variant="outline"
                                    className="border-amber-200 bg-amber-100 text-xs font-semibold text-amber-700 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                                >
                                    {t('consent.pending')}
                                </Badge>
                            )
                        }
                    />
                    <Row
                        label={t('consent.signed_by')}
                        value={consent.patient_name_signed || '—'}
                    />
                    <Row
                        label={t('consent.witnessed_by')}
                        value={consent.witnessed_by || '—'}
                    />
                    <Row
                        label={t('consent.signed_at')}
                        value={
                            signed
                                ? formatShamsiDateTime(consent.signed_at)
                                : '—'
                        }
                    />
                    <Row
                        label={t('consent.created')}
                        value={formatShamsiDate(consent.created_at)}
                    />
                    {consent.notes && (
                        <div className="pt-3">
                            <p className="mb-1 text-xs font-medium text-muted-foreground">
                                {t('consent.notes')}
                            </p>
                            <p className="rounded-lg border border-border/60 bg-muted/30 p-3 text-sm whitespace-pre-wrap">
                                {consent.notes}
                            </p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
