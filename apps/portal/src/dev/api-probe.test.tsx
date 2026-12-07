import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  configureTestApiClient,
  mockProblem,
  renderWithProviders,
  server,
} from '@repzin/test-utils';
import { ApiProbe } from './api-probe';

describe('ApiProbe', () => {
  it('renders status, code, traceId, and friendly copy on 401', async () => {
    server.use(
      mockProblem('get', '/api/v1/me', 401, 'authentication.required', {
        traceId: 'trace-probe-42',
      }),
    );
    configureTestApiClient({ getAccessToken: async () => null });

    renderWithProviders(<ApiProbe />);

    expect(await screen.findByText('401 · authentication.required')).toBeInTheDocument();
    expect(screen.getByText('Your session has ended. Please sign in again.')).toBeInTheDocument();
    expect(screen.getByText('Trace ID: trace-probe-42')).toBeInTheDocument();
  });
});
