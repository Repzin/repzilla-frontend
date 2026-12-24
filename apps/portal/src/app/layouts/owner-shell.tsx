import {
  Building2,
  ContactRound,
  Home,
  Package,
  CreditCard,
  PanelLeft,
  Settings,
  Users,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { can, endSession, useAuth, usePortalSession } from '@repzin/auth';
import {
  AccountMenu,
  AppHeader,
  BackLink,
  Dock,
  DockItem,
  IconButton,
  Select,
  Sidebar,
  SidebarItem,
  Wordmark,
} from '@repzin/ui';
import { useCurrentTenant } from '../guards/tenant-context';
import { parentPath } from '../parent-path';
import { useShellStore } from '../stores/shell.store';
import { useBranchScope } from '../guards/branch-scope';
import { usePendingMemberJoinCount } from '@repzin/api';
import {
  PendingRequestsContext,
  useRegistrationBranch,
} from '../../features/members/use-registration-branch';
import { BranchSelector } from './branch-selector';

function roleLabel(isOwner: boolean, roles: readonly (string | null)[]): string {
  if (isOwner) return 'Owner';
  if (roles.includes('manager')) return 'Manager';
  if (roles.includes('receptionist')) return 'Receptionist';
  return 'Staff';
}

export function OwnerShell() {
  const tenant = useCurrentTenant();
  const { branch, branches, search: branchSearch } = useBranchScope();
  const { eligible, selected } = useRegistrationBranch();
  const canReadMembers = can(tenant, 'members.read');
  const pendingRequests = usePendingMemberJoinCount(
    tenant.tenantId,
    canReadMembers && tenant.tenantStatus === 'active'
      ? (selected ? [selected] : eligible).map((gym) => gym.gymId)
      : [],
  );
  const session = usePortalSession();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const collapsed = useShellStore((s) => s.sidebarCollapsed);
  const setCollapsed = useShellStore((s) => s.setSidebarCollapsed);

  const base = `/b/${tenant.tenantCode}`;
  const items = [
    { to: base, label: 'Home', icon: <Home />, end: true, show: true },
    {
      to: `${base}/members`,
      label: 'Members',
      icon: <ContactRound />,
      end: false,
      show: canReadMembers,
      count: pendingRequests || undefined,
      accessibleName: pendingRequests
        ? `Members, ${pendingRequests} pending registration ${pendingRequests === 1 ? 'request' : 'requests'}`
        : undefined,
    },
    {
      to: `${base}/branches`,
      label: 'Branches',
      icon: <Building2 />,
      end: false,
      show: can(tenant, 'gyms.manage'),
    },
    {
      to: `${base}/staff`,
      label: 'Staff',
      icon: <Users />,
      end: false,
      show: can(tenant, 'staff.manage'),
    },
    {
      to: `${base}/payments`,
      label: 'Payments',
      icon: <CreditCard />,
      end: false,
      show: can(tenant, 'payments.read'),
    },
    {
      to: `${base}/packages`,
      label: 'Packages',
      icon: <Package />,
      end: false,
      show: can(tenant, 'packages.manage'),
    },
    {
      to: `${base}/settings`,
      label: 'Settings',
      icon: <Settings />,
      end: false,
      show: can(tenant, 'tenant.settings.manage'),
    },
  ].filter((i) => i.show);
  const section = pathname.slice(base.length).replace(/\/$/, '');
  const showBranch =
    section === '' ||
    section === '/members' ||
    (!tenant.isOwner &&
      ((section.startsWith('/members/') && !branch) ||
        (branches.length > 1 &&
          ['/members/new', '/members/requests', '/payments'].includes(section))));
  const back = parentPath(pathname);
  const isActive = (to: string, end: boolean) => (end ? pathname === to : pathname.startsWith(to));
  const tenants =
    session.kind === 'member'
      ? session.me.tenants.filter((t) => t.employeeStatus === 'active')
      : [];
  const personName = tenant.employeeName || user?.firstName || user?.email || 'Account';

  return (
    <div className="rz-workspace flex min-h-dvh bg-canvas text-ink">
      <Sidebar
        label="Main"
        className={collapsed ? 'hidden' : 'hidden md:flex'}
        header={<Wordmark />}
      >
        {items.map((item) => (
          <SidebarItem
            key={item.to}
            label={item.label}
            count={item.count}
            icon={item.icon}
            active={isActive(item.to, item.end)}
            link={
              <NavLink
                aria-label={item.accessibleName}
                to={item.to + branchSearch}
                end={item.end}
              />
            }
          />
        ))}
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center rz-glass rz-glass-header gap-3 px-4 py-3 md:sticky md:top-0 md:z-30 md:px-8">
          <IconButton
            label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
            className="size-9 max-md:hidden [&_svg]:size-[18px]"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </IconButton>
          <AppHeader
            className="min-w-0 flex-1"
            name={tenant.tenantName}
            role={roleLabel(
              tenant.isOwner,
              tenant.gyms.map((g) => g.role),
            )}
            roleKind={tenant.isOwner ? 'brand' : 'role'}
            actions={
              <>
                {tenants.length > 1 ? (
                  <Select
                    label="Business"
                    hideLabel
                    value={tenant.tenantCode}
                    onChange={(e) => void navigate(`/b/${e.currentTarget.value}`)}
                  >
                    {tenants.map((t) => (
                      <option key={t.tenantCode} value={t.tenantCode}>
                        {t.tenantName}
                      </option>
                    ))}
                  </Select>
                ) : null}
                <AccountMenu
                  name={personName}
                  detail={user?.email}
                  triggerLabel="Account menu"
                  signOutLabel="Sign out"
                  onSignOut={() => endSession('user')}
                />
              </>
            }
          />
          <div className={showBranch ? 'w-full lg:w-56' : 'hidden'}>
            <BranchSelector />
          </div>
        </div>
        <main
          className={`mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 md:px-8 md:pb-8 ${back ? 'pt-3 md:pt-4' : 'pt-5 md:pt-8'}`}
        >
          {back ? (
            <div className="mb-2">
              <BackLink label={back.label} link={<Link to={back.to + branchSearch} />} />
            </div>
          ) : null}
          <PendingRequestsContext.Provider value={pendingRequests}>
            <Outlet />
          </PendingRequestsContext.Provider>
        </main>
      </div>

      <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm md:hidden">
        <Dock label="Main, mobile" groupId="owner-dock" className="overflow-x-auto">
          {items.map((item) => (
            <DockItem
              key={item.to}
              label={item.label}
              count={item.count}
              icon={item.icon}
              active={isActive(item.to, item.end)}
              link={
                <NavLink
                  aria-label={item.accessibleName}
                  to={item.to + branchSearch}
                  end={item.end}
                />
              }
            />
          ))}
        </Dock>
      </div>
    </div>
  );
}
