import { Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ClipboardList,
    Eye,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { TreatmentPlanRow } from '../types';
import { PLAN_STATUS_BADGES, PLAN_STATUS_LABEL_KEYS } from './plan-status';

interface TreatmentTabProps {
    patient: { id: number; full_name: string };
    plans: TreatmentPlanRow[];
}

/**
 * Patient-profile Treatment tab: list of the patient's treatment plans with
 * view-chart / edit / delete actions and a create button. Standalone — the
 * parent (patient-tabs) wires it in and passes `patient.treatment_plans`.
 */
export function TreatmentTab({ patient, plans }: TreatmentTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [deleting, setDeleting] = useState<TreatmentPlanRow | null>(null);
    const [processing, setProcessing] = useState(false);

    const handleDeleteConfirm = () => {
        if (!deleting) {
            return;
        }

        setProcessing(true);
        router.delete(`/treatment-plans/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleting(null);
                toast.success(t('treatment.deleteSuccess'));
            },
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('treatment.title')}
                </h3>
                {can('treatment_plan.create') && (
                    <Button
                        asChild
                        size="sm"
                        className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    >
                        <Link
                            href={`/patients/${patient.id}/treatment-plans/create`}
                        >
                            <Plus className="me-1.5 size-4" />
                            {t('treatment.createPlan')}
                        </Link>
                    </Button>
                )}
            </div>

            {plans.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <ClipboardList className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('treatment.noPlans')}</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {plans.map((plan) => (
                        <div
                            key={plan.id}
                            className="rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-5"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                {/* Plan identity + meta */}
                                <div className="min-w-0 flex-1 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-semibold">
                                            {t('treatment.plan')} #{plan.id}
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className={`text-xs font-semibold ${PLAN_STATUS_BADGES[plan.status]}`}
                                        >
                                            {t(
                                                `treatment.${PLAN_STATUS_LABEL_KEYS[plan.status]}`,
                                            )}
                                        </Badge>
                                    </div>

                                    {plan.description && (
                                        <p className="line-clamp-2 text-sm text-muted-foreground">
                                            {plan.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                        <span>
                                            {formatShamsiDate(plan.start_date)}{' '}
                                            — {formatShamsiDate(plan.end_date)}
                                        </span>
                                        {plan.doctor && (
                                            <span>{plan.doctor.name}</span>
                                        )}
                                        <span>
                                            {plan.items_count}{' '}
                                            {t('treatment.itemsCount')}
                                        </span>
                                    </div>
                                </div>

                                {/* Total */}
                                <div className="text-end">
                                    <p className="text-xs text-muted-foreground">
                                        {t('treatment.total')}
                                    </p>
                                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                        {plan.total_amount.toLocaleString()}{' '}
                                        <span className="text-sm font-medium text-muted-foreground">
                                            {t('common.currency')}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                                <Button asChild variant="outline" size="sm">
                                    <Link
                                        href={`/patients/${patient.id}/treatment-show/${plan.id}`}
                                    >
                                        <Eye className="me-1.5 size-4" />
                                        {t('treatment.viewChart')}
                                    </Link>
                                </Button>
                                {can('treatment_plan.edit') && (
                                    <Button asChild variant="outline" size="sm">
                                        <Link
                                            href={`/treatment-plans/${plan.id}/edit`}
                                        >
                                            <Pencil className="me-1.5 size-4" />
                                            {t('common.edit')}
                                        </Link>
                                    </Button>
                                )}
                                {can('treatment_plan.delete') && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-red-600 hover:text-red-700 dark:text-red-400"
                                        onClick={() => setDeleting(plan)}
                                    >
                                        <Trash2 className="me-1.5 size-4" />
                                        {t('common.delete')}
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete confirm */}
            <Dialog
                open={deleting !== null}
                onOpenChange={(o) => !o && !processing && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                            <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                        </div>
                        <DialogTitle className="text-center">
                            {t('treatment.deletePlan')}
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            {t('treatment.deleteConfirm')}
                            {deleting && (
                                <span className="mt-2 block font-semibold text-foreground">
                                    {t('treatment.plan')} #{deleting.id} —{' '}
                                    {deleting.total_amount.toLocaleString()}{' '}
                                    {t('common.currency')}
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="gap-2 pt-4 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                            disabled={processing}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={processing}
                            className="bg-red-600 shadow-sm hover:bg-red-700"
                        >
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default TreatmentTab;
