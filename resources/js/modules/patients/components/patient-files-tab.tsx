import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Download,
    FileText,
    FolderOpen,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { PatientFile, PatientProfile } from '../types/profile';

const FILE_TYPES: PatientFile['file_type'][] = ['xray', 'lab_result', 'other'];

/** file_type → i18n sub-key under `patients.fileTypes.*` */
const FILE_TYPE_KEYS: Record<PatientFile['file_type'], string> = {
    xray: 'xray',
    lab_result: 'labResult',
    other: 'other',
};

interface FileFormData {
    title: string;
    file_type: PatientFile['file_type'];
    file: File | null;
    description: string;
    date: string;
}

function emptyForm(): FileFormData {
    return {
        title: '',
        file_type: 'xray',
        file: null,
        description: '',
        date: '',
    };
}

interface PatientFilesTabProps {
    patient: PatientProfile;
}

export function PatientFilesTab({ patient }: PatientFilesTabProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const [formOpen, setFormOpen] = useState(false);
    const [deleting, setDeleting] = useState<PatientFile | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const form = useForm<FileFormData>(emptyForm());
    const { data, setData, errors } = form;

    const files = patient.files;

    const typeLabel = (type: PatientFile['file_type']) =>
        t(`patients.fileTypes.${FILE_TYPE_KEYS[type]}`);

    const openUpload = () => {
        form.clearErrors();
        form.setData(emptyForm());
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/patients/${patient.id}/files`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setFormOpen(false);
            },
        });
    };

    const handleDeleteConfirm = () => {
        if (!deleting) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(`/patients/${patient.id}/files/${deleting.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
            onFinish: () => setDeleteProcessing(false),
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">
                    {t('patients.tabs.xraysFiles')}
                </h3>
                {can('patient.files.create') && (
                    <Button
                        onClick={openUpload}
                        size="sm"
                        className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    >
                        <Upload className="me-1.5 size-4" />
                        {t('patients.uploadFile')}
                    </Button>
                )}
            </div>

            {files.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border/50 bg-card py-12 text-muted-foreground shadow-sm">
                    <FolderOpen className="mb-3 size-10 opacity-30" />
                    <p className="font-medium">{t('patients.noFiles')}</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {files.map((file) => (
                        <div
                            key={file.id}
                            className="overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm"
                        >
                            <div className="flex aspect-video items-center justify-center overflow-hidden bg-muted/50">
                                {file.file_type === 'xray' && file.file_url ? (
                                    <img
                                        src={file.file_url}
                                        alt={file.title}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <FileText className="size-12 text-muted-foreground/40" />
                                )}
                            </div>
                            <div className="space-y-2 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <h4 className="font-semibold break-words">
                                        {file.title}
                                    </h4>
                                    <Badge
                                        variant="secondary"
                                        className="shrink-0 text-xs text-muted-foreground"
                                    >
                                        {typeLabel(file.file_type)}
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {t('patients.fileDate')}:{' '}
                                    {formatShamsiDate(file.date)}
                                </p>
                                {file.description && (
                                    <p className="text-sm break-words text-muted-foreground">
                                        {file.description}
                                    </p>
                                )}
                                <div className="flex items-center justify-end gap-1 pt-1">
                                    {file.file_url && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-blue-600 hover:text-blue-700 dark:text-blue-400"
                                            asChild
                                            title={t('patients.openFile')}
                                        >
                                            <a
                                                href={file.file_url}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <Download className="size-4" />
                                            </a>
                                        </Button>
                                    )}
                                    {can('patient.files.delete') && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-red-600 hover:text-red-700 dark:text-red-400"
                                            onClick={() => setDeleting(file)}
                                            title={t('common.delete')}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Upload dialog */}
            <Dialog
                open={formOpen}
                onOpenChange={(o) => !o && setFormOpen(false)}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{t('patients.uploadFile')}</DialogTitle>
                        <DialogDescription>
                            {t('patients.uploadFileDesc')}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="mt-2 space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="pf-title" className="font-medium">
                                {t('patients.fileTitle')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="pf-title"
                                value={data.title}
                                onChange={(e) =>
                                    setData('title', e.target.value)
                                }
                                required
                                className="h-10"
                            />
                            <InputError message={errors.title} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('patients.fileType')}{' '}
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Select
                                    value={data.file_type}
                                    onValueChange={(val) =>
                                        setData(
                                            'file_type',
                                            val as PatientFile['file_type'],
                                        )
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {FILE_TYPES.map((type) => (
                                            <SelectItem key={type} value={type}>
                                                {typeLabel(type)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.file_type} />
                            </div>

                            <div className="space-y-1.5">
                                <Label className="font-medium">
                                    {t('patients.fileDate')}
                                </Label>
                                <ShamsiDateInput
                                    value={data.date}
                                    onChange={(val) => setData('date', val)}
                                    className="h-10 w-full"
                                />
                                <InputError message={errors.date} />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="pf-file" className="font-medium">
                                {t('patients.file')}{' '}
                                <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="pf-file"
                                type="file"
                                onChange={(e) =>
                                    setData('file', e.target.files?.[0] ?? null)
                                }
                                required
                                className="h-10 pt-2"
                            />
                            <p className="text-xs text-muted-foreground">
                                {t('patients.fileHint')}
                            </p>
                            <InputError message={errors.file} />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="pf-description"
                                className="font-medium"
                            >
                                {t('patients.description')}
                            </Label>
                            <Textarea
                                id="pf-description"
                                value={data.description}
                                onChange={(e) =>
                                    setData('description', e.target.value)
                                }
                                rows={2}
                            />
                            <InputError message={errors.description} />
                        </div>

                        <DialogFooter className="gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={form.processing}
                                className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                            >
                                {t('common.save')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <Dialog
                open={!!deleting}
                onOpenChange={(o) => !o && setDeleting(null)}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                            <AlertTriangle className="size-6 text-red-600 dark:text-red-400" />
                        </div>
                        <DialogTitle className="text-center">
                            {t('patients.deleteFileTitle')}
                        </DialogTitle>
                        <DialogDescription className="text-center">
                            {t('patients.deleteFileConfirm')}
                            {deleting && (
                                <span className="mt-2 block font-semibold text-foreground">
                                    {deleting.title}
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 pt-4 sm:justify-center">
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                            disabled={deleteProcessing}
                        >
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                            disabled={deleteProcessing}
                            className="bg-red-600 shadow-sm hover:bg-red-700"
                        >
                            {t('common.delete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
