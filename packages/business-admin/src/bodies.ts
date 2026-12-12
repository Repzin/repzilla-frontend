import { e164ToLkLocal, lkLocalToE164, parseMoneyInput } from '@repzin/lib';
import type {
  CreateGymRequest,
  EmployeeAssignmentDto,
  EmployeeAssignmentInput,
  GymDto,
  InviteEmployeeRequest,
  TenantProfileDto,
  UpdateEmployeeAccessRequest,
  UpdateGymRequest,
  UpdateTenantRequest,
} from '@repzin/api';

// Every builder sends EVERY key of its request type (`null` for empty optionals, E.164 phones, a
// numeric fee). The return types make a missing key a compile error.

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());
const phoneOrNull = (v: string) => (v.trim() === '' ? null : lkLocalToE164(v));

// ---------- settings ----------

export interface SettingsFormValues {
  name: string;
  contactEmail: string;
  contactPhone: string;
  registrationFeeAmount: string;
}

export function profileToForm(p: TenantProfileDto): SettingsFormValues {
  return {
    name: p.name,
    contactEmail: p.contactEmail ?? '',
    contactPhone: p.contactPhone ? e164ToLkLocal(p.contactPhone) : '',
    registrationFeeAmount: p.registrationFeeAmount.toFixed(2),
  };
}

export function toTenantPatchBody(v: SettingsFormValues, version: number): UpdateTenantRequest {
  const fee = parseMoneyInput(v.registrationFeeAmount);
  if (fee === null) throw new Error('Invalid registration fee');
  return {
    expectedVersion: version,
    name: v.name.trim(),
    contactEmail: orNull(v.contactEmail),
    contactPhone: phoneOrNull(v.contactPhone),
    registrationFeeAmount: fee,
  };
}

// ---------- branches ----------

export interface GymFormValues {
  gymCode: string;
  gymName: string;
  address: string;
  phoneNumber: string;
}

export const EMPTY_GYM: GymFormValues = { gymCode: '', gymName: '', address: '', phoneNumber: '' };

export function gymToForm(g: GymDto): GymFormValues {
  return {
    gymCode: g.gymCode,
    gymName: g.gymName,
    address: g.address ?? '',
    phoneNumber: g.phoneNumber ? e164ToLkLocal(g.phoneNumber) : '',
  };
}

export function toGymCreateBody(v: GymFormValues): CreateGymRequest {
  return {
    gymCode: v.gymCode.trim(),
    gymName: v.gymName.trim(),
    address: orNull(v.address),
    phoneNumber: phoneOrNull(v.phoneNumber),
  };
}

export function toGymPatchBody(v: GymFormValues, version: number): UpdateGymRequest {
  return {
    expectedVersion: version,
    gymName: v.gymName.trim(),
    address: orNull(v.address),
    phoneNumber: phoneOrNull(v.phoneNumber),
  };
}

// ---------- staff ----------

export type RoleChoice = 'none' | 'manager' | 'receptionist';
/** gymId → the role chosen for that branch. */
export type RoleMap = Readonly<Record<string, RoleChoice>>;

export interface AccessValues {
  isOwner: boolean;
  roles: RoleMap;
}

export interface InviteFormValues extends AccessValues {
  name: string;
  email: string;
  phoneNumber: string;
}

export function assignmentsToRoles(assignments: readonly EmployeeAssignmentDto[]): RoleMap {
  const roles: Record<string, RoleChoice> = {};
  for (const a of assignments) {
    if (a.role === 'manager' || a.role === 'receptionist') roles[a.gymId] = a.role;
  }
  return roles;
}

/** Owners work at every branch, so they have no assignments; everyone else sends what was picked. */
export function toAssignments(v: AccessValues): EmployeeAssignmentInput[] {
  if (v.isOwner) return [];
  return Object.entries(v.roles).flatMap(([gymId, role]) =>
    role === 'none' ? [] : [{ gymId, role }],
  );
}

/** Mirrors `validation.assignments_required`; the server remains the authority. */
export function accessIssue(v: AccessValues): string | null {
  return v.isOwner || toAssignments(v).length > 0
    ? null
    : 'Choose a role at one branch, or make them an owner.';
}

export function toInviteBody(v: InviteFormValues): InviteEmployeeRequest {
  return {
    name: v.name.trim(),
    email: v.email.trim(),
    phoneNumber: phoneOrNull(v.phoneNumber),
    isOwner: v.isOwner,
    gymAssignments: toAssignments(v),
  };
}

export function toAccessBody(v: AccessValues, version: number): UpdateEmployeeAccessRequest {
  return { expectedVersion: version, isOwner: v.isOwner, gymAssignments: toAssignments(v) };
}
