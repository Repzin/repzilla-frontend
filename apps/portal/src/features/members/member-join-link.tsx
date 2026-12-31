import { useState } from 'react';
import { Copy, Link2 } from 'lucide-react';
import { useMemberJoinLink } from '@repzin/api';
import { Button, Card, Skeleton, useCopyToClipboard } from '@repzin/ui';
import { MemberError } from './member-ui';

export function MemberJoinLink({ tenantId, gymId }: { tenantId: string; gymId: string }) {
  const link = useMemberJoinLink(tenantId, gymId);
  const { copy, copied } = useCopyToClipboard();
  const [copyFailed, setCopyFailed] = useState(false);
  const url = link.data ? new URL(`/join/${link.data.code}`, window.location.origin).href : null;

  return (
    <Card className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Link2 aria-hidden className="size-4 text-link" />
        Self-registration link
      </h2>
      {link.isPending && <Skeleton className="h-8" />}
      {link.isError && <MemberError error={link.error} />}
      {url && (
        <>
          <div className="flex items-center gap-3">
            <a
              className="min-w-0 flex-1 truncate rounded-inner bg-surface-2 px-3 py-2.5 text-sm text-link underline underline-offset-2"
              href={url}
            >
              {url}
            </a>
            <Button
              variant="tonal"
              size="sm"
              leadingIcon={<Copy />}
              onClick={async () => setCopyFailed(!(await copy(url)))}
            >
              {copied ? 'Link copied' : 'Copy link'}
            </Button>
          </div>
          {copyFailed && (
            <p role="alert" className="text-sm text-danger">
              Couldn’t copy automatically. Select and copy the link above.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
