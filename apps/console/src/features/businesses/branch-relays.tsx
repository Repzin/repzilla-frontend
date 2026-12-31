import { useState } from 'react';
import type { PlatformTenantDetailDto } from '@repzin/api';
import { Button, TextField } from '@repzin/ui';
import { useCreateReverseRelay } from './api';

type Branch = PlatformTenantDetailDto['gyms'][number];

function RelaySerial({ name, serialNumber }: Branch['reverseRelays'][number]) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(serialNumber);
      setMessage('Copied');
    } catch {
      setMessage('Select the serial number and copy it manually.');
    }
  }
  return (
    <li className="flex flex-wrap items-center gap-2 text-sm">
      <span className="break-all font-medium">{name}</span>
      <code className="select-all break-all">{serialNumber}</code>
      <Button
        size="sm"
        variant="tonal"
        onClick={copy}
        aria-label={`Copy serial number for ${name}`}
      >
        Copy
      </Button>
      <span role="status">{message}</span>
    </li>
  );
}

export function BranchRelays({ tenantId, gym }: { tenantId: string; gym: Branch }) {
  const create = useCreateReverseRelay(tenantId, gym.id);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [reference, setReference] = useState('');

  function close() {
    setAdding(false);
    setName('');
    setReference('');
    create.reset();
  }

  return (
    <section
      className="mt-2 flex flex-col items-start gap-2"
      aria-label={`Reverse relays for ${gym.gymName}`}
    >
      {gym.reverseRelays.length > 0 && (
        <>
          <h3 className="text-sm font-semibold">Reverse relays</h3>
          <ul className="space-y-2">
            {gym.reverseRelays.map((relay) => (
              <RelaySerial key={relay.serialNumber} {...relay} />
            ))}
          </ul>
        </>
      )}
      {adding ? (
        <form
          className="flex w-full flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!create.isPending && name.trim() && reference.trim()) {
              create.mutate(
                { name: name.trim(), credentialReference: reference.trim() },
                { onSuccess: close },
              );
            }
          }}
        >
          <TextField
            label="Relay name"
            required
            maxLength={200}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            label="Credential reference"
            required
            maxLength={500}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
          <p className="text-sm text-muted">
            Enter the location of the stored credential. Keep the secret itself private.
          </p>
          {create.isError && (
            <p role="alert">Could not add the reverse relay. Check the branch and try again.</p>
          )}
          <div className="flex gap-2">
            <Button
              size="sm"
              type="submit"
              loading={create.isPending}
              disabled={!name.trim() || !reference.trim()}
            >
              Save relay
            </Button>
            <Button
              size="sm"
              type="button"
              variant="tonal"
              disabled={create.isPending}
              onClick={close}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button size="sm" variant="tonal" onClick={() => setAdding(true)}>
          Add reverse relay
        </Button>
      )}
    </section>
  );
}
