import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import {
  errorMessage,
  useCreateMonthlyPackage,
  useMonthlyPackages,
  useUpdateMonthlyPackage,
  type MonthlyPackageDto,
} from '@repzin/api';
import { formatLkr, parseMoneyInput } from '@repzin/lib';
import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  Modal,
  MoneyField,
  PageHeader,
  Skeleton,
  TextField,
} from '@repzin/ui';
import { useBusinessAdmin } from '../context';

function duration(months: number) {
  return months === 1 ? '1 month' : `${months} months`;
}

export function MonthlyPackagesPage() {
  const { tenantId, canWrite } = useBusinessAdmin();
  const packages = useMonthlyPackages(tenantId);
  const [editing, setEditing] = useState<MonthlyPackageDto | 'new' | null>(null);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Packages"
        actions={
          canWrite ? (
            <Button leadingIcon={<Plus />} onClick={() => setEditing('new')}>
              Add package
            </Button>
          ) : null
        }
      />
      {packages.isPending ? (
        <Skeleton className="h-32" />
      ) : packages.isError ? (
        <ErrorState
          title="Couldn’t load packages"
          message={errorMessage(packages.error)}
          onRetry={() => packages.refetch()}
        />
      ) : packages.data.length === 0 ? (
        <EmptyState
          title="No packages yet"
          description="Add a package with a duration and price."
        />
      ) : (
        <ListGroup>
          {packages.data.map((item) => (
            <ListRow
              key={item.id}
              title={item.name || duration(item.months)}
              subtitle={`${duration(item.months)} · ${formatLkr(item.price)} · ${item.maxMembers ?? 1} ${item.maxMembers === 1 || item.maxMembers === undefined ? 'member' : 'members'}`}
              trailing={
                canWrite ? (
                  <Button
                    size="sm"
                    variant="tonal"
                    aria-label={`Edit ${duration(item.months)} package at ${formatLkr(item.price)}`}
                    onClick={() => setEditing(item)}
                  >
                    Edit
                  </Button>
                ) : null
              }
            />
          ))}
        </ListGroup>
      )}
      {editing && canWrite && (
        <MonthlyPackageEditor
          packageToEdit={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function MonthlyPackageEditor({
  packageToEdit,
  onClose,
}: {
  packageToEdit: MonthlyPackageDto | null;
  onClose: () => void;
}) {
  const { tenantId } = useBusinessAdmin();
  const [name, setName] = useState(
    packageToEdit?.name || (packageToEdit ? duration(packageToEdit.months) : ''),
  );
  const [maxMembers, setMaxMembers] = useState(String(packageToEdit?.maxMembers ?? 1));
  const [months, setMonths] = useState(packageToEdit ? String(packageToEdit.months) : '');
  const [price, setPrice] = useState(packageToEdit ? String(packageToEdit.price) : '');
  const [priceInvalid, setPriceInvalid] = useState(false);
  const create = useCreateMonthlyPackage(tenantId);
  const update = useUpdateMonthlyPackage(tenantId);
  const operation = packageToEdit ? update : create;

  function submit(event: FormEvent) {
    event.preventDefault();
    const amount = parseMoneyInput(price);
    if (amount === null) {
      setPriceInvalid(true);
      return;
    }
    const body = {
      name: name.trim(),
      months: Number(months),
      price: amount,
      maxMembers: Number(maxMembers),
    };
    if (packageToEdit) {
      update.mutate(
        { packageId: packageToEdit.id, body: { ...body, expectedVersion: packageToEdit.version } },
        { onSuccess: onClose },
      );
    } else {
      create.mutate(body, { onSuccess: onClose });
    }
  }

  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open && !operation.isPending) onClose();
      }}
      title={packageToEdit ? 'Edit package' : 'Add package'}
      dismissible={!operation.isPending}
      className="max-w-lg"
    >
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <TextField
          label="Package name"
          required
          maxLength={200}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <TextField
          label="Duration in months"
          type="number"
          min={1}
          max={2147483647}
          step={1}
          required
          value={months}
          onChange={(event) => setMonths(event.currentTarget.value)}
        />
        <TextField
          label="Included members"
          type="number"
          min={1}
          max={2147483647}
          step={1}
          required
          value={maxMembers}
          onChange={(event) => setMaxMembers(event.currentTarget.value)}
        />
        <MoneyField
          label="Price"
          required
          value={price}
          error={priceInvalid ? 'Enter a price with up to two decimal places.' : undefined}
          onChange={(event) => {
            setPrice(event.currentTarget.value);
            setPriceInvalid(false);
          }}
        />
        {operation.isError && <Banner tone="danger">{errorMessage(operation.error)}</Banner>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={operation.isPending}>
            {packageToEdit ? 'Save changes' : 'Add package'}
          </Button>
          <Button type="button" variant="tonal" disabled={operation.isPending} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
