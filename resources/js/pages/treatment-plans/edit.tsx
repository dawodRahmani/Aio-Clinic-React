import { Head, usePage } from '@inertiajs/react';
import { ClipboardPen } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/app-layout';
import type { DentalChartData } from '@/modules/dental-chart/types';
import { planKeyToFdi } from '@/modules/treatment-plans/components/builder/tooth-map';
import { TreatmentBuilder } from '@/modules/treatment-plans/components/builder/treatment-builder';
import type {
    GeneralLine,
    ToothSelection,
} from '@/modules/treatment-plans/components/builder/types';
import type {
    DoctorOption,
    GeneralServiceItem,
    PatientLite,
    PlanItem,
    PlanStatus,
    ServiceOption,
    TreatmentPlanFull,
} from '@/modules/treatment-plans/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    patient: PatientLite;
    plan: TreatmentPlanFull;
    items: PlanItem[];
    generalServices: GeneralServiceItem[];
    services: ServiceOption[];
    doctors: DoctorOption[];
    statuses: PlanStatus[];
    dentalChart: DentalChartData;
}

export default function TreatmentPlanEdit() {
    const { t } = useTranslation();
    const {
        patient,
        plan,
        items: savedItems,
        generalServices: savedGeneralServices,
        services,
        doctors,
        statuses,
        dentalChart,
    } = usePage<Props>().props;

    // Rebuild the tooth selection (FDI → line-items) from saved rows.
    const initialSelection = useMemo(() => {
        const selection: ToothSelection = {};

        for (const item of savedItems) {
            if (!item.quadrant || !item.tooth_number) {
                continue;
            }

            const fdi = planKeyToFdi(item.quadrant, item.tooth_number);
            (selection[fdi] ??= []).push({
                service_id: item.service_id,
                quantity: item.quantity ?? 1,
                price: item.services_price ?? 0,
                note: item.note ?? '',
            });
        }

        return selection;
    }, [savedItems]);

    const initialGeneral = useMemo<GeneralLine[]>(
        () =>
            savedGeneralServices.map((item) => ({
                id: item.id,
                service_id: item.service_id,
                quantity: item.quantity ?? 1,
                price: item.services_price ?? 0,
                note: item.note ?? '',
            })),
        [savedGeneralServices],
    );

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.patients'), href: '/patients' },
        { title: patient.full_name, href: `/patients/${patient.id}` },
        {
            title: t('treatment.editPlan'),
            href: `/treatment-plans/${plan.id}/edit`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={`${t('treatment.editPlan')} #${plan.id} — ${patient.full_name}`}
            />

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                        <ClipboardPen className="size-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('treatment.editPlan')} #{plan.id}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {patient.full_name}
                            {patient.patient_code && (
                                <span className="ms-2 text-xs">
                                    ({patient.patient_code})
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                <TreatmentBuilder
                    patient={patient}
                    services={services}
                    doctors={doctors}
                    statuses={statuses}
                    dentalChart={dentalChart}
                    mode="edit"
                    submitUrl={`/treatment-plans/${plan.id}`}
                    initialHeader={{
                        start_date: plan.start_date ?? '',
                        end_date: plan.end_date ?? '',
                        doctor_id: plan.doctor_id ? String(plan.doctor_id) : '',
                        status: plan.status,
                        description: plan.description ?? '',
                    }}
                    initialSelection={initialSelection}
                    initialGeneral={initialGeneral}
                />
            </div>
        </AppLayout>
    );
}
