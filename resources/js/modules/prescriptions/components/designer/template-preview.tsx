import { useTranslation } from 'react-i18next';
import type { TemplatePhone } from '@/modules/prescriptions/types';

export interface TemplatePreviewValues {
    paper_size: string;
    show_default_header: boolean;
    show_default_footer: boolean;
    header_text: string;
    clinic_name: string;
    doctor_name: string;
    specialty_lines: string[];
    phones: TemplatePhone[];
    address: string;
    footer_note: string;
    signature_label: string;
    logo_position: string;
    accent_color: string;
    accent_light: string;
}

interface TemplatePreviewProps {
    values: TemplatePreviewValues;
    logoUrl: string | null;
    sehatLogoUrl: string | null;
    headerImageUrl: string | null;
    footerImageUrl: string | null;
}

function phoneLabel(phone: TemplatePhone): string {
    const suffix =
        phone.type === 'whatsapp'
            ? ' (WhatsApp)'
            : phone.type === 'both'
              ? ' (Tel/WhatsApp)'
              : '';

    return `${phone.number}${suffix}`;
}

/**
 * Live approximation of the printed prescription paper, driven directly by
 * the designer form values. A4 and A5 share the ISO 1:sqrt(2) ratio — A5 is
 * simply rendered narrower.
 */
export function TemplatePreview({
    values,
    logoUrl,
    sehatLogoUrl,
    headerImageUrl,
    footerImageUrl,
}: TemplatePreviewProps) {
    const { t } = useTranslation();

    const showLeftLogo =
        values.logo_position === 'both' || values.logo_position === 'left';
    const showRightLogo =
        values.logo_position === 'both' || values.logo_position === 'right';

    const specialtyLines = values.specialty_lines.filter(
        (line) => line.trim() !== '',
    );
    const phones = values.phones.filter((p) => p.number.trim() !== '');

    return (
        <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
                {t('templates.livePreview')} — {values.paper_size}
            </p>

            <div
                dir="rtl"
                className={`mx-auto flex aspect-[1/1.414] w-full flex-col overflow-hidden rounded-md border border-border/60 bg-white text-slate-800 shadow-md ${
                    values.paper_size === 'A5'
                        ? 'max-w-[300px]'
                        : 'max-w-[420px]'
                }`}
            >
                {/* ── Header ── */}
                {values.show_default_header ? (
                    <div
                        className="border-b-4 px-3 pt-2 pb-2 text-center"
                        style={{ borderColor: values.accent_color }}
                    >
                        {values.header_text && (
                            <p
                                className="text-[10px] font-semibold"
                                style={{ color: values.accent_color }}
                            >
                                {values.header_text}
                            </p>
                        )}
                        <div className="mt-1 flex items-center justify-between gap-2">
                            <div className="flex size-9 shrink-0 items-center justify-center">
                                {showRightLogo && logoUrl && (
                                    <img
                                        src={logoUrl}
                                        alt=""
                                        className="max-h-9 max-w-9 object-contain"
                                    />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p
                                    className="truncate text-sm font-bold"
                                    style={{ color: values.accent_color }}
                                >
                                    {values.clinic_name ||
                                        t('templates.clinicNamePlaceholder')}
                                </p>
                                {values.doctor_name && (
                                    <p className="truncate text-xs font-semibold">
                                        {values.doctor_name}
                                    </p>
                                )}
                                {specialtyLines.map((line, i) => (
                                    <p
                                        key={i}
                                        className="truncate text-[10px] text-slate-500"
                                    >
                                        {line}
                                    </p>
                                ))}
                            </div>
                            <div className="flex size-9 shrink-0 items-center justify-center">
                                {showLeftLogo && sehatLogoUrl && (
                                    <img
                                        src={sehatLogoUrl}
                                        alt=""
                                        className="max-h-9 max-w-9 object-contain"
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                ) : headerImageUrl ? (
                    <img
                        src={headerImageUrl}
                        alt=""
                        className="max-h-24 w-full object-contain"
                    />
                ) : (
                    <div className="border-b border-dashed border-slate-300 px-3 py-3 text-center text-[10px] text-slate-400">
                        {t('templates.noHeader')}
                    </div>
                )}

                {/* ── Body (Rx placeholder) ── */}
                <div className="flex-1 px-4 py-3">
                    <span
                        className="font-serif text-lg font-bold italic"
                        style={{ color: values.accent_light }}
                        dir="ltr"
                    >
                        ℞
                    </span>
                    <div className="mt-2 space-y-3">
                        {[...Array(5)].map((_, i) => (
                            <div
                                key={i}
                                className="h-px w-full border-b border-dashed border-slate-200"
                            />
                        ))}
                    </div>
                </div>

                {/* ── Footer ── */}
                {values.show_default_footer ? (
                    <div>
                        <div className="flex items-end justify-between px-3 pb-1 text-[10px]">
                            <span className="font-semibold">
                                {values.signature_label}
                            </span>
                            <span className="text-slate-500">
                                {values.footer_note}
                            </span>
                        </div>
                        <div
                            className="px-3 py-1.5 text-center text-[9px] text-white"
                            style={{ background: values.accent_color }}
                        >
                            <p className="truncate">{values.address}</p>
                            {phones.length > 0 && (
                                <p className="truncate" dir="ltr">
                                    {phones.map(phoneLabel).join(' | ')}
                                </p>
                            )}
                        </div>
                    </div>
                ) : footerImageUrl ? (
                    <img
                        src={footerImageUrl}
                        alt=""
                        className="max-h-20 w-full object-contain"
                    />
                ) : (
                    <div className="border-t border-dashed border-slate-300 px-3 py-2 text-center text-[10px] text-slate-400">
                        {t('templates.noFooter')}
                    </div>
                )}
            </div>
        </div>
    );
}
