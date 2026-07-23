import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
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
import { Textarea } from '@/components/ui/textarea';
import type { DoctorOption, PlanStatus } from '../types';
import { PLAN_STATUS_LABEL_KEYS } from './plan-status';

/** Header fields shared by the create and edit pages (Inertia useForm data). */
export interface PlanHeaderData {
    start_date: string;
    end_date: string;
    doctor_id: string;
    status: PlanStatus;
    description: string;
}

interface PlanHeaderFormProps {
    data: PlanHeaderData;
    errors: Partial<Record<keyof PlanHeaderData, string>>;
    onChange: <K extends keyof PlanHeaderData>(
        field: K,
        value: PlanHeaderData[K],
    ) => void;
    doctors: DoctorOption[];
    statuses: PlanStatus[];
}

/** Plan header: start/end date, doctor, status and description. */
export function PlanHeaderForm({
    data,
    errors,
    onChange,
    doctors,
    statuses,
}: PlanHeaderFormProps) {
    const { t } = useTranslation();

    return (
        <div className="rounded-xl border border-border/50 bg-card p-4 shadow-sm md:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Start date */}
                <div className="space-y-1.5">
                    <Label className="font-medium">
                        {t('treatment.startDate')}{' '}
                        <span className="text-red-500">*</span>
                    </Label>
                    <ShamsiDateInput
                        value={data.start_date}
                        onChange={(val) => onChange('start_date', val)}
                        className="h-10 w-full"
                    />
                    <InputError message={errors.start_date} />
                </div>

                {/* End date */}
                <div className="space-y-1.5">
                    <Label className="font-medium">
                        {t('treatment.endDate')}{' '}
                        <span className="text-red-500">*</span>
                    </Label>
                    <ShamsiDateInput
                        value={data.end_date}
                        onChange={(val) => onChange('end_date', val)}
                        className="h-10 w-full"
                    />
                    <InputError message={errors.end_date} />
                </div>

                {/* Doctor */}
                <div className="space-y-1.5">
                    <Label className="font-medium">
                        {t('treatment.doctor')}{' '}
                        <span className="text-red-500">*</span>
                    </Label>
                    <SearchableSelect
                        options={doctors.map((doctor) => ({
                            value: String(doctor.id),
                            label: doctor.name,
                        }))}
                        value={data.doctor_id}
                        onValueChange={(val) => onChange('doctor_id', val)}
                        placeholder={t('treatment.selectDoctor')}
                        searchPlaceholder={t('common.search')}
                        className="h-10"
                    />
                    <InputError message={errors.doctor_id} />
                </div>

                {/* Status */}
                <div className="space-y-1.5">
                    <Label className="font-medium">
                        {t('treatment.status')}{' '}
                        <span className="text-red-500">*</span>
                    </Label>
                    <Select
                        value={data.status}
                        onValueChange={(val) =>
                            onChange('status', val as PlanStatus)
                        }
                    >
                        <SelectTrigger className="h-10 w-full">
                            <SelectValue
                                placeholder={t('treatment.selectStatus')}
                            />
                        </SelectTrigger>
                        <SelectContent>
                            {statuses.map((status) => (
                                <SelectItem key={status} value={status}>
                                    {t(
                                        `treatment.${PLAN_STATUS_LABEL_KEYS[status]}`,
                                    )}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <InputError message={errors.status} />
                </div>

                {/* Description */}
                <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="plan-description" className="font-medium">
                        {t('treatment.description')}{' '}
                        <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                        id="plan-description"
                        rows={3}
                        value={data.description}
                        onChange={(e) =>
                            onChange('description', e.target.value)
                        }
                        placeholder={t('treatment.descriptionPlaceholder')}
                    />
                    <InputError message={errors.description} />
                </div>
            </div>
        </div>
    );
}

export default PlanHeaderForm;
