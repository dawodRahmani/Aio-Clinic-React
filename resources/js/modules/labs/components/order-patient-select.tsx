import { Search, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/use-debounce';
import type { LabOrderPatient } from '../types';

interface OrderPatientSelectProps {
    /** Candidate patients — server-filtered (orders index) or the full bounded list (order edit). */
    patients: LabOrderPatient[];
    /** Currently selected patient (controlled by the parent). */
    selected: LabOrderPatient | null;
    onSelect: (patient: LabOrderPatient | null) => void;
    /**
     * When provided the type-ahead is server-driven: the debounced term is
     * forwarded (e.g. an Inertia partial reload with ?patient_search=) and
     * `patients` is expected to refresh. Otherwise `patients` is filtered
     * client-side.
     */
    onSearch?: (term: string) => void;
    placeholder?: string;
}

/**
 * Patient type-ahead for lab orders. Unlike the appointments PatientSearch
 * this does not fetch JSON itself — the option list comes from the page
 * props per the DCMIS parity contract.
 */
export function OrderPatientSelect({
    patients,
    selected,
    onSelect,
    onSearch,
    placeholder,
}: OrderPatientSelectProps) {
    const { t } = useTranslation();

    const [query, setQuery] = useState(selected?.full_name ?? '');
    const [open, setOpen] = useState(false);
    const [dirty, setDirty] = useState(false);

    const debouncedQuery = useDebounce(query, 300);
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync input text when the parent changes the selection (prefill/reset).
    const [prevSelected, setPrevSelected] = useState<LabOrderPatient | null>(
        selected,
    );

    if (selected !== prevSelected) {
        setPrevSelected(selected);

        if (selected) {
            setQuery(selected.full_name);
            setDirty(false);
            setOpen(false);
        } else if (!dirty) {
            setQuery('');
            setOpen(false);
        }
    }

    // Server-driven search: forward the debounced term.
    useEffect(() => {
        if (!dirty || !onSearch) {
            return;
        }

        onSearch(debouncedQuery.trim());
        // eslint-disable-next-line react-hooks/exhaustive-deps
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

    const term = query.trim().toLowerCase();
    const results = onSearch
        ? patients
        : term
          ? patients.filter(
                (patient) =>
                    patient.full_name.toLowerCase().includes(term) ||
                    (patient.patient_code ?? '')
                        .toLowerCase()
                        .includes(term),
            )
          : patients;

    const handleChange = (value: string) => {
        setQuery(value);
        setDirty(true);
        setOpen(true);

        if (selected && value !== selected.full_name) {
            onSelect(null);
        }
    };

    const handlePick = (patient: LabOrderPatient) => {
        setOpen(false);
        setDirty(false);
        setQuery(patient.full_name);
        onSelect(patient);
    };

    const handleClear = () => {
        setQuery('');
        setDirty(false);
        setOpen(false);
        onSelect(null);
    };

    return (
        <div ref={containerRef} className="relative">
            <div className="relative">
                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={(e) => handleChange(e.target.value)}
                    onFocus={() => {
                        if (query.trim() || results.length > 0) {
                            setOpen(true);
                        }
                    }}
                    placeholder={placeholder ?? t('lab.searchPatient')}
                    autoComplete="off"
                    className="h-10 ps-10 pe-9"
                />
                {(selected || query) && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label={t('common.clear')}
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            {open && (
                <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-border bg-popover shadow-lg">
                    <ul className="max-h-60 overflow-y-auto py-1 text-sm">
                        {results.length === 0 ? (
                            <li className="px-3 py-2 text-muted-foreground">
                                {t('lab.noPatientsFound')}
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
                                            {patient.surname
                                                ? ` ${patient.surname}`
                                                : ''}
                                        </span>
                                        {patient.patient_code && (
                                            <span
                                                className="shrink-0 text-xs text-muted-foreground"
                                                dir="ltr"
                                            >
                                                {patient.patient_code}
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
