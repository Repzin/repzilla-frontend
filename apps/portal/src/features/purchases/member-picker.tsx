import { useId, useState } from 'react';
import { useMembers, type PurchaseMemberDto } from '@repzin/api';
import { useDebouncedValue } from '@repzin/lib';
import { TextField } from '@repzin/ui';

export function MemberPicker({
  tenantId,
  gymId,
  label,
  onSelect,
  excluded = [],
  disabled = false,
}: {
  tenantId: string;
  gymId: string;
  label: string;
  onSelect: (member: PurchaseMemberDto) => void;
  excluded?: string[];
  disabled?: boolean;
}) {
  const listId = useId();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useDebouncedValue(text.trim(), 250);
  const matches = useMembers(
    tenantId,
    { gymId, search, status: 'approved', page: 1 },
    open && !disabled,
  );
  const searching = search !== text.trim() || matches.isFetching;
  const rows = (search === text.trim() ? (matches.data?.items ?? []) : []).filter(
    (member) => !excluded.includes(member.id),
  );
  const expanded = open && !disabled;
  const highlighted = Math.min(active, Math.max(0, rows.length - 1));
  const select = (member: PurchaseMemberDto) => {
    onSelect(member);
    setText('');
    setOpen(false);
    setActive(0);
  };

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <TextField
        label={label}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={expanded && rows.length > 0 ? `${listId}-${highlighted}` : undefined}
        autoComplete="off"
        placeholder="Search name, member number or mobile"
        maxLength={100}
        value={text}
        disabled={disabled}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          setText(event.currentTarget.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            const next = Math.max(
              0,
              Math.min(rows.length - 1, highlighted + (event.key === 'ArrowDown' ? 1 : -1)),
            );
            setActive(next);
            document.getElementById(`${listId}-${next}`)?.scrollIntoView?.({ block: 'nearest' });
          }
          if (event.key === 'Enter' && expanded) {
            event.preventDefault();
            if (rows[highlighted]) select(rows[highlighted]);
          }
        }}
      />
      {expanded && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-card border border-line bg-surface shadow-overlay">
          <ul id={listId} role="listbox" aria-label={label}>
            {rows.map((member, index) => (
              <li
                id={`${listId}-${index}`}
                key={member.id}
                role="option"
                aria-selected={index === highlighted}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => select(member)}
                className={`cursor-pointer px-4 py-3 text-sm ${index === highlighted ? 'bg-accent-soft text-link' : ''}`}
              >
                <span className="block font-medium">{member.name}</span>
                <span className="text-muted">
                  {[member.memberNumber, member.phoneNumber].filter(Boolean).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
          {searching && (
            <p role="status" className="px-4 py-3 text-sm text-muted">
              Searching members…
            </p>
          )}
          {!searching && matches.isError && (
            <p role="alert" className="px-4 py-3 text-sm text-danger">
              Couldn’t load members. Try searching again.
            </p>
          )}
          {!searching && !matches.isError && rows.length === 0 && (
            <p role="status" className="px-4 py-3 text-sm text-muted">
              No matching approved members.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
