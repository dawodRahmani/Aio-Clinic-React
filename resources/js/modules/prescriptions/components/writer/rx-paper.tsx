import type { InertiaFormProps } from '@inertiajs/react';
import { MapPin, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Textarea } from '@/components/ui/textarea';
import type {
    ClinicInfo,
    ClinicalTermsGrouped,
    Drug,
    PreboundPatient,
    PrescriptionItemInput,
    PrescriptionTemplate,
    TemplatePhone,
    Vitals,
    WriterMode,
} from '../../types';
import { ClinicalTags } from './clinical-tags';
import { DrugSearch } from './drug-search';
import { PatientStrip } from './patient-strip';
import { VitalsFields } from './vitals-fields';

/** Accent pair every paper sub-component themes itself with. */
export interface PaperTheme {
    accent: string;
    accentLight: string;
}

/** useForm data for the writer page (matches POST /prescriptions). */
export interface PrescriptionWriteForm {
    mode: WriterMode;
    patient_id: number | null;
    walk_in_name: string;
    walk_in_age: string;
    walk_in_sex: '' | 'M' | 'F';
    walk_in_phone: string;
    walk_in_address: string;
    template_id: number | null;
    instructions: string;
    vitals: Vitals;
    symptoms: string[];
    lab_findings: string[];
    diagnoses: string[];
    items: PrescriptionItemInput[];
}

interface RxPaperProps {
    form: InertiaFormProps<PrescriptionWriteForm>;
    /** Currently selected template (re-themes the paper live). */
    template: PrescriptionTemplate | null;
    clinic: ClinicInfo | null;
    drugs: Drug[];
    clinicalTerms: ClinicalTermsGrouped;
    selectedPatient: PreboundPatient | null;
    onSelectPatient: (patient: PreboundPatient | null) => void;
    /** Catalog drug picked in the search — page opens the dose modal. */
    onPickDrug: (drug: Drug) => void;
    /** "+" pressed — page opens the custom-drug modal. */
    onCustomDrug: (query: string) => void;
    /** Today's date, already formatted (Shamsi). */
    todayLabel: string;
}

/** Inline SVG (DCMIS parity) — lucide has no WhatsApp glyph. */
function WhatsAppIcon() {
    return (
        <svg
            className="size-3.5 text-emerald-500"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden
        >
            <path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.75.46 3.46 1.32 4.97L2 22l5.25-1.38c1.46.8 3.1 1.22 4.79 1.22 5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2zm0 18.16c-1.5 0-2.97-.4-4.24-1.16l-.3-.18-3.12.82.83-3.04-.2-.32a8.16 8.16 0 1 1 7.03 3.88zM16.5 14.4c-.25-.13-1.47-.72-1.7-.8-.23-.08-.4-.13-.56.13-.17.25-.65.8-.8.97-.15.17-.3.18-.55.06-.25-.12-1.05-.4-2-1.23-.74-.66-1.24-1.48-1.38-1.73-.15-.25-.02-.38.11-.5.11-.11.25-.3.38-.45.13-.15.17-.25.25-.42.08-.17.04-.32-.02-.44-.06-.13-.56-1.35-.77-1.85-.2-.49-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.32-.23.25-.86.84-.86 2.04 0 1.2.88 2.37 1 2.53.12.17 1.7 2.6 4.13 3.65.58.25 1.03.4 1.38.51.58.18 1.1.16 1.52.1.46-.07 1.47-.6 1.68-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28z" />
        </svg>
    );
}

/**
 * The live A4/A5 prescription paper — WYSIWYG preview that doubles as the
 * editing surface (header, patient strip, clinical sidebar, Rx list, footer).
 * Always LTR + light, regardless of app chrome direction/theme.
 */
export function RxPaper({
    form,
    template,
    clinic,
    drugs,
    clinicalTerms,
    selectedPatient,
    onSelectPatient,
    onPickDrug,
    onCustomDrug,
    todayLabel,
}: RxPaperProps) {
    const { t } = useTranslation();
    const { data, setData } = form;

    // ── Effective values: template overrides win over clinic Settings ──
    const theme: PaperTheme = {
        accent: template?.accent_color || '#1e3a8a',
        accentLight: template?.accent_light || '#3b82f6',
    };

    const headerText =
        template?.header_text || clinic?.header_text || 'هوالشافی';
    const clinicNameDari =
        template?.clinic_name ||
        clinic?.clinic_name_dari ||
        clinic?.clinic_name ||
        '';
    const doctorNameDari =
        template?.doctor_name || clinic?.doctor_name_dari || '';

    const templateSpecialty = (template?.specialty_lines ?? []).filter(
        (line) => line && line.trim() !== '',
    );
    const specialtyLines = templateSpecialty.length
        ? templateSpecialty
        : (clinic?.specialty_lines ?? []);

    const templatePhones = (template?.phones ?? []).filter(
        (phone) => (phone.number ?? '').trim() !== '',
    );
    const phones: TemplatePhone[] = templatePhones.length
        ? templatePhones
        : (clinic?.phones ?? []);

    const address = template?.address || clinic?.clinic_address || '';
    const footerNote = template?.footer_note || clinic?.footer_note || '';
    const signatureLabel = template?.signature_label || 'امضاء داکتر:';

    const logoPosition = template?.logo_position || 'both';
    const logo = template?.logo_url || clinic?.logo_url || null;
    const sehatLogo =
        template?.sehat_logo_url || clinic?.sehat_logo_url || null;
    const headerImage = template?.header_image_url ?? null;
    const footerImage = template?.footer_image_url ?? null;

    const showDefaultHeader = template ? template.show_default_header : true;
    const showDefaultFooter = template ? template.show_default_footer : true;

    const isA5 = (template?.paper_size ?? 'A4') === 'A5';
    const paperWidth = isA5 ? '148mm' : '210mm';
    const paperMin = isA5 ? '210mm' : '297mm';
    const sidebarWidth = isA5 ? '140px' : '200px';

    const removeItem = (index: number) => {
        setData(
            'items',
            data.items.filter((_, i) => i !== index),
        );
    };

    return (
        <div
            id="rx-paper"
            dir="ltr"
            className="mx-auto flex w-full flex-col rounded-md border border-slate-200 bg-white shadow-xl"
            style={{
                maxWidth: paperWidth,
                minHeight: paperMin,
                padding: '10mm 12mm',
                color: '#1f2937',
            }}
        >
            {/* ── HEADER ─────────────────────────────────────── */}
            {showDefaultHeader ? (
                <header className="text-center">
                    {headerText && (
                        <div
                            className="text-[11px] font-bold tracking-wide"
                            style={{ color: theme.accent }}
                        >
                            {headerText}
                        </div>
                    )}
                    <div className="mt-1 flex items-center justify-between gap-2.5">
                        {/* LEFT slot */}
                        <div className="w-[62px] text-center">
                            {(logoPosition === 'left' ||
                                logoPosition === 'both') &&
                                logo && (
                                    <img
                                        src={logo}
                                        alt="clinic"
                                        className="max-h-[62px] max-w-[62px] object-contain"
                                    />
                                )}
                        </div>
                        {/* Center text */}
                        <div className="min-w-0 flex-1">
                            <div
                                className="text-[22px] leading-tight font-black"
                                style={{ color: theme.accent }}
                            >
                                {clinicNameDari ||
                                    t('prescription.clinicNameFallback')}
                            </div>
                            {doctorNameDari && (
                                <div className="mt-0.5 text-sm font-bold text-slate-900">
                                    {doctorNameDari}
                                </div>
                            )}
                            {specialtyLines.map((line, index) => (
                                <div
                                    key={`${index}-${line}`}
                                    className={
                                        index === 0
                                            ? 'mt-px text-[11px] text-slate-600'
                                            : 'mt-px text-[10px] text-slate-600'
                                    }
                                >
                                    {line}
                                </div>
                            ))}
                        </div>
                        {/* RIGHT slot */}
                        <div className="w-[62px] text-center">
                            {logoPosition === 'right' && logo ? (
                                <img
                                    src={logo}
                                    alt="clinic"
                                    className="max-h-[62px] max-w-[62px] object-contain"
                                />
                            ) : logoPosition === 'both' && sehatLogo ? (
                                <img
                                    src={sehatLogo}
                                    alt="sehat"
                                    className="max-h-[62px] max-w-[62px] object-contain"
                                />
                            ) : null}
                        </div>
                    </div>
                    <div
                        className="mt-2 h-0.5 rounded-sm"
                        style={{ background: theme.accent }}
                    />
                </header>
            ) : (
                headerImage && (
                    <header>
                        <img
                            src={headerImage}
                            alt="header"
                            className="block max-h-[120px] w-full object-contain"
                        />
                    </header>
                )
            )}

            {/* ── PATIENT STRIP ──────────────────────────────── */}
            <PatientStrip
                mode={data.mode}
                theme={theme}
                selectedPatient={selectedPatient}
                onSelectPatient={onSelectPatient}
                walkIn={{
                    name: data.walk_in_name,
                    age: data.walk_in_age,
                    sex: data.walk_in_sex,
                    phone: data.walk_in_phone,
                    address: data.walk_in_address,
                }}
                onWalkInChange={(field, value) => {
                    const map = {
                        name: 'walk_in_name',
                        age: 'walk_in_age',
                        sex: 'walk_in_sex',
                        phone: 'walk_in_phone',
                        address: 'walk_in_address',
                    } as const;

                    setData(
                        map[field],
                        value as PrescriptionWriteForm['walk_in_sex'],
                    );
                }}
                todayLabel={todayLabel}
            />

            {/* ── BODY (sidebar + Rx main) ───────────────────── */}
            <div
                className="grid flex-1 gap-3 pt-2.5"
                style={{ gridTemplateColumns: `${sidebarWidth} 1fr` }}
            >
                {/* ── SIDEBAR ────────────────────────────── */}
                <aside className="border-r border-slate-300 pr-2.5 text-[11px]">
                    <ClinicalTags
                        title={t('prescription.symptomsSigns')}
                        options={clinicalTerms.symptom}
                        selected={data.symptoms}
                        onChange={(next) => setData('symptoms', next)}
                        theme={theme}
                    />

                    <ClinicalTags
                        title={t('prescription.labFindings')}
                        options={clinicalTerms.lab_finding}
                        selected={data.lab_findings}
                        onChange={(next) => setData('lab_findings', next)}
                        theme={theme}
                    />

                    <VitalsFields
                        vitals={data.vitals}
                        onChange={(key, value) =>
                            setData('vitals', { ...data.vitals, [key]: value })
                        }
                        theme={theme}
                    />

                    <ClinicalTags
                        title={t('prescription.diagnosis')}
                        options={clinicalTerms.diagnosis}
                        selected={data.diagnoses}
                        onChange={(next) => setData('diagnoses', next)}
                        theme={theme}
                        allowFreeText
                    />
                </aside>

                {/* ── RX MAIN ──────────────────────────────── */}
                <main className="text-xs">
                    <div className="flex items-baseline gap-1.5">
                        <span
                            className="text-[32px] leading-none font-black italic"
                            style={{
                                fontFamily: "'Times New Roman', serif",
                                color: theme.accent,
                            }}
                        >
                            R<sub className="text-lg">x</sub>
                        </span>
                    </div>

                    <DrugSearch
                        drugs={drugs}
                        theme={theme}
                        onPick={onPickDrug}
                        onCustom={onCustomDrug}
                    />

                    {data.items.length > 0 ? (
                        <ol className="m-0 mt-2.5 flex list-none flex-col gap-[7px] p-0">
                            {data.items.map((item, index) => (
                                <li
                                    key={`${index}-${item.medicine_name}`}
                                    className="flex items-start gap-[7px]"
                                >
                                    <span
                                        className="mt-px flex size-[18px] shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white"
                                        style={{ background: theme.accent }}
                                    >
                                        {index + 1}
                                    </span>
                                    <div className="flex-1 text-[11px]">
                                        <div className="font-bold text-[#1a1a1a]">
                                            {item.medicine_name}
                                            {item.strength && (
                                                <span className="ml-1.5 font-normal text-[#555]">
                                                    {item.strength}
                                                </span>
                                            )}
                                            {item.form && (
                                                <span className="ml-1 text-[9px] text-[#888]">
                                                    ({item.form})
                                                </span>
                                            )}
                                        </div>
                                        <div
                                            className="mt-px text-[10px] text-[#444]"
                                            dir="ltr"
                                        >
                                            {item.dosage} — {item.frequency} —{' '}
                                            {item.duration}
                                            {item.note && (
                                                <span className="ml-1.5 text-[#666]">
                                                    ({item.note})
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeItem(index)}
                                        className="shrink-0 cursor-pointer border-0 bg-transparent px-0.5 text-[11px] text-slate-300 hover:text-red-600"
                                        aria-label={t('common.delete')}
                                    >
                                        ✕
                                    </button>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <div className="py-4 text-center text-xs text-slate-300">
                            {t('prescription.emptyItems')}
                        </div>
                    )}

                    {data.instructions.trim() !== '' && (
                        <div
                            className="mt-2.5 rounded-[3px] bg-[#fffbeb] px-2 py-1.5 text-[10px] text-[#78350f]"
                            style={{
                                borderLeft: `3px solid ${theme.accentLight}`,
                            }}
                        >
                            <strong>{t('prescription.advice')}</strong>{' '}
                            {data.instructions}
                        </div>
                    )}
                </main>
            </div>

            {/* ── FOOTER ─────────────────────────────────────── */}
            <footer className="mt-auto pt-3.5">
                <Textarea
                    value={data.instructions}
                    onChange={(e) => setData('instructions', e.target.value)}
                    rows={1}
                    placeholder={t('prescription.advicePlaceholder')}
                    className="mb-3 min-h-8 w-full resize-none rounded border border-dashed border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                />

                {showDefaultFooter ? (
                    <>
                        {/* Signature */}
                        <div
                            className="mb-2 flex items-end gap-2 pb-1"
                            style={{
                                borderBottom: `1.5px solid ${theme.accent}`,
                            }}
                        >
                            <span className="text-[11px] font-bold text-slate-900">
                                {signatureLabel}
                            </span>
                            <span className="h-6 flex-1 border-b border-slate-400" />
                        </div>

                        {/* Contact info */}
                        {(phones.length > 0 || address) && (
                            <div
                                className="flex items-start justify-between gap-2.5 text-[10.5px]"
                                style={{ color: theme.accent }}
                            >
                                <div className="flex flex-wrap items-center gap-2.5">
                                    {phones.map((phone, index) => (
                                        <span
                                            key={`${index}-${phone.number}`}
                                            className="inline-flex items-center gap-1"
                                            dir="ltr"
                                        >
                                            {(phone.type === 'whatsapp' ||
                                                phone.type === 'both') && (
                                                <WhatsAppIcon />
                                            )}
                                            {phone.type !== 'whatsapp' && (
                                                <Phone
                                                    className="size-3.5"
                                                    style={{
                                                        color: theme.accentLight,
                                                    }}
                                                />
                                            )}
                                            <span>{phone.number}</span>
                                        </span>
                                    ))}
                                </div>
                                {address && (
                                    <span className="inline-flex max-w-[60%] items-start gap-1 text-end">
                                        <MapPin
                                            className="mt-px size-3.5 shrink-0"
                                            style={{
                                                color: theme.accentLight,
                                            }}
                                        />
                                        <span>
                                            <strong>آدرس:</strong> {address}
                                        </span>
                                    </span>
                                )}
                            </div>
                        )}

                        {footerNote && (
                            <div className="mt-1.5 text-center text-[9.5px] text-red-600">
                                {footerNote}
                            </div>
                        )}
                    </>
                ) : (
                    footerImage && (
                        <img
                            src={footerImage}
                            alt="footer"
                            className="block max-h-[120px] w-full object-contain"
                        />
                    )
                )}
            </footer>
        </div>
    );
}
