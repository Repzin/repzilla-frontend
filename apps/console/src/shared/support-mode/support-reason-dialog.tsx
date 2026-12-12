import { useState } from 'react';
import { normalizeSupportReason } from '@repzin/lib';
import { Banner, Button, ChipGroup, Modal, TextArea } from '@repzin/ui';

type Chip = (typeof PRESETS)[number]['value'] | '';
const PRESETS = [
  { value: 'customer-request', label: 'Customer request', text: 'Customer request' },
  { value: 'data-correction', label: 'Data correction', text: 'Data correction' },
  { value: 'onboarding-help', label: 'Onboarding help', text: 'Onboarding help' },
  { value: 'investigating', label: 'Investigating an issue', text: 'Investigating an issue' },
] as const;

/**
 * Asks why an operator is stepping into a business. The reason is sent with every change made in
 * support mode and is recorded in the business's activity log.
 */
export function SupportReasonDialog({
  open,
  onOpenChange,
  businessName,
  suspended = false,
  initialReason = '',
  title = 'Open in support mode',
  confirmLabel = 'Continue',
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessName: string;
  suspended?: boolean;
  initialReason?: string;
  title?: string;
  confirmLabel?: string;
  onConfirm: (reason: string) => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={`You'll act inside ${businessName}. Every change is recorded with your reason.`}
    >
      {/* Mounted only while open, so it always starts from `initialReason`. */}
      {open ? (
        <ReasonForm
          suspended={suspended}
          initialReason={initialReason}
          confirmLabel={confirmLabel}
          onCancel={() => onOpenChange(false)}
          onConfirm={onConfirm}
        />
      ) : null}
    </Modal>
  );
}

function ReasonForm({
  suspended,
  initialReason,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  suspended: boolean;
  initialReason: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [text, setText] = useState(initialReason);
  const [error, setError] = useState<string | null>(null);
  const chip: Chip = PRESETS.find((p) => p.text === text)?.value ?? '';

  const submit = () => {
    const result = normalizeSupportReason(text);
    if (!result.ok) return setError(result.error);
    onConfirm(result.value);
  };

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {suspended ? (
        <Banner tone="warning">This business is suspended, so you can look but not change.</Banner>
      ) : null}
      <ChipGroup<Chip>
        label="Common reasons"
        options={PRESETS}
        value={chip}
        onValueChange={(value) => {
          setText(PRESETS.find((p) => p.value === value)?.text ?? '');
          setError(null);
        }}
      />
      <TextArea
        label="Reason"
        maxLength={500}
        value={text}
        error={error ?? undefined}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
      />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="tonal" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">{confirmLabel}</Button>
      </div>
    </form>
  );
}
