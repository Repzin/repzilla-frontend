export interface Parent {
  to: string;
  /** The parent page's name, for the "← Name" link. */
  label: string;
}

/** Where the way up goes from a sub page, or null on a top-level page. */
export function parentPath(pathname: string): Parent | null {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'businesses' || parts.length < 2) return null;
  const [, id, tail, ...rest] = parts;
  if (tail === undefined) return { to: '/businesses', label: 'Businesses' };
  if (tail === 'edit' && rest.length === 0) return { to: `/businesses/${id}`, label: 'Business' };
  // Inside support mode: a staff member goes back to the staff list.
  if (tail === 'support' && rest[0] === 'staff' && rest.length === 2) {
    return { to: `/businesses/${id}/support/staff`, label: 'Staff' };
  }
  if (tail === 'support' && rest[0] === 'branches' && rest.length === 2) {
    return { to: `/businesses/${id}/support/branches`, label: 'Branches' };
  }
  return null;
}
