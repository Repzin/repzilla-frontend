import { lazy, useEffect } from 'react';
import { Building2, Home, PanelLeft, ShieldUser } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { endSession, useAuth, useConsoleSession } from '@repzin/auth';
import {
  AccountMenu,
  AppHeader,
  BackLink,
  LazyBoundary,
  Dock,
  DockItem,
  IconButton,
  Sidebar,
  SidebarItem,
} from '@repzin/ui';
import { env } from '../../env';
import { parentPath } from '../parent-path';
import { startIdleWatch } from '../idle';
import { useIdleStore } from '../stores/idle.store';
import { useShellStore } from '../stores/shell.store';

const loadIdleWarning = () => import('./idle-warning-dialog');
const IdleWarningDialog = lazy(loadIdleWarning);

const ITEMS = [
  { to: '/', label: 'Home', icon: <Home />, end: true },
  { to: '/businesses', label: 'Businesses', icon: <Building2 />, end: false },
  { to: '/operators', label: 'Operators', icon: <ShieldUser />, end: false },
];

export function ConsoleShell() {
  const session = useConsoleSession();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const collapsed = useShellStore((s) => s.sidebarCollapsed);
  const setCollapsed = useShellStore((s) => s.setSidebarCollapsed);
  const warningOpen = useIdleStore((s) => s.warningOpen);

  useEffect(() => {
    // Fetch the warning dialog now, so a flaky network later can't stop the warning from appearing.
    void loadIdleWarning().catch(() => undefined);
    return startIdleWatch(env.VITE_IDLE_MINUTES);
  }, []);

  const name = session.kind === 'operator' ? session.operator.name : (user?.email ?? 'Operator');
  const back = parentPath(pathname);
  const isActive = (to: string, end: boolean) => (end ? pathname === to : pathname.startsWith(to));

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <Sidebar
        label="Main"
        className={collapsed ? 'hidden' : 'hidden md:flex'}
        header={
          <span className="font-display text-xl font-extrabold tracking-[-0.03em]">Repzin</span>
        }
      >
        {ITEMS.map((item) => (
          <SidebarItem
            key={item.to}
            label={item.label}
            icon={item.icon}
            active={isActive(item.to, item.end)}
            link={<NavLink to={item.to} end={item.end} />}
          />
        ))}
      </Sidebar>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-line px-4 py-2 md:px-8">
          <IconButton
            label={collapsed ? 'Show sidebar' : 'Hide sidebar'}
            className="size-9 max-md:hidden [&_svg]:size-[18px]"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </IconButton>
          <AppHeader
            className="min-w-0 flex-1"
            name={name}
            role="Console"
            roleKind="operator"
            actions={
              <AccountMenu
                name={name}
                detail={user?.email}
                triggerLabel="Account menu"
                signOutLabel="Sign out"
                onSignOut={() => endSession('user')}
              />
            }
          />
        </div>
        <main
          className={`flex-1 px-4 pb-28 md:px-8 md:pb-8 ${back ? 'pt-3 md:pt-4' : 'pt-5 md:pt-8'}`}
        >
          {back ? (
            <div className="mb-2">
              <BackLink label={back.label} link={<Link to={back.to} />} />
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>

      <div className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm md:hidden">
        <Dock label="Main, mobile" groupId="console-dock">
          {ITEMS.map((item) => (
            <DockItem
              key={item.to}
              label={item.label}
              icon={item.icon}
              active={isActive(item.to, item.end)}
              link={<NavLink to={item.to} end={item.end} />}
            />
          ))}
        </Dock>
      </div>

      {warningOpen ? (
        <LazyBoundary fallback={null}>
          <IdleWarningDialog />
        </LazyBoundary>
      ) : null}
    </div>
  );
}
