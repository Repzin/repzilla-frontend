import { useId, useRef, useState, type FormEvent } from 'react';
import {
  isApiError,
  usePurchaseOffers,
  usePurchasePackage,
  type PurchaseMemberDto,
  type PurchasePackageRequest,
} from '@repzin/api';
import { formatLkr, todayInColombo } from '@repzin/lib';
import { Button, Card, EmptyState, ErrorState, Select, Skeleton, TextField } from '@repzin/ui';
import { FormError } from '../../shared/form-error';
import { MemberPicker } from './member-picker';
import { lastCoveredDate } from './purchase-dates';
import { PurchaseSummary } from './purchase-summary';

export function PurchaseForm({ tenantId, gymId }: { tenantId: string; gymId: string }) {
  const offers = usePurchaseOffers(tenantId, gymId);
  const purchase = usePurchasePackage(tenantId, gymId);
  const [packageId, setPackageId] = useState('');
  const [payer, setPayer] = useState<PurchaseMemberDto | null>(null);
  const [members, setMembers] = useState<PurchaseMemberDto[]>([]);
  const [startsOn, setStartsOn] = useState(() => String(todayInColombo()));
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [showValidation, setShowValidation] = useState(false);
  const validationId = useId();
  const attempt = useRef<PurchasePackageRequest | null>(null);
  const selected = offers.data?.find((offer) => offer.id === packageId);
  const endsOn = selected ? lastCoveredDate(startsOn, selected.months) : null;
  const capacity = selected?.maxMembers ?? 1;
  const uncertain =
    purchase.isError &&
    (!isApiError(purchase.error) ||
      purchase.error.kind !== 'http' ||
      (purchase.error.status ?? 0) >= 500);
  const locked = purchase.isPending || uncertain;
  const validationErrors = [
    !selected ? 'Select a package.' : null,
    !startsOn ? 'Enter a start date.' : selected && !endsOn ? 'Enter a valid start date.' : null,
    !payer ? 'Select a paying member.' : null,
    !members.length ? 'Add at least one subscription member.' : null,
    selected && members.length > capacity
      ? `Remove subscription members to fit this package (maximum ${capacity}).`
      : null,
  ].filter((message): message is string => message !== null);
  const incomplete = !uncertain && validationErrors.length > 0;

  if (purchase.isSuccess) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="font-medium">
          Package purchased and payment recorded.
        </p>
        <PurchaseSummary purchase={purchase.data} />
      </div>
    );
  }
  if (offers.isPending) return <Skeleton className="h-40" />;
  if (offers.isError)
    return (
      <ErrorState
        title="Couldn’t load packages"
        message="Try loading the packages again."
        onRetry={() => offers.refetch()}
      />
    );
  if (!offers.data.length)
    return (
      <EmptyState title="No packages available" description="Ask the gym owner to add a package." />
    );

  function submit(event: FormEvent) {
    event.preventDefault();
    if (purchase.isPending) return;
    if (!attempt.current) {
      if (validationErrors.length > 0 || !selected || !payer) {
        setShowValidation(true);
        return;
      }
      attempt.current = {
        requestId: crypto.randomUUID(),
        packageId: selected.id,
        expectedPackageVersion: selected.version,
        payingMemberId: payer.id,
        memberIds: members.map((member) => member.id),
        startsOn,
        paymentMethod: method,
        externalReference: reference.trim() || null,
      };
    }
    setShowValidation(false);
    purchase.mutate(attempt.current, {
      onError: (error) => {
        if (
          isApiError(error) &&
          error.kind === 'http' &&
          error.status !== null &&
          error.status < 500
        ) {
          attempt.current = null;
        }
      },
    });
  }

  return (
    <Card>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <fieldset disabled={locked} className="flex min-w-0 flex-col gap-5">
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_13rem]">
            <h2 className="font-semibold lg:col-span-2">Membership period</h2>
            <Select
              label="Package"
              required
              value={packageId}
              onChange={(event) => {
                setPackageId(event.currentTarget.value);
              }}
            >
              <option value="">Select a package</option>
              {offers.data.map((offer) => (
                <option key={offer.id} value={offer.id}>
                  {offer.name} · {offer.months} {offer.months === 1 ? 'month' : 'months'} ·{' '}
                  {formatLkr(offer.price)} · up to {offer.maxMembers}{' '}
                  {offer.maxMembers === 1 ? 'member' : 'members'}
                </option>
              ))}
            </Select>
            <TextField
              label="Start date"
              type="date"
              required
              value={startsOn}
              onChange={(event) => setStartsOn(event.currentTarget.value)}
            />
            {endsOn && (
              <p className="text-sm text-muted lg:col-span-2">Coverage through {endsOn}.</p>
            )}
          </section>
          <section className="flex flex-col gap-4 border-t border-line pt-5">
            {payer ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface-2 px-4 py-3">
                <div>
                  <p className="text-sm text-muted">Paying member</p>
                  <p className="font-medium">
                    {payer.name} · {payer.memberNumber}
                  </p>
                </div>
                <Button type="button" size="sm" variant="tonal" onClick={() => setPayer(null)}>
                  Change paying member
                </Button>
              </div>
            ) : (
              <MemberPicker
                tenantId={tenantId}
                gymId={gymId}
                label="Paying member"
                disabled={locked}
                onSelect={(member) => {
                  setPayer(member);
                  if (members.length === 0) setMembers([member]);
                }}
              />
            )}
            <div className="flex flex-col gap-3">
              <h2 className="font-semibold">
                Subscription members {selected ? `(${members.length}/${capacity})` : ''}
              </h2>
              {members.length > 0 && (
                <ul className="space-y-2">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface-2 px-4 py-3"
                    >
                      <span>
                        {member.name} · {member.memberNumber}
                      </span>
                      <Button
                        type="button"
                        variant="tonal"
                        size="sm"
                        aria-label={`Remove ${member.name}`}
                        onClick={() => setMembers(members.filter((item) => item.id !== member.id))}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {(!selected || members.length < capacity) && (
                <MemberPicker
                  tenantId={tenantId}
                  gymId={gymId}
                  label="Add subscription member"
                  disabled={locked}
                  excluded={members.map((member) => member.id)}
                  onSelect={(member) => setMembers([...members, member])}
                />
              )}
              {selected && members.length > capacity && (
                <p role="alert" className="text-sm text-danger">
                  Remove members to fit this package.
                </p>
              )}
            </div>
          </section>
          <section className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">Payment details</h2>
            <Select
              label="Payment method"
              value={method}
              onChange={(event) => setMethod(event.currentTarget.value)}
            >
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </Select>
            <TextField
              label="External reference (optional)"
              maxLength={200}
              value={reference}
              onChange={(event) => setReference(event.currentTarget.value)}
            />
          </section>
        </fieldset>
        {showValidation && incomplete && (
          <div id={validationId} role="alert" className="text-sm text-danger">
            <p className="font-medium">Complete these fields to confirm payment:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {validationErrors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}
        <FormError error={purchase.error} />
        {isApiError(purchase.error) && purchase.error.code === 'purchase.package_changed' && (
          <Button type="button" variant="tonal" onClick={() => offers.refetch()}>
            Reload packages
          </Button>
        )}
        {uncertain && (
          <p role="status" className="text-sm text-muted">
            Payment confirmation was interrupted. Retry to check the same purchase.
          </p>
        )}
        <Button
          type="submit"
          loading={purchase.isPending}
          aria-disabled={incomplete || undefined}
          aria-describedby={showValidation && incomplete ? validationId : undefined}
          className="self-start aria-disabled:pointer-events-auto"
        >
          {uncertain
            ? 'Retry payment confirmation'
            : selected
              ? `Confirm payment · ${formatLkr(selected.price)}`
              : 'Confirm payment'}
        </Button>
      </form>
    </Card>
  );
}
