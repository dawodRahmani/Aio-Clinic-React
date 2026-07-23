import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebounce } from '@/hooks/use-debounce';
import { toEnglishDigits } from '@/lib/persian-digits';
import type {
    PreboundPatient,
    PrescriptionPatientSearchResult,
    WriterMode,
} from '../../types';
import type { PaperTheme } from './rx-paper';

export interface WalkInData {
    name: string;
    age: string;
    sex: '' | 'M' | 'F';
    phone: string;
    address: string;
}

interface PatientStripProps {
    mode: WriterMode;
    theme: PaperTheme;
    /** Existing mode — currently picked patient (prebound or from search). */
    selectedPatient: PreboundPatient | null;
    onSelectPatient: (patient: PreboundPatient | null) => void;
    walkIn: WalkInData;
    onWalkInChange: (field: keyof WalkInData, value: string) => void;
    /** Today's date, already formatted (Shamsi). */
    todayLabel: string;
}

const inlineInputClass =
    'w-full border-0 border-b border-transparent bg-transparent p-0 px-1 text-sm font-semibold text-slate-800 outline-none focus:border-slate-400 focus:ring-0';

/**
 * The patient line on the prescription paper.
 * Existing mode: inline type-ahead against /prescription/search-patients.
 * Walk-in mode: free name/age/sex/phone/address inputs.
 */
export function PatientStrip({
    mode,
    theme,
    selectedPatient,
    onSelectPatient,
    walkIn,
    onWalkInChange,
    todayLabel,
}: PatientStripProps) {
    const { t } = useTranslation();

    const [query, setQuery] = useState(selectedPatient?.name ?? '');
    const [results, setResults] = useState<PrescriptionPatientSearchResult[]>(
        [],
    );
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [dirty, setDirty] = useState(false);

    const debouncedQuery = useDebounce(query, 250);
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync the visible text when the parent changes the selection
    // (prebind, mode switch, reset) — render-time adjustment.
    const [prevSelected, setPrevSelected] = useState<PreboundPatient | null>(
        selectedPatient,
    );

    if (selectedPatient !== prevSelected) {
        setPrevSelected(selectedPatient);

        if (selectedPatient) {
            setQuery(selectedPatient.name);
            setDirty(false);
            setOpen(false);
        } else if (!dirty) {
            setQuery('');
            setResults([]);
            setOpen(false);
        }
    }

    // Debounced remote search — only after the user actually typed.
    useEffect(() => {
        const term = debouncedQuery.trim();

        if (!dirty || !term) {
            return;
        }

        const controller = new AbortController();

        fetch(`/prescription/search-patients?q=${encodeURIComponent(term)}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : []))
            .then((data: PrescriptionPatientSearchResult[]) => {
                setResults(Array.isArray(data) ? data : []);
                setOpen(true);
            })
            .catch(() => {
                // Aborted or network error — keep previous results.
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [debouncedQuery, dirty]);

    // Close the dropdown when clicking outside.
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);

        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleQueryChange = (value: string) => {
        setQuery(value);

        if (selectedPatient) {
            // User is typing again — drop the current selection.
            onSelectPatient(null);
        }

        if (!value.trim()) {
            setDirty(false);
            setResults([]);
            setOpen(false);
            setLoading(false);

            return;
        }

        setDirty(true);
        setLoading(true);
    };

    const handlePick = (patient: PrescriptionPatientSearchResult) => {
        setOpen(false);
        setDirty(false);
        setLoading(false);
        onSelectPatient({
            id: patient.id,
            name: [patient.full_name, patient.surname ?? ''].join(' ').trim(),
            patient_code: patient.patient_code,
            age: null,
            sex: null,
            phone: patient.phone,
        });
    };

    const numeric = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9]/g, '');

    const phoneChars = (value: string) =>
        toEnglishDigits(value).replace(/[^0-9+\s]/g, '');

    const label = (text: string) => (
        <span
            className="font-bold whitespace-nowrap"
            style={{ color: theme.accent }}
        >
            {text}
        </span>
    );

    return (
        <section
            className="border-b border-slate-300 pt-2 pb-1.5 text-[11px]"
            style={{ borderBottomWidth: 1 }}
        >
            <div className="flex flex-wrap items-end gap-x-2.5 gap-y-1">
                {/* Name */}
                <div className="flex min-w-[140px] flex-[2] items-end gap-1">
                    {label(t('prescription.patientName'))}
                    {mode === 'existing' ? (
                        <div ref={containerRef} className="relative flex-1">
                            <input
                                type="text"
                                value={query}
                                onChange={(e) =>
                                    handleQueryChange(e.target.value)
                                }
                                onFocus={() => {
                                    if (dirty && results.length > 0) {
                                        setOpen(true);
                                    }
                                }}
                                placeholder={t(
                                    'prescription.searchPatientPlaceholder',
                                )}
                                autoComplete="off"
                                className={inlineInputClass}
                            />
                            {loading && (
                                <Loader2 className="absolute end-1 top-0.5 size-3.5 animate-spin text-slate-400" />
                            )}
                            {open && (
                                <div className="absolute top-full right-0 left-0 z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl">
                                    {results.length === 0 ? (
                                        <div className="px-3 py-2 text-xs text-slate-500">
                                            {t('prescription.noPatientsFound')}
                                        </div>
                                    ) : (
                                        results.map((patient) => (
                                            <button
                                                key={patient.id}
                                                type="button"
                                                onClick={() =>
                                                    handlePick(patient)
                                                }
                                                className="block w-full border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-emerald-50"
                                            >
                                                <div className="text-sm font-semibold text-slate-800">
                                                    {patient.full_name}{' '}
                                                    {patient.surname}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {[
                                                        patient.patient_code,
                                                        patient.phone,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <input
                            type="text"
                            value={walkIn.name}
                            onChange={(e) =>
                                onWalkInChange('name', e.target.value)
                            }
                            placeholder="…"
                            className={`${inlineInputClass} flex-1`}
                        />
                    )}
                </div>

                {/* Sex */}
                <div className="flex items-end gap-1">
                    {label(t('prescription.sex'))}
                    {mode === 'existing' ? (
                        <span className="px-1 text-sm font-semibold text-slate-800">
                            {selectedPatient?.sex ?? '—'}
                        </span>
                    ) : (
                        <select
                            value={walkIn.sex}
                            onChange={(e) =>
                                onWalkInChange('sex', e.target.value)
                            }
                            className="border-0 border-b border-transparent bg-transparent py-0 pe-4 text-sm font-semibold text-slate-800 outline-none focus:border-slate-400 focus:ring-0"
                        >
                            <option value="">—</option>
                            <option value="M">M</option>
                            <option value="F">F</option>
                        </select>
                    )}
                </div>

                {/* Age */}
                <div className="flex items-end gap-1">
                    {label(t('prescription.age'))}
                    {mode === 'existing' ? (
                        <span
                            className="min-w-8 px-1 text-sm font-semibold text-slate-800"
                            dir="ltr"
                        >
                            {selectedPatient?.age ?? '—'}
                        </span>
                    ) : (
                        <input
                            type="text"
                            inputMode="numeric"
                            value={walkIn.age}
                            onChange={(e) =>
                                onWalkInChange('age', numeric(e.target.value))
                            }
                            className={`${inlineInputClass} w-11`}
                            dir="ltr"
                        />
                    )}
                </div>

                {/* Date (today, Shamsi) */}
                <div className="flex items-end gap-1 whitespace-nowrap">
                    {label(t('prescription.date'))}
                    <span
                        className="px-1 text-sm font-semibold text-slate-800"
                        dir="ltr"
                    >
                        {todayLabel}
                    </span>
                </div>
            </div>

            {/* Walk-in extras: phone + address */}
            {mode === 'walkin' && (
                <div className="mt-1 flex flex-wrap items-end gap-x-2.5 gap-y-1">
                    <div className="flex min-w-[120px] flex-1 items-end gap-1">
                        {label(t('prescription.phone'))}
                        <input
                            type="text"
                            inputMode="tel"
                            value={walkIn.phone}
                            onChange={(e) =>
                                onWalkInChange(
                                    'phone',
                                    phoneChars(e.target.value),
                                )
                            }
                            className={`${inlineInputClass} flex-1`}
                            dir="ltr"
                        />
                    </div>
                    <div className="flex min-w-[160px] flex-[2] items-end gap-1">
                        {label(t('prescription.address'))}
                        <input
                            type="text"
                            value={walkIn.address}
                            onChange={(e) =>
                                onWalkInChange('address', e.target.value)
                            }
                            className={`${inlineInputClass} flex-1`}
                        />
                    </div>
                </div>
            )}
        </section>
    );
}
