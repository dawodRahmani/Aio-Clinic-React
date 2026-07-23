import { Check, Copy, Edit, ImageIcon, Star, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/use-permissions';
import type { PrescriptionTemplate } from '@/modules/prescriptions/types';

interface TemplateCardProps {
    template: PrescriptionTemplate;
    isEditing: boolean;
    onEdit: (template: PrescriptionTemplate) => void;
    onDuplicate: (template: PrescriptionTemplate) => void;
    onSetDefault: (template: PrescriptionTemplate) => void;
    onDelete: (template: PrescriptionTemplate) => void;
}

/** Template gallery card: label, badges, mini accent/logo preview + actions. */
export function TemplateCard({
    template,
    isEditing,
    onEdit,
    onDuplicate,
    onSetDefault,
    onDelete,
}: TemplateCardProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();
    const canManage = can('prescription_templates.manage');

    const headerStatus = template.show_default_header
        ? t('templates.defaultHeader')
        : template.header_image_url
          ? t('templates.imageHeader')
          : t('templates.noHeader');
    const footerStatus = template.show_default_footer
        ? t('templates.defaultFooter')
        : template.footer_image_url
          ? t('templates.imageFooter')
          : t('templates.noFooter');

    return (
        <div
            className={`rounded-xl border-2 bg-card p-4 shadow-sm transition ${
                template.is_default
                    ? 'border-emerald-500'
                    : isEditing
                      ? 'border-blue-500'
                      : 'border-border/50'
            }`}
        >
            <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate font-bold">{template.label}</h3>
                        {template.is_default && (
                            <Badge className="border-transparent bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                {t('templates.default')}
                            </Badge>
                        )}
                        <Badge
                            variant="outline"
                            className="text-xs font-semibold"
                        >
                            {template.paper_size}
                        </Badge>
                    </div>
                    <p
                        className="mt-1 truncate text-xs text-muted-foreground"
                        dir="ltr"
                    >
                        {template.key}
                    </p>
                </div>
            </div>

            {/* Mini preview */}
            <div className="space-y-1 rounded-lg border border-border/40 bg-muted/30 p-2 text-xs">
                <div className="flex items-center gap-1.5">
                    <span
                        className="size-3.5 rounded"
                        style={{ background: template.accent_color }}
                    />
                    <span
                        className="size-3.5 rounded"
                        style={{ background: template.accent_light }}
                    />
                    {template.logo_url && (
                        <img
                            src={template.logo_url}
                            alt=""
                            className="ms-1 size-5 rounded object-contain"
                        />
                    )}
                    <span className="ms-1 text-muted-foreground">
                        {t('templates.logoPosition')}:{' '}
                        {t(`templates.logoPos.${template.logo_position}`)}
                    </span>
                </div>
                <div className="flex items-center gap-1 truncate text-muted-foreground">
                    {template.show_default_header ? (
                        <Check className="size-3 shrink-0 text-emerald-600" />
                    ) : template.header_image_url ? (
                        <ImageIcon className="size-3 shrink-0" />
                    ) : (
                        <X className="size-3 shrink-0 text-red-400" />
                    )}
                    <span className="truncate">{headerStatus}</span>
                    <span className="px-1">·</span>
                    {template.show_default_footer ? (
                        <Check className="size-3 shrink-0 text-emerald-600" />
                    ) : template.footer_image_url ? (
                        <ImageIcon className="size-3 shrink-0" />
                    ) : (
                        <X className="size-3 shrink-0 text-red-400" />
                    )}
                    <span className="truncate">{footerStatus}</span>
                </div>
            </div>

            {canManage && (
                <div className="mt-3 flex flex-wrap items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(template)}
                        className="h-8 px-2 text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20"
                    >
                        <Edit className="me-1 size-4" />
                        {t('common.edit')}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDuplicate(template)}
                        className="h-8 px-2 text-purple-600 hover:bg-purple-50 hover:text-purple-700 dark:hover:bg-purple-900/20"
                    >
                        <Copy className="me-1 size-4" />
                        {t('templates.duplicate')}
                    </Button>
                    {!template.is_default && (
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onSetDefault(template)}
                                className="h-8 px-2 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20"
                            >
                                <Star className="me-1 size-4" />
                                {t('templates.setDefault')}
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onDelete(template)}
                                className="h-8 px-2 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20"
                            >
                                <Trash2 className="me-1 size-4" />
                                {t('common.delete')}
                            </Button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
