import { ImageIcon, Trash2, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface ImageUploadFieldProps {
    label: string;
    /** Currently displayed image (object URL for new picks, stored URL otherwise). */
    displayUrl: string | null;
    onFileChange: (file: File) => void;
    onRemove: () => void;
    error?: string;
    /** Wide preview (header/footer banners) instead of a small square thumb. */
    wide?: boolean;
}

/** Designer image slot: preview thumb + upload + remove. */
export function ImageUploadField({
    label,
    displayUrl,
    onFileChange,
    onRemove,
    error,
    wide = false,
}: ImageUploadFieldProps) {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];

        if (file) {
            onFileChange(file);
        }

        e.target.value = '';
    };

    return (
        <div className="space-y-1.5">
            <Label className="font-medium">{label}</Label>

            <div className={wide ? 'space-y-2' : 'flex items-center gap-3'}>
                <div
                    className={`flex items-center justify-center overflow-hidden rounded-lg border border-border/60 bg-muted/30 ${
                        wide ? 'max-h-32 min-h-16 w-full' : 'size-16 shrink-0'
                    }`}
                >
                    {displayUrl ? (
                        <img
                            src={displayUrl}
                            alt={label}
                            className={
                                wide
                                    ? 'max-h-32 w-full object-contain'
                                    : 'size-full object-contain'
                            }
                        />
                    ) : (
                        <ImageIcon className="size-6 text-muted-foreground/40" />
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => inputRef.current?.click()}
                    >
                        <Upload className="me-2 size-4" />
                        {t('templates.uploadImage')}
                    </Button>
                    {displayUrl && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={onRemove}
                            className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                        >
                            <Trash2 className="me-2 size-4" />
                            {t('templates.removeImage')}
                        </Button>
                    )}
                </div>

                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleChange}
                    className="sr-only"
                />
            </div>

            <InputError message={error} />
        </div>
    );
}
