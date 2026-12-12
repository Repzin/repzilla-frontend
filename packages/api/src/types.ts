import type { components } from './schema';

// ---------- DTO and request aliases from generated schema ----------

export type MeDto = components['schemas']['MeDto'];
export type MeTenantDto = components['schemas']['MeTenantDto'];
export type MeGymDto = components['schemas']['MeGymDto'];
export type MePendingInvitationDto = components['schemas']['MePendingInvitationDto'];
export type OnboardingApplicationDto = components['schemas']['OnboardingApplicationDto'];
export type TenantCodeAvailabilityDto = components['schemas']['TenantCodeAvailabilityDto'];
export type SubmitApplicationResponse = components['schemas']['SubmitApplicationResponse'];

export type PlatformMeDto = components['schemas']['PlatformMeDto'];
export type PlatformOperatorSummaryDto = components['schemas']['PlatformOperatorSummaryDto'];
export type PendingOperatorInvitationDto = components['schemas']['PendingOperatorInvitationDto'];

export type TenantProfileDto = components['schemas']['TenantProfileDto'];
export type GymDto = components['schemas']['GymDto'];
export type EmployeeListItemDto = components['schemas']['EmployeeListItemDto'];
export type EmployeeAssignmentDto = components['schemas']['EmployeeAssignmentDto'];
export type EmployeeAssignmentInput = components['schemas']['EmployeeAssignmentInput'];
export type InviteEmployeeResponse = components['schemas']['InviteEmployeeResponse'];

export type PlatformTenantListItemDto = components['schemas']['PlatformTenantListItemDto'];
export type TenantStatusCountsDto = components['schemas']['TenantStatusCountsDto'];
export type PlatformTenantDetailDto = components['schemas']['PlatformTenantDetailDto'];
export type PlatformTenantOwnerDto = components['schemas']['PlatformTenantOwnerDto'];
export type PlatformTenantGymDto = components['schemas']['PlatformTenantGymDto'];
export type PlatformAuditEventDto = components['schemas']['PlatformAuditEventDto'];
export type PlatformOperatorListItemDto = components['schemas']['PlatformOperatorListItemDto'];
export type InviteOperatorResponse = components['schemas']['InviteOperatorResponse'];
export type CreatePlatformTenantResponse = components['schemas']['CreatePlatformTenantResponse'];
export type TenantLifecycleResponse = components['schemas']['TenantLifecycleResponse'];

export type ProblemDetails = components['schemas']['ProblemDetails'];
export type SystemStatusResponse = components['schemas']['SystemStatusResponse'];

export type Paged<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type PagedEmployees = components['schemas']['PagedResultOfEmployeeListItemDto'];
export type PagedPlatformTenants = components['schemas']['PagedResultOfPlatformTenantListItemDto'];
export type PagedPlatformOperators =
  components['schemas']['PagedResultOfPlatformOperatorListItemDto'];

export type SubmitApplicationRequest = components['schemas']['SubmitApplicationRequest'];
export type UpdateTenantRequest = components['schemas']['UpdateTenantRequest'];
export type CreateGymRequest = components['schemas']['CreateGymRequest'];
export type UpdateGymRequest = components['schemas']['UpdateGymRequest'];
export type GymVersionRequest = components['schemas']['GymVersionRequest'];
export type InviteEmployeeRequest = components['schemas']['InviteEmployeeRequest'];
export type UpdateEmployeeAccessRequest = components['schemas']['UpdateEmployeeAccessRequest'];
export type EmployeeVersionRequest = components['schemas']['EmployeeVersionRequest'];
export type CreatePlatformTenantRequest = components['schemas']['CreatePlatformTenantRequest'];
export type EditProvisioningTenantRequest = components['schemas']['EditProvisioningTenantRequest'];
export type TenantLifecycleRequest = components['schemas']['TenantLifecycleRequest'];
export type TenantLifecycleReasonRequest = components['schemas']['TenantLifecycleReasonRequest'];
export type InviteOperatorRequest = components['schemas']['InviteOperatorRequest'];
export type OperatorVersionRequest = components['schemas']['OperatorVersionRequest'];

// ---------- Wire status / enum unions with unknown fallback ----------

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
export const TENANT_STATUSES = ['provisioning', 'active', 'suspended', 'rejected'] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number] | 'unknown';
export const asTenantStatus = (s: string): TenantStatus =>
  (TENANT_STATUSES as readonly string[]).includes(s) ? (s as TenantStatus) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
export const TENANT_ORIGINS = ['self_signup', 'platform'] as const;
export type TenantOrigin = (typeof TENANT_ORIGINS)[number] | 'unknown';
export const asTenantOrigin = (s: string): TenantOrigin =>
  (TENANT_ORIGINS as readonly string[]).includes(s) ? (s as TenantOrigin) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
export const GYM_STATUSES = ['active', 'inactive'] as const;
export type GymStatus = (typeof GYM_STATUSES)[number] | 'unknown';
export const asGymStatus = (s: string): GymStatus =>
  (GYM_STATUSES as readonly string[]).includes(s) ? (s as GymStatus) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
export const GYM_ROLES = ['manager', 'receptionist'] as const;
export type GymRole = (typeof GYM_ROLES)[number] | 'unknown';
export const asGymRole = (s: string): GymRole =>
  (GYM_ROLES as readonly string[]).includes(s) ? (s as GymRole) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
// Includes derived 'expired' reported by EmployeeMapping.ToDto and accepted as a list filter.
export const EMPLOYEE_STATUSES = ['invited', 'expired', 'active', 'disabled', 'revoked'] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number] | 'unknown';
export const asEmployeeStatus = (s: string): EmployeeStatus =>
  (EMPLOYEE_STATUSES as readonly string[]).includes(s) ? (s as EmployeeStatus) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
// Includes derived 'expired' reported by ListOperatorsQuery and accepted as a list filter.
export const OPERATOR_STATUSES = ['invited', 'expired', 'active', 'disabled', 'revoked'] as const;
export type OperatorStatus = (typeof OPERATOR_STATUSES)[number] | 'unknown';
export const asOperatorStatus = (s: string): OperatorStatus =>
  (OPERATOR_STATUSES as readonly string[]).includes(s) ? (s as OperatorStatus) : 'unknown';

// Mirror of Repzilla/src/Repzin.Application/Common/Results/EnumFormatting.cs — TODO(B-24)
export const AUDIT_ACTOR_KINDS = ['employee', 'platform_operator', 'system'] as const;
export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number] | 'unknown';
export const asAuditActorKind = (s: string): AuditActorKind =>
  (AUDIT_ACTOR_KINDS as readonly string[]).includes(s) ? (s as AuditActorKind) : 'unknown';
