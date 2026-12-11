import { Headset } from 'lucide-react';

export function SupportBar({
  label,
  businessName,
  reason,
  changeLabel,
  exitLabel,
  onChange,
  onExit,
}: {
  /** e.g. "Support mode" */
  label: string;
  businessName: string;
  reason: string;
  changeLabel: string;
  exitLabel: string;
  onChange: () => void;
  onExit: () => void;
}) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 bg-(--support-bar-bg) px-4 py-2.5 text-sm text-(--support-bar-label)"
    >
      <Headset aria-hidden className="size-[18px] shrink-0" />
      <span>
        <b className="font-bold">{label}:</b> {businessName}
      </span>
      <span className="min-w-40 flex-1 truncate">{reason}</span>
      <button
        type="button"
        onClick={onChange}
        className="font-bold underline underline-offset-[3px]"
      >
        {changeLabel}
      </button>
      <button
        type="button"
        onClick={onExit}
        className="inline-flex h-8 items-center rounded-inner bg-(--support-bar-label) px-3 font-bold text-(--support-bar-bg)"
      >
        {exitLabel}
      </button>
    </div>
  );
}
