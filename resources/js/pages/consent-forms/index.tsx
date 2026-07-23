import { Head, router, usePage } from '@inertiajs/react';
import { FileSignature, FileText, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pagination } from '@/components/ui/pagination';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebounce } from '@/hooks/use-debounce';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { formatShamsiDate, formatShamsiDateTime } from '@/lib/date';
import { ConsentDeleteDialog } from '@/modules/consent-forms/components/consent-delete-dialog';
import { ConsentRecordDialog } from '@/modules/consent-forms/components/consent-record-dialog';
import { ConsentSignDialog } from '@/modules/consent-forms/components/consent-sign-dialog';
import { ConsentTable } from '@/modules/consent-forms/components/consent-table';
import { ConsentTemplateTable } from '@/modules/consent-forms/components/consent-template-table';
import { ConsentViewDialog } from '@/modules/consent-forms/components/consent-view-dialog';
import { TemplateFormDialog } from '@/modules/consent-forms/components/template-form-dialog';
import type {
    ConsentPageProps,
    ConsentTemplate,
    PatientConsent,
} from '@/modules/consent-forms/types';
import type { BreadcrumbItem } from '@/types';

export default function ConsentFormsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const {
        templates,
        consents,
        activeTemplates,
        patients,
        treatmentPlans,
        filters,
    } = usePage<ConsentPageProps>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('consent.title'), href: '/consent-forms' },
    ];

    const [search, setSearch] = useState(filters.consent_search ?? '');
    const debouncedSearch = useDebounce(search, 400);
    const firstRun = useRef(true);

    // Templates dialogs
    const [templateFormOpen, setTemplateFormOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] =
        useState<ConsentTemplate | null>(null);
    const [templateDeleteOpen, setTemplateDeleteOpen] = useState(false);
    const [deletingTemplate, setDeletingTemplate] =
        useState<ConsentTemplate | null>(null);

    // Consents dialogs
    const [recordOpen, setRecordOpen] = useState(false);
    const [signOpen, setSignOpen] = useState(false);
    const [viewOpen, setViewOpen] = useState(false);
    const [activeConsent, setActiveConsent] = useState<PatientConsent | null>(
        null,
    );
    const [consentDeleteOpen, setConsentDeleteOpen] = useState(false);
    const [deletingConsent, setDeletingConsent] =
        useState<PatientConsent | null>(null);

    const [deleting, setDeleting] = useState(false);

    function buildParams(
        extra: Record<string, string> = {},
    ): Record<string, string> {
        const params: Record<string, string> = { ...extra };

        if (search) {
            params.consent_search = search;
        }

        return params;
    }

    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;

            return;
        }

        router.get('/consent-forms', buildParams(), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['consents', 'filters'],
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedSearch]);

    function goToTemplatesPage(page: number) {
        router.get('/consent-forms', buildParams({ templates_page: String(page) }), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['templates'],
        });
    }

    function goToConsentsPage(page: number) {
        router.get('/consent-forms', buildParams({ consents_page: String(page) }), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            only: ['consents'],
        });
    }

    // Patient type-ahead — partial reloads of the dialog-scoped props.
    const handlePatientSearch = (term: string) => {
        router.reload({
            only: ['patients'],
            data: { patient_search: term },
        });
    };

    const handlePatientSelect = (patientId: number | null) => {
        router.reload({
            only: ['treatmentPlans'],
            data: { patient_id: patientId ? String(patientId) : '' },
        });
    };

    // ── Template handlers ──────────────────────────────
    const openNewTemplate = () => {
        setEditingTemplate(null);
        setTemplateFormOpen(true);
    };

    const openEditTemplate = (template: ConsentTemplate) => {
        setEditingTemplate(template);
        setTemplateFormOpen(true);
    };

    const askDeleteTemplate = (template: ConsentTemplate) => {
        setDeletingTemplate(template);
        setTemplateDeleteOpen(true);
    };

    const confirmDeleteTemplate = () => {
        if (!deletingTemplate) {
            return;
        }

        setDeleting(true);
        router.delete(`/consent-forms/templates/${deletingTemplate.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setTemplateDeleteOpen(false);
                setDeletingTemplate(null);
                toast.success(t('consent.template_delete_success'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    // ── Consent handlers ───────────────────────────────
    const openRecordConsent = () => {
        setActiveConsent(null);
        handlePatientSelect(null);
        setRecordOpen(true);
    };

    const openSignConsent = (consent: PatientConsent) => {
        setActiveConsent(consent);
        setSignOpen(true);
    };

    const openViewConsent = (consent: PatientConsent) => {
        setActiveConsent(consent);
        setViewOpen(true);
    };

    const askDeleteConsent = (consent: PatientConsent) => {
        setDeletingConsent(consent);
        setConsentDeleteOpen(true);
    };

    const confirmDeleteConsent = () => {
        if (!deletingConsent) {
            return;
        }

        setDeleting(true);
        router.delete(`/consent-forms/consents/${deletingConsent.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setConsentDeleteOpen(false);
                setDeletingConsent(null);
                toast.success(t('consent.consent_delete_success'));
            },
            onFinish: () => setDeleting(false),
        });
    };

    const printConsent = (consent: PatientConsent) => {
        const win = window.open('', '_blank', 'width=800,height=900');

        if (!win) {
            return;
        }

        const signed = !!consent.signed_at;
        const rows: [string, string][] = [
            [
                t('consent.patient'),
                `${consent.patient?.full_name ?? ''} ${consent.patient?.surname ?? ''}`.trim(),
            ],
            [t('consent.patient_code'), consent.patient?.patient_code ?? '—'],
            [
                t('consent.template_used'),
                consent.template?.name ?? t('consent.no_template'),
            ],
            [
                t('consent.status'),
                signed ? t('consent.signed') : t('consent.pending'),
            ],
            [t('consent.signed_by'), consent.patient_name_signed || '—'],
            [t('consent.witnessed_by'), consent.witnessed_by || '—'],
            [
                t('consent.signed_at'),
                signed ? formatShamsiDateTime(consent.signed_at) : '—',
            ],
            [t('consent.created'), formatShamsiDate(consent.created_at)],
        ];

        const escape = (value: string) =>
            value.replace(/[&<>"]/g, (c) => {
                const map: Record<string, string> = {
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                };

                return map[c];
            });

        const body = rows
            .map(
                ([label, value]) =>
                    `<tr><th>${escape(label)}</th><td>${escape(value)}</td></tr>`,
            )
            .join('');

        const notes = consent.notes
            ? `<h3>${escape(t('consent.notes'))}</h3><p>${escape(consent.notes)}</p>`
            : '';

        win.document.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${escape(t('consent.consent_details'))}</title>
            <style>
                body { font-family: sans-serif; padding: 32px; color: #111; }
                h1 { font-size: 20px; margin-bottom: 20px; }
                h3 { font-size: 14px; margin-top: 24px; }
                table { width: 100%; border-collapse: collapse; }
                th, td { text-align: start; padding: 8px 4px; border-bottom: 1px solid #ddd; font-size: 13px; }
                th { color: #555; font-weight: 600; width: 40%; }
                p { font-size: 13px; white-space: pre-wrap; }
            </style></head><body>
            <h1>${escape(t('consent.consent_details'))}</h1>
            <table>${body}</table>${notes}
            </body></html>`);
        win.document.close();
        win.focus();
        win.print();
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('consent.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                        <FileSignature className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('consent.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('consent.subtitle')}
                        </p>
                    </div>
                </div>

                <Tabs defaultValue="templates" className="gap-6">
                    <TabsList>
                        <TabsTrigger value="templates">
                            <FileText className="size-4" />
                            {t('consent.templates_tab')}
                        </TabsTrigger>
                        <TabsTrigger value="consents">
                            <FileSignature className="size-4" />
                            {t('consent.consents_tab')}
                        </TabsTrigger>
                    </TabsList>

                    {/* ── Templates tab ─────────────────────────── */}
                    <TabsContent value="templates" className="space-y-6">
                        {can('consent_forms.create') && (
                            <div className="flex justify-end">
                                <Button
                                    onClick={openNewTemplate}
                                    className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                                >
                                    <Plus className="me-2 size-4" />
                                    {t('consent.new_template')}
                                </Button>
                            </div>
                        )}

                        <ConsentTemplateTable
                            templates={templates.data}
                            onEdit={openEditTemplate}
                            onDelete={askDeleteTemplate}
                        />

                        <Pagination
                            currentPage={templates.current_page}
                            totalPages={templates.last_page}
                            onPageChange={goToTemplatesPage}
                            totalItems={templates.total}
                            perPage={templates.per_page}
                        />
                    </TabsContent>

                    {/* ── Consents tab ──────────────────────────── */}
                    <TabsContent value="consents" className="space-y-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative w-full max-w-xs">
                                <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder={t(
                                        'consent.search_placeholder',
                                    )}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="h-10 ps-10"
                                />
                            </div>
                            {can('consent_forms.create') && (
                                <Button
                                    onClick={openRecordConsent}
                                    className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                                >
                                    <Plus className="me-2 size-4" />
                                    {t('consent.record_consent_btn')}
                                </Button>
                            )}
                        </div>

                        <ConsentTable
                            consents={consents.data}
                            onSign={openSignConsent}
                            onView={openViewConsent}
                            onPrint={printConsent}
                            onDelete={askDeleteConsent}
                        />

                        <Pagination
                            currentPage={consents.current_page}
                            totalPages={consents.last_page}
                            onPageChange={goToConsentsPage}
                            totalItems={consents.total}
                            perPage={consents.per_page}
                        />
                    </TabsContent>
                </Tabs>
            </div>

            {/* Template dialogs */}
            <TemplateFormDialog
                open={templateFormOpen}
                onClose={() => {
                    setTemplateFormOpen(false);
                    setEditingTemplate(null);
                }}
                template={editingTemplate}
            />

            <ConsentDeleteDialog
                open={templateDeleteOpen}
                onClose={() => {
                    setTemplateDeleteOpen(false);
                    setDeletingTemplate(null);
                }}
                onConfirm={confirmDeleteTemplate}
                title={t('consent.delete_template')}
                description={t('consent.delete_template_confirm')}
                subject={deletingTemplate?.name}
                processing={deleting}
            />

            {/* Consent dialogs */}
            <ConsentRecordDialog
                open={recordOpen}
                onClose={() => setRecordOpen(false)}
                consent={activeConsent}
                activeTemplates={activeTemplates}
                patients={patients}
                treatmentPlans={treatmentPlans}
                onPatientSearch={handlePatientSearch}
                onPatientSelect={handlePatientSelect}
            />

            <ConsentSignDialog
                open={signOpen}
                onClose={() => {
                    setSignOpen(false);
                    setActiveConsent(null);
                }}
                consent={activeConsent}
            />

            <ConsentViewDialog
                open={viewOpen}
                onClose={() => {
                    setViewOpen(false);
                    setActiveConsent(null);
                }}
                consent={activeConsent}
            />

            <ConsentDeleteDialog
                open={consentDeleteOpen}
                onClose={() => {
                    setConsentDeleteOpen(false);
                    setDeletingConsent(null);
                }}
                onConfirm={confirmDeleteConsent}
                title={t('consent.delete_consent')}
                description={t('consent.delete_consent_confirm')}
                subject={
                    deletingConsent?.patient
                        ? `${deletingConsent.patient.full_name} ${deletingConsent.patient.surname ?? ''}`.trim()
                        : null
                }
                processing={deleting}
            />
        </AppLayout>
    );
}
