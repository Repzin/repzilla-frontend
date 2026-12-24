export interface Parent {
  to: string;
  /** The parent page's name, for the "← Name" link. */
  label: string;
}

/** Where the way up goes from a sub page, or null on a top-level page. */
export function parentPath(pathname: string): Parent | null {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'b' || parts.length < 2) return null;
  const [, code, section, ...rest] = parts;
  if (section === 'members' && rest.length === 1)
    return { to: `/b/${code}/members`, label: 'Members' };
  if (section === 'staff' && rest.length === 1) return { to: `/b/${code}/staff`, label: 'Staff' };
  if (section === 'branches' && rest.length === 1) {
    return { to: `/b/${code}/branches`, label: 'Branches' };
  }
  return null;
}
