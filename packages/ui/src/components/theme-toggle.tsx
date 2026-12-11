import { useThemeStore, type ThemePreference } from '../stores/theme.store';
import { SegmentedControl } from './segmented-control';

const OPTIONS = [
  { value: 'dark', label: 'Night' },
  { value: 'light', label: 'Day' },
  { value: 'system', label: 'System' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

export function ThemeToggle({ className }: { className?: string | undefined }) {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  return (
    <SegmentedControl
      label="Theme"
      options={OPTIONS}
      value={preference}
      onValueChange={setPreference}
      className={className}
    />
  );
}
