import { Hourglass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TreatmentTab } from '@/modules/treatment-plans/components/treatment-tab';
import { VisitNotesTab } from '@/modules/visit-notes/components/visit-notes-tab';
import type { DoctorOption } from '../types';
import type { PatientProfile } from '../types/profile';
import { FollowUpTab } from './follow-up-tab';
import { MedicalHistoryTab } from './medical-history-tab';
import { PatientAppointmentsTab } from './patient-appointments-tab';
import { PatientFilesTab } from './patient-files-tab';
import { PaymentTab } from './payment-tab';
import { PrescriptionsTab } from './prescriptions-tab';

/**
 * Patient profile tabs. The dental chart now lives inside the unified Treatment
 * builder, and the perio chart was retired — both removed from this list.
 */
const TAB_KEYS = [
    'appointments',
    'medical_history',
    'xrays_files',
    'follow_up',
    'treatment',
    'payment',
    'prescriptions',
    'visit_notes',
    // 'orthodontics', // temporarily hidden — process not ready yet
] as const;

type TabKey = (typeof TAB_KEYS)[number];

/** tab key → i18n sub-key under `patients.tabs.*` */
const TAB_LABEL_KEYS: Record<TabKey, string> = {
    appointments: 'appointments',
    medical_history: 'medicalHistory',
    xrays_files: 'xraysFiles',
    follow_up: 'followUp',
    treatment: 'treatment',
    payment: 'payment',
    prescriptions: 'prescriptions',
    visit_notes: 'visitNotes',
};

function PlaceholderTab() {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Hourglass className="mb-3 size-10 opacity-30" />
            <p className="font-medium">{t('patients.comingSoon')}</p>
        </div>
    );
}

interface PatientTabsProps {
    patient: PatientProfile;
    doctors: DoctorOption[];
}

export function PatientTabs({ patient, doctors }: PatientTabsProps) {
    const { t } = useTranslation();

    // The Orthodontics tab is temporarily hidden, so every patient opens on
    // the medical-history default.
    const defaultTab = 'medical_history';

    return (
        <Tabs defaultValue={defaultTab} className="gap-0">
            <div className="overflow-x-auto rounded-b-2xl border border-border/60 bg-card shadow-sm">
                <TabsList className="h-auto w-full min-w-max justify-start rounded-none bg-transparent p-1.5 sm:flex-wrap">
                    {TAB_KEYS.map((key) => (
                        <TabsTrigger
                            key={key}
                            value={key}
                            className="flex-none px-3 py-2 text-xs data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 sm:text-sm dark:data-[state=active]:bg-emerald-900/20 dark:data-[state=active]:text-emerald-300"
                        >
                            {t(`patients.tabs.${TAB_LABEL_KEYS[key]}`)}
                        </TabsTrigger>
                    ))}
                </TabsList>
            </div>

            <div className="mt-6 rounded-2xl border border-border/50 bg-card p-4 shadow-sm sm:p-6">
                {TAB_KEYS.map((key) => (
                    <TabsContent key={key} value={key}>
                        {key === 'appointments' ? (
                            <PatientAppointmentsTab patient={patient} />
                        ) : key === 'medical_history' ? (
                            <MedicalHistoryTab patient={patient} />
                        ) : key === 'xrays_files' ? (
                            <PatientFilesTab patient={patient} />
                        ) : key === 'follow_up' ? (
                            <FollowUpTab
                                patient={patient}
                                followUps={patient.follow_ups}
                                doctors={doctors}
                                appointments={patient.appointments}
                            />
                        ) : key === 'treatment' ? (
                            <TreatmentTab
                                patient={patient}
                                plans={patient.treatment_plans}
                            />
                        ) : key === 'payment' ? (
                            <PaymentTab
                                patient={patient}
                                payments={patient.payments}
                            />
                        ) : key === 'prescriptions' ? (
                            <PrescriptionsTab
                                patient={patient}
                                prescriptions={patient.prescriptions}
                            />
                        ) : key === 'visit_notes' ? (
                            <VisitNotesTab
                                patient={patient}
                                notes={patient.visit_notes}
                                doctors={doctors}
                            />
                        ) : (
                            <PlaceholderTab />
                        )}
                    </TabsContent>
                ))}
            </div>
        </Tabs>
    );
}
