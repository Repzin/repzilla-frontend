import { formatLkr } from '@repzin/lib';
import { Card, DescriptionList, DescriptionTerm, DescriptionDetail } from '@repzin/ui';
import type { PurchaseDto } from '@repzin/api';

export function PurchaseSummary({ purchase }: { purchase: PurchaseDto }) {
  const lastIncluded = new Date(`${purchase.endsOn}T00:00:00Z`);
  lastIncluded.setUTCDate(lastIncluded.getUTCDate() - 1);
  const lastDate = lastIncluded.toISOString().slice(0, 10);
  const method =
    { cash: 'Cash', bank_transfer: 'Bank transfer', card: 'Card', other: 'Other' }[
      purchase.paymentMethod
    ] ?? purchase.paymentMethod;
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-semibold">{purchase.packageName || 'Package purchase'}</h2>
      <DescriptionList>
        <DescriptionTerm>Coverage</DescriptionTerm>
        <DescriptionDetail>
          {purchase.startsOn} to {lastDate}
        </DescriptionDetail>
        <DescriptionTerm>Paying member</DescriptionTerm>
        <DescriptionDetail>
          {purchase.payer.name} · {purchase.payer.memberNumber}
        </DescriptionDetail>
        <DescriptionTerm>Covered members</DescriptionTerm>
        <DescriptionDetail>
          <ul>
            {purchase.members.map((member) => (
              <li key={member.id}>
                {member.name} · {member.memberNumber}
              </li>
            ))}
          </ul>
        </DescriptionDetail>
        <DescriptionTerm>Paid</DescriptionTerm>
        <DescriptionDetail>
          {formatLkr(purchase.amount)} · {method}
        </DescriptionDetail>
        <DescriptionTerm>Payment date</DescriptionTerm>
        <DescriptionDetail>
          {new Intl.DateTimeFormat('en-LK', {
            timeZone: 'Asia/Colombo',
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(new Date(purchase.paidAt))}
        </DescriptionDetail>
        <DescriptionTerm>Received by</DescriptionTerm>
        <DescriptionDetail>{purchase.receivedBy}</DescriptionDetail>
        {purchase.externalReference && (
          <>
            <DescriptionTerm>External reference</DescriptionTerm>
            <DescriptionDetail>{purchase.externalReference}</DescriptionDetail>
          </>
        )}
        <DescriptionTerm>Payment reference</DescriptionTerm>
        <DescriptionDetail className="break-all font-mono text-xs">
          {purchase.paymentId}
        </DescriptionDetail>
      </DescriptionList>
    </Card>
  );
}
