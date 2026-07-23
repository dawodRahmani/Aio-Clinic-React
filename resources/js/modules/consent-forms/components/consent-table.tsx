import { Eye, FileSignature, PenLine, Printer, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import type { PatientConsent } from '../types';

interface ConsentTableProps {
    consents: PatientConsent[];
    onSign: (consent: PatientConsent) => void;
    onView: (consent: PatientConsent) => void;
    onPrint: (consent: PatientConsent) => void;
    onDelete: (consent: PatientConsent) => void;
}

/** Signed / pending patient consents list. */
export function ConsentTable({
    consents,
    onSign,
    onView,
    onPrint,
    onDelete,
}: ConsentTableProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    if (consents.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                <FileSignature className="mb-3 size-12 opacity-30" />
                <p className="text-lg font-medium">{t('consent.no_consents')}</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">
                            {t('consent.patient')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.template_used')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.signed')}
                        </TableHead>
                        <TableHead className="font-semibold">
                            {t('consent.date')}
                        </TableHead>
                        <TableHead className="text-center font-semibold">
                            {t('common.actions')}
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {consents.map((consent) => {
                        const signed = !!consent.signed_at;

                        return (
                            <TableRow key={consent.id}>
                                <TableCell>
                                    <span className="font-medium">
                                        {consent.patient?.full_name}{' '}
                                        {consent.patient?.surname}
                                    </span>
                                    {consent.patient?.patient_code && (
                                        <p
                                            className="text-xs text-muted-foreground"
                                            dir="ltr"
                                        >
                                            {consent.patient.patient_code}
                                        </p>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {consent.template ? (
                                        <span className="text-sm">
                                            {consent.template.name}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">
                                            {t('consent.no_template')}
                                        </span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    {signed ? (
                                        <div>
                                            <Badge
                                                variant="outline"
                                                className="border-green-200 bg-green-100 text-xs font-semibold text-green-800 dark:border-green-700 dark:bg-green-900/30 dark:text-green-300"
                                            >
                                                {t('consent.signed')}
                                            </Badge>
                                            {consent.patient_name_signed && (
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    {
                                                        consent.patient_name_signed
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    ) : (
                                        <Badge
                                            variant="outline"
                                            className="border-amber-200 bg-amber-100 text-xs font-semibold text-amber-700 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                                        >
                                            {t('consent.pending')}
                                        </Badge>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <span className="text-xs text-muted-foreground">
                                        {signed
                                            ? formatShamsiDateTime(
                                                  consent.signed_at,
                                              )
                                            : formatShamsiDate(
                                                  consent.created_at,
                                              )}
                                    </span>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center justify-center gap-1">
                                        {can('consent_forms.edit') &&
                                            !signed && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        onSign(consent)
                                                    }
                                                    className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                                                    aria-label={t(
                                                        'consent.sign',
                                                    )}
                                                >
                                                    <PenLine className="size-4" />
                                                </Button>
                                            )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onView(consent)}
                                            className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20"
                                            aria-label={t('consent.view')}
                                        >
                                            <Eye className="size-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onPrint(consent)}
                                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                                            aria-label={t('consent.print')}
                                        >
                                            <Printer className="size-4" />
                                        </Button>
                                        {can('consent_forms.delete') && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    onDelete(consent)
                                                }
                                                className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                                                aria-label={t('consent.delete')}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
