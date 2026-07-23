import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/app-layout';
import { PatientDeleteDialog } from '@/modules/patients/components/patient-delete-dialog';
import { PatientDetailsGrid } from '@/modules/patients/components/patient-details-grid';
import { PatientFormDialog } from '@/modules/patients/components/patient-form-dialog';
import { PatientProfileHeader } from '@/modules/patients/components/patient-profile-header';
import { PatientTabs } from '@/modules/patients/components/patient-tabs';
import type { DoctorOption } from '@/modules/patients/types';
import type { PatientProfile } from '@/modules/patients/types/profile';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    patient: PatientProfile;
    doctors: DoctorOption[];
}

export default function PatientShow() {
    const { t } = useTranslation();
    const { patient, doctors } = usePage<Props>().props;

    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('sidebar.patients'), href: '/patients' },
        { title: patient.full_name, href: `/patients/${patient.id}` },
    ];

    const handleDeleteConfirm = () => {
        setDeleting(true);
        router.delete(`/patients/${patient.id}`, {
            onSuccess: () => setDeleteOpen(false),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={`${t('patients.patientProfile')} — ${patient.full_name}`}
            />

            <div className="flex h-full flex-1 flex-col p-4 md:p-6">
                {/* Info card: banner + identity + details grid */}
                <div className="overflow-hidden rounded-t-2xl border border-b-0 border-border/60 bg-card shadow-sm">
                    <PatientProfileHeader
                        patient={patient}
                        onEdit={() => setEditOpen(true)}
                        onDelete={() => setDeleteOpen(true)}
                    />
                    <PatientDetailsGrid patient={patient} />
                </div>

                {/* Tab bar (attached to the card) + tab content */}
                <PatientTabs patient={patient} doctors={doctors} />
            </div>

            <PatientFormDialog
                open={editOpen}
                onClose={() => setEditOpen(false)}
                patient={patient}
                doctors={doctors}
            />

            <PatientDeleteDialog
                open={deleteOpen}
                onClose={() => setDeleteOpen(false)}
                onConfirm={handleDeleteConfirm}
                patient={patient}
                processing={deleting}
            />
        </AppLayout>
    );
}
