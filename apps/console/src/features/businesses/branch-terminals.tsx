import { useState } from 'react';
import { isApiError, type PlatformTenantDetailDto } from '@repzin/api';
import { Button, Select, TextField } from '@repzin/ui';
import { useSaveTerminal } from './api';

type Branch = PlatformTenantDetailDto['gyms'][number];
type Terminal = Branch['terminals'][number];
type Props = { tenantId: string; gym: Branch };

function TerminalForm({
  tenantId,
  gym,
  terminal,
  close,
}: Props & { terminal: Terminal | null; close: () => void }) {
  const save = useSaveTerminal(tenantId, gym.id);
  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [relay, setRelay] = useState(terminal?.reverseRelayId ?? '');
  const disabled = terminal
    ? relay === (terminal.reverseRelayId ?? '')
    : !name.trim() || !serial.trim();
  const conflict = isApiError(save.error) && save.error.status === 409;

  return (
    <form
      className="flex w-full flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || save.isPending) return;
        const reverseRelayId = relay || null;
        save.mutate(
          terminal
            ? { terminalId: terminal.id, expectedVersion: terminal.version, reverseRelayId }
            : { name: name.trim(), terminalSerial: serial.trim(), reverseRelayId },
          { onSuccess: close },
        );
      }}
    >
      {terminal ? (
        <p className="text-sm font-medium">
          Assign relay for {terminal.name} ({terminal.terminalSerial})
        </p>
      ) : (
        <>
          <TextField
            label="Terminal name"
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="Terminal serial number"
            required
            maxLength={200}
            value={serial}
            onChange={(e) => setSerial(e.target.value)}
          />
        </>
      )}
      <Select
        label="Reverse relay (optional)"
        value={relay}
        onChange={(e) => setRelay(e.target.value)}
      >
        <option value="">Unassigned</option>
        {gym.reverseRelays.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name} · {r.serialNumber}
          </option>
        ))}
      </Select>
      {save.isError && (
        <p role="alert">
          {conflict
            ? terminal
              ? 'Assignment changed. Cancel and reopen to review the current relay.'
              : 'This serial number is already registered for this business.'
            : 'Could not save the terminal. Check the branch and try again.'}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="sm" type="submit" disabled={disabled} loading={save.isPending}>
          {terminal ? 'Save assignment' : 'Save terminal'}
        </Button>
        <Button size="sm" variant="tonal" type="button" disabled={save.isPending} onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function BranchTerminals({ tenantId, gym }: Props) {
  const [editing, setEditing] = useState<Terminal | 'new' | null>(null);
  return (
    <section
      className="mt-2 flex flex-col items-start gap-2"
      aria-label={`Terminals for ${gym.gymName}`}
    >
      {gym.terminals.length > 0 && (
        <>
          <h3 className="text-sm font-semibold">Terminals</h3>
          <ul className="w-full space-y-2">
            {gym.terminals.map((t) => {
              const relay = gym.reverseRelays.find((r) => r.id === t.reverseRelayId);
              return (
                <li key={t.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="break-all font-medium">{t.name}</span>
                  <code className="break-all">{t.terminalSerial}</code>
                  <span className="break-all text-muted">
                    {relay ? `Relay · ${relay.name}` : 'Unassigned'}
                  </span>
                  {!editing && (
                    <Button size="sm" variant="tonal" onClick={() => setEditing(t)}>
                      {relay ? 'Change relay' : 'Assign relay'}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {editing ? (
        <TerminalForm
          tenantId={tenantId}
          gym={gym}
          terminal={editing === 'new' ? null : editing}
          close={() => setEditing(null)}
        />
      ) : (
        <Button size="sm" variant="tonal" onClick={() => setEditing('new')}>
          Add terminal
        </Button>
      )}
    </section>
  );
}
