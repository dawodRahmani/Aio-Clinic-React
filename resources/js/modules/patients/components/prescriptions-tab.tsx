import { Link, router } from '@inertiajs/react';
import { FilePlus2, FileText, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { PrescriptionRow } from '@/modules/prescriptions/types';

const INSTRUCTIONS_LIMIT = 80;

interface PrescriptionsTabProps {
    patient: { id: number };
    prescriptions: PrescriptionRow[];
}

export function PrescriptionsTab({
    patient,
    prescriptions,
}: PrescriptionsTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [deleteTarget, setDeleteTarget] = useState<PrescriptionRow | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    const openPrint = (prescription: PrescriptionRow) => {
        window.open(`/prescriptions/${prescription.id}/print`, '_blank');
    };

    const handleDeleteConfirm = () => {
        if (!deleteTarget) {
return;
}

        setDeleting(true);
        router.delete(`/prescriptions/${deleteTarget.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    const truncate = (text: string) =>
        text.length > INSTRUCTIONS_LIMIT
            ? `${text.slice(0, INSTRUCTIONS_LIMIT)}…`
            : text;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('prescription.title')}
                </h3>
                {can('prescription.create') && (
                    <Button
                        asChild
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Link href={`/prescription/new?patient=${patient.id}`}>
                            <FilePlus2 className="me-1.5 size-4" />
                            {t('prescription.create_prescription')}
                        </Link>
                    </Button>
                )}
            </div>

            {prescriptions.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <FileText className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">
                        {t('prescription.no_prescriptions')}
                    </p>
                </div>
            ) : (
                <div className="divide-y divide-border/50 rounded-xl border border-border/50 bg-card shadow-sm">
                    {prescriptions.map((prescription) => (
                        <div
                            key={prescription.id}
                            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start"
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                    <span>
                                        {formatShamsiDate(prescription.date)}
                                    </span>
                                    <span
                                        className="text-xs text-muted-foreground/70"
                                        dir="ltr"
                                    >
                                        {prescription.prescription_number}
                                    </span>
                                    {prescription.doctor_name && (
                                        <span className="text-xs">
                                            {prescription.doctor_name}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-foreground">
                                    <span className="font-semibold">
                                        {prescription.items_count}
                                    </span>{' '}
                                    {t('prescription.medications')}
                                    {prescription.diagnoses.length > 0 && (
                                        <>
                                            {' · '}
                                            <span className="text-muted-foreground">
                                                {prescription.diagnoses.join(
                                                    '، ',
                                                )}
                                            </span>
                                        </>
                                    )}
                                </p>
                                {prescription.instructions && (
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {truncate(prescription.instructions)}
                                    </p>
                                )}
                            </div>

                            <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openPrint(prescription)}
                                >
                                    <Printer className="me-1.5 size-4" />
                                    {t('prescription.print')}
                                </Button>
                                {can('prescription.delete') && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-red-600 hover:text-red-700 dark:text-red-400"
                                        onClick={() =>
                                            setDeleteTarget(prescription)
                                        }
                                    >
                                        <Trash2 className="me-1.5 size-4" />
                                        {t('prescription.delete')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete confirmation */}
            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => !open && setDeleteTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {t('prescription.delete_title')}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {t('prescription.confirm_delete')}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            {t('common.cancel')}
                        </AlertDialogCancel>
                        <AlertDialogAction
                            disabled={deleting}
                            onClick={handleDeleteConfirm}
                            className="bg-red-600 text-white hover:bg-red-700"
                        >
                            {t('common.delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

export default PrescriptionsTab;
