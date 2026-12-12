import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '@repzin/test-utils';
import { Checkbox } from './checkbox';
import { CodeField } from './code-field';
import { MoneyField } from './money-field';
import { PhoneField } from './phone-field';
import { RadioGroup } from './radio-group';
import { Select } from './select';
import { TextArea } from './text-area';
import { TextField } from './text-field';

describe('TextField', () => {
  it('links the label, hint and input', async () => {
    const { container } = render(<TextField label="Name" hint="Shown to members" />);
    const input = screen.getByLabelText('Name');
    expect(input).toHaveAccessibleDescription('Shown to members');
    await expectNoAxeViolations(container);
  });

  it('error sets aria-invalid and links the message', () => {
    render(<TextField label="Email" error="Enter a valid email" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Enter a valid email');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email');
  });

  it('hideLabel keeps the label for screen readers', () => {
    render(<TextField label="Search staff" hideLabel />);
    expect(screen.getByRole('textbox', { name: 'Search staff' })).toBeInTheDocument();
  });

  it('puts the ref on the real input', () => {
    let node: HTMLInputElement | null = null;
    render(
      <TextField
        label="Name"
        ref={(el) => {
          node = el;
        }}
      />,
    );
    expect(node).toBeInstanceOf(HTMLInputElement);
  });
});

describe('TextArea', () => {
  it('shows a character counter', async () => {
    render(<TextArea label="Notes" maxLength={20} />);
    await userEvent.type(screen.getByLabelText('Notes'), 'hello');
    expect(screen.getByText('5/20')).toBeInTheDocument();
  });
});

describe('PhoneField, MoneyField, CodeField', () => {
  it('PhoneField shows +94 and a tel input', () => {
    render(<PhoneField label="Phone" />);
    expect(screen.getByText('+94')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toHaveAttribute('inputmode', 'tel');
  });

  it('MoneyField keeps a string and shows LKR', async () => {
    render(<MoneyField label="Price" />);
    await userEvent.type(screen.getByLabelText('Price'), '1250.50');
    expect(screen.getByLabelText('Price')).toHaveValue('1250.50');
    expect(screen.getByText('LKR')).toBeInTheDocument();
  });

  it('CodeField shows an error for taken and a hint for available', () => {
    const { rerender } = render(
      <CodeField label="Business ID" status="taken" message="Already taken" />,
    );
    expect(screen.getByLabelText('Business ID')).toHaveAttribute('aria-invalid', 'true');
    rerender(<CodeField label="Business ID" status="available" message="Free" />);
    expect(screen.getByLabelText('Business ID')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Free')).toBeInTheDocument();
  });
});

describe('Checkbox, RadioGroup, Select', () => {
  it('Checkbox toggles with Space', async () => {
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="Subscribe" />);
    const box = screen.getByRole('checkbox', { name: 'Subscribe' });
    box.focus();
    await user.keyboard(' ');
    expect(box).toBeChecked();
    await expectNoAxeViolations(container);
  });

  it('RadioGroup reports the chosen value', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup
        legend="Role"
        value="owner"
        onValueChange={onValueChange}
        options={[
          { value: 'owner', label: 'Owner' },
          { value: 'manager', label: 'Manager' },
        ]}
      />,
    );
    expect(screen.getByRole('radiogroup', { name: 'Role' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Manager' }));
    expect(onValueChange).toHaveBeenCalledWith('manager');
  });

  it('Select is a labelled native select', async () => {
    const { container } = render(
      <Select label="Branch">
        <option value="a">A</option>
      </Select>,
    );
    expect(screen.getByRole('combobox', { name: 'Branch' })).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});
