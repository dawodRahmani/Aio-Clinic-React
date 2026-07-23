import { Head, router, usePage } from '@inertiajs/react';
import { Layers } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '@/hooks/use-permissions';
import AppLayout from '@/layouts/app-layout';
import { CatalogDeleteDialog } from '@/modules/prescriptions/components/catalogs/catalog-delete-dialog';
import { DrugFormEditor } from '@/modules/prescriptions/components/catalogs/drug-form-editor';
import { DrugFormTable } from '@/modules/prescriptions/components/catalogs/drug-form-table';
import type { DrugForm } from '@/modules/prescriptions/types';
import type { BreadcrumbItem } from '@/types';

interface Props extends Record<string, unknown> {
    forms: DrugForm[];
}

export default function DrugFormsIndex() {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const { forms } = usePage<Props>().props;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('sidebar.dashboard'), href: '/dashboard' },
        { title: t('drug_forms.title'), href: '/prescription/drug-forms' },
    ];

    const [editing, setEditing] = useState<DrugForm | null>(null);
    const [deletingForm, setDeletingForm] = useState<DrugForm | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [moving, setMoving] = useState(false);

    const handleMove = (form: DrugForm, direction: 'up' | 'down') => {
        setMoving(true);
        router.post(
            `/prescription/drug-forms/${form.id}/move`,
            { direction },
            {
                preserveScroll: true,
                onFinish: () => setMoving(false),
            },
        );
    };

    const handleDelete = (form: DrugForm) => {
        setDeletingForm(form);
        setDeleteOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (!deletingForm) {
            return;
        }

        setDeleting(true);
        router.delete(`/prescription/drug-forms/${deletingForm.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteOpen(false);

                if (editing?.id === deletingForm.id) {
                    setEditing(null);
                }

                setDeletingForm(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('drug_forms.title')} />

            <div className="flex h-full flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                        <Layers className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold">
                            {t('drug_forms.title')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('drug_forms.subtitle')}
                        </p>
                    </div>
                </div>

                {/* Inline add / edit */}
                {can('drug_forms.manage') && (
                    <DrugFormEditor
                        editing={editing}
                        onCancelEdit={() => setEditing(null)}
                    />
                )}

                {/* Sortable list */}
                <DrugFormTable
                    forms={forms}
                    onEdit={setEditing}
                    onDelete={handleDelete}
                    onMove={handleMove}
                    moving={moving}
                />
            </div>

            <CatalogDeleteDialog
                open={deleteOpen}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeletingForm(null);
                }}
                onConfirm={handleDeleteConfirm}
                title={t('drug_forms.deleteForm')}
                description={t('drug_forms.deleteConfirm')}
                itemName={deletingForm?.name}
                processing={deleting}
            />
        </AppLayout>
    );
}
