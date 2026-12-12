import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BackLink } from './back-link';

describe('BackLink', () => {
  it('is a link named for where it goes', () => {
    render(<BackLink label="Staff" link={<a href="/staff" />} />);
    expect(screen.getByRole('link', { name: 'Back to Staff' })).toHaveAttribute('href', '/staff');
  });
});
