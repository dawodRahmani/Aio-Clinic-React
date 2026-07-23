import { Loader2, Search, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/use-debounce';
import type { PatientSearchResult } from '../types';

interface PatientSearchProps {
    /** Currently selected patient (controlled by the parent). */
    selected: PatientSearchResult | null;
    onSelect: (patient: PatientSearchResult) => void;
    onClear?: () => void;
    placeholder?: string;
}

/**
 * Reusable debounced patient type-ahead hitting
 * GET /appointments/search-patients?q= (JSON).
 */
export function PatientSearch({
    selected,
    onSelect,
    onClear,
    placeholder,
}: PatientSearchProps) {
    const { t } = useTranslation();

    const [query, setQuery] = useState(selected?.full_name ?? '');
    const [results, setResults] = useState<PatientSearchResult[]>([]);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [dirty, setDirty] = useState(false);

    const debouncedQuery = useDebounce(query, 300);
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync the input text when the parent changes the selection
    // (e.g. dialog prefill or reset after submit) — render-time adjustment.
    const [prevSelected, setPrevSelected] =
        useState<PatientSearchResult | null>(selected);

    if (selected !== prevSelected) {
        setPrevSelected(selected);

        if (selected) {
            setQuery(selected.full_name);
            setDirty(false);
            setOpen(false);
        } else if (!dirty) {
            // External reset (e.g. after a successful submit).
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

        fetch(`/appointments/search-patients?q=${encodeURIComponent(term)}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : []))
            .then((data: PatientSearchResult[]) => {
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

    const handleChange = (value: string) => {
        setQuery(value);

        if (!value.trim()) {
            setDirty(false);
            setResults([]);
            setOpen(false);
            setLoading(false);

            if (selected) {
                onClear?.();
            }

            return;
        }

        setDirty(true);
        // Loading covers the debounce window + the request itself; the fetch
        // effect clears it when results arrive.
        setLoading(true);

        if (selected && value !== selected.full_name) {
            onClear?.();
        }
    };

    const handlePick = (patient: PatientSearchResult) => {
        setOpen(false);
        setDirty(false);
        setLoading(false);
        setQuery(patient.full_name);
        onSelect(patient);
    };

    const handleClear = () => {
        setQuery('');
        setResults([]);
        setDirty(false);
        setLoading(false);
        setOpen(false);
        onClear?.();
    };

    return (
        <div ref={containerRef} className="relative">
            <div className="relative">
                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(e) => handleChange(e.target.value)}
                    onFocus={() => {
                        if (dirty && results.length > 0) {
                            setOpen(true);
                        }
                    }}
                    placeholder={placeholder ?? t('appointments.searchPatient')}
                    autoComplete="off"
                    className="h-10 ps-10 pe-9"
                />
                {loading ? (
                    <Loader2 className="absolute end-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                ) : (
                    (selected || query) && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label={t('common.clear')}
                        >
                            <X className="size-4" />
                        </button>
                    )
                )}
            </div>

            {open && (
                <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover shadow-lg">
                    <ul className="max-h-60 overflow-y-auto py-1 text-sm">
                        {results.length === 0 ? (
                            <li className="px-3 py-2 text-muted-foreground">
                                {t('appointments.noPatientsFound')}
                            </li>
                        ) : (
                            results.map((patient) => (
                                <li key={patient.id}>
                                    <button
                                        type="button"
                                        onClick={() => handlePick(patient)}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-start transition-colors hover:bg-accent hover:text-accent-foreground"
                                    >
                                        <UserRound className="size-4 shrink-0 text-muted-foreground" />
                                        <span className="min-w-0 flex-1 truncate font-medium">
                                            {patient.full_name}
                                        </span>
                                        {patient.patient_code && (
                                            <span
                                                className="shrink-0 text-xs text-muted-foreground"
                                                dir="ltr"
                                            >
                                                {patient.patient_code}
                                            </span>
                                        )}
                                        {patient.phone && (
                                            <span
                                                className="shrink-0 text-xs text-muted-foreground"
                                                dir="ltr"
                                            >
                                                {patient.phone}
                                            </span>
                                        )}
                                    </button>
                                </li>
                            ))
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
