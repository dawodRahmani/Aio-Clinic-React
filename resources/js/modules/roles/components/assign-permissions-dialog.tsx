import { Search } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Spinner } from '@/components/ui/spinner';
import type { RoleData, Permission, GroupedPermissionSection } from '../types';

interface AssignPermissionsDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (permissionIds: number[]) => void;
    role: RoleData | null;
    allPermissions: Permission[];
    /**
     * Server-grouped permissions (DCMIS RolePermissions parity). When
     * provided, sections render from it; otherwise sections are derived
     * client-side from `allPermissions` (legacy behavior).
     */
    groupedPermissions?: GroupedPermissionSection[];
    processing?: boolean;
}

export function AssignPermissionsDialog({
    open,
    onClose,
    onSubmit,
    role,
    allPermissions,
    groupedPermissions,
    processing = false,
}: AssignPermissionsDialogProps) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState<number[]>([]);
    const [search, setSearch] = useState('');
    const [sync, setSync] = useState({ open, id: role?.id ?? null });

    // Load the role's permissions when the dialog opens or the role changes.
    if (sync.open !== open || sync.id !== (role?.id ?? null)) {
        setSync({ open, id: role?.id ?? null });
        setSelected(role ? role.permissions.map((p) => p.id) : []);
        setSearch('');
    }

    // Sections: prefer the server-grouped shape, fall back to grouping
    // allPermissions by their "group" prefix (keeps old callers working).
    const sections = useMemo<GroupedPermissionSection[]>(() => {
        if (groupedPermissions && groupedPermissions.length > 0) {
            return groupedPermissions;
        }

        const bySection: Record<string, GroupedPermissionSection> = {};

        for (const perm of allPermissions) {
            const section = perm.group || 'other';

            if (!bySection[section]) {
                bySection[section] = { section, permissions: [] };
            }

            bySection[section].permissions.push({
                id: perm.id,
                name: perm.name,
                action: perm.name.startsWith(`${section}.`)
                    ? perm.name.slice(section.length + 1)
                    : perm.name,
            });
        }

        return Object.values(bySection);
    }, [groupedPermissions, allPermissions]);

    // Search filters within sections; empty sections are hidden.
    const visibleSections = useMemo(() => {
        if (!search) {
return sections;
}

        const q = search.toLowerCase();

        return sections
            .map((s) => ({
                ...s,
                permissions: s.permissions.filter(
                    (p) =>
                        p.name.toLowerCase().includes(q) ||
                        s.section.toLowerCase().includes(q),
                ),
            }))
            .filter((s) => s.permissions.length > 0);
    }, [sections, search]);

    const totalCount = useMemo(
        () => sections.reduce((sum, s) => sum + s.permissions.length, 0),
        [sections],
    );

    const togglePermission = (id: number) => {
        setSelected((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    const toggleSection = (section: GroupedPermissionSection) => {
        const ids = section.permissions.map((p) => p.id);
        const allSelected = ids.every((id) => selected.includes(id));

        if (allSelected) {
            setSelected((prev) => prev.filter((id) => !ids.includes(id)));
        } else {
            setSelected((prev) => [...new Set([...prev, ...ids])]);
        }
    };

    const selectAll = () =>
        setSelected(sections.flatMap((s) => s.permissions.map((p) => p.id)));
    const deselectAll = () => setSelected([]);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[640px] max-h-[85vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>{t('roles.assignPermissions')}</DialogTitle>
                    <DialogDescription>
                        {role && (
                            <span className="inline-flex items-center gap-2">
                                {t(`users.${role.name}`, role.name)}
                                <Badge variant="outline" className="text-purple-600 border-purple-300">
                                    {selected.length} / {totalCount}
                                </Badge>
                            </span>
                        )}
                    </DialogDescription>
                </DialogHeader>

                {/* Search & bulk actions */}
                <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                            placeholder={t('permissions.searchPlaceholder')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="ps-10 h-9"
                        />
                    </div>
                    <Button variant="outline" size="sm" onClick={selectAll} className="text-xs">
                        {t('roles.selectAll')}
                    </Button>
                    <Button variant="outline" size="sm" onClick={deselectAll} className="text-xs">
                        {t('roles.deselectAll')}
                    </Button>
                </div>

                {/* Permission sections */}
                <div className="flex-1 overflow-y-auto space-y-3 py-2 max-h-[420px]">
                    {visibleSections.map((section) => {
                        const selectedInSection = section.permissions.filter(
                            (p) => selected.includes(p.id),
                        ).length;
                        const allSectionSelected =
                            selectedInSection === section.permissions.length;

                        return (
                            <div
                                key={section.section}
                                className="rounded-lg border border-border/60 overflow-hidden"
                            >
                                {/* Section header */}
                                <div className="flex items-center gap-2 bg-muted/40 px-3 py-2 border-b border-border/60">
                                    <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">
                                        {t(
                                            `permissions.groups.${section.section}`,
                                            section.section,
                                        )}
                                    </span>
                                    <Badge variant="outline" className="text-xs">
                                        {selectedInSection}/{section.permissions.length}
                                    </Badge>
                                    <label className="ms-auto flex cursor-pointer items-center gap-2">
                                        <Checkbox
                                            checked={allSectionSelected}
                                            onCheckedChange={() => toggleSection(section)}
                                            className="border-purple-400 data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600"
                                        />
                                        <span className="text-xs text-muted-foreground">
                                            {t('roles.selectAll')}
                                        </span>
                                    </label>
                                </div>

                                {/* Section permissions */}
                                <div className="grid grid-cols-2 gap-2 p-3">
                                    {section.permissions.map((perm) => (
                                        <div key={perm.id} className="flex items-start gap-2">
                                            <Checkbox
                                                id={`perm-${perm.id}`}
                                                checked={selected.includes(perm.id)}
                                                onCheckedChange={() => togglePermission(perm.id)}
                                                className="mt-0.5 border-emerald-400 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                                            />
                                            <Label
                                                htmlFor={`perm-${perm.id}`}
                                                className="flex cursor-pointer flex-col items-start gap-0.5"
                                            >
                                                <span className="text-sm">
                                                    {perm.action}
                                                </span>
                                                <span
                                                    className="text-xs text-muted-foreground"
                                                    dir="ltr"
                                                >
                                                    {perm.name}
                                                </span>
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <DialogFooter className="gap-2 pt-2">
                    <Button variant="outline" onClick={onClose} disabled={processing}>
                        {t('common.cancel')}
                    </Button>
                    <Button
                        onClick={() => onSubmit(selected)}
                        disabled={processing}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                        {processing && <Spinner className="me-2" />}
                        {t('common.save')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
