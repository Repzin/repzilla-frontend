import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { applyServerErrors } from '@repzin/lib';
import { call, errorMessage, isApiError, type PlatformTenantDetailDto } from '@repzin/api';
import { Banner, ConflictDialog, ErrorState, PageHeader, Skeleton, toast } from '@repzin/ui';
import { useEditApplication, usePlatformTenant } from './api';
import { BusinessFormFields, FormActions } from './business-form';
import { useBusinessForm } from './business-form-schema';
import { detailToFormValues, toEditApplicationBody, type BusinessFormValues } from './bodies';

const LABELS: Array<[keyof BusinessFormValues, string]> = [
  ['tenantName', 'Business name'],
  ['tenantCode', 'Business ID'],
  ['contactPhone', 'Business phone'],
  ['contactEmail', 'Business email'],
  ['registrationFeeAmount', 'Registration fee'],
  ['ownerName', 'Owner name'],
  ['ownerPhone', 'Owner mobile'],
  ['gymName', 'Branch name'],
  ['gymAddress', 'Branch address'],
  ['gymPhone', 'Branch phone'],
];

export function EditApplicationPage() {
  const { tenantId = '' } = useParams();
  const query = usePlatformTenant(tenantId);
  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load this business"
        message="Try again in a moment."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data || (query.isFetching && query.data.owners.length === 0))
    return <Skeleton className="h-64" />;
  if (query.data.status !== 'provisioning')
    return <Navigate to={`/businesses/${tenantId}`} replace />;
  return <EditForm detail={query.data} />;
}

function EditForm({ detail }: { detail: PlatformTenantDetailDto }) {
  const navigate = useNavigate();
  const edit = useEditApplication(detail.id);
  const form = useBusinessForm('edit', detailToFormValues(detail));
  const [leftover, setLeftover] = useState<string[]>([]);
  const [conflict, setConflict] = useState<{
    theirs: BusinessFormValues;
    mine: BusinessFormValues;
  } | null>(null);
  const [latest, setLatest] = useState<PlatformTenantDetailDto | null>(null);
  const { setError, reset } = form;

  const save = (values: BusinessFormValues, version: number) =>
    edit.mutate(toEditApplicationBody(values, { version }), {
      onSuccess: () => {
        toast.success('Application updated');
        void navigate(`/businesses/${detail.id}`);
      },
      onError: (error) => {
        if (!isApiError(error)) return setLeftover([errorMessage(error)]);
        if (error.code === 'resource.version_conflict') {
          // Refetch the saved values so the dialog can show what differs.
          edit.reset();
          void fetchLatest(values);
        } else if (error.code === 'tenant.code_taken') {
          setError(
            'tenantCode',
            { type: 'server', message: 'That Business ID is taken. Try another.' },
            { shouldFocus: true },
          );
        } else if (error.code === 'tenant.invalid_transition') {
          toast.warning('This application is no longer pending review');
          void navigate(`/businesses/${detail.id}`);
        } else {
          setLeftover(
            applyServerErrors(
              setError as never,
              error.fieldErrors,
              error.formErrors,
              Object.keys(values),
            ).concat(error.fieldErrors || error.formErrors.length ? [] : [errorMessage(error)]),
          );
        }
      },
    });

  const fetchLatest = async (mine: BusinessFormValues) => {
    const latest = await call('get', '/api/v1/platform/tenants/{tenantId}', {
      path: { tenantId: detail.id },
    });
    setLatest(latest);
    setConflict({ mine, theirs: detailToFormValues(latest) });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit application." dim={detail.name} />
      {leftover.length > 0 ? (
        <Banner tone="danger">
          {leftover.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Banner>
      ) : null}
      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(e) => {
          setLeftover([]);
          void form.handleSubmit((values) => save(values, detail.version))(e);
        }}
      >
        <BusinessFormFields mode="edit" form={form} />
        <FormActions
          pending={edit.isPending}
          label="Save changes"
          onCancel={() => void navigate(`/businesses/${detail.id}`)}
        />
      </form>
      <ConflictDialog
        open={conflict !== null}
        onOpenChange={(open) => !open && setConflict(null)}
        pending={edit.isPending}
        fields={LABELS.map(([key, label]) => ({
          label,
          mine: conflict?.mine[key] ?? '',
          theirs: conflict?.theirs[key] ?? '',
        }))}
        onUseMine={() => {
          if (conflict && latest) {
            save(conflict.mine, latest.version);
            setConflict(null);
          }
        }}
        onUseTheirs={() => {
          if (conflict) reset(conflict.theirs);
          setConflict(null);
        }}
      />
    </div>
  );
}
