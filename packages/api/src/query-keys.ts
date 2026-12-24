export type PageArgs = { page: number; pageSize: number };
/** `q` is already trimmed and at most 100 characters (`searchText` in @repzin/lib). It is search text, not an id, so it IS allowed in a list key. */
export type TenantListFilter = PageArgs & { status?: string | undefined; q?: string | undefined };
export type OperatorListFilter = PageArgs & { status?: string | undefined; q?: string | undefined };
export type EmployeeListFilter = PageArgs & {
  status?: string | undefined;
  q?: string | undefined;
  gymId?: string | undefined;
};

export type MemberSearch = {
  gymId?: string | undefined;
  search: string;
  status?: string | undefined;
  page: number;
};

export const qk = {
  me: () => ['me'] as const,
  platformMe: () => ['platform', 'me'] as const,
  onboardingStatus: () => ['onboarding', 'status'] as const,
  codeAvailabilityAll: () => ['onboarding', 'code'] as const,
  codeAvailability: (code: string) => ['onboarding', 'code', code] as const,
  tenant: (tenantId: string) => ['tenant', tenantId] as const,
  gyms: (tenantId: string) => ['tenant', tenantId, 'gyms'] as const,
  monthlyPackages: (tenantId: string) => ['tenant', tenantId, 'monthly-packages'] as const,
  paymentsAll: (tenantId: string) => ['tenant', tenantId, 'payments'] as const,
  payments: (
    tenantId: string,
    filters: { gymId?: string | undefined; from: string; through: string; page: number },
  ) => ['tenant', tenantId, 'payments', filters] as const,
  purchaseOffers: (tenantId: string, gymId: string) =>
    ['tenant', tenantId, 'purchase-offers', gymId] as const,
  purchasesAll: (tenantId: string, gymId: string) =>
    ['tenant', tenantId, 'purchases', gymId] as const,
  purchases: (tenantId: string, gymId: string, page: number) =>
    ['tenant', tenantId, 'purchases', gymId, page] as const,
  members: (tenantId: string) => ['tenant', tenantId, 'members'] as const,
  memberJoinBranch: (code: string) => ['member-join', code] as const,
  memberJoinLink: (tenantId: string, gymId: string) =>
    ['tenant', tenantId, 'member-join-link', gymId] as const,
  memberJoinQueue: (tenantId: string, gymId: string) =>
    ['tenant', tenantId, 'member-join-requests', gymId] as const,
  memberJoinRequests: (tenantId: string, gymId: string, page: number) =>
    ['tenant', tenantId, 'member-join-requests', gymId, page] as const,
  memberList: (tenantId: string, filters: MemberSearch) =>
    ['tenant', tenantId, 'members', 'list', filters] as const,
  member: (tenantId: string, memberId: string, gymId?: string) =>
    ['tenant', tenantId, 'members', 'profile', memberId, gymId] as const,
  registrationHistory: (tenantId: string, gymId: string, registrationId: string) =>
    ['tenant', tenantId, 'members', 'history', gymId, registrationId] as const,
  employees: (tenantId: string, f: EmployeeListFilter) =>
    ['tenant', tenantId, 'employees', f] as const,
  employeesAll: (tenantId: string) => ['tenant', tenantId, 'employees'] as const, // prefix, for invalidation
  employee: (tenantId: string, employeeId: string) =>
    ['tenant', tenantId, 'employee', employeeId] as const,
  platformTenants: (f: TenantListFilter) => ['platform', 'tenants', 'list', f] as const,
  platformTenantsAll: () => ['platform', 'tenants', 'list'] as const,
  platformTenantCounts: () => ['platform', 'tenants', 'counts'] as const, // NOT under the list prefix: invalidate it explicitly
  platformTenant: (tenantId: string) => ['platform', 'tenants', 'detail', tenantId] as const,
  operators: (f: OperatorListFilter) => ['platform', 'operators', f] as const,
  operatorsAll: () => ['platform', 'operators'] as const,
};
