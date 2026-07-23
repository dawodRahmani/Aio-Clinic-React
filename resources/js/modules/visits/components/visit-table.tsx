import { useTranslation } from 'react-i18next';
import { Banknote, Edit, Stethoscope, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatShamsiDate } from '@/lib/date';
import type { Visit } from '../types';

interface VisitTableProps {
    visits: Visit[];
    onPay: (visit: Visit) => void;
    onEdit: (visit: Visit) => void;
    onDelete: (visit: Visit) => void;
}

export function VisitTable({ visits, onPay, onEdit, onDelete }: VisitTableProps) {
    const { t } = useTranslation();

    const formatFee = (amount: number) =>
        `${amount.toLocaleString()} ${t('common.currency')}`;

    if (visits.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Stethoscope className="size-12 mb-3 opacity-30" />
                <p className="text-lg font-medium">{t('visits.noVisits')}</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-border/50 bg-card shadow-sm overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">{t('visits.visitDate')}</TableHead>
                        <TableHead className="font-semibold">{t('visits.patient')}</TableHead>
                        <TableHead className="font-semibold">{t('visits.doctor')}</TableHead>
                        <TableHead className="font-semibold">{t('visits.diagnosis')}</TableHead>
                        <TableHead className="font-semibold">{t('visits.fee')}</TableHead>
                        <TableHead className="font-semibold">{t('visits.status')}</TableHead>
                        <TableHead className="font-semibold text-center">{t('common.actions')}</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {visits.map((visit) => (
                        <TableRow key={visit.id}>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {formatShamsiDate(visit.visit_date)}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-col">
                                    <span className="font-medium">{visit.patient_name}</span>
                                    {visit.patient_code && (
                                        <span className="text-xs text-muted-foreground" dir="ltr">
                                            {visit.patient_code}
                                        </span>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell>
                                {visit.doctor_name ? (
                                    <span>{visit.doctor_name}</span>
                                ) : (
                                    <span className="text-muted-foreground">{t('visits.noDoctor')}</span>
                                )}
                            </TableCell>
                            <TableCell>
                                <span className="text-sm text-muted-foreground">
                                    {visit.diagnosis || '—'}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="font-semibold">{formatFee(visit.fee)}</span>
                            </TableCell>
                            <TableCell>
                                {visit.status === 'paid' ? (
                                    <Badge className="bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700">
                                        {t('visits.statusPaid')}
                                    </Badge>
                                ) : (
                                    <Badge className="bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700">
                                        {t('visits.statusUnpaid')}
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                    {visit.status === 'unpaid' && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => onPay(visit)}
                                            title={t('visits.pay')}
                                            className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                                        >
                                            <Banknote className="size-4" />
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onEdit(visit)}
                                        title={t('common.edit')}
                                        className="h-8 w-8 p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-900/20"
                                    >
                                        <Edit className="size-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onDelete(visit)}
                                        disabled={visit.status === 'paid'}
                                        title={
                                            visit.status === 'paid'
                                                ? t('visits.cannotDeletePaid')
                                                : t('common.delete')
                                        }
                                        className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-30"
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
