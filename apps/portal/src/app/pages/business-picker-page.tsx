import { Link } from 'react-router';
import { usePortalSession } from '@repzin/auth';
import { EmptyState, ListGroup, ListRow, PageHeader, StatusBadge } from '@repzin/ui';

export function BusinessPickerPage() {
  const session = usePortalSession();
  if (session.kind !== 'member') return null;
  const tenants = session.me.tenants.filter((t) => t.employeeStatus === 'active');

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-4 md:p-8">
      <PageHeader title="Your businesses." dim="Pick one." />
      {tenants.length === 0 ? (
        <EmptyState
          title="No businesses yet"
          description="Ask an owner to invite you, or set up your own."
        />
      ) : (
        <ListGroup>
          {tenants.map((t) => (
            <ListRow
              key={t.tenantId}
              title={t.tenantName}
              subtitle={t.tenantCode}
              trailing={
                <StatusBadge tone={t.tenantStatus === 'suspended' ? 'suspended' : 'active'} />
              }
              link={<Link to={`/b/${t.tenantCode}`} />}
            />
          ))}
        </ListGroup>
      )}
    </main>
  );
}
