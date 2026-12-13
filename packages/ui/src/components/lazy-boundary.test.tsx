import { lazy } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LazyBoundary } from './lazy-boundary';

describe('LazyBoundary', () => {
  it('shows the fallback, then the loaded component', async () => {
    const Loaded = lazy(async () => ({ default: () => <p>loaded</p> }));
    render(
      <LazyBoundary fallback={<p>placeholder</p>}>
        <Loaded />
      </LazyBoundary>,
    );
    expect(screen.getByText('placeholder')).toBeInTheDocument();
    expect(await screen.findByText('loaded')).toBeInTheDocument();
  });

  it('keeps the fallback when the chunk fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = lazy(async () => {
      throw new Error('Failed to fetch dynamically imported module');
    });
    render(
      <LazyBoundary fallback={<p>placeholder</p>}>
        <Broken />
      </LazyBoundary>,
    );
    expect(await screen.findByText('placeholder')).toBeInTheDocument();
    expect(screen.queryByText('loaded')).not.toBeInTheDocument();
  });
});
