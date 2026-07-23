import { useForm } from '@inertiajs/react';
import { MessageSquarePlus, StickyNote } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { usePermissions } from '@/hooks/use-permissions';
import { formatShamsiDate } from '@/lib/date';
import type { TreatmentNote } from '../../types';

interface TreatmentNotesProps {
    planId: number;
    notes: TreatmentNote[];
}

/** Time (HH:mm) portion of an ISO timestamp, in Latin digits. */
function formatTime(iso: string): string {
    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');

    return `${hh}:${mm}`;
}

/**
 * Progress notes for a multi-day treatment: the doctor adds a timestamped note
 * each visit, shown newest-first as a timeline. Adding is gated by
 * `treatment_plan.edit`; the list is always visible.
 */
export function TreatmentNotes({ planId, notes }: TreatmentNotesProps) {
    const { t } = useTranslation();
    const { can } = usePermissions();

    const form = useForm({ note: '' });
    const canAdd = can('treatment_plan.edit');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!form.data.note.trim()) {
            return;
        }

        form.post(`/treatment-plans/${planId}/notes`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('note');
                toast.success(t('treatment.note_added'));
            },
        });
    };

    return (
        <div className="rounded-2xl border border-border/60 bg-card p-4 shadow-sm md:p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                <StickyNote className="size-5 text-amber-500" />
                {t('treatment.progress_notes')}
            </h3>

            {canAdd && (
                <form onSubmit={submit} className="mb-5 space-y-2">
                    <Textarea
                        value={form.data.note}
                        onChange={(e) => form.setData('note', e.target.value)}
                        rows={3}
                        placeholder={t('treatment.add_note_placeholder')}
                    />
                    <InputError message={form.errors.note} />
                    <div className="flex justify-end">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing || !form.data.note.trim()}
                            className="bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                        >
                            <MessageSquarePlus className="me-1.5 size-4" />
                            {t('treatment.add_note')}
                        </Button>
                    </div>
                </form>
            )}

            {notes.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    {t('treatment.no_notes')}
                </p>
            ) : (
                <ul className="space-y-4 border-s border-border/60 ps-4">
                    {notes.map((note) => (
                        <li key={note.id} className="relative">
                            <span className="absolute -start-[21px] top-1.5 size-2.5 rounded-full border-2 border-card bg-blue-500" />
                            <p className="text-sm whitespace-pre-wrap">
                                {note.note}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                                {note.author_name && (
                                    <span className="font-medium">
                                        {note.author_name}
                                    </span>
                                )}
                                <span dir="ltr">
                                    {formatShamsiDate(note.created_at)}{' '}
                                    {formatTime(note.created_at)}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default TreatmentNotes;
