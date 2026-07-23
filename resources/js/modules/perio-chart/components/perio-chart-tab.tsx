import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    FileSpreadsheet,
    Loader2,
    Plus,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShamsiDateInput } from '@/components/ui/shamsi-date-input';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { PerioChartSummary, PerioToothData } from '../types';
import { PerioGrid } from './perio-grid';

const NO_DOCTOR = 'none';

/** Today's Gregorian ISO date in the local timezone. */
function todayIso(): string {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface NewChartForm {
    chart_date: string;
    doctor_id: number | null;
    notes: string;
}

interface FetchResult {
    chartId: number;
    teeth: Record<string, PerioToothData> | null;
    failed: boolean;
}

interface PerioChartTabProps {
    patient: { id: number };
    charts: PerioChartSummary[];
    doctors: { id: number; name: string }[];
}

/**
 * Patient-profile Periodontal Chart tab. Standalone — the parent
 * (patient-tabs) wires it in and passes `patient.perio_charts` summaries.
 * Selecting a chart fetches its full teeth JSON on demand and renders the
 * 6-point spreadsheet grid (upper + lower arch).
 */
export function PerioChartTab({
    patient,
    charts,
    doctors,
}: PerioChartTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canEdit = can('perio_chart.edit');

    const [activeChartId, setActiveChartId] = useState<number | null>(
        charts[0]?.id ?? null,
    );
    const [result, setResult] = useState<FetchResult | null>(null);
    const [fetchNonce, setFetchNonce] = useState(0);

    // ── New-chart dialog ────────────────────────────────────────────────────
    const [newOpen, setNewOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState<NewChartForm>({
        chart_date: todayIso(),
        doctor_id: null,
        notes: '',
    });

    // ── Delete dialog ───────────────────────────────────────────────────────
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Track chart ids across prop refreshes: auto-select a newly created
    // chart, and fall back to the latest when the active one is deleted.
    const prevIdsRef = useRef<number[]>(charts.map((c) => c.id));
    useEffect(() => {
        const ids = charts.map((c) => c.id);
        const added = ids.filter((id) => !prevIdsRef.current.includes(id));
        prevIdsRef.current = ids;

        if (added.length > 0) {
            setActiveChartId(added[0]);

            return;
        }

        if (activeChartId !== null && !ids.includes(activeChartId)) {
            setActiveChartId(ids[0] ?? null);
        }
    }, [charts, activeChartId]);

    // Fetch the full teeth data of the active chart (JSON, on demand).
    useEffect(() => {
        if (activeChartId === null) {
            return;
        }

        const chartId = activeChartId;
        const controller = new AbortController();

        fetch(`/patients/${patient.id}/perio-charts/${chartId}`, {
            headers: {
                Accept: 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) {
                    throw new Error('Failed to load perio chart');
                }

                return res.json();
            })
            .then((data: { teeth: Record<string, PerioToothData> | null }) =>
                setResult({
                    chartId,
                    teeth: data.teeth ?? {},
                    failed: false,
                }),
            )
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({ chartId, teeth: null, failed: true });
                }
            });

        return () => controller.abort();
    }, [patient.id, activeChartId, fetchNonce]);

    const activeSummary = charts.find((c) => c.id === activeChartId) ?? null;

    const isStale = result?.chartId !== activeChartId;
    const loading = activeChartId !== null && isStale;
    const teeth = !isStale ? (result?.teeth ?? null) : null;
    const failed = !isStale && !!result?.failed;

    // Summary stats — bleeding sites + recorded teeth from the fetched data
    // (kept fresh via onToothSaved), avg pocket depth from the summary prop.
    const totalBleedingSites = useMemo(() => {
        if (!teeth) {
            return 0;
        }

        return Object.values(teeth).reduce(
            (sum, td) =>
                sum +
                td.bleeding_buccal.filter(Boolean).length +
                td.bleeding_lingual.filter(Boolean).length,
            0,
        );
    }, [teeth]);

    const teethRecorded = teeth ? Object.keys(teeth).length : 0;

    const handleToothSaved = (toothNumber: string, data: PerioToothData) => {
        setResult((prev) =>
            prev && prev.teeth && prev.chartId === activeChartId
                ? {
                      ...prev,
                      teeth: { ...prev.teeth, [toothNumber]: data },
                  }
                : prev,
        );
    };

    // ── Actions ─────────────────────────────────────────────────────────────

    const openNewChart = () => {
        setForm({ chart_date: todayIso(), doctor_id: null, notes: '' });
        setNewOpen(true);
    };

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        router.post(
            `/patients/${patient.id}/perio-charts`,
            {
                chart_date: form.chart_date,
                doctor_id: form.doctor_id,
                notes: form.notes || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNewOpen(false);
                    toast.success(t('perio.chartCreated'));
                },
                onError: () => toast.error(t('perio.createFailed')),
                onFinish: () => setCreating(false),
            },
        );
    };

    const handleDelete = () => {
        if (activeChartId === null) {
            return;
        }

        setDeleting(true);
        router.delete(`/perio-charts/${activeChartId}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);
                toast.success(t('perio.chartDeleted'));
            },
            onError: () => toast.error(t('perio.deleteFailed')),
            onFinish: () => setDeleting(false),
        });
    };

    // ── Render ──────────────────────────────────────────────────────────────

    return (
        <div className="space-y-4">
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{t('perio.title')}</h3>

                <div className="flex flex-wrap items-center gap-2">
                    {charts.length > 0 && (
                        <Select
                            value={
                                activeChartId !== null
                                    ? String(activeChartId)
                                    : undefined
                            }
                            onValueChange={(val) =>
                                setActiveChartId(Number(val))
                            }
                        >
                            <SelectTrigger className="h-9 min-w-48">
                                <SelectValue
                                    placeholder={t('perio.loadPreviousChart')}
                                />
                            </SelectTrigger>
                            <SelectContent>
                                {charts.map((chart) => (
                                    <SelectItem
                                        key={chart.id}
                                        value={String(chart.id)}
                                    >
                                        <span dir="ltr">
                                            {formatShamsiDate(chart.chart_date)}
                                        </span>
                                        {chart.doctor && (
                                            <span className="ms-1 text-xs text-muted-foreground">
                                                · {chart.doctor.name}
                                            </span>
                                        )}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}

                    {can('perio_chart.create') && (
                        <Button
                            size="sm"
                            onClick={openNewChart}
                            className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            <Plus className="me-1.5 size-4" />
                            {t('perio.newChart')}
                        </Button>
                    )}

                    {can('perio_chart.delete') && activeChartId !== null && (
                        <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700 dark:text-red-400"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 className="me-1.5 size-4" />
                            {t('perio.deleteChart')}
                        </Button>
                    )}
                </div>
            </div>

            {/* Empty state — no charts yet */}
            {charts.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <FileSpreadsheet className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('perio.noCharts')}</p>
                    {can('perio_chart.create') && (
                        <Button
                            size="sm"
                            onClick={openNewChart}
                            className="mt-4 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                        >
                            <Plus className="me-1.5 size-4" />
                            {t('perio.newChart')}
                        </Button>
                    )}
                </div>
            )}

            {activeSummary && (
                <>
                    {/* Active chart info bar */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-blue-100 bg-blue-50 px-4 py-2 text-sm text-muted-foreground dark:border-blue-800 dark:bg-blue-900/20">
                        <span className="font-medium text-blue-800 dark:text-blue-300">
                            {t('perio.chartLabel')}:{' '}
                            <span dir="ltr">
                                {formatShamsiDate(activeSummary.chart_date)}
                            </span>
                        </span>
                        {activeSummary.doctor && (
                            <span>· {activeSummary.doctor.name}</span>
                        )}
                        {activeSummary.notes && (
                            <span>· {activeSummary.notes}</span>
                        )}
                    </div>

                    {/* Pocket-depth legend */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                            {t('perio.pocketDepthLegend')}
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block size-3 rounded bg-green-500" />
                            {t('perio.healthyRange')}
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block size-3 rounded bg-yellow-400" />
                            {t('perio.atRiskRange')}
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block size-3 rounded bg-red-500" />
                            {t('perio.pathologicRange')}
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="inline-block size-3 rounded bg-red-300" />
                            {t('perio.bleeding')}
                        </span>
                    </div>

                    {/* Loading / failed / grid */}
                    {loading ? (
                        <div className="flex items-center justify-center gap-2 rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                            <Loader2 className="size-5 animate-spin" />
                            <span className="text-sm">
                                {t('common.loading')}
                            </span>
                        </div>
                    ) : failed ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                            <AlertTriangle className="mb-3 size-8 text-red-500 opacity-70" />
                            <p className="text-sm font-medium">
                                {t('perio.loadFailed')}
                            </p>
                            <Button
                                size="sm"
                                variant="outline"
                                className="mt-3"
                                onClick={() => setFetchNonce((n) => n + 1)}
                            >
                                {t('common.retry')}
                            </Button>
                        </div>
                    ) : (
                        teeth &&
                        activeChartId !== null && (
                            <>
                                <PerioGrid
                                    chartId={activeChartId}
                                    arch="upper"
                                    teeth={teeth}
                                    canEdit={canEdit}
                                    onToothSaved={handleToothSaved}
                                />
                                <PerioGrid
                                    chartId={activeChartId}
                                    arch="lower"
                                    teeth={teeth}
                                    canEdit={canEdit}
                                    onToothSaved={handleToothSaved}
                                />

                                {/* Summary stats */}
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl border border-border/60 bg-card p-4 text-center shadow-sm">
                                        <div
                                            className="text-2xl font-bold text-blue-600 dark:text-blue-400"
                                            dir="ltr"
                                        >
                                            {activeSummary.avg_pocket_depth ??
                                                '—'}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            {t('perio.avgPocketDepth')}
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-border/60 bg-card p-4 text-center shadow-sm">
                                        <div
                                            className={`text-2xl font-bold ${
                                                totalBleedingSites > 0
                                                    ? 'text-red-600 dark:text-red-400'
                                                    : 'text-green-600 dark:text-green-400'
                                            }`}
                                            dir="ltr"
                                        >
                                            {totalBleedingSites}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            {t('perio.totalBleeding')}
                                        </div>
                                    </div>
                                    <div className="col-span-2 rounded-xl border border-border/60 bg-card p-4 text-center shadow-sm sm:col-span-1">
                                        <div
                                            className="text-2xl font-bold text-foreground"
                                            dir="ltr"
                                        >
                                            {teethRecorded}
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">
                                            {t('perio.teethRecorded')}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )
                    )}
                </>
            )}

            {/* New chart dialog */}
            <Dialog
                open={newOpen}
                onOpenChange={(o) => !o && !creating && setNewOpen(false)}
            >
                <DialogContent className="sm:max-w-[440px]">
                    <DialogHeader>
                        <DialogTitle>{t('perio.newChartHeading')}</DialogTitle>
                        <DialogDescription>
                            {t('perio.newChartDesc')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreate} className="mt-2 space-y-5">
                        {/* Chart date */}
                        <div className="space-y-2">
                            <Label className="font-medium">
                                {t('perio.chartDate')}
                            </Label>
                            <ShamsiDateInput
                                value={form.chart_date}
                                onChange={(val) =>
                                    setForm({ ...form, chart_date: val })
                                }
                                className="w-full"
                            />
                        </div>

                        {/* Doctor */}
                        <div className="space-y-2">
                            <Label className="font-medium">
                                {t('perio.doctor')}
                            </Label>
                            <Select
                                value={
                                    form.doctor_id === null
                                        ? NO_DOCTOR
                                        : String(form.doctor_id)
                                }
                                onValueChange={(val) =>
                                    setForm({
                                        ...form,
                                        doctor_id:
                                            val === NO_DOCTOR
                                                ? null
                                                : Number(val),
                                    })
                                }
                            >
                                <SelectTrigger className="h-10">
                                    <SelectValue
                                        placeholder={t('perio.selectDoctor')}
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NO_DOCTOR}>
                                        {t('perio.noDoctor')}
                                    </SelectItem>
                                    {doctors.map((doctor) => (
                                        <SelectItem
                                            key={doctor.id}
                                            value={String(doctor.id)}
                                        >
                                            {doctor.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Notes */}
                        <div className="space-y-2">
                            <Label
                                htmlFor="perio-chart-notes"
                                className="font-medium"
                            >
                                {t('perio.notes')}
                            </Label>
                            <Input
                                id="perio-chart-notes"
                                value={form.notes}
                                onChange={(e) =>
                                    setForm({ ...form, notes: e.target.value })
                                }
                                className="h-10"
                                placeholder={t('perio.notesPlaceholder')}
                            />
                        </div>

                        <DialogFooter className="gap-2 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setNewOpen(false)}
                                disabled={creating}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={creating || !form.chart_date}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {creating && (
                                    <Loader2 className="me-1.5 size-4 animate-spin" />
                                )}
                                {t('perio.createChart')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirm dialog */}
            <Dialog
                open={deleteOpen}
                onOpenChange={(o) => !o && !deleting && setDeleteOpen(false)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                            <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                        </div>
                        <DialogTitle className="text-center">
                            {t('perio.deleteChart')}
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            {t('perio.deleteConfirm')}
                            {activeSummary && (
                                <span
                                    className="mt-2 block font-semibold text-foreground"
                                    dir="ltr"
                                >
                                    {formatShamsiDate(activeSummary.chart_date)}
                                    {activeSummary.doctor
                                        ? ` · ${activeSummary.doctor.name}`
                                        : ''}
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <DialogFooter className="gap-2 pt-4 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => setDeleteOpen(false)}
                            disabled={deleting}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-red-600 shadow-sm hover:bg-red-700"
                        >
                            {deleting && (
                                <Loader2 className="me-1.5 size-4 animate-spin" />
                            )}
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default PerioChartTab;
