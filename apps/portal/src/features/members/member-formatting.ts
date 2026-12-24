export const registrationLabels: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
  closed: 'Closed',
};

const memberDate = new Intl.DateTimeFormat('en-LK', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Colombo',
});

export function showMemberDate(iso: string) {
  return memberDate.format(new Date(iso));
}

export function normalizedMobile(value: string) {
  return value.replace(/[ -]/g, '').replace(/^(?:\+94|94|0)(7\d{8})$/, '+94$1');
}
