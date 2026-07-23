import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, FileX2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import type { DentalChartData } from '@/modules/dental-chart/types';
import { PlanInfoCard } from '@/modules/treatment-plans/components/viewer/plan-info-card';
import { PlanRealisticChart } from '@/modules/treatment-plans/components/viewer/plan-realistic-chart';
import { TreatmentNotes } from '@/modules/treatment-plans/components/viewer/treatment-notes';
import { TreatmentSummary } from '@/modules/treatment-plans/components/viewer/treatment-summary';
import type {
    PatientLite,
    PlanSummary,
    TeethTreatment,
    TeethTreatments,
    TreatmentNote,
} from '@/modules/treatment-plans/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    patient: PatientLite;
    plans: PlanSummary[];
    selectedPlan: PlanSummary | null;
    teethTreatments: TeethTreatments;
    externalServices: TeethTreatment[];
    dentalChart: DentalChartData;
    notes: TreatmentNote[];
}

/** Read-only treatment-plan chart viewer (odontogram + summary). */
export default function TreatmentPlanShow() {
    const { t } = useTranslation();
    const {
        patient,
        plans,
        selectedPlan,
        teethTreatments,
        externalServices,
        dentalChart,
        notes,
    } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.patients'), href: '/patients' },
        { title: patient.full_name, href: `/patients/${patient.id}` },
        {
            title: t('treatment.view_title'),
            href: `/patients/${patient.id}/treatment-show`,
        },
    ];

    const selectPlan = (planId: string) => {
        router.get(`/patients/${patient.id}/treatment-show/${planId}`);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={`${t('treatment.view_title')} — ${patient.full_name}`}
            />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link
                                href={`/patients/${patient.id}`}
                                aria-label={t('treatment.back_to_patient')}
                            >
                                <ArrowRight className="hidden size-4 rtl:block" />
                                <ArrowLeft className="size-4 rtl:hidden" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-xl font-bold sm:text-2xl">
                                {t('treatment.view_title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('treatment.patient')}: {patient.full_name}
                                {patient.patient_code
                                    ? ` — ${patient.patient_code}`
                                    : ''}
                            </p>
                        </div>
                    </div>

                    {/* Plan selector */}
                    {plans.length > 0 && (
                        <Select
                            value={selectedPlan ? String(selectedPlan.id) : ''}
                            onValueChange={selectPlan}
                        >
                            <SelectTrigger className="h-10 w-full sm:w-72">
                                <SelectValue
                                    placeholder={t('treatment.plan')}
                                />
                            </SelectTrigger>
                            <SelectContent>
                                {plans.map((plan) => (
                                    <SelectItem
                                        key={plan.id}
                                        value={String(plan.id)}
                                    >
                                        {t('treatment.plan_number', {
                                            id: plan.id,
                                        })}{' '}
                                        — {t(`treatment.status_${plan.status}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                </div>

                {selectedPlan ? (
                    <>
                        <PlanInfoCard plan={selectedPlan} />
                        <PlanRealisticChart
                            teethTreatments={teethTreatments}
                            teeth={dentalChart.teeth}
                        />
                        <TreatmentSummary
                            teethTreatments={teethTreatments}
                            externalServices={externalServices}
                        />
                        <TreatmentNotes
                            planId={selectedPlan.id}
                            notes={notes}
                        />
                    </>
                ) : (
                    /* Empty state: patient has no treatment plans */
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-border/60 bg-card py-16 text-muted-foreground shadow-sm">
                        <FileX2 className="mb-3 size-12 opacity-30" />
                        <h3 className="mb-1 text-lg font-medium text-foreground">
                            {t('treatment.no_plans')}
                        </h3>
                        <p className="text-sm">
                            {t('treatment.no_plans_desc')}
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
