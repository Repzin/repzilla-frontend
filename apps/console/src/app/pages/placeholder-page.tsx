import { EmptyState, PageHeader } from '@repzin/ui';

export function PlaceholderPage({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <PageHeader title={title} />
      <EmptyState title="Coming soon" description={`This screen is built in Phase ${phase}.`} />
    </div>
  );
}
