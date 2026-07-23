import { Head, usePage } from '@inertiajs/react';
import { ClipboardPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/app-layout';
import type { DentalChartData } from '@/modules/dental-chart/types';
import { TreatmentBuilder } from '@/modules/treatment-plans/components/builder/treatment-builder';
import type { ToothSelection } from '@/modules/treatment-plans/components/builder/types';
import type {
    DoctorOption,
    PatientLite,
    PlanStatus,
    ServiceOption,
} from '@/modules/treatment-plans/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    patient: PatientLite;
    services: ServiceOption[];
    doctors: DoctorOption[];
    statuses: PlanStatus[];
    dentalChart: DentalChartData;
}

export default function TreatmentPlanCreate() {
    const { t } = useTranslation();
    const { patient, services, doctors, statuses, dentalChart } =
        usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.patients'), href: '/patients' },
        { title: patient.full_name, href: `/patients/${patient.id}` },
        {
            title: t('treatment.createPlan'),
            href: `/patients/${patient.id}/treatment-plans/create`,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={`${t('treatment.createPlan')} — ${patient.full_name}`}
            />

            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                        <ClipboardPlus className="size-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('treatment.createPlan')}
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
                    mode="create"
                    submitUrl={`/patients/${patient.id}/treatment-plans`}
                    initialHeader={{
                        start_date: new Date().toLocaleDateString('en-CA'),
                        end_date: '',
                        doctor_id: '',
                        status: 'pending',
                        description: '',
                    }}
                    initialSelection={{} as ToothSelection}
                    initialGeneral={[]}
                />
            </div>
        </AppLayout>
    );
}
