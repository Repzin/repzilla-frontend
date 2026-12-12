import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { formatPhone } from '@repzin/lib';
import { useGyms, type GymDto } from '@repzin/api';
import {
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  PageHeader,
  Skeleton,
  StatusBadge,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
} from '@repzin/ui';
import { useBusinessAdmin } from '../context';
import { AddBranchModal } from './add-branch-modal';

const StatusPill = ({ gym }: { gym: GymDto }) =>
  gym.status === 'active' ? (
    <StatusBadge tone="active">Active</StatusBadge>
  ) : (
    <StatusBadge tone="neutral">{gym.status === 'inactive' ? 'Inactive' : 'Unknown'}</StatusBadge>
  );

export function BranchesPage() {
  const { tenantId, path, canWrite } = useBusinessAdmin();
  const query = useGyms(tenantId);
  const [adding, setAdding] = useState(false);

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load branches"
        message="Try again in a moment."
        onRetry={() => void query.refetch()}
      />
    );
  }
  const gyms = query.data;
  if (!gyms) return <Skeleton className="h-64" />;

  const phone = (g: GymDto) => (g.phoneNumber ? formatPhone(g.phoneNumber) : '—');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Branches."
        dim={`${gyms.length} ${gyms.length === 1 ? 'location' : 'locations'}.`}
        actions={
          canWrite ? (
            <Button leadingIcon={<Plus />} onClick={() => setAdding(true)}>
              Add branch
            </Button>
          ) : null
        }
      />

      {gyms.length === 0 ? (
        <EmptyState
          icon={<Building2 />}
          title="No branches yet"
          description="Add your first location to get started."
        />
      ) : (
        <>
          <Table className="hidden md:table">
            <THead>
              <Tr>
                <Th>Branch</Th>
                <Th>Phone</Th>
                <Th>Address</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </Tr>
            </THead>
            <TBody>
              {gyms.map((g) => (
                <Tr key={g.id}>
                  <Td>
                    <p className="font-medium">{g.gymName}</p>
                    <p className="font-mono text-xs text-muted">{g.gymCode}</p>
                  </Td>
                  <Td>{phone(g)}</Td>
                  <Td>{g.address ?? '—'}</Td>
                  <Td>
                    <StatusPill gym={g} />
                  </Td>
                  <Td className="text-right">
                    <Button variant="tonal" size="sm" asChild>
                      <Link
                        to={path(`branches/${g.id}`)}
                        aria-label={`${canWrite ? 'Manage' : 'View'} ${g.gymName}`}
                      >
                        {canWrite ? 'Manage' : 'View'}
                      </Link>
                    </Button>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>

          <ListGroup className="md:hidden">
            {gyms.map((g) => (
              <ListRow
                key={g.id}
                title={g.gymName}
                subtitle={`${g.gymCode} · ${phone(g)}`}
                trailing={<StatusPill gym={g} />}
                link={<Link to={path(`branches/${g.id}`)} />}
              />
            ))}
          </ListGroup>
        </>
      )}
      <AddBranchModal open={adding} onOpenChange={setAdding} />
    </div>
  );
}
