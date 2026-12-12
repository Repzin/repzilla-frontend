import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '@repzin/test-utils';
import { Banner } from './banner';
import { Avatar, AppHeader, Logo } from './brand';
import { Card, Section } from './card';
import { Hero } from './hero';
import { ListGroup, ListRow } from './list';
import { PageHeader } from './page-header';
import { StatTile, ProgressBar } from './stat';
import { EmptyState, ErrorState, Skeleton } from './states';
import { StatusBadge, RoleChip, type StatusTone } from './status-badge';
import { SupportBar } from './support-bar';
import { Pagination, Table, TBody, Td, Th, THead, Tr } from './table';

describe('StatusBadge', () => {
  it.each<StatusTone>(['pending', 'active', 'suspended', 'rejected', 'neutral'])(
    '%s always renders a word, not only a colour',
    (tone) => {
      const { container } = render(<StatusBadge tone={tone} />);
      expect(container.textContent?.trim().length).toBeGreaterThan(0);
      expect(container.querySelector('svg')).not.toBeNull();
    },
  );

  it('accepts custom words and has no axe violations', async () => {
    const { container } = render(
      <>
        <StatusBadge tone="pending">Pending review</StatusBadge>
        <RoleChip kind="operator">Console</RoleChip>
      </>,
    );
    expect(screen.getByText('Pending review')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe('Banner', () => {
  it('uses role alert for danger and status otherwise', () => {
    render(
      <>
        <Banner tone="danger" title="Bad" />
        <Banner tone="info" title="FYI" />
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Bad');
    expect(screen.getByRole('status')).toHaveTextContent('FYI');
  });
});

describe('states', () => {
  it('ErrorState copies only the reference and retries', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { container } = render(
      <ErrorState title="Oops" message="Try later" reference="abc123" onRetry={onRetry} />,
    );
    await user.click(screen.getByRole('button', { name: 'Copy details' }));
    expect(writeText).toHaveBeenCalledWith('Reference: abc123');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    await expectNoAxeViolations(container);
  });

  it('EmptyState and Skeleton render', async () => {
    const { container } = render(
      <>
        <EmptyState title="Nothing here" description="Add one." />
        <Skeleton className="h-4" />
      </>,
    );
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe('layout and data components', () => {
  it('renders cards, headers, hero and stats accessibly', async () => {
    const { container } = render(
      <main>
        <PageHeader title="Businesses." dim="All" eyebrow="Console" />
        <Section title="Summary">
          <Card>Body</Card>
        </Section>
        <Hero label="Applications" cta={<button type="button">Review</button>}>
          <p>15</p>
        </Hero>
        <StatTile label="Pending" value="3" icon={<svg />} link={<a href="/pending" />} />
        <ProgressBar value={40} label="Setup" />
        <AppHeader name="Kandy Lift Club" role="Owner" />
        <Avatar name="Nimal Perera" />
        <Logo onDark={false} />
      </main>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Businesses.');
    expect(screen.getByRole('link', { name: /pending/i })).toHaveAttribute('href', '/pending');
    expect(screen.getByRole('progressbar', { name: 'Setup' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.queryByRole('img', { name: 'Repzin' })).toBeNull();
    await expectNoAxeViolations(container);
  });

  it('Logo renders only on dark', () => {
    render(<Logo onDark />);
    expect(screen.getByRole('img', { name: 'Repzin' })).toBeInTheDocument();
  });

  it('ListRow can be static, a button or a link', async () => {
    const onPress = vi.fn();
    const { container } = render(
      <ListGroup>
        <ListRow title="Static" />
        <ListRow title="Button" onPress={onPress} />
        <ListRow title="Link" link={<a href="/x" />} />
      </ListGroup>,
    );
    await userEvent.click(screen.getByRole('button', { name: /button/i }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: /link/i })).toHaveAttribute('href', '/x');
    await expectNoAxeViolations(container);
  });

  it('Table and Pagination work', async () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <>
        <Table>
          <THead>
            <tr>
              <Th>Name</Th>
            </tr>
          </THead>
          <TBody>
            <Tr>
              <Td link={<a href="/b/1" />}>Kandy</Td>
            </Tr>
          </TBody>
        </Table>
        <Pagination
          page={1}
          pageCount={3}
          onPageChange={onPageChange}
          labels={{ previous: 'Previous', next: 'Next', summary: (p, c) => `Page ${p} of ${c}` }}
        />
      </>,
    );
    expect(screen.getByRole('link', { name: 'Kandy' })).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    await expectNoAxeViolations(container);
  });

  it('SupportBar is a status and cannot be dismissed', async () => {
    const onExit = vi.fn();
    render(
      <SupportBar
        label="Support mode"
        businessName="Kandy Lift Club"
        reason="Billing"
        changeLabel="Change"
        exitLabel="Exit"
        onChange={() => {}}
        onExit={onExit}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Kandy Lift Club');
    await userEvent.click(screen.getByRole('button', { name: 'Exit' }));
    expect(onExit).toHaveBeenCalled();
  });
});
