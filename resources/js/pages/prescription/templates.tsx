import { Head, router, usePage } from '@inertiajs/react';
import { FileText, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { CatalogDeleteDialog } from '@/modules/prescriptions/components/catalogs/catalog-delete-dialog';
import { TemplateCard } from '@/modules/prescriptions/components/designer/template-card';
import { TemplateDesigner } from '@/modules/prescriptions/components/designer/template-designer';
import type { PrescriptionTemplate } from '@/modules/prescriptions/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    templates: PrescriptionTemplate[];
    paperSizes: string[];
    logoPositions: string[];
}

export default function TemplatesIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { templates, paperSizes, logoPositions } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('templates.title'), href: '/prescription/templates' },
    ];

    const canManage = can('prescription_templates.manage');

    const [editingId, setEditingId] = useState<number | null>(null);
    const [deletingTemplate, setDeletingTemplate] =
        useState<PrescriptionTemplate | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const editingTemplate =
        templates.find((tpl) => tpl.id === editingId) ?? null;

    const handleCreate = () => {
        router.post(
            '/prescription/templates',
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t('templates.created')),
            },
        );
    };

    const handleDuplicate = (template: PrescriptionTemplate) => {
        router.post(
            `/prescription/templates/${template.id}/duplicate`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => toast.success(t('templates.duplicated')),
            },
        );
    };

    const handleSetDefault = (template: PrescriptionTemplate) => {
        router.post(
            `/prescription/templates/${template.id}/set-default`,
            {},
            {
                preserveScroll: true,
                onSuccess: () =>
                    toast.success(t('templates.setDefaultSuccess')),
            },
        );
    };

    const handleDelete = (template: PrescriptionTemplate) => {
        setDeletingTemplate(template);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingTemplate) {
            return;
        }

        setDeleting(true);
        router.delete(`/prescription/templates/${deletingTemplate.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);

                if (editingId === deletingTemplate.id) {
                    setEditingId(null);
                }

                setDeletingTemplate(null);
            },
            onError: (errors) => {
                const message = Object.values(errors)[0];

                if (message) {
                    toast.error(message);
                }
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('templates.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                            <FileText className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">
                                {t('templates.title')}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {t('templates.subtitle')}
                            </p>
                        </div>
                    </div>

                    {canManage && (
                        <Button
                            onClick={handleCreate}
                            className="bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-700"
                        >
                            <Plus className="me-2 size-4" />
                            {t('templates.newTemplate')}
                        </Button>
                    )}
                </div>

                {/* Card grid */}
                {templates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-16 text-muted-foreground shadow-sm">
                        <FileText className="mb-3 size-12 opacity-30" />
                        <p className="text-lg font-medium">
                            {t('templates.noTemplates')}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {templates.map((template) => (
                            <TemplateCard
                                key={template.id}
                                template={template}
                                isEditing={editingId === template.id}
                                onEdit={(tpl) => setEditingId(tpl.id)}
                                onDuplicate={handleDuplicate}
                                onSetDefault={handleSetDefault}
                                onDelete={handleDelete}
                            />
                        ))}
                    </div>
                )}

                {/* Designer */}
                {canManage && editingTemplate && (
                    <TemplateDesigner
                        key={editingTemplate.id}
                        template={editingTemplate}
                        paperSizes={paperSizes}
                        logoPositions={logoPositions}
                        onClose={() => setEditingId(null)}
                    />
                )}
            </div>

            <CatalogDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingTemplate(null);
                }}
                onConfirm={handleDeleteConfirm}
                title={t('templates.deleteTemplate')}
                description={t('templates.deleteConfirm')}
                itemName={deletingTemplate?.label}
                processing={deleting}
            />
        </AppLayout>
    );
}
