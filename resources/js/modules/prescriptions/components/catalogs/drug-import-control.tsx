import { useForm } from '@inertiajs/react';
import { FileUp, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';

/**
 * CSV/XLSX drug import: pick a file, POST it as multipart to
 * /prescription/drugs/import, then toast the flashed importedCount.
 */
export function DrugImportControl() {
    const { t } = useTranslation();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const form = useForm<{ file: File | null }>({ file: null });
    const { data, setData, errors } = form;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setData('file', e.target.files?.[0] ?? null);
        form.clearErrors();
        e.target.value = '';
    };

    const handleImport = () => {
        if (!data.file) {
            fileInputRef.current?.click();

            return;
        }

        form.post('/prescription/drugs/import', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: (page) => {
                const props = page.props as Record<string, unknown>;
                const flash = props.flash as
                    | { importedCount?: number }
                    | undefined;
                const count = flash?.importedCount ?? props.importedCount;

                toast.success(
                    typeof count === 'number'
                        ? t('drugs.importSuccessCount', { count })
                        : t('drugs.importSuccess'),
                );
                form.reset();
            },
        });
    };

    return (
        <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileChange}
                    className="sr-only"
                />
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="max-w-56"
                >
                    <FileUp className="me-2 size-4 shrink-0" />
                    <span className="truncate" dir="ltr">
                        {data.file ? data.file.name : t('drugs.chooseFile')}
                    </span>
                </Button>
                <Button
                    type="button"
                    onClick={handleImport}
                    disabled={form.processing || !data.file}
                    className="bg-amber-500 text-white shadow-sm hover:bg-amber-600"
                >
                    <Upload className="me-2 size-4" />
                    {t('drugs.import')}
                </Button>
            </div>
            <InputError message={errors.file} />
        </div>
    );
}
