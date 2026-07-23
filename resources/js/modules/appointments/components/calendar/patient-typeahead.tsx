import { CheckCircle2, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import type { PatientSearchResult } from '../../types';

interface PatientTypeaheadProps {
    value: PatientSearchResult | null;
    onSelect: (patient: PatientSearchResult | null) => void;
    placeholder?: string;
}

/**
 * Server-driven patient type-ahead against GET /appointments/search-patients?q=
 * Used by the calendar booking modal and the waiting-room walk-in modal.
 */
export function PatientTypeahead({
    value,
    onSelect,
    placeholder,
}: PatientTypeaheadProps) {
    const { t } = useTranslation();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<PatientSearchResult[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const timerRef = useRef<number | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    // Cancel pending work on unmount.
    useEffect(
        () => () => {
            if (timerRef.current !== null) {
                window.clearTimeout(timerRef.current);
            }

            abortRef.current?.abort();
        },
        [],
    );

    function runSearch(term: string) {
        const controller = new AbortController();

        abortRef.current = controller;
        setLoading(true);

        fetch(`/appointments/search-patients?q=${encodeURIComponent(term)}`, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : []))
            .then((data: PatientSearchResult[]) => {
                setResults(Array.isArray(data) ? data : []);
                setOpen(true);
            })
            .catch(() => {
                /* aborted or network error — keep previous results */
            })
            .finally(() => {
                if (abortRef.current === controller) {
                    setLoading(false);
                }
            });
    }

    function handleChange(text: string) {
        setQuery(text);

        if (value) {
            onSelect(null);
        }

        if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
        }

        abortRef.current?.abort();

        const term = text.trim();

        if (!term) {
            setResults([]);
            setOpen(false);
            setLoading(false);

            return;
        }

        timerRef.current = window.setTimeout(() => runSearch(term), 300);
    }

    function handlePick(patient: PatientSearchResult) {
        onSelect(patient);
        setQuery(patient.full_name);
        setOpen(false);
        setResults([]);
    }

    function handleClear() {
        onSelect(null);
        setQuery('');
        setResults([]);
        setOpen(false);
    }

    return (
        <div className="relative">
            <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(e) => handleChange(e.target.value)}
                    placeholder={
                        placeholder ?? t('appointment_calendar.search_patient')
                    }
                    autoComplete="off"
                    className="h-10 ps-9 pe-8"
                />
                {(value || query) && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            {open && !value && (
                <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-border bg-popover shadow-lg">
                    {results.length > 0 ? (
                        results.map((patient) => (
                            <button
                                key={patient.id}
                                type="button"
                                onClick={() => handlePick(patient)}
                                className="block w-full px-3 py-2 text-start transition-colors hover:bg-accent"
                            >
                                <span className="block truncate text-sm font-medium">
                                    {patient.full_name}
                                </span>
                                <span className="block truncate text-xs text-muted-foreground">
                                    {[patient.patient_code, patient.phone]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </span>
                            </button>
                        ))
                    ) : (
                        <p className="px-3 py-3 text-center text-xs text-muted-foreground">
                            {loading
                                ? '…'
                                : t('appointment_calendar.no_results')}
                        </p>
                    )}
                </div>
            )}

            {value && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    {value.full_name}
                    {value.patient_code ? ` — ${value.patient_code}` : ''}
                </p>
            )}
        </div>
    );
}
