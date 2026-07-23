export type Permission = {
    id: number;
    name: string;
    group: string;
};

export type RoleData = {
    id: number;
    name: string;
    permissions: Permission[];
    users_count: number;
    created_at: string;
    updated_at: string;
};

export type RoleFormData = {
    name: string;
    permissions: number[];
};

/**
 * Server-grouped permission (DCMIS RolePermissions parity):
 * `action` is the part of the name after the section prefix
 * (may itself contain dots, e.g. "patient.files.view" → "files.view").
 */
export type GroupedPermission = {
    id: number;
    name: string;
    action: string;
};

export type GroupedPermissionSection = {
    section: string;
    permissions: GroupedPermission[];
};
