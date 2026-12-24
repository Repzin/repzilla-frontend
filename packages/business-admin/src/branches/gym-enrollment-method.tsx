import { useState } from 'react';
import { errorMessage, useSetGymEnrollmentMethod, type GymDto } from '@repzin/api';
import { Banner, Button, Card, Select } from '@repzin/ui';
import { useBusinessAdmin } from '../context';
import { useAdminWrite } from '../use-admin-write';

export function GymEnrollmentMethod({ gym }: { gym: GymDto }) {
  const { tenantId, canWrite } = useBusinessAdmin();
  const [method, setMethod] = useState(gym.enrollmentMethod ?? 'fingerprint');
  const save = useSetGymEnrollmentMethod(tenantId, gym.id);
  const write = useAdminWrite();
  return (
    <Card>
      <form
        className="flex max-w-sm flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void write
            .withSupportRetry(() => save.mutateAsync({ expectedVersion: gym.version, method }))
            .catch(() => {});
        }}
      >
        <Select
          label="Enrollment method"
          value={method}
          disabled={!canWrite || save.isPending}
          onChange={(event) => setMethod(event.currentTarget.value)}
        >
          <option value="fingerprint">Fingerprint</option>
          <option value="face">Face</option>
          <option value="both">Face and fingerprint</option>
        </Select>
        {save.isError && <Banner tone="danger">{errorMessage(save.error)}</Banner>}
        {canWrite && (
          <Button
            type="submit"
            loading={save.isPending}
            disabled={method === (gym.enrollmentMethod ?? 'fingerprint')}
          >
            Save enrollment method
          </Button>
        )}
      </form>
    </Card>
  );
}
