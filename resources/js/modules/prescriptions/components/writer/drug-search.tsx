import { Plus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Drug } from '../../types';
import type { PaperTheme } from './rx-paper';

interface DrugSearchProps {
    drugs: Drug[];
    theme: PaperTheme;
    /** A catalog drug was picked — open the dose modal prefilled. */
    onPick: (drug: Drug) => void;
    /** "+" pressed — open the custom-drug modal (query prefills the name). */
    onCustom: (query: string) => void;
}

/**
 * Client-side drug type-ahead over the full drugs catalog
 * (instant filtering, DCMIS Alpine `rxEditor` parity).
 */
export function DrugSearch({
    drugs,
    theme,
    onPick,
    onCustom,
}: DrugSearchProps) {
    const { t } = useTranslation();

    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();

        if (!q) {
            return [];
        }

        return drugs
            .filter(
                (d) =>
                    (d.name ?? '').toLowerCase().includes(q) ||
                    (d.generic_name ?? '').toLowerCase().includes(q) ||
                    (d.strength ?? '').toLowerCase().includes(q),
            )
            .slice(0, 8);
    }, [drugs, query]);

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

    const handlePick = (drug: Drug) => {
        setQuery('');
        setOpen(false);
        onPick(drug);
    };

    const handleCustom = () => {
        const q = query.trim();

        setQuery('');
        setOpen(false);
        onCustom(q);
    };

    return (
        <div ref={containerRef} className="relative mt-1">
            <div
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                style={{
                    border: `1.5px dashed ${theme.accentLight}66`,
                    background: `${theme.accentLight}10`,
                }}
            >
                <span
                    className="text-[11px] font-bold whitespace-nowrap"
                    style={{ color: theme.accent }}
                >
                    {t('prescription.searchDrug')}
                </span>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(e.target.value.trim() !== '');
                    }}
                    onFocus={() => {
                        if (query.trim()) {
                            setOpen(true);
                        }
                    }}
                    placeholder={t('prescription.typeDrugName')}
                    dir="ltr"
                    autoComplete="off"
                    className="flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:ring-0"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => {
                            setQuery('');
                            setOpen(false);
                        }}
                        className="text-slate-400 hover:text-slate-600"
                        aria-label={t('common.clear')}
                    >
                        <X className="size-3.5" />
                    </button>
                )}
                <button
                    type="button"
                    onClick={handleCustom}
                    className="flex size-7 shrink-0 items-center justify-center rounded bg-emerald-700 leading-none font-bold text-white hover:bg-emerald-600"
                    aria-label={t('prescription.customDrug')}
                >
                    <Plus className="size-4" />
                </button>
            </div>

            {open && results.length > 0 && (
                <div className="absolute top-full right-0 left-0 z-20 mt-1 max-h-72 overflow-hidden overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                    {results.map((drug) => (
                        <button
                            key={drug.id}
                            type="button"
                            onClick={() => handlePick(drug)}
                            dir="ltr"
                            className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-0 hover:bg-slate-50"
                        >
                            <div
                                className="flex size-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold"
                                style={{
                                    background: `${theme.accent}22`,
                                    color: theme.accent,
                                }}
                            >
                                {(drug.form || '?').charAt(0)}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-slate-800">
                                    {drug.name}{' '}
                                    <span className="font-normal text-slate-500">
                                        {drug.strength}
                                    </span>
                                </div>
                                <div className="text-xs text-slate-400">
                                    {[drug.generic_name, drug.form]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
