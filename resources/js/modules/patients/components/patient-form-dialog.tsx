import { useForm } from '@inertiajs/react';
import { Camera, Plus, Trash2, Upload, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toEnglishDigits } from '@/lib/persian-digits';
import type { DoctorOption, Patient, PatientFormData } from '../types';

interface PatientFormDialogProps {
    open: boolean;
    onClose: () => void;
    patient?: Patient | null;
    doctors: DoctorOption[];
}

/** Preset option value → i18n sub-key under `patients.conditions.*` */
const CONDITION_PRESETS: [string, string][] = [
    ['Hypertension', 'hypertension'],
    ['Diabetes', 'diabetes'],
    ['Allergy', 'allergy'],
    ['Hepatitis', 'hepatitis'],
    ['Pregnancy', 'pregnancy'],
    ['Asthma', 'asthma'],
    ['Surgery', 'surgery'],
    ['Heart Diseases', 'heartDiseases'],
    ['GIT Disorders', 'gitDisorders'],
    ['Arthritis', 'arthritis'],
    ['Adenoids', 'adenoids'],
    ['Epilepsy/Fainting', 'epilepsyFainting'],
    ['Kidney Disorder', 'kidneyDisorder'],
    ['Blood Disorder', 'bloodDisorder'],
];

const TREATMENT_PRESETS: [string, string][] = [
    ['RCT', 'rct'],
    ['Filling', 'filling'],
    ['Extraction', 'extraction'],
    ['Implant', 'implant'],
    ['Orthodontic', 'orthodontic'],
];

const HABIT_PRESETS: [string, string][] = [
    ['Cigarette', 'cigarette'],
    ['Pan', 'pan'],
    ['Gutka', 'gutka'],
    ['Niswar', 'niswar'],
    ['Narcotics', 'narcotics'],
    ['Oil', 'oil'],
];

const MARITAL_STATUSES = ['single', 'married', 'divorced', 'widowed'] as const;

function todayIso(): string {
    return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD (local)
}

function emptyPain(): PatientFormData['pain'] {
    return {
        has_pain: false,
        onset: '',
        duration: '',
        nature: '',
        character: '',
        aggravating: '',
        relieving: '',
        remarks: '',
    };
}

function defaultFormData(): PatientFormData {
    return {
        patient_number: '',
        reg_date: todayIso(),
        full_name: '',
        father_name: '',
        age: '',
        sex: '',
        marital_status: '',
        occupation: '',
        phone: '',
        relative_phone: '',
        email: '',
        assigned_doctor_id: '',
        address: '',
        photo: null,
        remove_photo: false,
        medical_conditions: [],
        treatments: [],
        habits: [],
        pain: emptyPain(),
        notes: '',
    };
}

function formDataFromPatient(patient: Patient): PatientFormData {
    const pain = patient.pain_history;

    return {
        patient_number: patient.patient_number ?? '',
        reg_date: patient.reg_date ? patient.reg_date.slice(0, 10) : '',
        full_name: patient.full_name,
        father_name: patient.father_name ?? '',
        age: patient.age != null ? String(patient.age) : '',
        sex: patient.sex,
        marital_status: patient.marital_status ?? '',
        occupation: patient.occupation ?? '',
        phone: patient.phone ?? '',
        relative_phone: patient.relative_phone ?? '',
        email: patient.email ?? '',
        assigned_doctor_id:
            patient.assigned_doctor_id != null
                ? String(patient.assigned_doctor_id)
                : '',
        address: patient.address ?? '',
        photo: null,
        remove_photo: false,
        medical_conditions: patient.medical_conditions ?? [],
        treatments: patient.treatments ?? [],
        habits: patient.habits ?? [],
        pain: pain
            ? {
                  has_pain: pain.has_pain,
                  onset: pain.onset ?? '',
                  duration: pain.duration ?? '',
                  nature: pain.nature ?? '',
                  character: pain.character ?? '',
                  aggravating: pain.aggravating ?? '',
                  relieving: pain.relieving ?? '',
                  remarks: pain.remarks ?? '',
              }
            : emptyPain(),
        notes: patient.notes ?? '',
    };
}

/** Checklist of preset + custom values */
interface ChecklistProps {
    idPrefix: string;
    presets: [string, string][];
    selected: string[];
    onToggle: (value: string, checked: boolean) => void;
    labelFor: (value: string) => string;
}

function Checklist({
    idPrefix,
    presets,
    selected,
    onToggle,
    labelFor,
}: ChecklistProps) {
    const presetValues = presets.map(([value]) => value);
    const customValues = selected.filter((v) => !presetValues.includes(v));
    const allValues = [...presetValues, ...customValues];

    return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {allValues.map((value) => (
                <label
                    key={value}
                    htmlFor={`${idPrefix}-${value}`}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                >
                    <Checkbox
                        id={`${idPrefix}-${value}`}
                        checked={selected.includes(value)}
                        onCheckedChange={(checked) =>
                            onToggle(value, checked === true)
                        }
                        className="border-emerald-400 data-[state=checked]:border-emerald-600 data-[state=checked]:bg-emerald-600"
                    />
                    <span>{labelFor(value)}</span>
                </label>
            ))}
        </div>
    );
}

export function PatientFormDialog({
    open,
    onClose,
    patient,
    doctors,
}: PatientFormDialogProps) {
    const { t } = useTranslation();
    const isEditing = !!patient;

    const form = useForm<PatientFormData>(defaultFormData());
    const { data, setData } = form;
    const errors = form.errors as Record<string, string | undefined>;

    const [customCondition, setCustomCondition] = useState('');
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const photoInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        form.clearErrors();
        form.setData(
            patient ? formDataFromPatient(patient) : defaultFormData(),
        );
        setCustomCondition('');
        setPreviewUrl(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [patient, open]);

    // Revoke object URLs when the preview changes / unmounts
    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const labelForCondition = (value: string) => {
        const preset = [
            ...CONDITION_PRESETS,
            ...TREATMENT_PRESETS,
            ...HABIT_PRESETS,
        ].find(([v]) => v === value);

        return preset ? t(`patients.conditions.${preset[1]}`) : value;
    };

    const toggleIn =
        (field: 'medical_conditions' | 'treatments' | 'habits') =>
        (value: string, checked: boolean) => {
            const current = data[field];
            setData(
                field,
                checked
                    ? [...current, value]
                    : current.filter((v) => v !== value),
            );
        };

    const addCustomCondition = () => {
        const value = customCondition.trim();

        if (!value || data.medical_conditions.includes(value)) {
            return;
        }

        setData('medical_conditions', [...data.medical_conditions, value]);
        setCustomCondition('');
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;

        if (!file) {
            return;
        }

        setData((prev) => ({ ...prev, photo: file, remove_photo: false }));
        setPreviewUrl(URL.createObjectURL(file));
        e.target.value = '';
    };

    const handleRemovePhoto = () => {
        setData((prev) => ({ ...prev, photo: null, remove_photo: true }));
        setPreviewUrl(null);
    };

    const numeric = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');

    const currentPhoto =
        previewUrl ??
        (!data.remove_photo && patient?.photo_url ? patient.photo_url : null);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            forceFormData: true as const,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        };

        if (isEditing && patient) {
            // Route is Route::patch(...) — spoof PATCH (PUT would 405)
            form.transform((d) => ({ ...d, _method: 'patch' }));
            form.post(`/patients/${patient.id}`, options);
        } else {
            form.transform((d) => d);
            form.post('/patients', options);
        }
    };

    const painField = (
        key: keyof Omit<PatientFormData['pain'], 'has_pain'>,
        label: string,
        fullWidth = false,
    ) => (
        <div className={`space-y-1.5 ${fullWidth ? 'sm:col-span-2' : ''}`}>
            <Label htmlFor={`pain-${key}`} className="font-medium">
                {label}
            </Label>
            <Input
                id={`pain-${key}`}
                value={data.pain[key]}
                onChange={(e) =>
                    setData('pain', { ...data.pain, [key]: e.target.value })
                }
                className="h-10"
            />
            <InputError message={errors[`pain.${key}`]} />
        </div>
    );

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {isEditing
                            ? t('patients.editPatient')
                            : t('patients.addPatient')}
                    </DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? t('patients.editPatientDesc')
                            : t('patients.addPatientDesc')}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="mt-2 space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Patient number */}
                        <div className="space-y-1.5">
                            <Label htmlFor="pat-number" className="font-medium">
                                {t('patients.patientNumber')}
                            </Label>
                            <Input
                                id="pat-number"
                                value={data.patient_number}
                                onChange={(e) =>
                                    setData(
                                        'patient_number',
                                        numeric(e.target.value),
                                    )
                                }
                                inputMode="numeric"
                                dir="ltr"
                                className="h-10 text-start"
                                placeholder={t('patients.patientNumberHint')}
                            />
                            <InputError message={errors.patient_number} />
                        </div>

                        {/* Reg date */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('patients.regDate')}
                            </Label>
                            <ShamsiDateInput
                                value={data.reg_date}
                                onChange={(val) => setData('reg_date', val)}
                                className="h-10 w-full"
                            />
                            <InputError message={errors.reg_date} />
                        </div>

                        {/* Full name */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pat-full-name"
                                className="font-medium"
                            >
                                {t('patients.fullName')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="pat-full-name"
                                value={data.full_name}
                                onChange={(e) =>
                                    setData('full_name', e.target.value)
                                }
                                required
                                className="h-10"
                            />
                            <InputError message={errors.full_name} />
                        </div>

                        {/* Father name */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pat-father-name"
                                className="font-medium"
                            >
                                {t('patients.fatherName')}
                            </Label>
                            <Input
                                id="pat-father-name"
                                value={data.father_name}
                                onChange={(e) =>
                                    setData('father_name', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.father_name} />
                        </div>

                        {/* Age */}
                        <div className="space-y-1.5">
                            <Label htmlFor="pat-age" className="font-medium">
                                {t('patients.age')}
                            </Label>
                            <Input
                                id="pat-age"
                                value={data.age}
                                onChange={(e) =>
                                    setData('age', numeric(e.target.value))
                                }
                                inputMode="numeric"
                                dir="ltr"
                                className="h-10 text-start"
                            />
                            <InputError message={errors.age} />
                        </div>

                        {/* Sex */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('patients.sex')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Select
                                value={data.sex}
                                onValueChange={(val) =>
                                    setData(
                                        'sex',
                                        val as PatientFormData['sex'],
                                    )
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('patients.selectSex')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="M">
                                        {t('patients.male')}
                                    </SelectItem>
                                    <SelectItem value="F">
                                        {t('patients.female')}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.sex} />
                        </div>

                        {/* Marital status */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('patients.maritalStatus')}
                            </Label>
                            <Select
                                value={data.marital_status}
                                onValueChange={(val) =>
                                    setData('marital_status', val)
                                }
                            >
                                <SelectTrigger className="h-10 w-full">
                                    <SelectValue
                                        placeholder={t('patients.selectStatus')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {MARITAL_STATUSES.map((status) => (
                                        <SelectItem key={status} value={status}>
                                            {t(`patients.${status}`)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.marital_status} />
                        </div>

                        {/* Occupation */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pat-occupation"
                                className="font-medium"
                            >
                                {t('patients.occupation')}
                            </Label>
                            <Input
                                id="pat-occupation"
                                value={data.occupation}
                                onChange={(e) =>
                                    setData('occupation', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.occupation} />
                        </div>

                        {/* Phone */}
                        <div className="space-y-1.5">
                            <Label htmlFor="pat-phone" className="font-medium">
                                {t('patients.phone')}
                            </Label>
                            <Input
                                id="pat-phone"
                                value={data.phone}
                                onChange={(e) =>
                                    setData(
                                        'phone',
                                        toEnglishDigits(e.target.value),
                                    )
                                }
                                dir="ltr"
                                className="h-10 text-start"
                                placeholder="07XXXXXXXX"
                            />
                            <InputError message={errors.phone} />
                        </div>

                        {/* Relative phone */}
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pat-relative-phone"
                                className="font-medium"
                            >
                                {t('patients.relativePhone')}
                            </Label>
                            <Input
                                id="pat-relative-phone"
                                value={data.relative_phone}
                                onChange={(e) =>
                                    setData(
                                        'relative_phone',
                                        toEnglishDigits(e.target.value),
                                    )
                                }
                                dir="ltr"
                                className="h-10 text-start"
                                placeholder="07XXXXXXXX"
                            />
                            <InputError message={errors.relative_phone} />
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                            <Label htmlFor="pat-email" className="font-medium">
                                {t('patients.email')}
                            </Label>
                            <Input
                                id="pat-email"
                                type="email"
                                value={data.email}
                                onChange={(e) =>
                                    setData('email', e.target.value)
                                }
                                dir="ltr"
                                className="h-10 text-start"
                                placeholder="name@example.com"
                            />
                            <InputError message={errors.email} />
                        </div>

                        {/* Assigned doctor */}
                        <div className="space-y-1.5">
                            <Label className="font-medium">
                                {t('patients.assignedDoctor')}
                            </Label>
                            <SearchableSelect
                                options={doctors.map((doctor) => ({
                                    value: String(doctor.id),
                                    label: doctor.name,
                                }))}
                                value={data.assigned_doctor_id}
                                onValueChange={(val) =>
                                    setData('assigned_doctor_id', val)
                                }
                                placeholder={t('patients.selectDoctor')}
                                searchPlaceholder={t('common.search')}
                                className="h-10"
                            />
                            <InputError message={errors.assigned_doctor_id} />
                        </div>

                        {/* Address (full width) */}
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label
                                htmlFor="pat-address"
                                className="font-medium"
                            >
                                {t('patients.address')}
                            </Label>
                            <Input
                                id="pat-address"
                                value={data.address}
                                onChange={(e) =>
                                    setData('address', e.target.value)
                                }
                                className="h-10"
                            />
                            <InputError message={errors.address} />
                        </div>

                        {/* Photo */}
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label className="font-medium">
                                {t('patients.photo')}
                            </Label>
                            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                                <div className="group relative shrink-0">
                                    <div className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-muted shadow-sm ring-2 ring-border ring-offset-2 ring-offset-background sm:size-28">
                                        {currentPhoto ? (
                                            <img
                                                src={currentPhoto}
                                                alt={t('patients.photo')}
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            <UserRound className="size-12 text-muted-foreground/50" />
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            photoInputRef.current?.click()
                                        }
                                        className="absolute end-0 bottom-0 flex size-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md ring-2 ring-background transition hover:bg-emerald-700"
                                        title={t('patients.photo')}
                                    >
                                        <Camera className="size-4" />
                                    </button>
                                </div>

                                <div className="flex flex-col items-center gap-2 pt-1 sm:items-start">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            photoInputRef.current?.click()
                                        }
                                    >
                                        <Upload className="me-2 size-4" />
                                        {currentPhoto
                                            ? t('patients.changePhoto')
                                            : t('patients.uploadPhoto')}
                                    </Button>
                                    {currentPhoto && (
                                        <button
                                            type="button"
                                            onClick={handleRemovePhoto}
                                            className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline dark:text-red-400"
                                        >
                                            <Trash2 className="size-4" />
                                            {t('patients.removePhoto')}
                                        </button>
                                    )}
                                    <p className="text-xs text-muted-foreground">
                                        {t('patients.photoHint')}
                                    </p>
                                    <InputError message={errors.photo} />
                                </div>

                                <input
                                    ref={photoInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={handlePhotoChange}
                                    className="sr-only"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Medical conditions */}
                    <div className="border-t border-border/60 pt-4">
                        <h3 className="mb-3 text-base font-semibold">
                            {t('patients.medicalHistory')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                ({t('patients.optional')})
                            </span>
                        </h3>
                        <Checklist
                            idPrefix="cond"
                            presets={CONDITION_PRESETS}
                            selected={data.medical_conditions}
                            onToggle={toggleIn('medical_conditions')}
                            labelFor={labelForCondition}
                        />
                        <div className="mt-3 flex items-center gap-2">
                            <Input
                                value={customCondition}
                                onChange={(e) =>
                                    setCustomCondition(e.target.value)
                                }
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addCustomCondition();
                                    }
                                }}
                                placeholder={t('patients.addOtherCondition')}
                                className="h-10"
                            />
                            <Button
                                type="button"
                                onClick={addCustomCondition}
                                className="h-10 shrink-0 bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                                <Plus className="me-1 size-4" />
                                {t('common.add')}
                            </Button>
                        </div>
                        <InputError
                            message={errors.medical_conditions}
                            className="mt-1"
                        />
                    </div>

                    {/* Treatments */}
                    <div className="border-t border-border/60 pt-4">
                        <h3 className="mb-3 text-base font-semibold">
                            {t('patients.treatments')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                ({t('patients.optional')})
                            </span>
                        </h3>
                        <Checklist
                            idPrefix="treat"
                            presets={TREATMENT_PRESETS}
                            selected={data.treatments}
                            onToggle={toggleIn('treatments')}
                            labelFor={labelForCondition}
                        />
                        <InputError
                            message={errors.treatments}
                            className="mt-1"
                        />
                    </div>

                    {/* Habits */}
                    <div className="border-t border-border/60 pt-4">
                        <h3 className="mb-3 text-base font-semibold">
                            {t('patients.habits')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                ({t('patients.optional')})
                            </span>
                        </h3>
                        <Checklist
                            idPrefix="habit"
                            presets={HABIT_PRESETS}
                            selected={data.habits}
                            onToggle={toggleIn('habits')}
                            labelFor={labelForCondition}
                        />
                        <InputError message={errors.habits} className="mt-1" />
                    </div>

                    {/* Pain history */}
                    <div className="border-t border-border/60 pt-4">
                        <h3 className="mb-3 text-base font-semibold">
                            {t('patients.painHistory')}{' '}
                            <span className="text-xs font-normal text-muted-foreground">
                                ({t('patients.optional')})
                            </span>
                        </h3>
                        <div className="mb-3 flex items-center gap-3">
                            <Label
                                htmlFor="pat-has-pain"
                                className="cursor-pointer"
                            >
                                {t('patients.havePain')}
                            </Label>
                            <Switch
                                id="pat-has-pain"
                                checked={data.pain.has_pain}
                                onCheckedChange={(checked) =>
                                    setData('pain', {
                                        ...data.pain,
                                        has_pain: checked,
                                    })
                                }
                            />
                            <span className="text-sm text-muted-foreground">
                                {data.pain.has_pain
                                    ? t('common.yes')
                                    : t('common.no')}
                            </span>
                        </div>

                        {data.pain.has_pain && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {painField('onset', t('patients.painOnset'))}
                                {painField(
                                    'duration',
                                    t('patients.painDuration'),
                                )}
                                {painField('nature', t('patients.painNature'))}
                                {painField(
                                    'character',
                                    t('patients.painCharacter'),
                                )}
                                {painField(
                                    'aggravating',
                                    t('patients.painAggravating'),
                                )}
                                {painField(
                                    'relieving',
                                    t('patients.painRelieving'),
                                )}
                                {painField(
                                    'remarks',
                                    t('patients.painRemarks'),
                                    true,
                                )}
                            </div>
                        )}
                    </div>

                    {/* Additional notes */}
                    <div className="space-y-1.5 border-t border-border/60 pt-4">
                        <Label htmlFor="pat-notes" className="font-medium">
                            {t('patients.additionalNotes')}
                        </Label>
                        <Textarea
                            id="pat-notes"
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            rows={3}
                            placeholder={t('patients.additionalNotesHint')}
                        />
                        <InputError message={errors.notes} />
                    </div>

                    <DialogFooter className="gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            {t('common.save')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
