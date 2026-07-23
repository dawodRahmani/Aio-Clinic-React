import {
    Briefcase,
    CalendarDays,
    Droplets,
    Heart,
    MapPin,
    Phone,
    PhoneForwarded,
    UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatShamsiDate } from '@/lib/date';
import type { PatientProfile } from '../types/profile';

interface PatientDetailsGridProps {
    patient: PatientProfile;
}

interface DetailTile {
    icon: LucideIcon;
    label: string;
    value: string | null;
    ltr?: boolean;
}

export function PatientDetailsGrid({ patient }: PatientDetailsGridProps) {
    const { t } = useTranslation();

    const regDate = patient.reg_date ?? patient.created_at;

    const details: DetailTile[] = [
        {
            icon: Phone,
            label: t('patients.phone'),
            value: patient.phone,
            ltr: true,
        },
        {
            icon: PhoneForwarded,
            label: t('patients.relativePhone'),
            value: patient.relative_phone,
            ltr: true,
        },
        {
            icon: Briefcase,
            label: t('patients.occupation'),
            value: patient.occupation,
        },
        {
            icon: Heart,
            label: t('patients.maritalStatus'),
            value: patient.marital_status
                ? t(`patients.${patient.marital_status}`)
                : null,
        },
        {
            icon: UserRound,
            label: t('patients.assignedDoctor'),
            value: patient.assigned_doctor?.name ?? null,
        },
        {
            icon: CalendarDays,
            label: t('patients.regDate'),
            value: regDate ? formatShamsiDate(regDate) : null,
            ltr: true,
        },
        {
            icon: Droplets,
            label: t('patients.bloodGroup'),
            value: patient.blood_type,
            ltr: true,
        },
        {
            icon: MapPin,
            label: t('patients.address'),
            value: patient.address,
        },
    ];

    return (
        <div className="grid grid-cols-2 gap-px border-t border-border/60 bg-border/60 md:grid-cols-3 lg:grid-cols-4">
            {details.map((detail) => (
                <div key={detail.label} className="bg-card p-4">
                    <div className="mb-1 flex items-center gap-1.5 text-muted-foreground">
                        <detail.icon className="size-4" />
                        <h3 className="text-xs font-medium tracking-wide">
                            {detail.label}
                        </h3>
                    </div>
                    <p
                        className="text-sm font-medium break-words"
                        dir={detail.ltr && detail.value ? 'ltr' : undefined}
                    >
                        {detail.value || '—'}
                    </p>
                </div>
            ))}
        </div>
    );
}
