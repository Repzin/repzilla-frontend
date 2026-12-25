import type {
  EmployeeListItemDto,
  GymDto,
  MeDto,
  MeTenantDto,
  PlatformOperatorListItemDto,
  PlatformTenantDetailDto,
  PlatformTenantListItemDto,
  ProblemDetails,
} from '@repzin/api';

const BASE_INSTANT = '2026-12-01T08:00:00.000Z';

export function buildMeTenant(overrides?: Partial<MeTenantDto>): MeTenantDto {
  return {
    tenantId: '00000000-0000-4000-8000-000000000001',
    tenantCode: 'test-gym',
    tenantName: 'Test Gym',
    tenantStatus: 'active',
    employeeId: '00000000-0000-4000-8000-000000000002',
    employeeName: 'Test Owner',
    employeeStatus: 'active',
    isOwner: true,
    permissions: ['tenant:read', 'tenant:write'],
    gyms: [
      {
        gymId: '00000000-0000-4000-8000-000000000003',
        gymCode: 'hq',
        gymName: 'Main Branch',
        gymStatus: 'active',
        role: null,
      },
    ],
    ...overrides,
  };
}

export function buildMe(overrides?: Partial<MeDto>): MeDto {
  return {
    workosUserId: 'user_test_01',
    email: 'owner@example.com',
    emailVerified: true,
    pendingInvitations: [],
    application: null,
    tenants: [buildMeTenant()],
    ...overrides,
  };
}

export function buildGym(overrides?: Partial<GymDto>): GymDto {
  return {
    id: '00000000-0000-4000-8000-000000000003',
    gymCode: 'hq',
    gymName: 'Main Branch',
    address: '100 Test Road, Kandy',
    phoneNumber: '+94770000001',
    status: 'active',
    version: 1,
    ...overrides,
  };
}

export function buildEmployee(overrides?: Partial<EmployeeListItemDto>): EmployeeListItemDto {
  return {
    id: '00000000-0000-4000-8000-000000000004',
    name: 'Test Staff',
    email: 'staff@example.com',
    phoneNumber: '+94770000002',
    status: 'active',
    isOwner: false,
    assignments: [
      {
        gymId: '00000000-0000-4000-8000-000000000003',
        gymCode: 'hq',
        gymName: 'Main Branch',
        role: 'manager',
      },
    ],
    invitationExpiresAt: null,
    version: 1,
    ...overrides,
  };
}

export function buildPlatformTenantListItem(
  overrides?: Partial<PlatformTenantListItemDto>,
): PlatformTenantListItemDto {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    tenantCode: 'test-gym',
    name: 'Test Gym',
    status: 'provisioning',
    origin: 'self_signup',
    submittedAt: BASE_INSTANT,
    ownerName: 'Test Owner',
    ownerEmail: 'owner@example.com',
    version: 1,
    updatedAt: BASE_INSTANT,
    ownerStatus: 'active',
    readyToActivate: true,
    ...overrides,
  };
}

export function buildPlatformTenantDetail(
  overrides?: Partial<PlatformTenantDetailDto>,
): PlatformTenantDetailDto {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    tenantCode: 'test-gym',
    name: 'Test Gym',
    contactEmail: 'owner@example.com',
    contactPhone: '+94770000001',
    registrationFeeAmount: 2500,
    status: 'provisioning',
    statusReason: null,
    origin: 'self_signup',
    createdByWorkosUserId: 'user_test_01',
    submittedAt: BASE_INSTANT,
    activatedAt: null,
    activatedByOperatorId: null,
    createdAt: BASE_INSTANT,
    updatedAt: BASE_INSTANT,
    version: 1,
    owners: [
      {
        id: '00000000-0000-4000-8000-000000000002',
        name: 'Test Owner',
        email: 'owner@example.com',
        phoneNumber: '+94770000001',
        status: 'active',
        workosUserId: 'user_test_01',
        invitationExpiresAt: null,
      },
    ],
    gyms: [
      {
        id: '00000000-0000-4000-8000-000000000003',
        gymCode: 'hq',
        gymName: 'Main Branch',
        reverseRelays: [],
        terminals: [],
        address: '100 Test Road, Kandy',
        phoneNumber: '+94770000001',
        status: 'active',
        version: 1,
      },
    ],
    recentAuditEvents: [],
    ...overrides,
  };
}

export function buildOperator(
  overrides?: Partial<PlatformOperatorListItemDto>,
): PlatformOperatorListItemDto {
  return {
    id: '00000000-0000-4000-8000-000000000010',
    name: 'Test Operator',
    email: 'operator@example.com',
    status: 'active',
    invitationExpiresAt: null,
    version: 1,
    ...overrides,
  };
}

export function buildProblem(
  code: string,
  status: number,
  extra?: Partial<ProblemDetails>,
): ProblemDetails {
  return {
    type: 'about:blank',
    title: 'Request failed',
    status,
    detail: 'Mock problem detail.',
    code,
    traceId: 'trace-test-001',
    ...extra,
  };
}
