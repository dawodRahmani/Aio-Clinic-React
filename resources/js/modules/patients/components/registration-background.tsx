import { IdCard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PatientProfile } from '../types/profile';

/** Preset value → i18n sub-key under `patients.conditions.*` (mirrors patient-form-dialog presets) */
const CONDITION_KEYS: Record<string, string> = {
    Hypertension: 'hypertension',
    Diabetes: 'diabetes',
    Allergy: 'allergy',
    Hepatitis: 'hepatitis',
    Pregnancy: 'pregnancy',
    Asthma: 'asthma',
    Surgery: 'surgery',
    'Heart Diseases': 'heartDiseases',
    'GIT Disorders': 'gitDisorders',
    Arthritis: 'arthritis',
    Adenoids: 'adenoids',
    'Epilepsy/Fainting': 'epilepsyFainting',
    'Kidney Disorder': 'kidneyDisorder',
    'Blood Disorder': 'bloodDisorder',
    RCT: 'rct',
    Filling: 'filling',
    Extraction: 'extraction',
    Implant: 'implant',
    Orthodontic: 'orthodontic',
    Cigarette: 'cigarette',
    Pan: 'pan',
    Gutka: 'gutka',
    Niswar: 'niswar',
    Narcotics: 'narcotics',
    Oil: 'oil',
};

interface RegistrationBackgroundProps {
    patient: PatientProfile;
}

interface PillGroupProps {
    title: string;
    values: string[];
    className: string;
    labelFor: (value: string) => string;
}

function PillGroup({ title, values, className, labelFor }: PillGroupProps) {
    if (values.length === 0) {
        return null;
    }

    return (
        <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {title}
            </h4>
            <div className="flex flex-wrap gap-2">
                {values.map((value) => (
                    <span
                        key={value}
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${className}`}
                    >
                        {labelFor(value)}
                    </span>
                ))}
            </div>
        </div>
    );
}

export function RegistrationBackground({
    patient,
}: RegistrationBackgroundProps) {
    const { t } = useTranslation();

    const pain = patient.pain_history;
    const hasBackground =
        patient.medical_conditions.length > 0 ||
        patient.treatments.length > 0 ||
        patient.habits.length > 0 ||
        (pain?.has_pain ?? false) ||
        !!patient.notes;

    if (!hasBackground) {
        return null;
    }

    const labelFor = (value: string) =>
        CONDITION_KEYS[value]
            ? t(`patients.conditions.${CONDITION_KEYS[value]}`)
            : value;

    const painFields: { label: string; value: string | null }[] = pain
        ? [
              { label: t('patients.painOnset'), value: pain.onset },
              { label: t('patients.painDuration'), value: pain.duration },
              { label: t('patients.painNature'), value: pain.nature },
              { label: t('patients.painCharacter'), value: pain.character },
              {
                  label: t('patients.painAggravating'),
                  value: pain.aggravating,
              },
              { label: t('patients.painRelieving'), value: pain.relieving },
          ]
        : [];

    return (
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">
            <div className="flex items-center gap-2 border-b border-border/60 bg-gradient-to-l from-teal-50 to-emerald-50 px-5 py-3 dark:from-teal-900/20 dark:to-emerald-900/20">
                <IdCard className="size-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold">
                    {t('patients.registrationBackground')}
                </h3>
            </div>
            <div className="space-y-4 p-5">
                <PillGroup
                    title={t('patients.medicalHistory')}
                    values={patient.medical_conditions}
                    className="bg-red-50 text-red-700 ring-red-100 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-900/50"
                    labelFor={labelFor}
                />
                <PillGroup
                    title={t('patients.treatments')}
                    values={patient.treatments}
                    className="bg-blue-50 text-blue-700 ring-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:ring-blue-900/50"
                    labelFor={labelFor}
                />
                <PillGroup
                    title={t('patients.habits')}
                    values={patient.habits}
                    className="bg-amber-50 text-amber-700 ring-amber-100 dark:bg-amber-900/30 dark:text-amber-300 dark:ring-amber-900/50"
                    labelFor={labelFor}
                />

                {pain?.has_pain && (
                    <div>
                        <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
                            {t('patients.painHistory')}
                        </h4>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {painFields
                                .filter((field) => field.value)
                                .map((field) => (
                                    <div
                                        key={field.label}
                                        className="rounded-lg bg-muted/50 px-3 py-2"
                                    >
                                        <div className="text-[11px] text-muted-foreground">
                                            {field.label}
                                        </div>
                                        <div className="text-sm">
                                            {field.value}
                                        </div>
                                    </div>
                                ))}
                        </div>
                        {pain.remarks && (
                            <p className="mt-2 text-sm">
                                <span className="text-muted-foreground">
                                    {t('patients.painRemarks')}:{' '}
                                </span>
                                {pain.remarks}
                            </p>
                        )}
                    </div>
                )}

                {patient.notes && (
                    <div>
                        <h4 className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground">
                            {t('patients.additionalNotes')}
                        </h4>
                        <p className="text-sm whitespace-pre-line">
                            {patient.notes}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
