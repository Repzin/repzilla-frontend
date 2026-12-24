import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useMemberJoinLink } from '@repzin/api';
import { Button, Card, Skeleton, useCopyToClipboard } from '@repzin/ui';
import { MemberError } from './member-ui';

export function MemberJoinLink({ tenantId, gymId }: { tenantId: string; gymId: string }) {
  const link = useMemberJoinLink(tenantId, gymId);
  const { copy, copied } = useCopyToClipboard();
  const [copyFailed, setCopyFailed] = useState(false);
  const url = link.data ? new URL(`/join/${link.data.code}`, window.location.origin).href : null;

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-semibold">Member self-registration link</h2>
      {link.isPending && <Skeleton className="h-8" />}
      {link.isError && <MemberError error={link.error} />}
      {url && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <a className="min-w-0 break-all text-sm underline" href={url}>
              {url}
            </a>
            <Button
              variant="tonal"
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
