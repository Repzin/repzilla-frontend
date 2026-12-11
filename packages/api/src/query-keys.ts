export type PageArgs = { page: number; pageSize: number };
/** `q` is already trimmed and at most 100 characters (`searchText` in @repzin/lib). It is search text, not an id, so it IS allowed in a list key. */
export type TenantListFilter = PageArgs & { status?: string | undefined; q?: string | undefined };
export type OperatorListFilter = PageArgs & { status?: string | undefined; q?: string | undefined };
export type EmployeeListFilter = PageArgs & {
  status?: string | undefined;
  q?: string | undefined;
  gymId?: string | undefined;
};

export const qk = {
  me: () => ['me'] as const,
  platformMe: () => ['platform', 'me'] as const,
  onboardingStatus: () => ['onboarding', 'status'] as const,
  codeAvailabilityAll: () => ['onboarding', 'code'] as const,
  codeAvailability: (code: string) => ['onboarding', 'code', code] as const,
  tenant: (tenantId: string) => ['tenant', tenantId] as const,
  gyms: (tenantId: string) => ['tenant', tenantId, 'gyms'] as const,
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
