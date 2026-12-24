import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  useApproveMemberJoin,
  useMemberJoinRequests,
  type MemberJoinRequestDto,
} from '@repzin/api';
import {
  Button,
  Card,
  DescriptionDetail,
  DescriptionList,
  DescriptionTerm,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
} from '@repzin/ui';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { MemberError } from './member-ui';
import { showMemberDate } from './member-formatting';
import { useRegistrationBranch } from './use-registration-branch';

export function MemberJoinRequestsPage() {
  const tenant = useCurrentTenant();
  const { selected, eligible, selectBranch } = useRegistrationBranch();

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <PageHeader title="Registration requests" />
      <div className="max-w-sm">
        <Select
          label="Gym"
          value={selected?.gymId ?? ''}
          disabled={!tenant.isOwner}
          onChange={(event) => selectBranch(event.currentTarget.value || null, true)}
        >
          <option value="">Select a gym</option>
          {eligible.map((gym) => (
            <option key={gym.gymId} value={gym.gymId}>
              {gym.gymName}
            </option>
          ))}
        </Select>
      </div>
      {!selected ? (
        <EmptyState
          title="Select an active gym"
          description="Choose your gym to see its requests."
        />
      ) : (
        <>
          <JoinQueue key={selected.gymId} tenantId={tenant.tenantId} gymId={selected.gymId} />
        </>
      )}
    </div>
  );
}

function JoinQueue({ tenantId, gymId }: { tenantId: string; gymId: string }) {
  const [page, setPage] = useState(1);
  const queue = useMemberJoinRequests(tenantId, gymId, page);
  if (queue.isPending) return <Skeleton className="h-24" />;
  if (queue.isError)
    return (
      <ErrorState
        title="Couldn’t load requests"
        message="Try loading the list again."
        onRetry={() => queue.refetch()}
      />
    );
  const pageCount = Math.max(1, Math.ceil(queue.data.total / queue.data.pageSize));

  return (
    <>
      {queue.data.items.length === 0 && <EmptyState title="No pending requests on this page" />}
      {queue.data.items.map((request) => (
        <JoinRequest key={request.id} request={request} tenantId={tenantId} gymId={gymId} />
      ))}
      {(pageCount > 1 || page > 1) && (
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={setPage}
          labels={{
            previous: 'Previous',
            next: 'Next',
            summary: (current, total) => `Page ${current} of ${total}`,
          }}
        />
      )}
    </>
  );
}

function JoinRequest({
  request,
  tenantId,
  gymId,
}: {
  request: MemberJoinRequestDto;
  tenantId: string;
  gymId: string;
}) {
  const tenant = useCurrentTenant();
  const navigate = useNavigate();
  const approval = useApproveMemberJoin(tenantId, gymId);
  const base = `/b/${tenant.tenantCode}/members`;
  const scope = `?branch=${encodeURIComponent(gymId)}`;
  const approve = () =>
    approval.mutate(request.id, {
      onSuccess: (member) => void navigate(`${base}/${member.id}${scope}`),
    });

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{request.name}</h2>
      <DescriptionList>
        <DescriptionTerm>Mobile number</DescriptionTerm>
        <DescriptionDetail>{request.phoneNumber}</DescriptionDetail>
        <DescriptionTerm>Emergency contact phone</DescriptionTerm>
        <DescriptionDetail>{request.emergencyPhoneNumber}</DescriptionDetail>
        <DescriptionTerm>Submitted</DescriptionTerm>
        <DescriptionDetail>{showMemberDate(request.submittedAt)}</DescriptionDetail>
        {request.dateOfBirth && (
          <>
            <DescriptionTerm>Date of birth</DescriptionTerm>
            <DescriptionDetail>{request.dateOfBirth}</DescriptionDetail>
          </>
        )}
        {request.gender && (
          <>
            <DescriptionTerm>Gender</DescriptionTerm>
            <DescriptionDetail className="capitalize">{request.gender}</DescriptionDetail>
          </>
        )}
        {typeof request.heightCm === 'number' && (
          <>
            <DescriptionTerm>Height</DescriptionTerm>
            <DescriptionDetail>{request.heightCm} cm</DescriptionDetail>
          </>
        )}
        {typeof request.weightKg === 'number' && (
          <>
            <DescriptionTerm>Weight</DescriptionTerm>
            <DescriptionDetail>{request.weightKg} kg</DescriptionDetail>
          </>
        )}
      </DescriptionList>
      {request.hasMatchingPhone && (
        <p className="text-sm text-muted">
          This mobile number matches an existing profile at this gym.{' '}
          <Link to={base + scope} className="underline">
            Search members
          </Link>{' '}
          before approving.
        </p>
      )}
      <MemberError error={approval.error} />
      {tenant.tenantStatus === 'active' && (
        <Button className="self-start" loading={approval.isPending} onClick={approve}>
          Approve request
        </Button>
      )}
    </Card>
  );
}
