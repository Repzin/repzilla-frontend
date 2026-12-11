import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '@repzin/test-utils';
import { ChipGroup } from './chip-group';
import { Dock, DockItem, Sidebar, SidebarItem } from './navigation';
import { SegmentedControl } from './segmented-control';
import { Stepper } from './stepper';
import { UnderlineTabs } from './tabs';

describe('SegmentedControl', () => {
  it('moves with arrow keys', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [value, setValue] = useState('a');
      return (
        <SegmentedControl
          label="Range"
          value={value}
          onValueChange={setValue}
          options={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
            { value: 'c', label: 'C' },
          ]}
        />
      );
    }
    const { container } = render(<Harness />);
    screen.getByRole('radio', { name: 'A' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'B' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'B' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'C' })).toBeChecked();
    await expectNoAxeViolations(container);
  });
});

describe('ChipGroup', () => {
  it('marks the selected chip as pressed', async () => {
    const onValueChange = vi.fn();
    render(
      <ChipGroup
        label="Filter"
        value="all"
        onValueChange={onValueChange}
        options={[
          { value: 'all', label: 'All' },
          { value: 'staff', label: 'Staff' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Staff' }));
    expect(onValueChange).toHaveBeenCalledWith('staff');
  });
});

describe('UnderlineTabs', () => {
  it('renders links and marks the current one', async () => {
    const { container } = render(
      <UnderlineTabs
        label="Status"
        groupId="t"
        value="active"
        tabs={[
          { key: 'active', label: 'Active', count: 3, link: <a href="?s=active" /> },
          { key: 'pending', label: 'Pending', link: <a href="?s=pending" /> },
        ]}
      />,
    );
    expect(screen.getByRole('link', { name: /active/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Pending' })).not.toHaveAttribute('aria-current');
    await expectNoAxeViolations(container);
  });
});

describe('Stepper', () => {
  it('marks the current step and lets done steps be clicked', async () => {
    const onStepClick = vi.fn();
    const { container } = render(
      <Stepper steps={['Business', 'Owner', 'Review']} current={2} onStepClick={onStepClick} />,
    );
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
    const current = container.querySelector('[aria-current="step"]');
    expect(current).toHaveTextContent('Owner');
    await userEvent.click(screen.getByRole('button', { name: /business/i }));
    expect(onStepClick).toHaveBeenCalledWith(1);
    await expectNoAxeViolations(container);
  });
});

describe('Sidebar and Dock', () => {
  it('mark the active item with aria-current', async () => {
    const { container } = render(
      <>
        <Sidebar label="Main">
          <SidebarItem link={<a href="/home" />} icon={<svg />} label="Home" active />
          <SidebarItem
            link={<a href="/staff" />}
            icon={<svg />}
            label="Staff"
            active={false}
            count={2}
          />
        </Sidebar>
        <Dock label="Dock" groupId="d">
          <DockItem link={<a href="/home" />} icon={<svg />} label="Home" active />
          <DockItem link={<a href="/staff" />} icon={<svg />} label="Staff" active={false} />
        </Dock>
      </>,
    );
    expect(
      screen
        .getAllByRole('link', { name: 'Home' })
        .every((l) => l.getAttribute('aria-current') === 'page'),
    ).toBe(true);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});
