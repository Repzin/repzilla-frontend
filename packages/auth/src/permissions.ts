import type { MeTenant } from '@repzin/api';

/** Every key under Authorization:RolePermissions in Repzilla/src/Repzin.Api/appsettings.json. */
export type Permission =
  | 'tenant.settings.manage'
  | 'gyms.manage'
  | 'staff.manage'
  | 'packages.manage'
  | 'reminders.manage'
  | 'terminals.manage'
  | 'members.read'
  | 'members.create'
  | 'members.update'
  | 'registrations.approve'
  | 'registrations.manage'
  | 'subscriptions.sell'
  | 'payments.collect'
  | 'payments.read'
  | 'attendance.read'
  | 'messages.read'
  | 'messages.resend'
  | 'reports.attendance'
  | 'reports.financial'
  | 'audit.read';

// Mirror of Authorization:RolePermissions (Manager, Receptionist) in
// Repzilla/src/Repzin.Api/appsettings.json. TODO(B-01): the API should expose these.
export const ROLE_PERMISSIONS: Readonly<Record<string, readonly Permission[]>> = {
  manager: [
    'members.read',
    'members.create',
    'members.update',
    'registrations.approve',
    'registrations.manage',
    'subscriptions.sell',
    'payments.collect',
    'payments.read',
    'attendance.read',
    'messages.read',
    'messages.resend',
    'reports.attendance',
    'reports.financial',
    'audit.read',
  ],
  receptionist: [
    'members.read',
    'members.create',
    'members.update',
    'subscriptions.sell',
    'payments.collect',
    'payments.read',
    'attendance.read',
    'messages.read',
    'messages.resend',
    'reports.attendance',
  ],
};

const ACTIVE = (tenant: MeTenant) => tenant.employeeStatus === 'active';

/** Owner, or the tenant-wide permission list from /me. Unknown roles and statuses grant nothing. */
export function can(tenant: MeTenant, permission: Permission): boolean {
  if (!ACTIVE(tenant)) return false;
  return tenant.isOwner || tenant.permissions.includes(permission);
}

/** Owner, or the role this person holds in that branch grants the permission. */
export function canInGym(tenant: MeTenant, gymId: string, permission: Permission): boolean {
  if (!ACTIVE(tenant)) return false;
  if (tenant.isOwner) return true;
  const role = tenant.gyms.find((g) => g.gymId === gymId)?.role;
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
